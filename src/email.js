// إرسال إشعار الحجز إلى إيميل المكتب عبر Resend (مجاني حتى 100 رسالة يومياً)

import { esc } from './util.js';
import { SERVICES } from './i18n.js';
import { countryName, uaeTypeName, uaeCategoryName, visaPurposeName } from './countries.js';
import { tripLabel, stayLabel, flightLabel } from './trip.js';

export async function sendBookingEmail(env, booking, settings) {
  const to = (settings.notify_email || settings.email || '').split(/[,;\s]+/).filter(Boolean);
  if (!env.RESEND_API_KEY || !to.length) return { ok: false, reason: 'not-configured' };

  const services = (() => {
    try { return JSON.parse(booking.services || '[]'); } catch { return []; }
  })()
    .map((k) => (SERVICES.find((s) => s.key === k) || { ar: [k] }).ar[0])
    .join('، ');

  const rows = [
    ['رقم الطلب', booking.ref],
    ['الاسم', booking.name],
    ['الهاتف', booking.phone],
    ['الجنسية', countryName(booking.nationality)],
    ['البريد', booking.email],
    ['الخدمة', services],
    ['الإقامة', stayLabel(booking)],
    ['الطيران', flightLabel(booking)],
    ['التأشيرة', [visaPurposeName(booking.visa_purpose), countryName(booking.visa_country), uaeTypeName(booking.visa_type), uaeCategoryName(booking.visa_category)].filter(Boolean).join(' ← ')],
    ['الباقة', booking.package_title],
    ['باقة حسب الطلب', tripLabel(booking)],
    ['الوجهة', booking.destination],
    ['تاريخ السفر', booking.depart_date],
    ['تاريخ العودة', booking.return_date],
    ['المسافرون', `${booking.adults} بالغ${booking.children ? ` + ${booking.children} طفل` : ''}${booking.infants ? ` + ${booking.infants} رضيع` : ''}`],
    ['الدفع', booking.payment === 'installments' ? 'بالتقسيط' : 'دفعة كاملة'],
    ['ملاحظات', booking.notes],
    ['لغة الموقع', booking.lang === 'en' ? 'English' : 'العربية'],
  ].filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== '');

  const phoneDigits = String(booking.phone).replace(/\D/g, '');
  const wa = phoneDigits.length === 8 ? `968${phoneDigits}` : phoneDigits;
  const site = env.SITE_URL || '';

  const body = `<!doctype html><html lang="ar" dir="rtl"><body style="margin:0;background:#EEF5F5;font-family:Tahoma,Arial,sans-serif;color:#0E3236">
  <div style="max-width:560px;margin:0 auto;padding:24px">
    <div style="background:#fff;border-radius:14px;overflow:hidden;border:1px solid #d7e7e8">
      <div style="background:#0E3236;color:#fff;padding:18px 22px">
        <div style="font-size:13px;opacity:.8">مكتب المثال للسفر والسياحة</div>
        <div style="font-size:20px;font-weight:bold;margin-top:4px">طلب حجز جديد ${esc(booking.ref)}</div>
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:15px">
        ${rows.map(([k, v]) => `<tr><td style="padding:10px 22px;color:#5b7173;width:110px;border-bottom:1px solid #eef3f3;vertical-align:top">${esc(k)}</td><td style="padding:10px 22px;border-bottom:1px solid #eef3f3;white-space:pre-wrap">${esc(v)}</td></tr>`).join('')}
      </table>
      <div style="padding:18px 22px">
        <a href="https://wa.me/${esc(wa)}" style="display:inline-block;background:#1f9d55;color:#fff;text-decoration:none;padding:10px 16px;border-radius:999px;font-weight:bold">مراسلة العميل على واتساب</a>
        ${site ? `<a href="${esc(site)}/admin/#/bookings" style="display:inline-block;margin-inline-start:8px;color:#2C7A80;padding:10px 4px">فتح لوحة التحكم</a>` : ''}
      </div>
    </div>
  </div></body></html>`;

  return send(env, { to, subject: `طلب حجز جديد ${booking.ref} — ${booking.name}`, html: body, replyTo: booking.email });
}

async function send(env, { to, subject, html, replyTo }) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      from: env.MAIL_FROM || 'Demo Travel Agency <onboarding@resend.dev>',
      to,
      subject,
      html,
      reply_to: replyTo || undefined,
    }),
  });
  let error = null;
  if (!res.ok) {
    try { const j = await res.json(); error = String(j.message || j.name || res.status); } catch { error = String(res.status); }
  }
  return { ok: res.ok, status: res.status, error };
}

// إيميل تجريبي من الإعدادات للتأكد أن الربط شغال
export async function sendTestEmail(env, settings) {
  const to = (settings.notify_email || settings.email || '').split(/[,;\s]+/).filter(Boolean);
  if (!env.RESEND_API_KEY) return { ok: false, reason: 'no-key' };
  if (!to.length) return { ok: false, reason: 'no-email' };
  const html = `<!doctype html><html lang="ar" dir="rtl"><body style="font-family:Tahoma,Arial,sans-serif;color:#0E3236;padding:24px">
    <h2 style="margin:0 0 8px">الإيميل شغال ✅</h2>
    <p>هذي رسالة تجريبية من لوحة تحكم موقع مكتب المثال. الحجوزات الجديدة بتوصلكم على هذا الإيميل.</p>
  </body></html>`;
  const r = await send(env, { to, subject: 'رسالة تجريبية من موقع مكتب المثال', html });
  return { ...r, to };
}

const omr = (v) => `${Number(Number(v || 0).toFixed(3))} ر.ع`;

// إشعار المكتب بوصول دفعة بالبطاقة
export async function sendPaymentEmail(env, { payment, booking, summary }, settings) {
  const to = (settings.notify_email || settings.email || '').split(/[,;\s]+/).filter(Boolean);
  if (!env.RESEND_API_KEY || !to.length) return { ok: false, reason: 'not-configured' };
  const rows = [
    ['رقم الإيصال', `R-${String(payment.id).padStart(5, '0')}`],
    ['رقم الحجز', booking.ref],
    ['العميل', booking.name],
    ['الهاتف', booking.phone],
    ['الوصف', payment.note || booking.package_title],
    ...(booking.instant ? [
      ['المسافرون', `${booking.adults} بالغ${booking.children ? ` + ${booking.children} طفل` : ''}${booking.infants ? ` + ${booking.infants} رضيع` : ''}`],
      ['الحالة', 'دفع فوري من الموقع، والحجز تأكد تلقائياً'],
    ] : []),
    ['المبلغ', omr(payment.amount)],
    ['إجمالي الحجز', summary.total === null ? '' : omr(summary.total)],
    ['إجمالي المدفوع', omr(summary.paid)],
    ['الباقي', summary.remaining === null ? '' : omr(summary.remaining)],
  ].filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== '');
  const site = env.SITE_URL || '';
  const html = `<!doctype html><html lang="ar" dir="rtl"><body style="margin:0;background:#EEF5F5;font-family:Tahoma,Arial,sans-serif;color:#0E3236">
  <div style="max-width:560px;margin:0 auto;padding:24px">
    <div style="background:#fff;border-radius:14px;overflow:hidden;border:1px solid #d7e7e8">
      <div style="background:#167f46;color:#fff;padding:18px 22px">
        <div style="font-size:13px;opacity:.85">مكتب المثال للسفر والسياحة</div>
        <div style="font-size:20px;font-weight:bold;margin-top:4px">${booking.instant ? 'حجز جديد مدفوع' : 'وصلت دفعة بالبطاقة'} ${esc(omr(payment.amount))}</div>
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:15px">
        ${rows.map(([k, v]) => `<tr><td style="padding:10px 22px;color:#5b7173;width:120px;border-bottom:1px solid #eef3f3">${esc(k)}</td><td style="padding:10px 22px;border-bottom:1px solid #eef3f3">${esc(v)}</td></tr>`).join('')}
      </table>
      ${site ? `<div style="padding:18px 22px"><a href="${esc(site)}/admin/#/booking/${booking.id}" style="color:#2C7A80">فتح الحجز في لوحة التحكم</a></div>` : ''}
    </div>
  </div></body></html>`;
  return send(env, { to, subject: `${booking.instant ? 'حجز جديد مدفوع' : 'دفعة بالبطاقة'} ${omr(payment.amount)} — ${booking.ref}${booking.instant ? ` — ${booking.name}` : ''}`, html });
}
