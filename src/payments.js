// الدفع بالبطاقة عبر ثواني (Thawani) + حسابات الحجز
// بيانات البطاقة تُدخل في صفحة ثواني الآمنة فقط، والموقع لا يستقبلها ولا يخزنها.

import { randomId, clampText } from './util.js';
import { getSettings } from './db.js';
import { sendPaymentEmail } from './email.js';

const UAT = 'https://uatcheckout.thawani.om';
const LIVE = 'https://checkout.thawani.om';

export const METHODS = ['card', 'pos', 'cash', 'transfer', 'installment', 'other'];

export function thawani(env) {
  const live = env.THAWANI_MODE === 'live';
  const base = String(env.THAWANI_BASE || (live ? LIVE : UAT)).replace(/\/+$/, '');
  const secret = env.THAWANI_SECRET_KEY || '';
  const publishable = env.THAWANI_PUBLISHABLE_KEY || '';
  return { enabled: Boolean(secret && publishable), live, base, secret, publishable };
}

// الريال العماني = 1000 بيسة، وثواني يتعامل بالبيسة
export const baisa = (amount) => Math.round(Number(amount) * 1000);
export const money = (v) => Math.round(Number(v || 0) * 1000) / 1000;
export const receiptNo = (id) => `R-${String(id).padStart(5, '0')}`;

export async function getPaymentByToken(env, token) {
  if (!/^[a-z0-9]{16,40}$/.test(token || '')) return null;
  return env.DB.prepare('SELECT * FROM payments WHERE token = ?').bind(token).first();
}

export async function getBooking(env, id) {
  return env.DB.prepare('SELECT * FROM bookings WHERE id = ?').bind(id).first();
}

// المبلغ الكلي والمدفوع والباقي لحجز واحد
export async function bookingSummary(env, booking) {
  const r = await env.DB.prepare(
    "SELECT COALESCE(SUM(CASE WHEN status = 'paid' THEN amount END), 0) AS paid, COALESCE(SUM(CASE WHEN status = 'pending' THEN amount END), 0) AS pending FROM payments WHERE booking_id = ?"
  ).bind(booking.id).first();
  const total = booking.total_amount === null || booking.total_amount === undefined ? null : money(booking.total_amount);
  const paid = money(r?.paid);
  return { total, paid, pending: money(r?.pending), remaining: total === null ? null : money(Math.max(total - paid, 0)) };
}

// إنشاء جلسة دفع في ثواني وإرجاع رابط صفحة الدفع
export async function createCheckout(env, { payment, booking, origin, lang }) {
  const th = thawani(env);
  if (!th.enabled) throw new Error('payments_not_configured');
  const back = `${origin}${lang === 'en' ? '/en' : ''}/pay/${payment.token}`;
  const label = payment.note || booking.package_title || (lang === 'en' ? 'Travel booking' : 'حجز سفر');
  const res = await fetch(`${th.base}/api/v1/checkout/session`, {
    method: 'POST',
    headers: { 'thawani-api-key': th.secret, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      client_reference_id: `P${payment.id}-${randomId(6)}`,
      mode: 'payment',
      products: [{ name: clampText(`${booking.ref} ${label}`, 40), quantity: 1, unit_amount: baisa(payment.amount) }],
      success_url: `${back}/done`,
      cancel_url: `${back}/cancel`,
      metadata: { payment_id: String(payment.id), booking_ref: String(booking.ref) },
    }),
  });
  const data = await res.json().catch(() => ({}));
  const sid = data && data.data && data.data.session_id;
  if (!res.ok || !sid) throw new Error(`thawani_create_failed ${res.status} ${data.description || ''}`);
  await env.DB.prepare('UPDATE payments SET provider_session = ? WHERE id = ?').bind(sid, payment.id).run();
  return `${th.base}/pay/${encodeURIComponent(sid)}?key=${encodeURIComponent(th.publishable)}`;
}

export async function fetchSession(env, sessionId) {
  const th = thawani(env);
  const res = await fetch(`${th.base}/api/v1/checkout/session/${encodeURIComponent(sessionId)}`, {
    headers: { 'thawani-api-key': th.secret, accept: 'application/json' },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.data) throw new Error(`thawani_fetch_failed ${res.status}`);
  return data.data;
}

// يسجل الدفعة كمدفوعة فقط إذا أكدت ثواني الدفع بنفس المبلغ ولنفس الدفعة
export async function recordIfPaid(env, ctx, payment, session) {
  if (!session || session.payment_status !== 'paid') return false;
  const refOk = !session.client_reference_id || String(session.client_reference_id).startsWith(`P${payment.id}-`);
  const amountOk = session.total_amount === undefined || Number(session.total_amount) === baisa(payment.amount);
  if (!refOk || !amountOk) {
    console.error('thawani mismatch', payment.id, session.client_reference_id, session.total_amount);
    return false;
  }
  const r = await env.DB.prepare(
    "UPDATE payments SET status = 'paid', paid_at = CURRENT_TIMESTAMP, provider_session = ? WHERE id = ? AND status != 'paid'"
  ).bind(String(session.session_id || payment.provider_session || ''), payment.id).run();
  // حجز الدفع الفوري يتأكد تلقائياً أول ما تأكد ثواني الدفع
  if (r.meta.changes) await env.DB.prepare("UPDATE bookings SET status = 'confirmed' WHERE id = ? AND status = 'unpaid'").bind(payment.booking_id).run();
  if (r.meta.changes) ctx.waitUntil(notifyPaid(env, payment.id));
  return true;
}

// التحقق من حالة دفعة بالبطاقة من خادم ثواني (لا نعتمد على ما يرسله المتصفح)
export async function verifyPayment(env, ctx, payment) {
  if (payment.status === 'paid') return { paid: true };
  if (!payment.provider_session || !thawani(env).enabled) return { paid: false };
  const s = await fetchSession(env, payment.provider_session);
  return { paid: await recordIfPaid(env, ctx, payment, s), status: s.payment_status };
}

async function notifyPaid(env, paymentId) {
  try {
    const p = await env.DB.prepare('SELECT * FROM payments WHERE id = ?').bind(paymentId).first();
    const b = p && (await getBooking(env, p.booking_id));
    if (!b) return;
    const settings = await getSettings(env, true);
    await sendPaymentEmail(env, { payment: p, booking: b, summary: await bookingSummary(env, b) }, settings);
  } catch (e) {
    console.error('payment email failed', e);
  }
}

// إشعار من ثواني (اختياري): نأخذ رقم الجلسة ونتحقق منها مباشرة من ثواني
export async function handleWebhook(request, env, ctx) {
  let b = {};
  try { b = await request.json(); } catch { return new Response('bad request', { status: 400 }); }
  const d = b.data || b;
  const sid = d.session_id || (d.checkout && d.checkout.session_id) || '';
  const ref = String(d.client_reference_id || '');
  if (!sid || !thawani(env).enabled) return new Response('ok');
  let payment = await env.DB.prepare('SELECT * FROM payments WHERE provider_session = ?').bind(sid).first();
  const m = ref.match(/^P(\d+)-/);
  if (!payment && m) payment = await env.DB.prepare('SELECT * FROM payments WHERE id = ?').bind(Number(m[1])).first();
  if (!payment || payment.status === 'paid') return new Response('ok');
  try {
    const s = await fetchSession(env, sid);
    await recordIfPaid(env, ctx, payment, s);
  } catch (e) {
    console.error('webhook verify failed', e);
    return new Response('retry', { status: 502 });
  }
  return new Response('ok');
}
