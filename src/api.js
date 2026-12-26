// واجهات البرمجة: الحجز والتقييم (عامة) + لوحة التحكم (محمية)

import { json, str, toInt, toNum, bool, slugify, randomId, parseImages, normDigits, isPrivateHost } from './util.js';
import { getSettings, setSetting, EDITABLE_SETTINGS, getPackage } from './db.js';
import { isAdmin, checkPassword, setPassword, createSessionCookie, clearSessionCookie, tooManyAttempts, recordFailure, clearFailures } from './auth.js';
import { sendBookingEmail, sendTestEmail } from './email.js';
import { SERVICES, CATEGORIES } from './i18n.js';
import { isCountry, isVisaCountry, UAE_VISA_TYPES, UAE_GCC_CATEGORIES, VISA_PURPOSES, countryName, uaeTypeName, uaeCategoryName, visaPurposeName } from './countries.js';
import { isTripKind, isHotelLevel, tripLabel, isStayType, isHotelStars, stayLabel, isFlightTrip, isFlightClass, isFlightTime, flightLabel } from './trip.js';
import { visitStats } from './stats.js';
import { METHODS, thawani, bookingSummary, receiptNo, money, verifyPayment, getBooking, handleWebhook } from './payments.js';

const SERVICE_KEYS = SERVICES.map((s) => s.key);
const CAT_KEYS = CATEGORIES.map((c) => c.key);
const clientIp = (req) => req.headers.get('cf-connecting-ip') || req.headers.get('x-forwarded-for') || 'local';

async function body(request) {
  try { return await request.json(); } catch { return {}; }
}

/* ===================== عامة ===================== */

export async function handlePublicApi(request, env, ctx, url) {
  const path = url.pathname;
  if (request.method === 'POST' && path === '/api/book') return createBooking(request, env, ctx);
  if (request.method === 'POST' && path === '/api/review') return createReview(request, env);
  if (request.method === 'POST' && path === '/api/thawani/webhook') return handleWebhook(request, env, ctx);
  return json({ error: 'not_found' }, 404);
}

async function createBooking(request, env, ctx) {
  const b = await body(request);
  // حماية بسيطة من الرسائل الآلية
  if (b.company) return json({ ok: true, ref: 'DTA-0000', token: '' });
  const t0 = Number(b.t0 || 0);
  if (t0 && Date.now() - t0 < 2500) return json({ error: 'too_fast' }, 429);

  const name = str(b.name, 120);
  const phone = normDigits(str(b.phone, 40));
  const digits = phone.replace(/\D/g, '');
  // خدمة واحدة فقط لكل طلب: إذا يحتاج العميل أكثر من خدمة يرسل طلباً ثانياً
  const services = (Array.isArray(b.services) ? b.services : [b.services]).filter((s) => SERVICE_KEYS.includes(s)).slice(0, 1);
  const errors = {};
  if (name.length < 2) errors.name = true;
  if (digits.length < 8) errors.phone = true;
  if (!services.length) errors.services = true;

  // الجنسية مطلوبة، وتفاصيل التأشيرة مطلوبة إذا طلب تأشيرة
  const nationality = isCountry(b.nationality) ? b.nationality : '';
  if (!nationality) errors.nationality = true;
  const wantsVisa = services.includes('visa');
  const visaCountry = wantsVisa && isVisaCountry(b.visa_country) ? b.visa_country : '';
  let visaType = '';
  let visaCategory = '';
  const visaPurpose = wantsVisa && VISA_PURPOSES.some((x) => x[0] === b.visa_purpose) ? b.visa_purpose : '';
  if (wantsVisa) {
    if (!visaPurpose) errors.visa_purpose = true;
    if (!visaCountry) errors.visa_country = true;
    if (visaCountry === 'AE') {
      visaType = UAE_VISA_TYPES.some((x) => x[0] === b.visa_type) ? b.visa_type : '';
      if (!visaType) errors.visa_type = true;
      if (visaType === 'gcc_resident') {
        visaCategory = UAE_GCC_CATEGORIES.some((x) => x[0] === b.visa_category) ? b.visa_category : '';
        if (!visaCategory) errors.visa_category = true;
      }
    }
  }
  // الإقامة: فندق أو شقة، والفندق يحتاج عدد النجوم
  const wantsHotel = services.includes('hotel');
  const stayType = wantsHotel && isStayType(b.stay_type) ? b.stay_type : '';
  const hotelStars = stayType === 'hotel' && isHotelStars(b.hotel_stars) ? b.hotel_stars : '';
  if (wantsHotel && !stayType) errors.stay_type = true;
  if (stayType === 'hotel' && !hotelStars) errors.hotel_stars = true;
  // الطيران: مدينة المغادرة ونوع التذكرة والدرجة والوقت المفضل (كلها اختيارية)
  const wantsFlights = services.includes('flights');
  if (Object.keys(errors).length) return json({ error: 'validation', fields: errors }, 400);

  let packageId = toInt(b.package_id, 0) || null;
  let packageTitle = '';
  if (packageId) {
    const p = await getPackage(env, packageId);
    if (p) packageTitle = p.title_ar; else packageId = null;
  }

  const now = new Date();
  const ref = `DTA-${String(now.getUTCFullYear()).slice(2)}${String(now.getUTCMonth() + 1).padStart(2, '0')}-${randomId(4).toUpperCase()}`;
  const token = randomId(24);
  const row = {
    ref, name, phone,
    email: str(b.email, 160),
    services: JSON.stringify(services),
    package_id: packageId,
    package_title: packageTitle,
    destination: str(b.destination, 160),
    depart_date: str(b.depart_date, 20),
    return_date: wantsFlights && b.flight_trip === 'oneway' ? '' : str(b.return_date, 20),
    adults: Math.min(Math.max(toInt(b.adults, 1), 1), 99),
    children: Math.min(Math.max(toInt(b.children, 0), 0), 99),
    infants: Math.min(Math.max(toInt(b.infants, 0), 0), 20),
    payment: b.payment === 'installments' ? 'installments' : 'full',
    nationality,
    visa_purpose: visaPurpose,
    visa_country: visaCountry,
    visa_type: visaType,
    visa_category: visaCategory,
    stay_type: stayType,
    hotel_stars: hotelStars,
    hotel_rooms: wantsHotel ? Math.min(Math.max(toInt(b.hotel_rooms, 1), 1), 20) : 0,
    flight_from: wantsFlights ? str(b.flight_from, 80) : '',
    flight_trip: wantsFlights && isFlightTrip(b.flight_trip) ? b.flight_trip : '',
    flight_class: wantsFlights && isFlightClass(b.flight_class) ? b.flight_class : '',
    flight_time: wantsFlights && isFlightTime(b.flight_time) ? b.flight_time : '',
    notes: str(b.notes, 2000),
    // باقة حسب الطلب: تُحفظ فقط إذا طلب برنامجاً سياحياً بدون باقة جاهزة
    ...(services.includes('package') && !packageId ? {
      trip_kind: isTripKind(b.trip_kind) ? b.trip_kind : '',
      trip_days: Math.min(Math.max(toInt(b.trip_days, 0), 0), 90),
      hotel_level: isHotelLevel(b.hotel_level) ? b.hotel_level : '',
      budget: str(b.budget, 80),
    } : {}),
    lang: b.lang === 'en' ? 'en' : 'ar',
    review_token: token,
  };
  const cols = Object.keys(row);
  const res = await env.DB.prepare(`INSERT INTO bookings (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`)
    .bind(...cols.map((c) => row[c]))
    .run();
  const id = res.meta.last_row_id;

  // على الرابط الخاص للتجربة ما نرسل إيميل للمكتب
  if (!isPrivateHost(env, new URL(request.url))) ctx.waitUntil((async () => {
    try {
      const settings = await getSettings(env, true);
      const r = await sendBookingEmail(env, row, settings);
      if (r.ok) await env.DB.prepare('UPDATE bookings SET email_sent = 1 WHERE id = ?').bind(id).run();
    } catch (e) {
      console.error('email failed', e);
    }
  })());

  return json({ ok: true, ref, token, package_title: packageTitle });
}

async function createReview(request, env) {
  const b = await body(request);
  const token = str(b.token, 64);
  const rating = toInt(b.rating, 0);
  if (!token || rating < 1 || rating > 5) return json({ error: 'validation' }, 400);
  const booking = await env.DB.prepare('SELECT id, name FROM bookings WHERE review_token = ?').bind(token).first();
  if (!booking) return json({ error: 'invalid_token' }, 403);
  const exists = await env.DB.prepare('SELECT id FROM reviews WHERE booking_id = ?').bind(booking.id).first();
  if (exists) return json({ error: 'already_reviewed' }, 409);
  const firstName = String(booking.name).trim().split(/\s+/)[0] || '';
  await env.DB.prepare('INSERT INTO reviews (booking_id, name, rating, comment) VALUES (?, ?, ?, ?)')
    .bind(booking.id, firstName, rating, str(b.comment, 600))
    .run();
  return json({ ok: true });
}

/* ===================== لوحة التحكم ===================== */

const TABLES = {
  packages: {
    fields: {
      title_ar: 'text', title_en: 'text', destination_ar: 'text', destination_en: 'text', category: 'cat',
      days: 'int', nights: 'int', price: 'num', old_price: 'num', price_note_ar: 'text', price_note_en: 'text',
      summary_ar: 'long', summary_en: 'long', program_ar: 'long', program_en: 'long', includes_ar: 'long',
      includes_en: 'long', excludes_ar: 'long', excludes_en: 'long', images: 'images', installments: 'bool',
      featured: 'bool', visible: 'bool', sort: 'int', poster: 'bool', image_en: 'imgid',
      pay_adult: 'num', pay_child: 'num', pay_infant: 'num',
    },
    // الباقة بصورة إعلانية ما تحتاج اسم
    required: ['title_ar'],
    optionalIf: (d) => Number(d.poster) === 1,
  },
  flights: {
    fields: {
      from_ar: 'text', from_en: 'text', to_ar: 'text', to_en: 'text', airline: 'text', trip_type: 'trip', image: 'text',
      price: 'num', note_ar: 'text', note_en: 'text', valid_until: 'text', visible: 'bool', sort: 'int', poster: 'bool', image_en: 'imgid',
    },
    required: ['to_ar'],
    optionalIf: (d) => Number(d.poster) === 1,
  },
  ads: {
    fields: { title_ar: 'text', title_en: 'text', text_ar: 'long', text_en: 'long', image: 'text', link: 'text', visible: 'bool', sort: 'int', poster: 'bool', image_en: 'imgid' },
    required: ['title_ar'],
    optionalIf: (d) => Number(d.poster) === 1,
  },
  visas: {
    fields: {
      country_ar: 'text', country_en: 'text', type_ar: 'text', type_en: 'text', processing_ar: 'text', processing_en: 'text',
      stay_ar: 'text', stay_en: 'text', price: 'num', price_note_ar: 'text', price_note_en: 'text',
      requirements_ar: 'long', requirements_en: 'long', image: 'text', visible: 'bool', sort: 'int', poster: 'bool', image_en: 'imgid',
      pay_adult: 'num', pay_child: 'num', pay_infant: 'num',
    },
    required: ['country_ar'],
    optionalIf: (d) => Number(d.poster) === 1,
  },
};

// أسعار الدفع الفوري: الثلاثة مع بعض أو ولا واحد (البالغ أكبر من صفر، والطفل والرضيع صفر أو أكثر)
function payPricesError(data) {
  if (!('pay_adult' in data || 'pay_child' in data || 'pay_infant' in data)) return '';
  const v = [data.pay_adult, data.pay_child, data.pay_infant];
  const set = v.filter((x) => x !== null && x !== undefined);
  if (!set.length) return '';
  if (set.length < 3) return v.findIndex((x) => x === null || x === undefined) === 0 ? 'pay_adult' : v[1] === null || v[1] === undefined ? 'pay_child' : 'pay_infant';
  if (!(Number(data.pay_adult) > 0)) return 'pay_adult';
  if (v.some((x) => Number(x) > 50000)) return 'pay_adult';
  return '';
}

function clean(table, input) {
  const spec = TABLES[table].fields;
  const out = {};
  for (const [k, type] of Object.entries(spec)) {
    if (!(k in input)) continue;
    const v = input[k];
    switch (type) {
      case 'text': out[k] = str(v, 300); break;
      case 'long': out[k] = str(v, 8000); break;
      case 'int': out[k] = v === '' || v === null ? null : toInt(v, 0); break;
      case 'num': out[k] = toNum(v); break;
      case 'bool': out[k] = bool(v); break;
      case 'cat': out[k] = CAT_KEYS.includes(v) ? v : 'family'; break;
      case 'trip': out[k] = v === 'oneway' ? 'oneway' : 'return'; break;
      case 'imgid': out[k] = /^[a-z0-9]{6,20}$/.test(String(v || '')) ? String(v) : ''; break;
      case 'images': out[k] = JSON.stringify((Array.isArray(v) ? v : parseImages(v)).filter((x) => /^[a-z0-9]{6,20}$/.test(x)).slice(0, 12)); break;
    }
  }
  if (table === 'flights' && 'to_ar' in out && !out.from_ar && 'from_ar' in input) out.from_ar = 'مسقط';
  return out;
}

// أسماء الجنسية وتفاصيل التأشيرة بالعربي للوحة التحكم
// "2 بالغ + طفل + رضيع"
export function travellersLabel(r) {
  const parts = [`${Number(r.adults) || 1} بالغ`];
  if (Number(r.children)) parts.push(`${r.children} طفل`);
  if (Number(r.infants)) parts.push(`${r.infants} رضيع`);
  return parts.join(' + ');
}

function withNames(r) {
  return {
    ...r,
    nationality_name: countryName(r.nationality),
    visa_label: [visaPurposeName(r.visa_purpose), countryName(r.visa_country), uaeTypeName(r.visa_type), uaeCategoryName(r.visa_category)].filter(Boolean).join(' - '),
    travellers_label: travellersLabel(r),
    trip_label: tripLabel(r),
    stay_label: stayLabel(r),
    flight_label: flightLabel(r),
  };
}

export async function handleAdminApi(request, env, ctx, url) {
  const path = url.pathname.replace(/^\/api\/admin/, '') || '/';
  const method = request.method;
  const secure = url.protocol === 'https:';

  // التحقق من مصدر الطلب للعمليات المعدِّلة
  if (method !== 'GET') {
    const origin = request.headers.get('origin');
    if (origin && origin !== url.origin) return json({ error: 'bad_origin' }, 403);
  }

  if (path === '/login' && method === 'POST') {
    const ip = clientIp(request);
    if (await tooManyAttempts(env, ip)) return json({ error: 'locked' }, 429);
    const b = await body(request);
    if (!(await checkPassword(env, String(b.password || '')))) {
      await recordFailure(env, ip);
      return json({ error: 'wrong_password' }, 401);
    }
    await clearFailures(env, ip);
    return json({ ok: true }, 200, { 'set-cookie': await createSessionCookie(env, secure) });
  }
  if (path === '/logout' && method === 'POST') {
    return json({ ok: true }, 200, { 'set-cookie': clearSessionCookie(secure) });
  }

  if (!(await isAdmin(request, env))) return json({ error: 'unauthorized' }, 401);

  if (path === '/me') {
    const counts = await env.DB.batch([
      env.DB.prepare("SELECT COUNT(*) AS n FROM bookings WHERE status = 'new'"),
      env.DB.prepare("SELECT COUNT(*) AS n FROM reviews WHERE status = 'pending'"),
      env.DB.prepare('SELECT COUNT(*) AS n FROM packages'),
      env.DB.prepare('SELECT COUNT(*) AS n FROM flights'),
      env.DB.prepare('SELECT COUNT(*) AS n FROM ads'),
      env.DB.prepare('SELECT COUNT(*) AS n FROM visas'),
      env.DB.prepare("SELECT COALESCE(SUM(amount), 0) AS n FROM payments WHERE status = 'paid' AND strftime('%Y-%m', paid_at, '+4 hours') = strftime('%Y-%m', 'now', '+4 hours')"),
    ]);
    const n = (i) => counts[i].results[0].n;
    return json({
      ok: true,
      counts: { newBookings: n(0), pendingReviews: n(1), packages: n(2), flights: n(3), ads: n(4), visas: n(5), collectedMonth: money(n(6)) },
      email: { configured: Boolean(env.RESEND_API_KEY) },
      payments: { configured: thawani(env).enabled, live: thawani(env).live },
    });
  }

  // إيميل تجريبي من الإعدادات
  if (path === '/test-email' && method === 'POST') {
    try {
      const r = await sendTestEmail(env, await getSettings(env, true));
      return json(r, r.ok ? 200 : 400);
    } catch (e) {
      return json({ ok: false, error: String(e && e.message || e) }, 502);
    }
  }

  // رفع صورة (مضغوطة مسبقاً في المتصفح بصيغة WebP)
  if (path === '/upload' && method === 'POST') {
    const type = request.headers.get('content-type') || '';
    if (!/^image\/(webp|jpeg|png)$/.test(type)) return json({ error: 'bad_type' }, 400);
    const kind = url.searchParams.get('kind') === 'thumb' ? 'thumb' : 'full';
    const id = /^[a-z0-9]{6,20}$/.test(url.searchParams.get('id') || '') ? url.searchParams.get('id') : randomId(12);
    const buf = await request.arrayBuffer();
    if (buf.byteLength > 4 * 1024 * 1024) return json({ error: 'too_large' }, 413);
    await env.IMAGES.put(`img:${id}${kind === 'thumb' ? ':t' : ''}`, buf, { metadata: { type } });
    return json({ ok: true, id });
  }

  // ترجمة تلقائية من العربي إلى الإنجليزي (نموذج لغوي يحافظ على أسماء الأماكن وتقسيم الأسطر)
  if (path === '/translate' && method === 'POST') {
    const b = await body(request);
    const texts = (Array.isArray(b.texts) ? b.texts : []).slice(0, 20).map((x) => str(x, 3000));
    if (!env.AI) return json({ error: 'ai_unavailable' }, 501);
    try {
      const idx = texts.map((t, i) => (t.trim() ? i : -1)).filter((i) => i >= 0);
      const out = texts.map(() => '');
      if (idx.length) {
        let tr = null;
        try { tr = await translateBatch(env, idx.map((i) => texts[i])); } catch { tr = null; }
        if (!tr) {
          // إذا فشلت الدفعة كاملة: كل نص لوحده
          tr = [];
          for (const i of idx) {
            const one = await translateBatch(env, [texts[i]]);
            if (!one) throw new Error('translate_failed');
            tr.push(one[0]);
          }
        }
        idx.forEach((i, k) => { out[i] = tr[k]; });
      }
      return json({ ok: true, texts: out });
    } catch (e) {
      return json({ error: 'ai_failed', message: String(e && e.message || e) }, 502);
    }
  }

  if (path === '/settings') {
    if (method === 'GET') {
      const s = await getSettings(env, true);
      const out = {};
      for (const k of EDITABLE_SETTINGS) out[k] = s[k] ?? '';
      return json({ ok: true, settings: out });
    }
    if (method === 'PUT') {
      const b = await body(request);
      for (const k of EDITABLE_SETTINGS) {
        if (k in b) {
          let v = str(b[k], 500);
          if (k === 'whatsapp' || k === 'phone1' || k === 'phone2') v = normDigits(v).replace(/[^\d+ ]/g, '').trim();
          if (k === 'whatsapp') {
            v = v.replace(/\D/g, '');
            if (v.length === 8) v = '968' + v;
          }
          if (k === 'instagram') v = v.replace(/^https?:\/\/(www\.)?instagram\.com\//, '').replace(/[/?].*$/, '').replace(/^@/, '');
          // تقييم جوجل: رقم من 1 إلى 5 بخانة عشرية، والعدد رقم صحيح
          if (k === 'google_rating') { const r = Number(normDigits(v).replace(',', '.')); v = r >= 1 && r <= 5 ? r.toFixed(1) : ''; }
          if (k === 'google_reviews') { const n = parseInt(normDigits(v).replace(/\D/g, ''), 10); v = n > 0 ? String(n) : ''; }
          if (k === 'google_place_id') v = v.replace(/[^\w-]/g, '');
          await setSetting(env, k, v);
        }
      }
      return json({ ok: true });
    }
  }

  if (path === '/password' && method === 'POST') {
    const b = await body(request);
    if (!(await checkPassword(env, String(b.current || '')))) return json({ error: 'wrong_password' }, 401);
    const next = String(b.next || '');
    if (next.length < 8) return json({ error: 'weak_password' }, 400);
    await setPassword(env, next);
    return json({ ok: true }, 200, { 'set-cookie': await createSessionCookie(env, secure) });
  }

  // الحجوزات
  let m;
  const origin = (env.SITE_URL || url.origin).replace(/\/+$/, '');
  const payLink = (b, p) => `${origin}${b.lang === 'en' ? '/en' : ''}/pay/${p.token}`;
  if (path === '/bookings' && method === 'GET') {
    const status = url.searchParams.get('status');
    const q = `SELECT b.*,
        (SELECT COALESCE(SUM(amount), 0) FROM payments p WHERE p.booking_id = b.id AND p.status = 'paid') AS paid_amount,
        (SELECT COUNT(*) FROM payments p WHERE p.booking_id = b.id AND p.status = 'pending') AS pending_count
      FROM bookings b ${status ? 'WHERE b.status = ?' : "WHERE b.status != 'unpaid'"} ORDER BY b.id DESC LIMIT 300`;
    const { results } = await env.DB.prepare(q).bind(...(status ? [status] : [])).all();
    return json({ ok: true, items: results.map(({ review_token, ...r }) => withNames(r)) });
  }
  if ((m = path.match(/^\/bookings\/(\d+)$/))) {
    const id = Number(m[1]);
    if (method === 'GET') {
      const b = await getBooking(env, id);
      if (!b) return json({ error: 'not_found' }, 404);
      const { results } = await env.DB.prepare('SELECT * FROM payments WHERE booking_id = ? ORDER BY id DESC').bind(id).all();
      const { review_token, ...item } = b;
      return json({
        ok: true,
        item: withNames(item),
        summary: await bookingSummary(env, b),
        payments: results.map((p) => ({ ...p, receipt: receiptNo(p.id), link: payLink(b, p) })),
      });
    }
    if (method === 'PATCH') {
      const b = await body(request);
      const set = {};
      if ('status' in b) {
        if (!['new', 'contacted', 'confirmed', 'cancelled'].includes(b.status)) return json({ error: 'validation' }, 400);
        set.status = b.status;
      }
      if ('total_amount' in b) {
        const v = b.total_amount === '' || b.total_amount === null ? null : toNum(b.total_amount);
        if (v !== null && (v < 0 || v > 1e6)) return json({ error: 'validation' }, 400);
        set.total_amount = v === null ? null : money(v);
      }
      const cols = Object.keys(set);
      if (!cols.length) return json({ error: 'validation' }, 400);
      await env.DB.prepare(`UPDATE bookings SET ${cols.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`).bind(...cols.map((c) => set[c]), id).run();
      return json({ ok: true });
    }
    if (method === 'DELETE') {
      const paid = await env.DB.prepare("SELECT COUNT(*) AS n FROM payments WHERE booking_id = ? AND status = 'paid'").bind(id).first();
      if (paid && paid.n) return json({ error: 'has_payments' }, 409);
      await env.DB.batch([
        env.DB.prepare('DELETE FROM payments WHERE booking_id = ?').bind(id),
        env.DB.prepare('DELETE FROM bookings WHERE id = ?').bind(id),
      ]);
      return json({ ok: true });
    }
  }

  // الدفعات: رابط دفع بالبطاقة أو تسجيل دفعة مستلمة في المكتب
  if ((m = path.match(/^\/bookings\/(\d+)\/payments$/)) && method === 'POST') {
    const bk = await getBooking(env, Number(m[1]));
    if (!bk) return json({ error: 'not_found' }, 404);
    const b = await body(request);
    const amount = money(toNum(b.amount));
    const link = b.kind === 'link';
    if (!(amount > 0) || amount > 1e6 || (link && amount < 0.1)) return json({ error: 'validation', field: 'amount' }, 400);
    if (link && !thawani(env).enabled) return json({ error: 'payments_not_configured' }, 400);
    const methodKey = link ? 'card' : METHODS.includes(b.method) && b.method !== 'card' ? b.method : 'cash';
    const token = randomId(24);
    const res = await env.DB.prepare(
      `INSERT INTO payments (booking_id, amount, method, status, note, token, paid_at) VALUES (?, ?, ?, ?, ?, ?, ${link ? 'NULL' : 'CURRENT_TIMESTAMP'})`
    ).bind(bk.id, amount, methodKey, link ? 'pending' : 'paid', str(b.note, 200), token).run();
    const p = await env.DB.prepare('SELECT * FROM payments WHERE id = ?').bind(res.meta.last_row_id).first();
    return json({ ok: true, payment: { ...p, receipt: receiptNo(p.id), link: payLink(bk, p) } });
  }
  if ((m = path.match(/^\/payments\/(\d+)(?:\/(check))?$/))) {
    const id = Number(m[1]);
    const p = await env.DB.prepare('SELECT * FROM payments WHERE id = ?').bind(id).first();
    if (!p) return json({ error: 'not_found' }, 404);
    if (m[2] === 'check' && method === 'POST') {
      try {
        const r = await verifyPayment(env, ctx, p);
        return json({ ok: true, paid: r.paid, status: r.status || p.status });
      } catch {
        return json({ error: 'provider_unreachable' }, 502);
      }
    }
    if (!m[2] && method === 'PATCH') {
      const b = await body(request);
      if (b.status !== 'cancelled' || p.status !== 'pending') return json({ error: 'validation' }, 400);
      await env.DB.prepare("UPDATE payments SET status = 'cancelled' WHERE id = ? AND status = 'pending'").bind(id).run();
      return json({ ok: true });
    }
    if (!m[2] && method === 'DELETE') {
      // دفعة بالبطاقة مدفوعة تبقى في السجل دائماً
      if (p.method === 'card' && p.status === 'paid') return json({ error: 'locked' }, 409);
      await env.DB.prepare('DELETE FROM payments WHERE id = ?').bind(id).run();
      return json({ ok: true });
    }
  }

  // المحاسبة
  if ((path === '/accounting' || path === '/accounting.csv') && method === 'GET') {
    const qm = url.searchParams.get('month') || '';
    const now = new Date(Date.now() + 4 * 3600e3).toISOString().slice(0, 7);
    const month = qm === 'all' ? 'all' : /^\d{4}-(0[1-9]|1[0-2])$/.test(qm) ? qm : now;
    const inMonth = (col) => (month === 'all' ? '1 = 1' : `strftime('%Y-%m', ${col}, '+4 hours') = ?`);
    const mb = month === 'all' ? [] : [month];

    if (path === '/accounting.csv') {
      const { results } = await env.DB.prepare(
        `SELECT p.*, b.ref, b.name, b.phone, b.package_title FROM payments p JOIN bookings b ON b.id = p.booking_id
         WHERE p.status = 'paid' AND ${inMonth('p.paid_at')} ORDER BY p.paid_at ASC`
      ).bind(...mb).all();
      const ML = { card: 'بطاقة عبر ثواني', pos: 'بطاقة في المكتب', cash: 'نقداً', transfer: 'تحويل بنكي', installment: 'تقسيط', other: 'أخرى' };
      const cell = (v) => {
        let t = String(v ?? '');
        if (/^[=+\-@\t\r]/.test(t)) t = `'${t}`;
        return `"${t.replace(/"/g, '""')}"`;
      };
      const muscat = (v) => (v ? new Date(new Date(String(v).replace(' ', 'T') + 'Z').getTime() + 4 * 3600e3).toISOString().slice(0, 16).replace('T', ' ') : '');
      const head = ['رقم الإيصال', 'التاريخ (مسقط)', 'رقم الحجز', 'العميل', 'الهاتف', 'الوصف', 'طريقة الدفع', 'المبلغ (ر.ع)'];
      const rows = results.map((p) => [receiptNo(p.id), muscat(p.paid_at), p.ref, p.name, p.phone, p.note || p.package_title, ML[p.method] || p.method, Number(p.amount).toFixed(3)]);
      const total = results.reduce((a, p) => a + Number(p.amount), 0);
      rows.push(['', '', '', '', '', '', 'الإجمالي', total.toFixed(3)]);
      const csv = '﻿' + [head, ...rows].map((r) => r.map(cell).join(',')).join('\r\n');
      return new Response(csv, {
        headers: {
          'content-type': 'text/csv; charset=utf-8',
          'content-disposition': `attachment; filename="payments-${month}.csv"`,
          'cache-control': 'no-store',
        },
      });
    }

    const r = await env.DB.batch([
      env.DB.prepare(`SELECT COALESCE(SUM(amount), 0) AS sum, COUNT(*) AS n FROM payments WHERE status = 'paid' AND ${inMonth('paid_at')}`).bind(...mb),
      env.DB.prepare(`SELECT method, COALESCE(SUM(amount), 0) AS sum, COUNT(*) AS n FROM payments WHERE status = 'paid' AND ${inMonth('paid_at')} GROUP BY method ORDER BY sum DESC`).bind(...mb),
      env.DB.prepare(
        `SELECT p.id, p.booking_id, p.amount, p.method, p.note, p.paid_at, p.token, b.ref, b.name, b.lang FROM payments p JOIN bookings b ON b.id = p.booking_id
         WHERE p.status = 'paid' AND ${inMonth('p.paid_at')} ORDER BY p.paid_at DESC LIMIT 300`
      ).bind(...mb),
      env.DB.prepare(
        `SELECT * FROM (SELECT b.id, b.ref, b.name, b.package_title, b.total_amount,
           COALESCE((SELECT SUM(amount) FROM payments p WHERE p.booking_id = b.id AND p.status = 'paid'), 0) AS paid
         FROM bookings b WHERE b.status NOT IN ('cancelled', 'unpaid') AND b.total_amount IS NOT NULL) WHERE total_amount - paid > 0.0005
         ORDER BY total_amount - paid DESC LIMIT 200`
      ),
      env.DB.prepare("SELECT COALESCE(SUM(amount), 0) AS sum, COUNT(*) AS n FROM payments WHERE status = 'pending' AND booking_id NOT IN (SELECT id FROM bookings WHERE status = 'unpaid')"),
      env.DB.prepare(`SELECT COALESCE(SUM(total_amount), 0) AS sum, COUNT(*) AS n FROM bookings WHERE status NOT IN ('cancelled', 'unpaid') AND total_amount IS NOT NULL AND ${inMonth('created_at')}`).bind(...mb),
    ]);
    const one = (i) => r[i].results[0];

    // إحصائيات: آخر 12 شهراً حتى الشهر المختار (بتوقيت مسقط)
    const end = month === 'all' ? now : month;
    const [ey, em] = end.split('-').map(Number);
    const months = Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(ey, em - 12 + i, 1)).toISOString().slice(0, 7));
    const from = months[0];
    const st = await env.DB.batch([
      env.DB.prepare(`SELECT strftime('%Y-%m', paid_at, '+4 hours') AS m, COALESCE(SUM(amount), 0) AS sum, COUNT(*) AS n FROM payments
        WHERE status = 'paid' AND strftime('%Y-%m', paid_at, '+4 hours') BETWEEN ? AND ? GROUP BY m`).bind(from, end),
      env.DB.prepare(`SELECT strftime('%Y-%m', created_at, '+4 hours') AS m, COUNT(*) AS n,
          SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) AS confirmed,
          SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled,
          SUM(CASE WHEN payment = 'installments' THEN 1 ELSE 0 END) AS inst
        FROM bookings WHERE status != 'unpaid' AND strftime('%Y-%m', created_at, '+4 hours') BETWEEN ? AND ? GROUP BY m`).bind(from, end),
      env.DB.prepare(`SELECT dest AS name, COUNT(*) AS n FROM (
          SELECT COALESCE(NULLIF(TRIM(package_title), ''), NULLIF(TRIM(destination), '')) AS dest FROM bookings
          WHERE status NOT IN ('cancelled', 'unpaid') AND strftime('%Y-%m', created_at, '+4 hours') BETWEEN ? AND ?
        ) WHERE dest IS NOT NULL GROUP BY dest ORDER BY n DESC LIMIT 6`).bind(from, end),
      env.DB.prepare(`SELECT j.value AS service, COUNT(*) AS n FROM bookings b, json_each(b.services) j
        WHERE b.status NOT IN ('cancelled', 'unpaid') AND strftime('%Y-%m', b.created_at, '+4 hours') BETWEEN ? AND ?
        GROUP BY j.value ORDER BY n DESC`).bind(from, end),
      env.DB.prepare(`SELECT AVG(total_amount) AS avg, COUNT(*) AS n FROM bookings
        WHERE status NOT IN ('cancelled', 'unpaid') AND total_amount IS NOT NULL AND strftime('%Y-%m', created_at, '+4 hours') BETWEEN ? AND ?`).bind(from, end),
    ]);
    const byM = (rows) => Object.fromEntries(rows.map((x) => [x.m, x]));
    const pm = byM(st[0].results);
    const bm = byM(st[1].results);
    const tot = st[1].results.reduce((a, x) => ({ n: a.n + x.n, confirmed: a.confirmed + x.confirmed, cancelled: a.cancelled + x.cancelled, inst: a.inst + x.inst }), { n: 0, confirmed: 0, cancelled: 0, inst: 0 });
    const stats = {
      months: months.map((m) => ({ m, collected: money(pm[m]?.sum || 0), payments: pm[m]?.n || 0, bookings: bm[m]?.n || 0, confirmed: bm[m]?.confirmed || 0 })),
      totals: { ...tot, collected: money(st[0].results.reduce((a, x) => a + x.sum, 0)), avgValue: st[4].results[0].avg === null ? null : Math.round(st[4].results[0].avg), valued: st[4].results[0].n },
      topDestinations: st[2].results,
      services: st[3].results,
    };
    const outstanding = r[3].results.map((x) => ({ ...x, remaining: money(x.total_amount - x.paid) }));
    return json({
      ok: true,
      month,
      collected: { sum: money(one(0).sum), n: one(0).n },
      byMethod: r[1].results.map((x) => ({ ...x, sum: money(x.sum) })),
      payments: r[2].results.map((p) => ({ ...p, receipt: receiptNo(p.id), link: payLink(p, p) })),
      outstanding: { items: outstanding, sum: money(outstanding.reduce((a, x) => a + x.remaining, 0)) },
      pending: { sum: money(one(4).sum), n: one(4).n },
      sales: { sum: money(one(5).sum), n: one(5).n },
      stats,
    });
  }

  // إحصائيات زوار الموقع
  if (path === '/visits' && method === 'GET') return json({ ok: true, ...(await visitStats(env)) });

  // التقييمات
  if (path === '/reviews' && method === 'GET') {
    const { results } = await env.DB.prepare(
      "SELECT r.*, b.ref AS booking_ref, b.phone AS booking_phone FROM reviews r LEFT JOIN bookings b ON b.id = r.booking_id ORDER BY CASE r.status WHEN 'pending' THEN 0 ELSE 1 END, r.id DESC LIMIT 300"
    ).all();
    return json({ ok: true, items: results });
  }
  if ((m = path.match(/^\/reviews\/(\d+)$/))) {
    const id = Number(m[1]);
    if (method === 'PATCH') {
      const b = await body(request);
      const status = ['pending', 'approved', 'hidden'].includes(b.status) ? b.status : null;
      if (!status) return json({ error: 'validation' }, 400);
      await env.DB.prepare('UPDATE reviews SET status = ? WHERE id = ?').bind(status, id).run();
      return json({ ok: true });
    }
    if (method === 'DELETE') {
      await env.DB.prepare('DELETE FROM reviews WHERE id = ?').bind(id).run();
      return json({ ok: true });
    }
  }

  // إعادة الترتيب: قائمة المعرفات بالترتيب الجديد
  if ((m = path.match(/^\/(packages|flights|ads|visas)\/order$/)) && method === 'POST') {
    const b = await body(request);
    const ids = (Array.isArray(b.order) ? b.order : []).map(Number).filter(Boolean).slice(0, 500);
    if (ids.length) await env.DB.batch(ids.map((x, i) => env.DB.prepare(`UPDATE ${m[1]} SET sort = ? WHERE id = ?`).bind(i + 1, x)));
    return json({ ok: true });
  }

  // الباقات / الطيران / الإعلانات
  if ((m = path.match(/^\/(packages|flights|ads|visas)(?:\/(\d+))?(?:\/(toggle))?$/))) {
    const [, table, idStr, action] = m;
    const id = idStr ? Number(idStr) : null;

    if (!id && method === 'GET') {
      const { results } = await env.DB.prepare(`SELECT * FROM ${table} ORDER BY sort ASC, id DESC`).all();
      return json({ ok: true, items: results });
    }
    if (!id && method === 'POST') {
      const data = clean(table, await body(request));
      const relaxed = TABLES[table].optionalIf && TABLES[table].optionalIf(data);
      if (!relaxed) for (const r of TABLES[table].required) if (!data[r]) return json({ error: 'validation', field: r }, 400);
      const pe = payPricesError(data);
      if (pe) return json({ error: 'validation', field: pe }, 400);
      if (table === 'packages') data.slug = slugify(data.title_en || data.title_ar) || 'offer';
      const cols = Object.keys(data);
      const res = await env.DB.prepare(`INSERT INTO ${table} (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`)
        .bind(...cols.map((c) => data[c]))
        .run();
      return json({ ok: true, id: res.meta.last_row_id });
    }
    if (id && !action && method === 'GET') {
      const row = await env.DB.prepare(`SELECT * FROM ${table} WHERE id = ?`).bind(id).first();
      return row ? json({ ok: true, item: row }) : json({ error: 'not_found' }, 404);
    }
    if (id && !action && method === 'PUT') {
      const data = clean(table, await body(request));
      const relaxedPut = TABLES[table].optionalIf && TABLES[table].optionalIf(data);
      if (!relaxedPut) for (const r of TABLES[table].required) if (r in data && !data[r]) return json({ error: 'validation', field: r }, 400);
      const pe = payPricesError(data);
      if (pe) return json({ error: 'validation', field: pe }, 400);
      if (table === 'packages' && (data.title_ar || data.title_en)) {
        const cur = await env.DB.prepare('SELECT title_ar, title_en FROM packages WHERE id = ?').bind(id).first();
        data.slug = slugify(data.title_en || cur?.title_en || data.title_ar || cur?.title_ar);
        data.updated_at = new Date().toISOString().replace('T', ' ').slice(0, 19);
      }
      const cols = Object.keys(data);
      if (!cols.length) return json({ ok: true });
      await env.DB.prepare(`UPDATE ${table} SET ${cols.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`)
        .bind(...cols.map((c) => data[c]), id)
        .run();
      return json({ ok: true });
    }
    if (id && action === 'toggle' && method === 'POST') {
      const b = await body(request);
      const field = ['visible', 'featured', 'installments'].includes(b.field) && (table === 'packages' || b.field === 'visible') ? b.field : 'visible';
      await env.DB.prepare(`UPDATE ${table} SET ${field} = CASE ${field} WHEN 1 THEN 0 ELSE 1 END WHERE id = ?`).bind(id).run();
      const row = await env.DB.prepare(`SELECT ${field} AS v FROM ${table} WHERE id = ?`).bind(id).first();
      return json({ ok: true, value: row?.v });
    }
    if (id && method === 'DELETE') {
      if (table === 'packages') {
        const row = await env.DB.prepare('SELECT images, image_en FROM packages WHERE id = ?').bind(id).first();
        ctx.waitUntil(deleteImages(env, [...parseImages(row?.images), row?.image_en].filter(Boolean)));
      }
      if (table === 'ads' || table === 'flights' || table === 'visas') {
        const row = await env.DB.prepare(`SELECT image, image_en FROM ${table} WHERE id = ?`).bind(id).first();
        const ids = [row?.image, row?.image_en].filter(Boolean);
        if (ids.length) ctx.waitUntil(deleteImages(env, ids));
      }
      await env.DB.prepare(`DELETE FROM ${table} WHERE id = ?`).bind(id).run();
      return json({ ok: true });
    }
  }

  return json({ error: 'not_found' }, 404);
}

async function deleteImages(env, ids) {
  for (const id of ids) {
    if (!/^[a-z0-9]{6,20}$/.test(id)) continue;
    await env.IMAGES.delete(`img:${id}`);
    await env.IMAGES.delete(`img:${id}:t`);
  }
}

// ===== الترجمة التلقائية =====
const TRANSLATE_MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
const TRANSLATE_PROMPT = `You translate content for the website of Demo Travel Agency, a travel agency in Sohar, Oman, from Arabic into English.
Rules:
- The user message is JSON with an "items" array. Translate every item and return them in "translations": same order, same count.
- Keep line breaks: an item with N lines becomes exactly N lines, translated line by line in the same order. Empty lines stay empty.
- Place names (countries, cities, regions, landmarks, airports, hotels, airlines) use their standard English names, for example: تبليسي = Tbilisi, باتومي = Batumi, كازبيجي = Kazbegi, جورجيا = Georgia, أذربيجان = Azerbaijan, باكو = Baku, إسطنبول = Istanbul, طرابزون = Trabzon, بورصة = Bursa, كوالالمبور = Kuala Lumpur, لنكاوي = Langkawi, بالي = Bali, مكة المكرمة = Makkah, المدينة المنورة = Madinah, صلالة = Salalah, صحار = Sohar, مسقط = Muscat. Never replace a place with a different place. If you do not know a name, transliterate the Arabic.
- Keep all numbers, prices, dates and times exactly. "ر.ع" or "ريال عماني" = "OMR".
- Useful terms: مرشد عربي = Arabic-speaking guide, للشخص = per person, غرفة مزدوجة = double room, شامل = including, تذاكر الطيران = flight tickets, التنقلات = transfers, الإفطار = breakfast, عمرة = Umrah, التأشيرة = visa, يوم حر = free day.
- Write natural, polished English for travellers. Use sentence case: capitalize only the first word of each line and proper names (places, airlines, hotels, Umrah, Ramadan). Never capitalize small words such as and, in, of, with, to, the. Short items stay short.
- Output only the translations: no notes, no quotes, no extra text.`;

async function translateBatch(env, items) {
  const r = await env.AI.run(TRANSLATE_MODEL, {
    messages: [
      { role: 'system', content: TRANSLATE_PROMPT },
      { role: 'user', content: JSON.stringify({ items }) },
    ],
    response_format: {
      type: 'json_schema',
      json_schema: {
        type: 'object',
        properties: { translations: { type: 'array', items: { type: 'string' } } },
        required: ['translations'],
      },
    },
    max_tokens: 4096,
    temperature: 0.1,
  });
  let res = r && (r.response !== undefined ? r.response : r);
  if (typeof res === 'string') {
    const m = res.replace(/^```(?:json)?\s*|\s*```$/g, '').trim();
    try { res = JSON.parse(m); } catch { return null; }
  }
  const arr = res && Array.isArray(res.translations) ? res.translations : (Array.isArray(res) ? res : null);
  if (!arr || arr.length !== items.length) return null;
  const clean = arr.map((t, i) => {
    let text = String(t ?? '').replace(/\r/g, '').trim();
    // نص من سطر واحد يرجع سطراً واحداً، والقوائم تحتفظ بأسطرها
    text = items[i].split(/\r?\n/).length === 1 ? text.replace(/\s*\n+\s*/g, ' ') : text.replace(/\n{3,}/g, '\n\n');
    // كل سطر يبدأ بحرف كبير
    return text.split('\n').map((l) => l.replace(/^(\s*[-•*]?\s*)([a-z])/, (m, pre, c) => pre + c.toUpperCase())).join('\n');
  });
  return clean.every(Boolean) ? clean : null;
}
