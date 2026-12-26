// أدوات مساعدة عامة

export const esc = (v) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

// تحويل نص متعدد الأسطر إلى قائمة بنود
export const lines = (v) =>
  String(v ?? '')
    .split(/\r?\n/)
    .map((s) => s.replace(/^[\s\-•*·–]+/, '').trim())
    .filter(Boolean);

export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  });

export const html = (body, status = 200, headers = {}) =>
  new Response(body, {
    status,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'public, max-age=0, must-revalidate',
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'strict-origin-when-cross-origin',
      ...headers,
    },
  });

export const redirect = (to, status = 302) => new Response(null, { status, headers: { location: to } });

export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[ً-ٰٟـ]/g, '') // التشكيل والتطويل
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

export const pkgPath = (p) => `/packages/${p.id}-${p.slug || 'package'}`;

export function randomId(len = 12) {
  const alphabet = 'abcdefghijkmnpqrstuvwxyz23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  let out = '';
  for (const b of bytes) out += alphabet[b % alphabet.length];
  return out;
}

export function fmtPrice(n, lang) {
  if (n === null || n === undefined || n === '' || isNaN(Number(n))) return '';
  const v = Number(n);
  const s = Number.isInteger(v) ? String(v) : v.toFixed(3).replace(/0+$/, '').replace(/\.$/, '');
  return lang === 'en' ? `OMR ${s}` : `${s} ر.ع`;
}

export function parseImages(v) {
  try {
    const a = JSON.parse(v || '[]');
    return Array.isArray(a) ? a.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

// رابط صورة مرفوعة (id) أو رابط خارجي كامل
export function imgUrl(id, thumb = false) {
  if (!id) return '';
  if (/^https?:\/\//.test(id) || id.startsWith('/')) return id;
  return `/i/${id}${thumb ? '-t' : ''}.webp`;
}

export function clampText(s, n) {
  s = String(s || '').replace(/\s+/g, ' ').trim();
  return s.length > n ? s.slice(0, n - 1).trim() + '…' : s;
}

export function waLink(number, text) {
  const n = String(number || '').replace(/\D/g, '');
  return `https://wa.me/${n}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}

export function telLink(local) {
  const d = String(local || '').replace(/\D/g, '');
  if (!d) return '';
  return d.length === 8 ? `tel:+968${d}` : `tel:+${d}`;
}

// تحويل الأرقام العربية (٠١٢) والفارسية إلى أرقام لاتينية
export const normDigits = (v) =>
  String(v ?? '')
    .replace(/[\u0660-\u0669]/g, (c) => c.charCodeAt(0) - 0x0660)
    .replace(/[\u06F0-\u06F9]/g, (c) => c.charCodeAt(0) - 0x06f0)
    .replace(/٫/g, '.');

export const toInt = (v, d = 0) => {
  const n = parseInt(normDigits(v), 10);
  return Number.isFinite(n) ? n : d;
};
export const toNum = (v) => {
  if (v === '' || v === null || v === undefined) return null;
  const n = Number(normDigits(v).replace(/[^\d.]/g, ''));
  return Number.isFinite(n) ? n : null;
};
export const str = (v, max = 5000) => String(v ?? '').trim().slice(0, max);
export const bool = (v) => (v === true || v === 1 || v === '1' || v === 'on' || v === 'true' ? 1 : 0);

// تاريخ مقروء: 28 فبراير 2027 / 28 Feb 2027
export function fmtDate(v, lang) {
  const d = new Date(String(v || '').slice(0, 10) + 'T00:00:00Z');
  if (isNaN(d)) return String(v || '');
  try {
    return new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'ar-OM-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(d);
  } catch {
    return String(v).slice(0, 10);
  }
}

// روابط آمنة فقط: http/https أو مسار داخلي
export const safeHref = (v) => {
  const s = String(v || '').trim();
  return /^(https?:\/\/|\/(?!\/))/i.test(s) ? s : '';
};

// الرابط الخاص للتجربة (رابط معاينة على workers.dev غير الرابط الأساسي في SITE_URL):
// حجوزات التجربة عليه ما ترسل إيميل للمكتب
export function isPrivateHost(env, url) {
  const host = url.hostname;
  if (!host.endsWith('.workers.dev')) return false;
  try { return new URL(env.SITE_URL || '').hostname !== host; } catch { return true; }
}
