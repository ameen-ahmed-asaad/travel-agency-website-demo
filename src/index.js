// مكتب المثال للسفر والسياحة — نقطة الدخول (Cloudflare Worker)

import { html, json, redirect, pkgPath, toInt, parseImages } from './util.js';
import { getSettings, listPackages, getPackage, listFlights, listAds, listReviews, reviewStats, listVisas } from './db.js';
import { makeCtx } from './render/layout.js';
import * as pages from './render/pages.js';
import { handlePublicApi, handleAdminApi } from './api.js';
import { findCountryCode, isVisaCountry } from './countries.js';
import { payPage, payStrings } from './render/pay.js';
import { thawani, getPaymentByToken, getBooking, bookingSummary, verifyPayment, createCheckout } from './payments.js';
import { trackVisit, publicVisitCounts } from './stats.js';
import { canPayNow, getPayItem, payPrices, itemTitle, counts, startInstantCheckout } from './instant.js';
import { checkoutPage, checkoutStrings } from './render/checkout.js';

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    // الرابط المؤقت (workers.dev) مخفي عن محركات البحث حتى ربط الدومين
    const preview = url.hostname.endsWith('.workers.dev');
    // www.الدومين يحوّل للدومين الأساسي (رابط واحد لجوجل)
    if (url.hostname.startsWith('www.') && env.SITE_URL) {
      const base = new URL(env.SITE_URL);
      if (url.hostname === 'www.' + base.hostname) return Response.redirect(base.origin + url.pathname + url.search, 301);
    }
    try {
      const res = await route(request, env, ctx, url);
      // عدّ الزوار: صفحات الموقع العامة فقط (بدون الدفع والصور والواجهات البرمجية)
      if (request.method === 'GET' && res.status === 200 && (res.headers.get('content-type') || '').includes('text/html')
        && !/^\/(api|i|pay|en\/pay)\//.test(url.pathname)) {
        ctx.waitUntil(trackVisit(request, env, url).catch((e) => console.error('stats', e)));
      }
      if (!preview) return res;
      const out = new Response(res.body, res);
      out.headers.set('x-robots-tag', 'noindex, nofollow');
      return out;
    } catch (err) {
      console.error(err);
      if (url.pathname.startsWith('/api/')) return json({ error: 'server_error' }, 500);
      return html('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>خطأ مؤقت</title><body style="font-family:system-ui;padding:2rem;text-align:center"><h1>خطأ مؤقت</h1><p>حدث خطأ أثناء تحميل الصفحة. حاول مرة أخرى بعد قليل.</p><p><a href="/">العودة للرئيسية</a></p></body>', 500);
    }
  },
};

async function route(request, env, ctx, url) {
  let path = decodeURIComponent(url.pathname);

  // الصور المرفوعة
  if (path.startsWith('/i/')) return serveImage(request, env, ctx, path);

  // لوحة التحكم: تتوقف مؤقتاً لما ADMIN_LOCKED = "1" في wrangler.jsonc
  const adminPath = path === '/admin' || path.startsWith('/admin/') || path.startsWith('/api/admin/');
  if (adminPath && env.ADMIN_LOCKED === '1') return adminLocked(path);
  if (path === '/admin' || path.startsWith('/admin/')) return env.ASSETS.fetch(request);

  // الواجهات البرمجية
  if (path.startsWith('/api/admin/')) return handleAdminApi(request, env, ctx, url);
  if (path.startsWith('/api/')) return handlePublicApi(request, env, ctx, url);

  // صفحة الدفع والإيصال للعميل
  const pm = path.match(/^(\/en)?\/pay\/([a-z0-9]{16,40})(?:\/(checkout|done|cancel))?$/);
  if (pm) return payRoute(request, env, ctx, url, pm);

  // الدفع الفوري للباقة أو التأشيرة
  const cm = path.match(/^(\/en)?\/checkout\/(package|visa)\/(\d+)$/);
  if (cm) return checkoutRoute(request, env, url, cm);

  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', { status: 405 });

  if (path === '/robots.txt' && url.hostname.endsWith('.workers.dev')) {
    return new Response('User-agent: *\nDisallow: /\n', { headers: { 'content-type': 'text/plain; charset=utf-8' } });
  }
  if (path === '/robots.txt') {
    return new Response(`User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/\n\nSitemap: ${originOf(env, url)}/sitemap.xml\n`, {
      headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=3600' },
    });
  }
  if (path === '/sitemap.xml') return sitemap(env, url);

  // اللغة
  let lang = 'ar';
  if (path === '/en' || path.startsWith('/en/')) {
    lang = 'en';
    path = path.slice(3) || '/';
  }
  if (path.length > 1 && path.endsWith('/')) return redirect((lang === 'en' ? '/en' : '') + path.replace(/\/+$/, '') + url.search, 301);

  const settings = await getSettings(env);
  const c = makeCtx({ lang, path, origin: originOf(env, url), settings, env });
  const page = (body, status = 200) => html(body, status);

  switch (path) {
    case '/':
      return page(pages.homePage(c));
    case '/packages':
      return page(pages.packagesPage(c, { packages: await listPackages(env) }));
    case '/offers': {
      const [offers, ads] = await Promise.all([listPackages(env, { offers: true }), listAds(env)]);
      return page(pages.offersPage(c, { offers, ads }));
    }
    case '/flights':
      return page(pages.flightsPage(c, { flights: await listFlights(env) }));
    case '/visas':
      return page(pages.visasPage(c, { visas: await listVisas(env) }));
    case '/services':
      return page(pages.servicesPage(c));
    case '/about':
      return page(pages.aboutPage(c));
    case '/contact': {
      const [reviews, visitCounts] = await Promise.all([listReviews(env, { limit: 8 }), publicVisitCounts(env)]);
      return page(pages.contactPage(c, { reviews, visitCounts }));
    }
    case '/reviews': {
      const [reviews, stats, visitCounts] = await Promise.all([listReviews(env, { limit: 200 }), reviewStats(env), publicVisitCounts(env)]);
      return page(pages.reviewsPage(c, { reviews, stats, visitCounts }));
    }
    case '/book': {
      const packages = await listPackages(env, { limit: 200 });
      const svc = url.searchParams.get('service');
      const preset = {
        packageId: toInt(url.searchParams.get('package'), 0) || '',
        services: svc ? [svc] : [],
        destination: (url.searchParams.get('destination') || '').slice(0, 120),
        installments: url.searchParams.get('pay') === 'installments',
        custom: url.searchParams.get('custom') === '1',
      };
      if (svc === 'visa') {
        const pur = url.searchParams.get('purpose');
        preset.visaPurpose = pur === 'medical' || pur === 'tourist' ? pur : '';
        const v = (url.searchParams.get('visa') || '').toUpperCase();
        preset.visaCountry = isVisaCountry(v) ? v : findCountryCode(preset.destination);
      }
      return page(pages.bookPage(c, { packages, preset }));
    }
  }

  const m = path.match(/^\/packages\/(\d+)(?:-(.*))?$/);
  if (m) {
    const p = await getPackage(env, Number(m[1]));
    if (!p || !p.visible) return page(pages.notFoundPage(c), 404);
    const canonical = pkgPath(p);
    if (path !== canonical) return redirect((lang === 'en' ? '/en' : '') + encodeURI(canonical), 301);
    const rel = (await listPackages(env, { limit: 12 })).filter((x) => x.id !== p.id);
    const related = [...rel.filter((x) => x.category === p.category), ...rel.filter((x) => x.category !== p.category)].slice(0, 3);
    return page(pages.packagePage(c, { p, related }));
  }

  return page(pages.notFoundPage(c), 404);
}

async function payRoute(request, env, ctx, url, [, en, token, action]) {
  const lang = en ? 'en' : 'ar';
  const okMethod = action === 'checkout' ? request.method === 'POST' : request.method === 'GET' || request.method === 'HEAD';
  if (!okMethod) return new Response('Method not allowed', { status: 405 });
  const settings = await getSettings(env);
  const c = makeCtx({ lang, path: `/pay/${token}`, origin: originOf(env, url), settings, env });
  const headers = { 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', 'x-robots-tag': 'noindex' };
  const payment = await getPaymentByToken(env, token);
  const booking = payment && (await getBooking(env, payment.booking_id));
  if (!payment || !booking) return html(pages.notFoundPage(c), 404, headers);
  const th = thawani(env);
  const s = payStrings[lang];
  const self = `${lang === 'en' ? '/en' : ''}/pay/${token}`;
  const show = async (notice = '', noticeKind = 'info') => {
    const p = await getPaymentByToken(env, token);
    return html(payPage(c, { payment: p, booking, summary: await bookingSummary(env, booking), notice, noticeKind, th }), 200, headers);
  };
  const check = async () => {
    try {
      return (await verifyPayment(env, ctx, payment)).paid ? 'paid' : 'unpaid';
    } catch (e) {
      console.error('verify failed', e);
      return 'error';
    }
  };

  if (action === 'checkout') {
    if (payment.status !== 'pending' || !th.enabled) return redirect(self, 303);
    if (payment.provider_session && (await check()) === 'paid') return redirect(self, 303);
    try {
      const to = await createCheckout(env, { payment, booking, origin: originOf(env, url), lang });
      return new Response(null, { status: 303, headers: { location: to, ...headers } });
    } catch (e) {
      console.error('checkout failed', e);
      return show(s.errorStart, 'warn');
    }
  }
  if (action === 'done') {
    const r = await check();
    if (r === 'paid') return redirect(self, 303);
    return show(r === 'error' ? s.unverified : s.notDone, 'warn');
  }
  if (action === 'cancel') return show(s.canceledNotice, 'info');

  // العميل دفع ولم يرجع للموقع: نتحقق بهدوء عند فتح الرابط
  if (payment.status === 'pending' && payment.provider_session) await check();
  return show();
}

async function checkoutRoute(request, env, url, [, en, kind, idStr]) {
  const lang = en ? 'en' : 'ar';
  if (!['GET', 'HEAD', 'POST'].includes(request.method)) return new Response('Method not allowed', { status: 405 });
  const headers = { 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', 'x-robots-tag': 'noindex' };
  const settings = await getSettings(env);
  const c = makeCtx({ lang, path: `/checkout/${kind}/${idStr}`, origin: originOf(env, url), settings, env });
  const row = await getPayItem(env, kind, Number(idStr));
  if (!row || !row.visible) return html(pages.notFoundPage(c), 404, headers);
  // بدون سعر (أو الدفع غير مفعّل): زر الطلب العادي
  if (!canPayNow(env, row)) {
    const country = (lang === 'en' && row.country_en) || row.country_ar || '';
    const to = kind === 'package' ? `/book?package=${row.id}` : `/book?service=visa${country ? `&destination=${encodeURIComponent(country)}` : ''}`;
    return redirect((lang === 'en' ? '/en' : '') + to, 303);
  }
  const view = { kind, row, title: itemTitle(kind, row, lang), prices: payPrices(row), live: thawani(env).live };
  if (request.method !== 'POST') return html(checkoutPage(c, view), 200, headers);

  let input = {};
  try { input = Object.fromEntries(await request.formData()); } catch { input = {}; }
  const r = await startInstantCheckout(env, { kind, id: row.id, input, origin: originOf(env, url), lang });
  if (r.url) return new Response(null, { status: 303, headers: { location: r.url, ...headers } });
  if (r.error === 'bot') return redirect(lang === 'en' ? '/en' : '/', 303);
  if (r.error === 'unavailable') return redirect(url.pathname, 303);
  const s = checkoutStrings[lang];
  const values = { ...counts(input), name: String(input.name || '').slice(0, 120), phone: String(input.phone || '').slice(0, 40) };
  const notice = r.error === 'thawani' ? s.errStart : r.error === 'busy' ? s.errBusy : r.error === 'too_fast' ? s.errFast : '';
  return html(checkoutPage(c, { ...view, values, errors: r.errors || {}, notice }), r.errors ? 400 : 200, headers);
}

function originOf(env, url) {
  return (env.SITE_URL || url.origin).replace(/\/+$/, '');
}

async function serveImage(request, env, ctx, path) {
  const m = path.match(/^\/i\/([a-z0-9]{6,20})(-t)?\.webp$/);
  if (!m) return new Response('Not found', { status: 404 });
  const cache = caches.default;
  const hit = await cache.match(request);
  if (hit) return hit;
  let obj = await env.IMAGES.getWithMetadata(`img:${m[1]}${m[2] ? ':t' : ''}`, { type: 'arrayBuffer' });
  if (!obj.value && m[2]) obj = await env.IMAGES.getWithMetadata(`img:${m[1]}`, { type: 'arrayBuffer' });
  if (!obj.value) return new Response('Not found', { status: 404 });
  const res = new Response(obj.value, {
    headers: {
      'content-type': obj.metadata?.type || 'image/webp',
      'cache-control': 'public, max-age=31536000, immutable',
    },
  });
  ctx.waitUntil(cache.put(request, res.clone()));
  return res;
}

async function sitemap(env, url) {
  const origin = originOf(env, url);
  const staticPaths = ['/', '/packages', '/offers', '/flights', '/visas', '/services', '/about', '/contact', '/reviews', '/book'];
  const pkgs = await listPackages(env, { limit: 500 });
  const entry = (p, lastmod) => {
    const ar = origin + p;
    const en = origin + (p === '/' ? '/en' : '/en' + p);
    const alt = `<xhtml:link rel="alternate" hreflang="ar" href="${ar}"/><xhtml:link rel="alternate" hreflang="en" href="${en}"/>`;
    const lm = lastmod ? `<lastmod>${String(lastmod).slice(0, 10)}</lastmod>` : '';
    return `<url><loc>${ar}</loc>${lm}${alt}</url><url><loc>${en}</loc>${lm}${alt}</url>`;
  };
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${staticPaths.map((p) => entry(p)).join('\n')}
${pkgs.map((p) => entry(encodeURI(pkgPath(p)), p.updated_at)).join('\n')}
</urlset>`;
  return new Response(xml, { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
}

export { parseImages };

// صفحة "لوحة التحكم متوقفة مؤقتاً"
function adminLocked(path) {
  const headers = { 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' };
  if (path.startsWith('/api/')) {
    return new Response(JSON.stringify({ error: 'admin_locked' }), { status: 503, headers: { ...headers, 'content-type': 'application/json; charset=utf-8' } });
  }
  const html = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>لوحة التحكم متوقفة مؤقتاً</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;font-family:system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;background:#f4f8f8;color:#16353a}main{text-align:center;padding:32px;max-width:420px}h1{font-size:1.4rem;margin:0 0 10px;color:#2c7a80}p{margin:0;line-height:1.8;color:#4a6468}</style></head>
<body><main><h1>لوحة التحكم متوقفة مؤقتاً</h1><p>نشتغل على تحديثات، وبترجع قريب. الموقع شغّال طبيعي للعملاء.</p><p dir="ltr" style="margin-top:14px">The admin panel is temporarily unavailable.</p></main></body></html>`;
  return new Response(html, { status: 503, headers: { ...headers, 'content-type': 'text/html; charset=utf-8', 'retry-after': '3600' } });
}
