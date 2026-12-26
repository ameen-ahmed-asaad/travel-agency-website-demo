// الهيكل العام للصفحات: الرأس، القائمة، التذييل، زر واتساب، وبيانات جوجل

import { esc, waLink, telLink, safeHref, imgUrl } from '../util.js';
import { T } from '../i18n.js';
import { icon } from './icons.js';

export const ASSET_V = '43';

export function makeCtx({ lang, path, origin, settings, env }) {
  const t = T[lang];
  const L = (p) => (lang === 'en' ? (p === '/' ? '/en' : '/en' + p) : p);
  const altPath = lang === 'en' ? path : path === '/' ? '/en' : '/en' + path;
  const arPath = path;
  const enPath = path === '/' ? '/en' : '/en' + path;
  return { lang, t, L, path, origin, settings, env, altLangPath: lang === 'en' ? arPath : altPath, arPath, enPath };
}

// موقع المكتب في خرائط جوجل (موقع تقريبي)
export const OFFICE_GEO = '24.34,56.71';
export function mapHref(ctx) {
  return safeHref(ctx.settings.maps_url) || `https://www.google.com/maps/search/?api=1&query=${OFFICE_GEO}`;
}

export function partner(ctx) {
  return ctx.lang === 'en' ? ctx.settings.installment_partner_en || 'the installment company' : ctx.settings.installment_partner_ar || 'شركة التقسيط';
}

export function waHref(ctx, text) {
  const msg = text || (ctx.lang === 'en' ? ctx.settings.wa_message_en : ctx.settings.wa_message_ar) || '';
  return waLink(ctx.settings.whatsapp || '96800000000', msg);
}

function agencySchema(ctx) {
  const s = ctx.settings;
  const sameAs = [];
  if (s.instagram) sameAs.push(`https://www.instagram.com/${s.instagram.replace(/^@/, '')}`);
  if (safeHref(s.facebook_url)) sameAs.push(s.facebook_url);
  const phones = [s.phone1, s.phone2].filter(Boolean).map((p) => (String(p).replace(/\D/g, '').length === 8 ? `+968${String(p).replace(/\D/g, '')}` : p));
  const days = ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'];
  return {
    '@context': 'https://schema.org',
    '@type': 'TravelAgency',
    '@id': `${ctx.origin}/#agency`,
    name: 'مكتب المثال للسفر والسياحة',
    alternateName: 'Demo Travel Agency',
    url: `${ctx.origin}/`,
    logo: `${ctx.origin}/assets/img/logo-full.png`,
    image: `${ctx.origin}/assets/img/office.webp`,
    description: T.ar.footerAbout,
    foundingDate: '2012',
    telephone: phones[0],
    ...(s.email ? { email: s.email } : {}),
    address: { '@type': 'PostalAddress', addressLocality: 'Sohar', addressRegion: 'North Al Batinah', addressCountry: 'OM' },
    areaServed: { '@type': 'Country', name: 'Oman' },
    openingHoursSpecification: [
      { '@type': 'OpeningHoursSpecification', dayOfWeek: days, opens: '09:00', closes: '13:00' },
      { '@type': 'OpeningHoursSpecification', dayOfWeek: days, opens: '17:00', closes: '21:00' },
    ],
    ...(sameAs.length ? { sameAs } : {}),
    ...(safeHref(s.maps_url) ? { hasMap: s.maps_url } : {}),
  };
}

// "من نحن" صار قسماً في الرئيسية، فما يظهر في القائمة العلوية، ويبقى رابطه في أسفل الصفحة فقط
function navLinks(ctx, cls, { home = true, about = false } = {}) {
  const { t, L, path } = ctx;
  const items = [
    ...(home ? [['/', t.nav.home]] : []), ['/packages', t.nav.packages], ['/offers', t.nav.offers], ['/flights', t.nav.flights], ['/visas', t.nav.visas],
    ['/services', t.nav.services], ...(about ? [['/about', t.nav.about]] : []), ['/contact', t.nav.contact],
  ];
  return items
    .map(([p, label]) => {
      const active = p === '/' ? path === '/' : path === p || path.startsWith(p + '/');
      return `<a class="${cls}" href="${L(p)}"${active ? ' aria-current="page"' : ''}>${esc(label)}</a>`;
    })
    .join('');
}

export function layout(ctx, { title, description, body, image, schema = [], pageClass = '', noindex = false, hideFloat = false, waText = '' }) {
  const { t, lang, L, origin } = ctx;
  const fullTitle = title ? `${title} | ${t.siteName}` : `${t.siteName} | ${lang === 'en' ? 'Sohar, Oman' : 'صحار، عُمان'}`;
  const canonical = origin + encodeURI(lang === 'en' ? ctx.enPath : ctx.arPath);
  const ogImage = image ? (image.startsWith('http') ? image : origin + image) : `${origin}/assets/img/logo-full.png`;
  const allSchema = [agencySchema(ctx), ...schema];
  const s = ctx.settings;
  const year = new Date().getFullYear();

  return `<!doctype html>
<html lang="${lang}" dir="${t.dir}">
<head>
<meta charset="utf-8">
<script>document.documentElement.classList.add('js')</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(description || t.heroText)}">
<link rel="canonical" href="${esc(canonical)}">
<link rel="alternate" hreflang="ar" href="${esc(origin + encodeURI(ctx.arPath))}">
<link rel="alternate" hreflang="en" href="${esc(origin + encodeURI(ctx.enPath))}">
<link rel="alternate" hreflang="x-default" href="${esc(origin + encodeURI(ctx.arPath))}">
${noindex ? '<meta name="robots" content="noindex">' : ''}
<meta name="theme-color" content="#e2f0f1">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(t.siteName)}">
<meta property="og:title" content="${esc(title || t.siteName)}">
<meta property="og:description" content="${esc(description || t.heroText)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(ogImage)}">
<meta property="og:locale" content="${lang === 'en' ? 'en_US' : 'ar_OM'}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/assets/img/favicon.ico?v=2" sizes="any">
<link rel="icon" href="/assets/img/icon-192.png?v=2" type="image/png">
<link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png?v=2">
<link rel="preload" href="/assets/fonts/${lang === 'en' ? 'plex-latin-400' : 'plex-arabic-400'}.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/${lang === 'en' ? 'noto-kufi-latin' : 'noto-kufi-arabic'}.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/site.css?v=${ASSET_V}">
${pageClass === 'page-home' ? `<link rel="preload" as="image" href="${esc(s.hero_image ? imgUrl(s.hero_image) : '/assets/img/hero-muscat.webp')}" fetchpriority="high">` : ''}
${allSchema.map((sc) => `<script type="application/ld+json">${JSON.stringify(sc).replace(/</g, '\\u003c')}</script>`).join('\n')}
</head>
<body class="${pageClass}">
<div class="nav-progress" aria-hidden="true"></div>
<a class="skip" href="#main">${esc(t.skip)}</a>
<header class="site-header">
  <div class="wrap header-row">
    <a class="brand" href="${L('/')}" aria-label="${esc(t.siteName)}">
      <span class="brand-plate"><img src="/assets/img/logo-mark.webp" width="129" height="38" alt="" class="brand-mark"></span>
      <span class="brand-text"><strong>${esc(t.siteShort)}</strong><small>${esc(t.tagline)}</small></span>
    </a>
    <nav class="main-nav" aria-label="${lang === 'en' ? 'Main' : 'الرئيسية'}">${navLinks(ctx, 'nav-link')}</nav>
    <div class="header-actions">
      <a class="lang-link" href="${esc(ctx.altLangPath)}" hreflang="${t.langSwitchCode}" lang="${t.langSwitchCode}">${icon('globe')}<span class="lang-full">${esc(t.langSwitch)}</span><span class="lang-short">${lang === 'en' ? 'ع' : 'EN'}</span></a>
      <a class="btn btn-primary btn-sm header-book" href="${L('/book')}">${esc(t.book)}</a>
      <button class="menu-btn" type="button" aria-controls="menu" aria-expanded="false" aria-label="${esc(t.menu)}">${icon('menu')}</button>
    </div>
  </div>
  <nav class="sub-nav" aria-label="${lang === 'en' ? 'Sections' : 'الأقسام'}"><div class="wrap sub-nav-row">${navLinks(ctx, 'sub-link', { home: false })}</div></nav>
</header>

<dialog id="menu" class="menu-sheet" aria-label="${esc(t.menu)}">
  <div class="menu-inner">
    <div class="menu-top">
      <img src="/assets/img/logo-mark.webp" width="129" height="38" alt="${esc(t.siteName)}">
      <button class="menu-close" type="button" aria-label="${esc(t.close)}">${icon('close')}</button>
    </div>
    <nav class="menu-nav">${navLinks(ctx, 'menu-link')}<a class="menu-link" href="${L('/reviews')}">${esc(t.nav.reviews)}</a></nav>
    <div class="menu-foot">
      <a class="btn btn-primary btn-block" href="${L('/book')}">${esc(t.book)}</a>
      <a class="btn btn-wa btn-block" href="${esc(waHref(ctx))}" target="_blank" rel="noopener">${icon('chat')}${esc(t.whatsappChat)}</a>
      <a class="menu-lang" href="${esc(ctx.altLangPath)}" lang="${t.langSwitchCode}">${icon('globe')}${esc(t.langSwitch)}</a>
    </div>
  </div>
</dialog>

<main id="main">
${body}
</main>

<footer class="site-footer">
  <div class="wrap footer-grid">
    <div class="footer-brand">
      <span class="footer-plate"><img src="/assets/img/logo-full.webp" width="200" height="72" alt="${esc(t.siteName)}" loading="lazy"></span>
      <p>${esc(t.footerAbout)}</p>
    </div>
    <div>
      <h2 class="footer-h">${esc(t.quickLinks)}</h2>
      <nav class="footer-links">${navLinks(ctx, 'footer-link', { about: true })}<a class="footer-link" href="${L('/reviews')}">${esc(t.nav.reviews)}</a></nav>
    </div>
    <div>
      <h2 class="footer-h">${esc(t.contactPageTitle)}</h2>
      <ul class="footer-contact">
        <li><a href="${esc(waHref(ctx))}" target="_blank" rel="noopener">${icon('chat')}<span dir="ltr">${esc(s.phone1)}</span><small>${esc(t.waAround)}</small></a></li>
        ${s.phone2 ? `<li><a href="${esc(telLink(s.phone2))}">${icon('phone')}<span dir="ltr">${esc(s.phone2)}</span></a></li>` : ''}
        ${s.email ? `<li><a href="mailto:${esc(s.email)}">${icon('mail')}<span>${esc(s.email)}</span></a></li>` : ''}
        ${s.instagram ? `<li><a href="https://www.instagram.com/${esc(s.instagram.replace(/^@/, ''))}" target="_blank" rel="noopener">${icon('camera')}<span dir="ltr">@${esc(s.instagram.replace(/^@/, ''))}</span></a></li>` : ''}
        ${s.facebook_name ? `<li><a href="${esc(safeHref(s.facebook_url) || 'https://www.facebook.com/search/top?q=' + encodeURIComponent(s.facebook_name))}" target="_blank" rel="noopener">${icon('people')}<span dir="ltr">${esc(s.facebook_name)}</span></a></li>` : ''}
      </ul>
    </div>
    <div>
      <h2 class="footer-h">${esc(t.hoursTitle)}</h2>
      <p class="footer-hours">${esc(lang === 'en' ? s.hours_en : s.hours_ar)}</p>
      <p class="footer-hours">${icon('pin')} ${esc(lang === 'en' ? s.address_en : s.address_ar)}</p>
    </div>
  </div>
  <div class="wrap footer-bottom">
    <span>© ${year} ${esc(t.siteName)}. ${esc(t.rights)}.</span>
    <span class="author-sig" dir="ltr">By Ameen Ahmed Asaad</span>
  </div>
</footer>

${hideFloat ? '' : `<a class="wa-float" href="${esc(waHref(ctx, waText))}" target="_blank" rel="noopener" aria-label="${esc(t.whatsappChat)}">${icon('chat')}<span>${esc(t.whatsapp)}</span></a>
<a class="map-float" href="${esc(mapHref(ctx))}" target="_blank" rel="noopener" aria-label="${esc(t.mapFloat)}">${icon('pin')}<span>${esc(t.mapFloatShort)}</span></a>`}
<script src="/assets/js/site.js?v=${ASSET_V}" defer></script>
</body>
</html>`;
}
