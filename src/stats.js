// إحصائيات الزوار: بدون كوكيز وبدون حفظ عنوان IP.
// الزائر = جهاز واحد في اليوم: بصمة مشفّرة من (اليوم + IP + المتصفح + سر الموقع) تتغير كل يوم،
// فما نقدر نتتبع أحد بين الأيام. زيارات المكتب نفسه (مسجّل دخول في اللوحة) والروبوتات ما تنحسب.
import { isAdmin, secret } from './auth.js';

const BOT = /bot|crawl|spider|slurp|facebookexternalhit|meta-externalagent|whatsapp|telegram|discord|skype|preview|curl|wget|python|httpclient|okhttp|axios|node-fetch|headless|lighthouse|pingdom|uptime|monitor|scanner|semrush|ahrefs/i;

// تاريخ اليوم بتوقيت مسقط (UTC+4)
export const muscatDay = (d = new Date()) => new Date(d.getTime() + 4 * 3600e3).toISOString().slice(0, 10);
export const shiftDay = (day, n) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86400e3).toISOString().slice(0, 10);

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function sourceOf(url, request) {
  const ua = request.headers.get('user-agent') || '';
  if (/Instagram/i.test(ua)) return 'instagram';
  if (/FBAN|FBAV|FB_IAB/i.test(ua)) return 'facebook';
  if (/Snapchat/i.test(ua)) return 'snapchat';
  if (/musical_ly|TikTok|BytedanceWebview/i.test(ua)) return 'tiktok';
  const utm = (url.searchParams.get('utm_source') || '').toLowerCase();
  let host = '';
  try { host = new URL(request.headers.get('referer') || '').hostname.replace(/^www\./, ''); } catch { /* بدون مصدر */ }
  if (host && host === url.hostname.replace(/^www\./, '')) return 'internal';
  const s = utm || host;
  if (!s) return 'direct';
  if (/instagram|^ig$/.test(s)) return 'instagram';
  if (/facebook|^fb$|fb\.me|messenger/.test(s)) return 'facebook';
  if (/whatsapp|wa\.me/.test(s)) return 'whatsapp';
  if (/google/.test(s)) return 'google';
  if (/tiktok/.test(s)) return 'tiktok';
  if (/snapchat/.test(s)) return 'snapchat';
  if (/^t\.co$|twitter|^x\.com$/.test(s)) return 'x';
  if (/bing|yahoo|duckduckgo|yandex|ecosia/.test(s)) return 'search';
  return 'other';
}

const deviceOf = (ua) => (/iPad|Tablet/i.test(ua) ? 'tablet' : /Mobi|Android|iPhone|iPod/i.test(ua) ? 'mobile' : 'desktop');

// يُستدعى بعد إرسال الصفحة (ctx.waitUntil) فما يأخر الموقع
export async function trackVisit(request, env, url) {
  const h = request.headers;
  const ua = h.get('user-agent') || '';
  if (!ua || BOT.test(ua)) return;
  const dest = h.get('sec-fetch-dest');
  if (dest && dest !== 'document') return;
  if (/prefetch|prerender/i.test(`${h.get('sec-purpose') || ''} ${h.get('purpose') || ''}`)) return;
  if (await isAdmin(request, env)) return;

  const day = muscatDay();
  const ip = h.get('cf-connecting-ip') || h.get('x-forwarded-for') || '';
  const vid = (await sha256(`${day}|${ip}|${ua}|${await secret(env)}`)).slice(0, 20);
  let path = url.pathname;
  try { path = decodeURIComponent(path); } catch { /* يبقى كما هو */ }
  path = path.replace(/\/+$/, '').slice(0, 120) || '/';
  const lang = path === '/en' || path.startsWith('/en/') ? 'en' : 'ar';

  const stmts = [
    env.DB.prepare('INSERT INTO visits (day, vid, landing, source, device, lang) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(day, vid) DO UPDATE SET views = views + 1')
      .bind(day, vid, path, sourceOf(url, request), deviceOf(ua), lang),
    env.DB.prepare('INSERT INTO page_views (day, path, n) VALUES (?, ?, 1) ON CONFLICT(day, path) DO UPDATE SET n = n + 1').bind(day, path),
  ];
  // تنظيف خفيف: نحتفظ بآخر 400 يوم فقط
  if (Math.random() < 0.01) {
    const old = shiftDay(day, -400);
    stmts.push(env.DB.prepare('DELETE FROM visits WHERE day < ?').bind(old), env.DB.prepare('DELETE FROM page_views WHERE day < ?').bind(old));
  }
  await env.DB.batch(stmts);
}

// ملخص للوحة التحكم: آخر 60 يوماً يومياً، وأكثر الصفحات والمصادر والأجهزة لآخر 30 يوماً
export async function visitStats(env) {
  const today = muscatDay();
  const from60 = shiftDay(today, -59);
  const from30 = shiftDay(today, -29);
  const [daily, pages, sources, devices] = await env.DB.batch([
    env.DB.prepare('SELECT day, COUNT(*) AS visitors, SUM(views) AS views FROM visits WHERE day >= ? GROUP BY day').bind(from60),
    env.DB.prepare('SELECT path, SUM(n) AS n FROM page_views WHERE day >= ? GROUP BY path ORDER BY n DESC LIMIT 8').bind(from30),
    env.DB.prepare("SELECT source, COUNT(*) AS n FROM visits WHERE day >= ? AND source != 'internal' GROUP BY source ORDER BY n DESC").bind(from30),
    env.DB.prepare('SELECT device, COUNT(*) AS n FROM visits WHERE day >= ? GROUP BY device ORDER BY n DESC').bind(from30),
  ]);
  const by = new Map((daily.results || []).map((r) => [r.day, r]));
  const days = [];
  for (let i = 59; i >= 0; i--) {
    const d = shiftDay(today, -i);
    const r = by.get(d);
    days.push({ day: d, visitors: r ? r.visitors : 0, views: r ? r.views : 0 });
  }
  const sum = (arr, k) => arr.reduce((a, x) => a + (x[k] || 0), 0);
  const last = (n, skip = 0) => days.slice(days.length - n - skip, days.length - skip);
  // نفس عدّادات الموقع: هذا الأسبوع (من السبت) و6 أشهر (دورات 180 يوم من 5 ديسمبر 2026)
  const cal = await env.DB.prepare('SELECT (SELECT COUNT(*) FROM visits WHERE day >= ?1) AS wv, (SELECT COALESCE(SUM(views),0) FROM visits WHERE day >= ?1) AS wp, (SELECT COUNT(*) FROM visits WHERE day >= ?2) AS hv')
    .bind(weekStartSat(today), halfStart180(today)).first();
  return {
    today: { visitors: days[59].visitors, views: days[59].views },
    calWeek: { visitors: cal ? cal.wv : 0, views: cal ? cal.wp : 0 },
    calHalf: { visitors: cal ? cal.hv : 0 },
    week: { visitors: sum(last(7), 'visitors'), views: sum(last(7), 'views'), prev: sum(last(7, 7), 'visitors') },
    month: { visitors: sum(last(30), 'visitors'), views: sum(last(30), 'views'), prev: sum(last(30, 30), 'visitors') },
    days: last(30),
    pages: pages.results || [],
    sources: sources.results || [],
    devices: devices.results || [],
  };
}

// أول يوم في الأسبوع الحالي (السبت) بتوقيت مسقط
export function weekStartSat(day = muscatDay()) {
  const dow = new Date(`${day}T00:00:00Z`).getUTCDay(); // 0 الأحد ... 6 السبت
  return shiftDay(day, -((dow + 1) % 7));
}

// بداية "الشهر" الحالي: دورات كل 30 يوم تبدأ من 5 ديسمبر 2026 
const MONTH_ANCHOR = '2026-12-05';
export function monthStart30(day = muscatDay()) {
  const days = Math.floor((Date.parse(`${day}T00:00:00Z`) - Date.parse(`${MONTH_ANCHOR}T00:00:00Z`)) / 86400e3);
  return shiftDay(MONTH_ANCHOR, Math.floor(days / 30) * 30);
}

// بداية فترة الـ 6 أشهر الحالية: دورات كل 180 يوم من نفس التاريخ
export function halfStart180(day = muscatDay()) {
  const days = Math.floor((Date.parse(`${day}T00:00:00Z`) - Date.parse(`${MONTH_ANCHOR}T00:00:00Z`)) / 86400e3);
  return shiftDay(MONTH_ANCHOR, Math.floor(days / 180) * 180);
}

// أرقام علنية للموقع: هذا الأسبوع (من الصفر كل سبت)، و6 أشهر (من الصفر كل 180 يوم من 5 ديسمبر 2026)
export async function publicVisitCounts(env) {
  try {
    const q = 'SELECT COUNT(*) FROM visits WHERE day >= ?';
    const r = await env.DB.prepare(`SELECT (${q}) AS week, (${q}) AS half`)
      .bind(weekStartSat(), halfStart180()).first();
    return { week: r ? r.week : 0, half: r ? r.half : 0 };
  } catch {
    return null;
  }
}
