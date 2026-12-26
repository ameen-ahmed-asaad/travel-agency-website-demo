// الدفع الفوري للباقات والتأشيرات
// المكتب يكتب السعر مرة وحدة (بالغ / طفل / رضيع) من لوحة التحكم.
// العميل يختار العدد ويكتب اسمه ورقمه، والسعر الكلي يتحسب هنا في السيرفر من قاعدة البيانات (مو من المتصفح)،
// وبعدها ينتقل مباشرة لصفحة ثواني. التأكيد والإيصال والإيميل والمحاسبة كلها تلقائية بعد ما تأكد ثواني الدفع.

import { str, toInt, randomId, normDigits } from './util.js';
import { getPackage } from './db.js';
import { thawani, money, createCheckout } from './payments.js';

export const LIMITS = { adults: [1, 20], children: [0, 20], infants: [0, 10] };
const MAX_TOTAL = 50000; // ر.ع، حد أعلى للحماية من الأخطاء

const isPrice = (v) => v !== null && v !== undefined && v !== '' && Number.isFinite(Number(v)) && Number(v) >= 0;

// الباقة أو التأشيرة قابلة للدفع الفوري إذا الأسعار الثلاثة مكتوبة (والبالغ أكبر من صفر)
export function payPrices(row) {
  if (!row || !isPrice(row.pay_adult) || Number(row.pay_adult) <= 0 || !isPrice(row.pay_child) || !isPrice(row.pay_infant)) return null;
  return { adult: money(row.pay_adult), child: money(row.pay_child), infant: money(row.pay_infant) };
}

export function canPayNow(env, row) {
  return Boolean(thawani(env).enabled && row && row.visible && payPrices(row));
}

export async function getPayItem(env, kind, id) {
  if (kind === 'package') return getPackage(env, id);
  if (kind === 'visa') return env.DB.prepare('SELECT * FROM visas WHERE id = ?').bind(id).first();
  return null;
}

const clampInt = (v, [lo, hi]) => Math.min(Math.max(toInt(v, lo), lo), hi);

export function counts(b) {
  return { adults: clampInt(b.adults, LIMITS.adults), children: clampInt(b.children, LIMITS.children), infants: clampInt(b.infants, LIMITS.infants) };
}

// السعر الكلي: يتحسب دائماً من أسعار قاعدة البيانات
export function totalFor(prices, c) {
  return money(prices.adult * c.adults + prices.child * c.children + prices.infant * c.infants);
}

export function itemTitle(kind, row, lang) {
  if (kind === 'visa') {
    const country = (lang === 'en' && row.country_en) || row.country_ar || '';
    return lang === 'en' ? `Visa${country ? `: ${country}` : ''}` : `تأشيرة${country ? ` ${country}` : ''}`;
  }
  return (lang === 'en' && row.title_en) || row.title_ar || (lang === 'en' ? 'Travel package' : 'باقة سياحية');
}

const travellersText = (c, lang) => (lang === 'en'
  ? [`${c.adults} adult${c.adults > 1 ? 's' : ''}`, c.children ? `${c.children} child${c.children > 1 ? 'ren' : ''}` : '', c.infants ? `${c.infants} infant${c.infants > 1 ? 's' : ''}` : '']
  : [`${c.adults} بالغ`, c.children ? `${c.children} طفل` : '', c.infants ? `${c.infants} رضيع` : '']).filter(Boolean).join(lang === 'en' ? ', ' : '، ');

// إنشاء الحجز والدفعة وجلسة ثواني. يرجع { url } لصفحة ثواني، أو { errors } أو { error }
export async function startInstantCheckout(env, { kind, id, input, origin, lang }) {
  const row = await getPayItem(env, kind, id);
  if (!canPayNow(env, row)) return { error: 'unavailable' };
  const prices = payPrices(row);

  // حماية بسيطة من الرسائل الآلية
  if (str(input.company)) return { error: 'bot' };
  const t0 = Number(input.t0 || 0);
  if (t0 && Date.now() - t0 < 1500) return { error: 'too_fast' };

  const name = str(input.name, 120);
  const phone = normDigits(str(input.phone, 40));
  const digits = phone.replace(/\D/g, '');
  const c = counts(input);
  const errors = {};
  if (name.length < 2) errors.name = true;
  if (digits.length < 8 || digits.length > 15) errors.phone = true;
  if (c.infants > c.adults) errors.infants = true; // رضيع واحد لكل بالغ
  const total = totalFor(prices, c);
  if (!(total > 0) || total > MAX_TOTAL) errors.total = true;
  if (Object.keys(errors).length) return { errors, counts: c };

  // حد للطلبات غير المدفوعة: نفس الرقم 5 مرات في الساعة، و40 للموقع كله في 10 دقائق
  const lim = await env.DB.batch([
    env.DB.prepare("SELECT COUNT(*) AS n FROM bookings WHERE status = 'unpaid' AND phone = ? AND created_at > datetime('now', '-1 hour')").bind(phone),
    env.DB.prepare("SELECT COUNT(*) AS n FROM bookings WHERE status = 'unpaid' AND created_at > datetime('now', '-10 minutes')"),
  ]);
  if (lim[0].results[0].n >= 5 || lim[1].results[0].n >= 40) return { error: 'busy' };

  const titleAr = itemTitle(kind, row, 'ar');
  const titleL = itemTitle(kind, row, lang);
  const now = new Date();
  const ref = `DTA-${String(now.getUTCFullYear()).slice(2)}${String(now.getUTCMonth() + 1).padStart(2, '0')}-${randomId(4).toUpperCase()}`;
  const booking = {
    ref, name, phone,
    services: JSON.stringify([kind === 'visa' ? 'visa' : 'package']),
    package_id: kind === 'package' ? row.id : null,
    package_title: titleAr,
    destination: kind === 'visa' ? row.country_ar || '' : row.destination_ar || '',
    adults: c.adults, children: c.children, infants: c.infants,
    payment: 'full',
    total_amount: total,
    status: 'unpaid',
    instant: 1,
    lang: lang === 'en' ? 'en' : 'ar',
    review_token: randomId(24),
  };
  const cols = Object.keys(booking);
  const ins = await env.DB.prepare(`INSERT INTO bookings (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`).bind(...cols.map((k) => booking[k])).run();
  booking.id = ins.meta.last_row_id;

  const token = randomId(24);
  const note = `${titleL} (${travellersText(c, lang)})`.slice(0, 200);
  const pr = await env.DB.prepare("INSERT INTO payments (booking_id, amount, method, status, note, token) VALUES (?, ?, 'card', 'pending', ?, ?)")
    .bind(booking.id, total, note, token).run();
  const payment = { id: pr.meta.last_row_id, amount: total, note, token };

  try {
    const url = await createCheckout(env, { payment, booking, origin, lang });
    return { url, token };
  } catch (e) {
    console.error('instant checkout failed', e);
    return { error: 'thawani', token };
  }
}
