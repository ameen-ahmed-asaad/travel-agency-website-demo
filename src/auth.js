// تسجيل دخول لوحة التحكم: كلمة مرور واحدة + جلسة موقّعة في كوكي

import { getSetting, setSetting } from './db.js';

const COOKIE = 'jat_admin';
const SESSION_DAYS = 30;
const enc = new TextEncoder();

const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

async function hmac(secret, data) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, enc.encode(data)));
}

function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

export async function hashPassword(password, saltHex) {
  const salt = saltHex || hex(crypto.getRandomValues(new Uint8Array(16)));
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 20000 },
    key,
    256
  );
  return `${salt}:${hex(bits)}`;
}

export async function checkPassword(env, password) {
  const stored = await getSetting(env, 'admin_password_hash');
  if (stored) {
    const [salt] = stored.split(':');
    return safeEqual(await hashPassword(password, salt), stored);
  }
  // قبل تغيير كلمة المرور لأول مرة: تُقرأ من السر ADMIN_PASSWORD
  if (env.ADMIN_PASSWORD) return safeEqual(password, env.ADMIN_PASSWORD);
  return false;
}

export async function setPassword(env, password) {
  await setSetting(env, 'admin_password_hash', await hashPassword(password));
  // تغيير المفتاح يُخرج كل الأجهزة الأخرى
  const fresh = hex(crypto.getRandomValues(new Uint8Array(32)));
  await setSetting(env, 'session_secret', fresh);
}

export async function secret(env) {
  return (await getSetting(env, 'session_secret')) || env.ADMIN_PASSWORD || 'change-me';
}

export async function createSessionCookie(env, secure) {
  const exp = Date.now() + SESSION_DAYS * 864e5;
  const sig = await hmac(await secret(env), `admin.${exp}`);
  return `${COOKIE}=${exp}.${sig}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${SESSION_DAYS * 86400}${secure ? '; Secure' : ''}`;
}

export const clearSessionCookie = (secure) =>
  `${COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${secure ? '; Secure' : ''}`;

export async function isAdmin(request, env) {
  const cookie = request.headers.get('cookie') || '';
  const m = cookie.match(new RegExp(`${COOKIE}=(\\d+)\\.([a-f0-9]{64})`));
  if (!m) return false;
  const exp = Number(m[1]);
  if (!exp || exp < Date.now()) return false;
  const sig = await hmac(await secret(env), `admin.${exp}`);
  return safeEqual(sig, m[2]);
}

// حماية من التخمين: 6 محاولات خاطئة كل 15 دقيقة لكل عنوان
export async function tooManyAttempts(env, ip) {
  const since = Date.now() - 15 * 60e3;
  await env.DB.prepare('DELETE FROM login_attempts WHERE at < ?').bind(Date.now() - 864e5).run();
  const r = await env.DB.prepare('SELECT COUNT(*) AS n FROM login_attempts WHERE ip = ? AND at > ?').bind(ip, since).first();
  return (r?.n || 0) >= 6;
}

export async function recordFailure(env, ip) {
  await env.DB.prepare('INSERT INTO login_attempts (ip, at) VALUES (?, ?)').bind(ip, Date.now()).run();
}

export async function clearFailures(env, ip) {
  await env.DB.prepare('DELETE FROM login_attempts WHERE ip = ?').bind(ip).run();
}

export { b64 };
