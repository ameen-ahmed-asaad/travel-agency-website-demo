// صفحات الموقع العامة

import { esc, fmtPrice, fmtDate, parseImages, imgUrl, clampText, lines, pkgPath, waLink, telLink, safeHref } from '../util.js';
import { SERVICES, catLabel } from '../i18n.js';
import { layout, partner, waHref, mapHref, OFFICE_GEO } from './layout.js';
import { icon, stars } from './icons.js';
import { DESTINATIONS } from '../destinations.js';
import { canPayNow, payPrices } from '../instant.js';
import { COUNTRIES, SCHENGEN, POPULAR_NATIONALITIES, POPULAR_VISAS, UAE_VISA_TYPES, UAE_GCC_CATEGORIES, VISA_PURPOSES } from '../countries.js';
import { FLAG_POS } from '../flags.js';
import { AR_OFFICIAL } from '../countries-official.js';
import { TRIP_KINDS, HOTEL_LEVELS, STAY_TYPES, HOTEL_STARS, FLIGHT_TRIPS, FLIGHT_CLASSES, FLIGHT_TIMES } from '../trip.js';


const L10 = (row, field, lang) => (lang === 'en' && row[`${field}_en`] ? row[`${field}_en`] : row[`${field}_ar`]) || '';
const today = () => new Date().toISOString().slice(0, 10);
const activeFlights = (fs) => fs.filter((f) => !f.valid_until || f.valid_until >= today());

/* ---------- مكونات ---------- */

function pageHead(title, text, extra = '') {
  return `<section class="page-head"><div class="wrap">
    <h1>${esc(title)}</h1>${text ? `<p>${esc(text)}</p>` : ''}${extra}
  </div></section>`;
}

function sectionHead(title, text) {
  return `<div class="sec-head"><h2>${esc(title)}</h2>${text ? `<p>${esc(text)}</p>` : ''}</div>`;
}

function secFoot(href, label) {
  return `<div class="sec-foot"><a class="btn btn-outline" href="${esc(href)}">${esc(label)}</a></div>`;
}

function priceBlock(p, ctx, big = false) {
  const { t, lang } = ctx;
  if (p.price === null || p.price === undefined) return '';
  const hasOld = p.old_price && Number(p.old_price) > Number(p.price);
  const note = L10(p, 'price_note', lang) || t.perPerson;
  return `<div class="stub${big ? ' stub-big' : ''}">
    <span class="stub-from">${esc(t.from)}</span>
    <span class="stub-price">${esc(fmtPrice(p.price, lang))}</span>
    ${hasOld ? `<s class="stub-old" aria-label="${esc(t.wasPrice)}">${esc(fmtPrice(p.old_price, lang))}</s>` : ''}
    <span class="stub-note">${esc(note)}</span>
  </div>`;
}

function placeholderMedia(p, ctx) {
  const dest = L10(p, 'destination', ctx.lang) || L10(p, 'title', ctx.lang);
  return `<div class="ph" aria-hidden="true"><svg class="ph-arc" viewBox="0 0 300 120" preserveAspectRatio="none"><path d="M-10 110 C 80 10, 220 10, 310 70" fill="none" stroke="currentColor" stroke-width="1.2" stroke-dasharray="3 6"/></svg><span>${esc(dest)}</span></div>`;
}

// صور الباقة حسب اللغة: الباقة بصورة إعلانية تعرض نسختها الإنجليزية في الموقع الإنجليزي إذا وُجدت
function pkgImages(p, lang) {
  const imgs = parseImages(p.images);
  return p.poster && lang === 'en' && p.image_en ? [p.image_en, ...imgs.slice(1)] : imgs;
}

function posterCard(p, ctx, eager) {
  const { t, lang, L } = ctx;
  const imgs = pkgImages(p, lang);
  const title = L10(p, 'title', lang);
  return `<a class="pkg pkg-poster" href="${L(pkgPath(p))}">
    <div class="pkg-media poster-media" style="view-transition-name:pkg-${p.id}">
      ${imgs[0] ? `<img src="${esc(imgUrl(imgs[0], true))}" alt="${esc(title || t.posterAlt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">` : placeholderMedia(p, ctx)}
      <span class="tags">${p.installments ? `<span class="tag">${esc(t.installmentTag)}</span>` : ''}</span>
    </div>
    <div class="pkg-body poster-body">${title ? `<h3>${esc(title)}</h3>` : ''}<span class="poster-cta">${esc(t.posterCta)}${icon('chevron', 'flip-rtl')}</span></div>
  </a>`;
}

export function pkgCard(p, ctx, { eager = false } = {}) {
  if (p.poster) return posterCard(p, ctx, eager);
  const { t, lang, L } = ctx;
  const imgs = parseImages(p.images);
  const title = L10(p, 'title', lang);
  const isOffer = p.old_price && Number(p.old_price) > Number(p.price);
  const meta = [t.daysShort(p.days, p.nights), catLabel(p.category, lang)].filter(Boolean);
  return `<a class="pkg" href="${L(pkgPath(p))}">
    <div class="pkg-media" style="view-transition-name:pkg-${p.id}">
      ${imgs[0] ? `<img src="${esc(imgUrl(imgs[0], true))}" alt="${esc(title)}" width="800" height="600" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">` : placeholderMedia(p, ctx)}
      <span class="tags">${isOffer ? `<span class="tag tag-offer">${esc(t.offerTag)}</span>` : ''}${p.installments ? `<span class="tag">${esc(t.installmentTag)}</span>` : ''}</span>
    </div>
    <div class="pkg-body">
      <h3>${esc(title)}</h3>
      ${meta.length ? `<p class="pkg-meta">${meta.map((m, i) => `<span>${icon(i === 0 && (p.days || p.nights) ? 'calendar' : 'people')}${esc(m)}</span>`).join('')}</p>` : ''}
      ${priceBlock(p, ctx)}
    </div>
  </a>`;
}

// ساعات التوقيت العالمي تحت الواجهة: مسقط أولاً ثم لندن واليابان ونيويورك وأستراليا
const CLOCKS = [
  ['muscat', 'Asia/Muscat'],
  ['london', 'Europe/London'],
  ['tokyo', 'Asia/Tokyo'],
  ['newyork', 'America/New_York'],
  ['sydney', 'Australia/Sydney'],
];

// علامات الساعات الاثنتي عشرة (أطول عند 12 و3 و6 و9)
const DIAL_TICKS = Array.from({ length: 12 }, (_, i) => {
  const a = (i * 30 * Math.PI) / 180;
  const r1 = i % 3 === 0 ? 35 : 39;
  const f = (n) => n.toFixed(2);
  return `<line class="${i % 3 === 0 ? 'wc-tick wc-tick-q' : 'wc-tick'}" x1="${f(50 + r1 * Math.sin(a))}" y1="${f(50 - r1 * Math.cos(a))}" x2="${f(50 + 43 * Math.sin(a))}" y2="${f(50 - 43 * Math.cos(a))}"/>`;
}).join('');

function clockNow(tz, now, lang) {
  const o = {};
  new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', hour: 'numeric', minute: 'numeric', second: 'numeric' })
    .formatToParts(now).forEach((p) => { o[p.type] = p.value; });
  const h = Number(o.hour) % 24;
  const m = Number(o.minute);
  const sec = Number(o.second);
  const day = new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'ar-OM', { timeZone: tz, weekday: 'long' }).format(now);
  return { h, m, s: sec, day };
}

function worldClocks(ctx) {
  const { t, lang } = ctx;
  const now = new Date();
  const items = CLOCKS.map(([key, tz], i) => {
    const { h, m, s: sec, day } = clockNow(tz, now, lang);
    const [city, sub] = t.clocksCities[key];
    const h12 = h % 12 || 12;
    const hm = `${h12}:${String(m).padStart(2, '0')}`;
    const night = h < 6 || h >= 18;
    const rot = (deg) => `style="transform:rotate(${deg.toFixed(2)}deg)"`;
    return `<li class="wclock${i === 0 ? ' is-home' : ''}${night ? ' is-night' : ''}" data-tz="${tz}">
      <svg class="wc-dial" viewBox="0 0 100 100" aria-hidden="true">
        <circle class="wc-face" cx="50" cy="50" r="47"/>
        ${DIAL_TICKS}
        <line class="wc-hand wc-h" x1="50" y1="54" x2="50" y2="28" ${rot((h % 12) * 30 + m * 0.5)}/>
        <line class="wc-hand wc-m" x1="50" y1="56" x2="50" y2="16" ${rot(m * 6 + sec * 0.1)}/>
        <line class="wc-hand wc-s" x1="50" y1="59" x2="50" y2="12" ${rot(sec * 6)}/>
        <circle class="wc-pin" cx="50" cy="50" r="2.8"/>
      </svg>
      <b class="wc-city">${esc(city)}${sub ? `<small>${esc(sub)}</small>` : ''}</b>
      <span class="wc-time"><time dir="ltr">${hm}</time> <small>${esc(h < 12 ? t.clockAm : t.clockPm)}</small></span>
      <span class="wc-day">${esc(day)}</span>
    </li>`;
  }).join('');
  return `<div class="clocks" aria-labelledby="clocks-title" data-am="${esc(t.clockAm)}" data-pm="${esc(t.clockPm)}">
    <h2 id="clocks-title" class="clocks-title">${icon('globe')}${esc(t.clocksTitle)}</h2>
    <ul class="clock-row">${items}</ul>
  </div>`;
}

function heroPicture(ctx) {
  const custom = ctx.settings.hero_image;
  // صورة المكتب المرفوعة من لوحة التحكم خلفية للواجهة، والكلام فوقها هو المحتوى
  const alt = custom ? '' : (ctx.lang === 'en' ? 'An Oman Air plane over Muscat International Airport at dusk' : 'طائرة الطيران العماني فوق مطار مسقط الدولي وقت الغروب');
  const src = custom ? imgUrl(custom) : '/assets/img/hero-muscat.webp';
  const [w, h] = custom ? [2000, 1500] : [1193, 1318];
  return `<figure class="hero-photo${custom ? '' : ' hero-default'}"><img src="${esc(src)}" alt="${esc(alt)}" fetchpriority="high" decoding="async" width="${w}" height="${h}"></figure>`;
}

function servicesList(ctx, withCta = false) {
  const { lang, L, t } = ctx;
  return `<ul class="services">${SERVICES.map((s) => {
    const [title, desc] = s[lang];
    const sub = s.branches
      ? `<ul class="svc-branches">${s.branches.map(([v, ar, en]) => `<li><a href="${L(`/book?service=visa&purpose=${v}`)}">${esc(lang === 'en' ? en : ar)}</a></li>`).join('')}</ul>`
      : `<p>${esc(desc)}</p>`;
    return `<li class="service" id="svc-${s.key}">
      <span class="svc-ico">${icon(s.icon)}</span>
      <div><h3>${esc(title)}</h3>${sub}
      ${withCta ? `<a class="link-more" href="${L(s.key === 'visa' ? '/visas' : '/book?service=' + s.key)}">${esc(s.key === 'visa' ? t.viewAllVisas : t.askService)}${icon('chevron', 'flip-rtl')}</a>` : ''}</div>
    </li>`;
  }).join('')}</ul>`;
}

// صورة إعلانية لتأشيرة أو عرض طيران أو إعلان: النسخة الإنجليزية في الموقع الإنجليزي إذا وُجدت
const posterSrc = (row, lang) => (lang === 'en' && row.image_en ? row.image_en : row.image);

// الدفع الفوري: رابط صفحة الدفع إذا المكتب كتب الأسعار، وإلا null (يطلع زر الطلب العادي)
const payNowHref = (ctx, kind, row) => (canPayNow(ctx.env, row) ? ctx.L(`/checkout/${kind}/${row.id}`) : null);

// بطاقة صورة إعلانية: الصورة كاملة بدون قص وتنفتح بالحجم الكامل، وتحتها زر الطلب
function posterTile(ctx, { img, title, ctaHref, ctaLabel }) {
  const { t } = ctx;
  return `<article class="pkg pkg-poster poster-tile">
    <a class="pkg-media poster-media" href="${esc(imgUrl(img))}" target="_blank" rel="noopener" aria-label="${esc(title ? `${title}: ${t.posterOpen}` : t.posterOpen)}">
      ${img ? `<img src="${esc(imgUrl(img, true))}" alt="${esc(title || t.posterAlt)}" loading="lazy" decoding="async">` : ''}
      <span class="poster-zoom" aria-hidden="true">${icon('zoom')}</span>
    </a>
    <div class="pkg-body poster-body">${title ? `<h3>${esc(title)}</h3>` : ''}<a class="btn btn-primary btn-sm poster-btn" href="${esc(ctaHref)}">${esc(ctaLabel)}</a></div>
  </article>`;
}

function visaCards(ctx, visas) {
  const { t, lang, L } = ctx;
  return `<div class="visa-grid">${visas.map((v) => {
    if (v.poster) {
      // العنوان تحت الصورة بلغة الصفحة فقط، والوجهة في رابط الطلب تقبل الاسم العربي
      const c = L10(v, 'country', lang);
      const title = lang === 'en' ? v.country_en : v.country_ar;
      const pay = payNowHref(ctx, 'visa', v);
      return posterTile(ctx, { img: posterSrc(v, lang), title, ctaHref: pay || L(c ? `/book?service=visa&destination=${encodeURIComponent(c)}` : '/book?service=visa'), ctaLabel: pay ? t.payNow : t.visaRequest });
    }
    const country = L10(v, 'country', lang);
    const type = L10(v, 'type', lang);
    const proc = L10(v, 'processing', lang);
    const stay = L10(v, 'stay', lang);
    const req = lines(L10(v, 'requirements', lang));
    const note = L10(v, 'price_note', lang);
    const pay = payNowHref(ctx, 'visa', v);
    const href = pay || L(`/book?service=visa&destination=${encodeURIComponent(country)}`);
    return `<article class="visa">
      <div class="visa-media">${v.image ? `<img src="${esc(imgUrl(v.image, true))}" alt="" width="800" height="500" loading="lazy" decoding="async">` : ''}<h3>${esc(country)}</h3></div>
      <div class="visa-body">
        ${type ? `<p class="visa-type">${icon('passport')}${esc(type)}</p>` : ''}
        ${proc || stay ? `<dl class="visa-facts">${proc ? `<div><dt>${esc(t.visaProcessing)}</dt><dd>${esc(proc)}</dd></div>` : ''}${stay ? `<div><dt>${esc(t.visaStay)}</dt><dd>${esc(stay)}</dd></div>` : ''}</dl>` : ''}
        ${req.length ? `<details class="visa-req"><summary>${esc(t.visaReq)}</summary><ul>${req.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></details>` : ''}
        <div class="visa-foot">
          ${v.price !== null && v.price !== undefined ? `<div class="stub"><span class="stub-from">${esc(t.from)}</span><span class="stub-price">${esc(fmtPrice(v.price, lang))}</span>${note ? `<span class="stub-note">${esc(note)}</span>` : ''}</div>` : '<span></span>'}
          <a class="btn btn-light btn-sm" href="${esc(href)}">${esc(pay ? t.payNow : t.visaRequest)}</a>
        </div>
      </div>
    </article>`;
  }).join('')}</div>`;
}

function flightRows(ctx, flights) {
  const { t, lang, L } = ctx;
  const posters = flights.filter((f) => f.poster);
  const rows = flights.filter((f) => !f.poster);
  const tiles = posters.length ? `<div class="pkg-grid poster-grid">${posters.map((f) => {
    const to = lang === 'en' ? f.to_en || f.to_ar : f.to_ar;
    return posterTile(ctx, { img: posterSrc(f, lang), title: lang === 'en' ? f.to_en : f.to_ar, ctaHref: L(to ? `/book?service=flights&destination=${encodeURIComponent(to)}` : '/book?service=flights'), ctaLabel: t.requestTicket });
  }).join('')}</div>` : '';
  if (!rows.length) return tiles;
  return `${tiles}<ul class="fares${tiles ? ' mt' : ''}">${rows.map((f) => {
    const from = lang === 'en' ? f.from_en || f.from_ar : f.from_ar;
    const to = lang === 'en' ? f.to_en || f.to_ar : f.to_ar;
    const note = lang === 'en' ? f.note_en || f.note_ar : f.note_ar;
    const q = encodeURIComponent(`${from} - ${to}`);
    return `<li class="fare${f.image ? ' has-img' : ''}">
      ${f.image ? `<img class="fare-img" src="${esc(imgUrl(f.image, true))}" alt="${esc(to)}" loading="lazy" decoding="async" width="800" height="532">` : ''}
      <div class="fare-route"><span>${esc(from)}</span>${icon('plane', 'fare-plane')}<span>${esc(to)}</span></div>
      <div class="fare-info">
        <span>${esc(f.trip_type === 'oneway' ? t.oneway : t.roundtrip)}</span>
        ${f.airline ? `<span>${esc(f.airline)}</span>` : ''}
        ${f.valid_until ? `<span>${esc(t.validUntil)} ${esc(fmtDate(f.valid_until, lang))}</span>` : ''}
        ${note ? `<span>${esc(note)}</span>` : ''}
      </div>
      <div class="fare-price">${f.price ? `<small>${esc(t.from)}</small><strong>${esc(fmtPrice(f.price, lang))}</strong>` : ''}</div>
      <a class="btn btn-outline btn-sm" href="${L('/book?service=flights&destination=' + q)}">${esc(t.requestTicket)}</a>
    </li>`;
  }).join('')}</ul>`;
}

function reviewCards(ctx, reviews) {
  const { t, lang } = ctx;
  return reviews.map((r) => `<figure class="review">
    ${stars(r.rating, t.stars(r.rating))}
    ${r.comment ? `<blockquote>${esc(r.comment)}</blockquote>` : ''}
    <figcaption>${esc(r.name || (lang === 'en' ? 'Customer' : 'عميل'))}<time datetime="${esc(String(r.created_at).slice(0, 10))}">${esc(fmtDate(r.created_at, lang))}</time></figcaption>
  </figure>`).join('');
}

function adCards(ctx, ads) {
  const { lang } = ctx;
  return ads.map((a) => {
    const title = L10(a, 'title', lang);
    const text = L10(a, 'text', lang);
    const poster = a.poster && posterSrc(a, lang);
    const inner = poster
      ? `<img src="${esc(imgUrl(poster))}" alt="${esc(title || ctx.t.posterAlt)}" loading="lazy" decoding="async">`
      : `${a.image ? `<img src="${esc(imgUrl(a.image, true))}" alt="" loading="lazy" decoding="async">` : ''}
      <div class="ad-body"><h3>${esc(title)}</h3>${text ? `<p>${esc(text)}</p>` : ''}</div>`;
    const cls = poster ? 'ad ad-poster' : `ad${a.image ? '' : ' ad-text'}`;
    const link = safeHref(a.link);
    const href = link ? (link.startsWith('/') && lang === 'en' ? '/en' + link : link) : '';
    return href
      ? `<a class="${cls}" href="${esc(href)}"${/^https?:/.test(href) ? ' target="_blank" rel="noopener"' : ''}${poster && title ? ` aria-label="${esc(title)}"` : ''}>${inner}</a>`
      : `<div class="${cls}">${inner}</div>`;
  }).join('');
}

// أزرار تطبيق شركة التقسيط: آيفون وأندرويد (كل رابط يظهر إذا كان موجوداً في الإعدادات)
function installAppLink(ctx) {
  const ios = safeHref(ctx.settings.installment_url_ios);
  const android = safeHref(ctx.settings.installment_url);
  const btn = (url, label) => `<a class="btn btn-installment" href="${esc(url)}" target="_blank" rel="noopener"><img src="/assets/img/partners/installment-mark.webp" alt="" width="24" height="24">${esc(label)}</a>`;
  if (ios && android) return `<div class="app-btns"><span class="app-get">${esc(ctx.t.installApp(partner(ctx)))}</span>${btn(ios, ctx.t.appIos)}${btn(android, ctx.t.appAndroid)}</div>`;
  const one = ios || android;
  return one ? btn(one, ctx.t.installApp(partner(ctx))) : '';
}

function appLinksInline(ctx) {
  const ios = safeHref(ctx.settings.installment_url_ios);
  const android = safeHref(ctx.settings.installment_url);
  const links = [ios && `<a href="${esc(ios)}" target="_blank" rel="noopener">${esc(ctx.t.appIos)}</a>`, android && `<a href="${esc(android)}" target="_blank" rel="noopener">${esc(ctx.t.appAndroid)}</a>`].filter(Boolean);
  return links.length ? ` ${esc(ctx.t.appGet)} ${links.join(ctx.lang === 'en' ? ', ' : '، ')}` : '';
}

const installmentMark = (size = 20) => `<img class="t-mark" src="/assets/img/partners/installment-mark.webp" alt="" width="${size}" height="${size}" loading="lazy">`;

// قسم التقسيط والشراكة مع شركة التقسيط (الرئيسية والخدمات)
function installBlock(ctx, plain = false) {
  const { t } = ctx;
  const ctas = `<div class="install-ctas">${installAppLink(ctx)}<a class="btn ${safeHref(ctx.settings.installment_url) || safeHref(ctx.settings.installment_url_ios) ? 'btn-outline' : 'btn-primary'}" href="${esc(waHref(ctx, t.installWa))}" target="_blank" rel="noopener">${icon('chat')}${esc(t.installCta)}</a></div>`;
  return `<div class="install${plain ? ' install-plain' : ''}">
    <div class="install-copy">
      <div class="partner"><span class="partner-logo"><img src="/assets/img/partners/installment-mark.webp" alt="${esc(t.partnerName)}" width="44" height="44" loading="lazy"></span><span><small>${esc(t.partnerWith)}</small><strong>${esc(t.partnerName)}</strong></span></div>
      <h2>${esc(t.installTitle)}</h2>
      <p>${esc(t.partnerLine)}</p>
      ${ctas}
      <aside class="partner-about"><b>${esc(t.partnerAboutTitle)}</b>${esc(t.partnerAbout)}</aside>
    </div>
    <ol class="steps">${t.installSteps(partner(ctx)).map(([a, b], i) => `<li><b>${i + 1}</b><span>${esc(a)}${b ? `<small>${esc(b)}</small>` : ''}</span></li>`).join('')}</ol>
  </div>`;
}

// تقييم المكتب في خرائط جوجل (الرقم والعدد من الإعدادات، والمكتب يحدّثهما من اللوحة)
function googleRating(ctx) {
  const s = ctx.settings;
  const r = Number(s.google_rating);
  const pid = s.google_place_id;
  if (!pid || !(r > 0)) return null;
  const q = encodeURIComponent(pid);
  return {
    r: r.toFixed(1),
    n: Number(s.google_reviews) || 0,
    read: `https://search.google.com/local/reviews?placeid=${q}`,
    write: `https://search.google.com/local/writereview?placeid=${q}`,
  };
}

// أرقام الزوار العلنية تحت بطاقة التقييم
const fmtCount = (n) => Number(n || 0).toLocaleString('en-US');
function visitStrip(ctx, v) {
  if (!v || !v.half) return '';
  const { t } = ctx;
  return `<ul class="visit-strip">
    <li>${icon('people')}<span>${esc(t.visitsWeek())}</span><b>${esc(fmtCount(v.week))}</b></li>
    <li>${icon('globe')}<span>${esc(t.visitsHalf())}</span><b>${esc(fmtCount(v.half))}</b></li>
  </ul>`;
}

// بطاقة تقييم جوجل: الرقم والنجوم وزر القراءة وزر كتابة تقييم
function googleCard(ctx, g) {
  const { t } = ctx;
  return `<div class="g-card">
    <div class="g-score">
      <strong>${esc(g.r)}</strong>
      <div>${stars(Math.round(Number(g.r)), t.stars(g.r))}<span class="g-count">${esc(t.googleCount(g.n))}</span></div>
    </div>
    <p class="g-text">${esc(t.googleText)}</p>
    <div class="g-actions">
      <a class="btn btn-primary" href="${esc(g.read)}" target="_blank" rel="noopener">${icon('star')}${esc(t.googleRead)}</a>
      <a class="btn btn-outline" href="${esc(g.write)}" target="_blank" rel="noopener">${esc(t.googleWrite)}</a>
    </div>
  </div>`;
}

// زورونا: خريطة المكتب من خرائط جوجل مع العنوان وأوقات الدوام
function officeVisit(ctx) {
  const { t, lang, settings: s } = ctx;
  const addr = lang === 'en' ? s.address_en : s.address_ar;
  const hours = lang === 'en' ? s.hours_en : s.hours_ar;
  return `<div class="visit">
    <div class="visit-map">
      <div class="map-ph" aria-hidden="true">${icon('pin')}<span>${esc(t.mapTitle)}</span></div>
      <iframe data-src="https://maps.google.com/maps?q=${OFFICE_GEO}&amp;z=16&amp;hl=${lang}&amp;output=embed" title="${esc(t.mapTitle)}" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>
    </div>
    <div class="visit-info">
      <h3>${esc(t.visitTitle)}</h3>
      ${addr ? `<p class="visit-line">${icon('pin')}<span>${esc(addr)}</span></p>` : ''}
      ${hours ? `<p class="visit-line">${icon('clock')}<span class="pre">${esc(hours)}</span></p>` : ''}
      ${(() => { const g = googleRating(ctx); return g ? `<a class="visit-line visit-rating" href="${esc(g.read)}" target="_blank" rel="noopener">${icon('star')}<span><b>${esc(g.r)}</b> ${esc(t.googleCount(g.n))}</span></a>` : ''; })()}
      <div class="visit-actions">
        <a class="btn btn-primary btn-sm" href="${esc(mapHref(ctx))}" target="_blank" rel="noopener">${icon('pin')}${esc(t.openMapShort)}</a>
        ${s.phone2 ? `<a class="btn btn-outline btn-sm" href="${esc(telLink(s.phone2))}">${icon('phone')}<span dir="ltr">${esc(s.phone2)}</span></a>` : ''}
      </div>
    </div>
  </div>`;
}

function contactBand(ctx) {
  const { t, settings: s } = ctx;
  return `<section class="band-contact"><div class="wrap band-contact-inner">
    <div><h2>${esc(t.contactTitle)}</h2><p>${esc(t.contactText)}</p></div>
    <div class="band-actions">
      <a class="btn btn-wa" href="${esc(waHref(ctx))}" target="_blank" rel="noopener">${icon('chat')}${esc(t.whatsappChat)}</a>
      ${s.phone2 ? `<a class="btn btn-ghost-light" href="${esc(telLink(s.phone2))}">${icon('phone')}<span dir="ltr">${esc(s.phone2)}</span></a>` : ''}
    </div>
  </div></section>`;
}

/* ---------- الصفحات ---------- */

// معرض صور الوجهات (عرض عام): كل صورة تفتح طلب حجز بالوجهة
// باقة حسب الطلب: العميل يختار الدولة والمدة ونوع الرحلة، والمكتب يجهز البرنامج ويرسل السعر
function customBand(ctx) {
  const { t, L } = ctx;
  return `<div class="custom-band">
    <div class="custom-copy"><h2>${esc(t.customTitle)}</h2><p>${esc(t.customText)}</p></div>
    <a class="btn btn-light" href="${L('/book?service=package&custom=1')}">${esc(t.customCta)}</a>
  </div>`;
}

function destGallery(ctx) {
  const { t, lang, L } = ctx;
  const en = lang === 'en';
  const cards = DESTINATIONS.map(([file, cityAr, countryAr, cityEn, countryEn]) => {
    const city = en ? cityEn : cityAr;
    const country = en ? countryEn : countryAr;
    const label = country ? `${city}${en ? ', ' : '، '}${country}` : city;
    const href = L(`/book?service=package&destination=${encodeURIComponent(label)}`);
    return `<a class="dest" href="${esc(href)}">
      <img src="/assets/img/destinations/${file}.webp" alt="${esc(label)}" loading="lazy" decoding="async" width="720" height="480">
      <span class="dest-cap"><b>${esc(city)}</b>${country ? `<small>${esc(country)}</small>` : ''}</span>
    </a>`;
  }).join('');
  return `<div class="sec-head dest-head"><div><h2>${esc(t.destTitle)}</h2><p>${esc(t.destText)}</p></div>
      <div class="dest-nav"><button type="button" class="dest-btn" data-dest="prev" aria-label="${esc(t.destPrev)}">${icon('chevron')}</button><button type="button" class="dest-btn" data-dest="next" aria-label="${esc(t.destNext)}">${icon('chevron')}</button></div></div>
    <div class="dests scroller" data-dests>${cards}</div>`;
}

// الرئيسية بترتيب المكتب: الواجهة، ساعات التوقيت، من نحن، الموقع على الخريطة، ثم وجهات حول العالم في الأخير
export function homePage(ctx) {
  const { t, L } = ctx;
  const pointIcons = ['chat', 'wallet', 'shield'];
  const body = `
<section class="hero">
  <div class="wrap hero-inner">
    <div class="hero-copy">
      <div class="hero-tags"><p class="hero-kicker">${icon('pin')}${esc(t.heroKicker)}</p>${(() => { const g = googleRating(ctx); return g ? `<a class="hero-rating" href="${esc(g.read)}" target="_blank" rel="noopener" aria-label="${esc(`${g.r} ${t.googleCount(g.n)}`)}">${stars(5)}<b>${esc(g.r)}</b><span>${esc(t.googleShort(g.n))}</span></a>` : ''; })()}</div>
      <h1>${esc(t.heroTitle)}</h1>
      <p class="hero-text">${esc(t.heroText)}</p>
      <div class="hero-ctas">
        <a class="btn btn-light" href="${L('/book')}">${esc(t.heroCta1)}</a>
        <a class="btn btn-ghost-light" href="${L('/packages')}">${esc(t.heroCta2)}</a>
      </div>
      <ul class="hero-points">${t.heroPoints.map((x, i) => `<li>${icon(pointIcons[i])}${esc(x)}</li>`).join('')}</ul>
    </div>
    ${heroPicture(ctx)}
  </div>
</section>

<section class="sec-clocks"><div class="wrap">${worldClocks(ctx)}</div></section>

<section class="sec sec-about-home" id="about"><div class="wrap">
  <div class="about-teaser">
    <figure class="about-photo"><img src="/assets/img/office.webp" alt="${esc(t.officeAlt)}" width="720" height="937" loading="lazy" decoding="async"></figure>
    <div class="about-copy">
      <p class="about-kicker">${esc(t.aboutKicker)}</p>
      <h2>${esc(t.siteName)}</h2>
      <p class="lead">${esc(t.aboutP1Home)}</p>
      <p>${esc(t.aboutP2)}</p>
      <ul class="facts">
        <li><strong>2012</strong><span>${esc(t.sinceText)}</span></li>
        <li><strong>24</strong><span>${esc(t.waHours)}</span></li>
        <li><strong>${icon('wallet')}</strong><span>${esc(t.installShort)}</span></li>
      </ul>
    </div>
  </div>
  ${officeVisit(ctx)}
</div></section>

<section class="sec sec-dests sec-last"><div class="wrap">
  ${destGallery(ctx)}
</div></section>`;
  return layout(ctx, {
    title: '',
    description: ctx.lang === 'en'
      ? 'Travel agency in Sohar, Oman since 2012: holiday packages, flight tickets, visas, hotels, travel insurance and Umrah, with installment payment.'
      : 'مكتب سفر وسياحة في صحار منذ 2012: باقات سياحية، تذاكر طيران، تأشيرات، فنادق، تأمين سفر وعمرة، مع إمكانية الدفع بالتقسيط.',
    body,
    pageClass: 'page-home',
  });
}

// كل الباقات في مكان واحد بدون تقسيم حسب الفئة
export function packagesPage(ctx, { packages }) {
  const { t } = ctx;
  const body = `${pageHead(t.packagesTitle, t.packagesText)}
  <section class="sec sec-top0"><div class="wrap">
    ${packages.length ? `<div class="pkg-grid">${packages.map((p, i) => pkgCard(p, ctx, { eager: i < 2 })).join('')}</div>`
      : `<div class="empty"><p>${esc(t.noPackages)}</p><a class="btn btn-wa" href="${esc(waHref(ctx))}" target="_blank" rel="noopener">${icon('chat')}${esc(t.whatsappChat)}</a></div>`}
    <div class="mt-custom">${customBand(ctx)}</div>
  </div></section>
  ${contactBand(ctx)}`;
  return layout(ctx, {
    title: t.packagesTitle,
    description: t.packagesText,
    body,
    pageClass: 'page-packages',
    schema: [itemList(ctx, packages)],
  });
}

function itemList(ctx, packages) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: packages.slice(0, 30).map((p, i) => ({
      '@type': 'ListItem', position: i + 1, url: ctx.origin + ctx.L(pkgPath(p)), name: L10(p, 'title', ctx.lang),
    })),
  };
}

function posterPage(ctx, { p, related }) {
  const { t, lang, L, origin } = ctx;
  const title = L10(p, 'title', lang);
  const name = title || t.posterAlt;
  const imgs = pkgImages(p, lang);
  const pageUrl = origin + L(pkgPath(p));
  const waText = `${t.waAboutPkg(name)}\n${pageUrl}`;
  const pay = payNowHref(ctx, 'package', p);
  const bookHref = pay || L(`/book?package=${p.id}`);
  const payPrice = pay ? `<p class="pay-now-price">${icon('card')}${esc(t.payNowPrice(fmtPrice(payPrices(p).adult, lang)))}</p>` : '';
  const body = `
<article class="pkg-page pkg-page-poster">
  <div class="wrap pkg-top">
    <nav class="crumbs" aria-label="breadcrumb"><a href="${L('/')}">${esc(t.nav.home)}</a><span aria-hidden="true">/</span><a href="${L('/packages')}">${esc(t.nav.packages)}</a></nav>
    <div class="poster-full" style="view-transition-name:pkg-${p.id}">
      ${imgs.length ? imgs.map((id, i) => `<a href="${esc(imgUrl(id))}" target="_blank" rel="noopener" aria-label="${esc(t.posterOpen)}"><img src="${esc(imgUrl(id))}" alt="${esc(name)}${imgs.length > 1 ? ` - ${i + 1}` : ''}" ${i === 0 ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></a>`).join('') : placeholderMedia(p, ctx)}
    </div>
    <div class="pkg-head">
      <h1${title ? '' : ' class="visually-hidden"'}>${esc(name)}</h1>
      ${p.installments ? `<p class="install-note">${installmentMark(22)}${esc(t.installNote(partner(ctx)))}</p>` : ''}
      ${payPrice}
      <div class="pkg-ctas">
        <a class="btn btn-primary" href="${bookHref}">${pay ? `${icon('lock')}${esc(t.payNow)}` : esc(t.bookThis)}</a>
        <a class="btn btn-wa" href="${esc(waHref(ctx, waText))}" target="_blank" rel="noopener">${icon('chat')}${esc(t.askThis)}</a>
      </div>
    </div>
  </div>
  ${related.length ? `<section class="sec sec-mist"><div class="wrap">${sectionHead(t.related, '')}<div class="pkg-grid pkg-grid-home">${related.map((r) => pkgCard(r, ctx)).join('')}</div>${secFoot(L('/packages'), t.viewAllPackages)}</div></section>` : ''}
  <div class="sticky-book" data-sticky-book>
    <div class="sb-price"><strong>${esc(name)}</strong></div>
    <a class="btn btn-primary" href="${bookHref}">${esc(pay ? t.payNow : t.book)}</a>
  </div>
</article>`;
  const schema = [{
    '@context': 'https://schema.org', '@type': 'TouristTrip', name, description: name,
    ...(imgs.length ? { image: imgs.map((id) => origin + imgUrl(id)) } : {}),
    provider: { '@id': `${origin}/#agency` },
  }];
  return layout(ctx, { title: name, description: name, body, pageClass: 'page-package', image: imgs[0] ? origin + imgUrl(imgs[0]) : '', schema });
}

export function packagePage(ctx, { p, related }) {
  if (p.poster) return posterPage(ctx, { p, related });
  const { t, lang, L, origin } = ctx;
  const title = L10(p, 'title', lang);
  const dest = L10(p, 'destination', lang);
  const imgs = parseImages(p.images);
  const summary = L10(p, 'summary', lang);
  const program = lines(L10(p, 'program', lang));
  const inc = lines(L10(p, 'includes', lang));
  const exc = lines(L10(p, 'excludes', lang));
  const waText = t.waAboutPkg(title);
  const cat = catLabel(p.category, lang);
  const facts = [
    dest ? `${icon('pin')}<span>${esc(dest)}</span>` : '',
    p.days || p.nights ? `${icon('calendar')}<span>${esc(t.daysShort(p.days, p.nights))}</span>` : '',
    cat ? `${icon('people')}<span>${esc(cat)}</span>` : '',
  ].filter(Boolean);

  const gallery = imgs.length
    ? `<div class="gallery" data-gallery>
        <div class="g-track">${imgs.map((id, i) => `<figure class="g-slide"${i === 0 ? ` style="view-transition-name:pkg-${p.id}"` : ''}><img src="${esc(imgUrl(id))}" alt="${esc(title)} - ${esc(t.photo)} ${i + 1}" width="1600" height="1067" ${i === 0 ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></figure>`).join('')}</div>
        ${imgs.length > 1 ? `<div class="g-ui"><button type="button" class="g-btn g-prev" aria-label="${lang === 'en' ? 'Previous photo' : 'الصورة السابقة'}">${icon('chevron', 'flip-rtl-rev')}</button><span class="g-count"><b>1</b>/${imgs.length}</span><button type="button" class="g-btn g-next" aria-label="${lang === 'en' ? 'Next photo' : 'الصورة التالية'}">${icon('chevron', 'flip-rtl')}</button></div>` : ''}
      </div>`
    : `<div class="gallery gallery-ph" style="view-transition-name:pkg-${p.id}">${placeholderMedia(p, ctx)}</div>`;

  const pay = payNowHref(ctx, 'package', p);
  const bookHref = pay || L(`/book?package=${p.id}`);
  const payPrice = pay ? `<p class="pay-now-price">${icon('card')}${esc(t.payNowPrice(fmtPrice(payPrices(p).adult, lang)))}</p>` : '';
  const body = `
<article class="pkg-page">
  <div class="wrap pkg-top">
    <nav class="crumbs" aria-label="breadcrumb"><a href="${L('/')}">${esc(t.nav.home)}</a><span aria-hidden="true">/</span><a href="${L('/packages')}">${esc(t.nav.packages)}</a></nav>
    ${gallery}
    <div class="pkg-head">
      <h1>${esc(title)}</h1>
      ${facts.length ? `<p class="pkg-facts">${facts.map((f) => `<span>${f}</span>`).join('')}</p>` : ''}
      ${priceBlock(p, ctx, true)}
      ${p.installments ? `<p class="install-note">${installmentMark(22)}${esc(t.installNote(partner(ctx)))}</p>` : ''}
      ${payPrice}
      <div class="pkg-ctas">
        <a class="btn btn-primary" href="${bookHref}">${pay ? `${icon('lock')}${esc(t.payNow)}` : esc(t.bookThis)}</a>
        <a class="btn btn-wa" href="${esc(waHref(ctx, waText))}" target="_blank" rel="noopener">${icon('chat')}${esc(t.askThis)}</a>
      </div>
    </div>
  </div>
  <div class="wrap pkg-content">
    ${summary ? `<section class="pkg-sec"><h2>${esc(t.overview)}</h2><p class="lead">${esc(summary).replace(/\n/g, '<br>')}</p></section>` : ''}
    ${program.length ? `<section class="pkg-sec"><h2>${esc(t.program)}</h2><ol class="days">${program.map((d, i) => `<li><span class="day-n">${esc(t.dayLabel(i + 1))}</span><p>${esc(d)}</p></li>`).join('')}</ol></section>` : ''}
    ${inc.length || exc.length ? `<section class="pkg-sec inc-exc">
      ${inc.length ? `<div><h2>${esc(t.includes)}</h2><ul class="ticks">${inc.map((x) => `<li>${icon('check')}<span>${esc(x)}</span></li>`).join('')}</ul></div>` : ''}
      ${exc.length ? `<div><h2>${esc(t.excludes)}</h2><ul class="ticks ticks-x">${exc.map((x) => `<li>${icon('x')}<span>${esc(x)}</span></li>`).join('')}</ul></div>` : ''}
    </section>` : ''}
  </div>
  ${related.length ? `<section class="sec sec-mist"><div class="wrap">${sectionHead(t.related, '')}<div class="pkg-grid pkg-grid-home">${related.map((r) => pkgCard(r, ctx)).join('')}</div>${secFoot(L('/packages'), t.viewAllPackages)}</div></section>` : ''}
  <div class="sticky-book" data-sticky-book>
    <div class="sb-price">${p.price ? `<small>${esc(t.from)}</small><strong>${esc(fmtPrice(p.price, lang))}</strong>` : `<strong>${esc(title)}</strong>`}</div>
    <a class="btn btn-primary" href="${bookHref}">${esc(pay ? t.payNow : t.book)}</a>
  </div>
</article>`;

  const schema = [
    {
      '@context': 'https://schema.org',
      '@type': 'TouristTrip',
      name: title,
      description: summary || title,
      ...(imgs.length ? { image: imgs.map((id) => origin + imgUrl(id)) } : {}),
      ...(dest ? { touristType: cat || undefined, itinerary: { '@type': 'Place', name: dest } } : {}),
      provider: { '@id': `${origin}/#agency` },
      ...(p.price ? { offers: { '@type': 'Offer', price: String(p.price), priceCurrency: 'OMR', url: origin + L(pkgPath(p)), availability: 'https://schema.org/InStock' } } : {}),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: t.nav.home, item: origin + L('/') },
        { '@type': 'ListItem', position: 2, name: t.nav.packages, item: origin + L('/packages') },
        { '@type': 'ListItem', position: 3, name: title, item: origin + L(pkgPath(p)) },
      ],
    },
  ];
  return layout(ctx, {
    title,
    description: clampText(summary || `${title} ${dest ? '- ' + dest : ''} ${t.daysShort(p.days, p.nights)} ${p.price ? t.from + ' ' + fmtPrice(p.price, lang) : ''}`, 158),
    body,
    image: imgs[0] ? imgUrl(imgs[0]) : '',
    schema,
    pageClass: 'page-package',
    waText,
  });
}

export function offersPage(ctx, { offers, ads }) {
  const { t } = ctx;
  const body = `${pageHead(t.offersTitle, t.offersText)}
  <section class="sec sec-top0"><div class="wrap">
    ${ads.length ? `<div class="ads">${adCards(ctx, ads)}</div>` : ''}
    ${offers.length ? `<div class="pkg-grid${ads.length ? ' mt' : ''}">${offers.map((p) => pkgCard(p, ctx)).join('')}</div>` : ''}
    ${!offers.length && !ads.length ? `<div class="empty"><p>${esc(t.noOffers)}</p>${ctx.settings.instagram ? `<a class="btn btn-outline" href="https://www.instagram.com/${esc(ctx.settings.instagram.replace(/^@/, ''))}" target="_blank" rel="noopener">${icon('camera')}${esc(t.instagram)}</a>` : ''}</div>` : ''}
  </div></section>
  ${contactBand(ctx)}`;
  return layout(ctx, { title: t.offersTitle, description: t.offersText, body, pageClass: 'page-offers' });
}

export function flightsPage(ctx, { flights }) {
  const { t, L } = ctx;
  const fl = activeFlights(flights);
  const body = `${pageHead(t.flightsPageTitle, t.flightsPageText, `<a class="btn btn-primary" href="${L('/book?service=flights')}">${esc(t.requestTicket)}</a>`)}
  <section class="sec sec-top0"><div class="wrap">
    ${fl.length ? flightRows(ctx, fl) : `<div class="empty"><p>${esc(t.noFlights)}</p><a class="btn btn-wa" href="${esc(waHref(ctx))}" target="_blank" rel="noopener">${icon('chat')}${esc(t.whatsappChat)}</a></div>`}
  </div></section>
  ${contactBand(ctx)}`;
  return layout(ctx, { title: t.flightsPageTitle, description: t.flightsPageText, body, pageClass: 'page-flights' });
}

export function visasPage(ctx, { visas }) {
  const { t, L } = ctx;
  const body = `${pageHead(t.visasPageTitle, t.visasPageText, `<div class="purpose-ctas"><a class="btn btn-primary" href="${L('/book?service=visa&purpose=tourist')}">${icon('passport')}${esc(t.visaTourist)}</a><a class="btn btn-outline" href="${L('/book?service=visa&purpose=medical')}">${icon('shield')}${esc(t.visaMedical)}</a></div>`)}
  <section class="sec sec-top0"><div class="wrap">
    ${visas.length ? `${visaCards(ctx, visas)}<p class="visa-note">${icon('shield')}${esc(t.visaNote)}</p>` : `<div class="empty"><p>${esc(t.noVisas)}</p><a class="btn btn-wa" href="${esc(waHref(ctx))}" target="_blank" rel="noopener">${icon('chat')}${esc(t.whatsappChat)}</a></div>`}
  </div></section>
  ${contactBand(ctx)}`;
  return layout(ctx, { title: t.visasPageTitle, description: t.visasPageText, body, pageClass: 'page-visas' });
}

export function servicesPage(ctx) {
  const { t } = ctx;
  const body = `${pageHead(t.servicesPageTitle, t.servicesPageText)}
  <section class="sec sec-top0"><div class="wrap">${servicesList(ctx, true)}</div></section>
  <section class="sec sec-mist"><div class="wrap">${installBlock(ctx, true)}
  </div></section>
  ${contactBand(ctx)}`;
  return layout(ctx, { title: t.servicesPageTitle, description: t.servicesPageText, body, pageClass: 'page-services' });
}

export function aboutPage(ctx) {
  const { t, lang, L, settings: s } = ctx;
  const body = `${pageHead(t.aboutPageTitle, '')}
  <section class="sec sec-top0"><div class="wrap about-full">
    <figure class="about-photo"><img src="/assets/img/office.webp" alt="${esc(t.officeAlt)}" width="720" height="937" fetchpriority="high" decoding="async"></figure>
    <div class="about-copy">
      <p class="lead">${esc(t.aboutP1)}</p>
      <p>${esc(t.aboutP2)}</p>
      <ul class="facts">
        <li><strong>2012</strong><span>${esc(t.sinceText)}</span></li>
        <li><strong>24</strong><span>${esc(t.waHours)}</span></li>
        <li><strong>${icon('wallet')}</strong><span>${esc(t.installShort)}</span></li>
      </ul>
      <div class="hours-card">
        <h2>${esc(t.hoursTitle)}</h2>
        <p>${esc(lang === 'en' ? s.hours_en : s.hours_ar)}</p>
        <p class="muted">${esc(t.waAround)}: <span dir="ltr">${esc(s.phone1)}</span></p>
      </div>
    </div>
  </div></section>
  <section class="sec sec-mist"><div class="wrap">${sectionHead(t.servicesTitle, '')}${servicesList(ctx)}${secFoot(L('/services'), t.viewAllServices)}</div></section>
  ${contactBand(ctx)}`;
  return layout(ctx, { title: t.aboutPageTitle, description: t.aboutP1, body, image: '/assets/img/office.webp', pageClass: 'page-about' });
}

export function contactPage(ctx, { reviews = [], visitCounts = null } = {}) {
  const { t, lang, L, settings: s } = ctx;
  const g = googleRating(ctx);
  const insta = (s.instagram || '').replace(/^@/, '');
  const mapUrl = mapHref(ctx);
  const body = `${pageHead(t.contactPageTitle, t.contactPageText)}
  <section class="sec sec-top0"><div class="wrap contact-grid">
    <a class="contact-card cc-wa" href="${esc(waHref(ctx))}" target="_blank" rel="noopener">
      ${icon('chat')}<div><h2>${esc(t.whatsapp)}</h2><p dir="ltr">${esc(s.phone1)}</p><small>${esc(t.waAround)}</small></div>
    </a>
    ${s.phone2 ? `<a class="contact-card" href="${esc(telLink(s.phone2))}">${icon('phone')}<div><h2>${esc(t.phoneLabel)}</h2><p dir="ltr">${esc(s.phone2)}</p><small>${esc(t.call)}</small></div></a>` : ''}
    ${s.email ? `<a class="contact-card" href="mailto:${esc(s.email)}">${icon('mail')}<div><h2>${esc(t.emailLabel)}</h2><p>${esc(s.email)}</p></div></a>` : ''}
    ${insta ? `<a class="contact-card" href="https://www.instagram.com/${esc(insta)}" target="_blank" rel="noopener">${icon('camera')}<div><h2>${esc(t.instagram)}</h2><p dir="ltr">@${esc(insta)}</p></div></a>` : ''}
    ${s.facebook_name ? `<a class="contact-card" href="${esc(safeHref(s.facebook_url) || 'https://www.facebook.com/search/top?q=' + encodeURIComponent(s.facebook_name))}" target="_blank" rel="noopener">${icon('people')}<div><h2>${esc(t.facebook)}</h2><p dir="ltr">${esc(s.facebook_name)}</p></div></a>` : ''}
    <a class="contact-card" href="${esc(mapUrl)}" target="_blank" rel="noopener">${icon('pin')}<div><h2>${esc(t.addressLabel)}</h2><p>${esc(lang === 'en' ? s.address_en : s.address_ar)}</p><small>${esc(t.openMap)}</small></div></a>
    <div class="contact-card cc-hours">${icon('clock')}<div><h2>${esc(t.hoursTitle)}</h2><p>${esc(lang === 'en' ? s.hours_en : s.hours_ar)}</p></div></div>
  </div></section>
  <section class="sec sec-top0"><div class="wrap">${officeVisit(ctx)}</div></section>
  ${g || reviews.length || (visitCounts && visitCounts.total) ? `<section class="sec sec-mist sec-reviews" id="reviews"><div class="wrap">
    ${sectionHead(t.reviewsTitle, '')}
    ${g ? googleCard(ctx, g) : ''}
    ${visitStrip(ctx, visitCounts)}
    ${reviews.length ? `<div class="reviews scroller${g ? ' mt' : ''}">${reviewCards(ctx, reviews.slice(0, 6))}</div>
    ${secFoot(L('/reviews'), t.viewAllReviews)}` : ''}
  </div></section>` : ''}`;
  return layout(ctx, { title: t.contactPageTitle, description: `${t.contactPageText} ${s.phone1 || ''}`, body, pageClass: 'page-contact' });
}

export function reviewsPage(ctx, { reviews, stats, visitCounts = null }) {
  const { t, lang, L } = ctx;
  const summary = stats && stats.n
    ? `<p class="rating-sum">${stars(Math.round(stats.avg), t.stars(stats.avg))}<b>${esc(String(stats.avg))}</b><span>${lang === 'en' ? `from ${stats.n} reviews` : `من ${stats.n} تقييم`}</span></p>`
    : '';
  const g = googleRating(ctx);
  const body = `${pageHead(t.reviewsPageTitle, t.reviewsPageText, summary)}
  <section class="sec sec-top0"><div class="wrap">
    ${g ? googleCard(ctx, g) : ''}
    ${visitStrip(ctx, visitCounts)}
    ${reviews.length ? `${g ? `<h2 class="sub-h">${esc(t.siteReviewsTitle)}</h2>` : ''}<div class="reviews reviews-grid">${reviewCards(ctx, reviews)}</div>`
      : `<div class="empty${g ? ' mt' : ''}"><p>${esc(t.reviewsEmpty)}</p><a class="btn btn-primary" href="${L('/book')}">${esc(t.book)}</a></div>`}
  </div></section>`;
  return layout(ctx, { title: t.reviewsPageTitle, description: t.reviewsPageText, body, pageClass: 'page-reviews' });
}

// قائمة دول بمجموعتين: الأكثر طلباً ثم كل الدول بالترتيب الأبجدي.
// بالعربي تظهر الأسماء الرسمية الكاملة (المملكة العربية السعودية، جمهورية مصر العربية...)
function countryOptions(ctx, { popular, withSchengen = false, selected = '' }) {
  const { t, lang } = ctx;
  const en = lang === 'en';
  const all = withSchengen ? [SCHENGEN, ...COUNTRIES] : COUNTRIES;
  const by = new Map(all.map((c) => [c[0], c]));
  const name = (c) => (en ? c[2] : (AR_OFFICIAL[c[0]] || c[1]));
  // data-f مكان العلم، data-alt الأسماء الثانية (المختصر بالعربي والإنجليزي) عشان يتعرّف على الدولة لو كتبها العميل بأي اسم
  const f = (c) => `${FLAG_POS[c[0]] !== undefined ? ` data-f="${FLAG_POS[c[0]]}"` : ''} data-alt="${esc([c[1], c[2]].filter((x) => x !== name(c)).join('|'))}"`;
  const opt = (c, sel) => `<option value="${c[0]}"${f(c)}${sel && c[0] === selected ? ' selected' : ''}>${esc(name(c))}</option>`;
  const top = popular.map((code) => by.get(code)).filter(Boolean);
  const rest = [...COUNTRIES].sort((x, y) => name(x).localeCompare(name(y), en ? 'en' : 'ar'));
  return `<optgroup label="${esc(t.optPopular)}">${top.map((c) => opt(c, true)).join('')}</optgroup>`
    + `<optgroup label="${esc(t.optAllCountries)}">${rest.map((c) => opt(c, !top.some((x) => x[0] === selected))).join('')}</optgroup>`;
}

const segOptions = (name, list, lang, selected = '') => list.map(([v, ar, en]) =>
  `<label><input type="radio" name="${name}" value="${v}"${v === selected ? ' checked' : ''}><span>${esc(lang === 'en' ? en : ar)}</span></label>`).join('');

export function bookPage(ctx, { packages, preset }) {
  const { t, lang } = ctx;
  // خدمة وحدة بس في كل طلب (اختيار واحد)
  const chosenKey = (preset.services || []).find((k) => SERVICES.some((s) => s.key === k)) || (preset.packageId ? 'package' : '');
  const svcChips = SERVICES.map((s) => `<label class="chip-check"><input type="radio" name="services" value="${s.key}"${s.key === chosenKey ? ' checked' : ''}><span>${icon(s.icon)}${esc(s[lang][0])}</span></label>`).join('');
  const pkgOptions = packages.map((p) => `<option value="${p.id}"${String(preset.packageId) === String(p.id) ? ' selected' : ''}>${esc(L10(p, 'title', lang))}${p.price ? ` (${esc(fmtPrice(p.price, lang))})` : ''}</option>`).join('');
  const body = `${pageHead(t.bookTitle, t.bookText)}
  <section class="sec sec-top0"><div class="wrap narrow">
    <form class="book-form" id="book-form" novalidate data-lang="${lang}">
      <input type="text" name="company" tabindex="-1" autocomplete="off" class="hp" aria-hidden="true">
      <input type="hidden" name="t0" value="${Date.now()}">
      <fieldset class="fs">
        <legend>${esc(t.fServices)} <small>${esc(t.fServicesHint)}</small></legend>
        <div class="chip-checks" data-field="services">${svcChips}</div>
        <p class="err" data-err="services" hidden>${esc(t.errServices)}</p>
      </fieldset>
      <div class="field" data-show-if="package">
        <label for="f-package">${esc(t.fPackage)}</label>
        <select id="f-package" name="package_id"><option value="">${esc(t.fPackageNone)}</option>${pkgOptions}</select>
      </div>
      <fieldset class="fs trip-fs" data-show-if="custom">
        <legend>${esc(t.tripFs)} <small>${esc(t.tripFsHint)}</small></legend>
        <div class="trip-box">
          <div class="sub"><span class="sub-label">${esc(t.fTripKind)}</span><div class="seg seg-4">${segOptions('trip_kind', TRIP_KINDS, lang)}</div></div>
          <div class="row2">
            <div class="field"><label for="f-days">${esc(t.fTripDays)}</label>
              <div class="stepper"><button type="button" data-step="-1" aria-label="-">−</button><input id="f-days" name="trip_days" type="number" inputmode="numeric" min="1" max="90" placeholder="7"><button type="button" data-step="1" aria-label="+">+</button></div></div>
            <div class="field"><label for="f-budget">${esc(t.fBudget)}</label><input id="f-budget" name="budget" type="text" maxlength="80" placeholder="${esc(t.fBudgetHint)}"></div>
          </div>
          <div class="sub"><span class="sub-label">${esc(t.fHotel)}</span><div class="seg seg-4">${segOptions('hotel_level', HOTEL_LEVELS, lang)}</div></div>
        </div>
      </fieldset>
      <fieldset class="fs visa-fs" data-show-if="visa">
        <legend>${esc(t.visaFs)}</legend>
        <div class="visa-box">
          <div class="sub">
            <span class="sub-label">${esc(t.fVisaPurpose)} <span class="req">*</span></span>
            <div class="seg">${segOptions('visa_purpose', VISA_PURPOSES, lang, preset.visaPurpose || '')}</div>
            <p class="err" data-err="visa_purpose" hidden>${esc(t.errVisaPurpose)}</p>
          </div>
          <div class="field">
            <label for="f-visa-country">${esc(t.fVisaCountry)} <span class="req">*</span></label>
            <select id="f-visa-country" name="visa_country" data-combo data-ph="${esc(t.comboType)}" data-none="${esc(t.comboNone)}"><option value="">${esc(t.fVisaCountryPick)}</option>${countryOptions(ctx, { popular: POPULAR_VISAS, withSchengen: true, selected: preset.visaCountry })}</select>
            <p class="err" data-err="visa_country" hidden>${esc(t.errVisaCountry)}</p>
          </div>
          <div class="sub" data-visa="uae" hidden>
            <span class="sub-label">${esc(t.fVisaType)} <span class="req">*</span></span>
            <div class="seg">${segOptions('visa_type', UAE_VISA_TYPES, lang)}</div>
            <p class="err" data-err="visa_type" hidden>${esc(t.errVisaType)}</p>
          </div>
          <div class="sub" data-visa="gcc" hidden>
            <span class="sub-label">${esc(t.fVisaCategory)} <span class="req">*</span></span>
            <div class="seg seg-4">${segOptions('visa_category', UAE_GCC_CATEGORIES, lang)}</div>
            <p class="err" data-err="visa_category" hidden>${esc(t.errVisaCategory)}</p>
          </div>
        </div>
      </fieldset>
      <fieldset class="fs stay-fs" data-show-if="hotel">
        <legend>${esc(t.stayFs)}</legend>
        <div class="stay-box">
          <div class="sub">
            <span class="sub-label">${esc(t.fStayType)} <span class="req">*</span></span>
            <div class="seg">${segOptions('stay_type', STAY_TYPES, lang)}</div>
            <p class="err" data-err="stay_type" hidden>${esc(t.errStayType)}</p>
          </div>
          <div class="sub" data-stay="hotel" hidden>
            <span class="sub-label">${esc(t.fHotelStars)} <span class="req">*</span></span>
            <div class="seg seg-4">${segOptions('hotel_stars', HOTEL_STARS, lang)}</div>
            <p class="err" data-err="hotel_stars" hidden>${esc(t.errHotelStars)}</p>
          </div>
          <div class="field rooms-field"><label for="f-rooms">${esc(t.fHotelRooms)}</label>
            <div class="stepper"><button type="button" data-step="-1" aria-label="${esc(t.less)}">−</button><input id="f-rooms" name="hotel_rooms" type="number" inputmode="numeric" min="1" max="20" value="1"><button type="button" data-step="1" aria-label="${esc(t.more)}">+</button></div></div>
        </div>
      </fieldset>
      <fieldset class="fs flight-fs" data-show-if="flights">
        <legend>${esc(t.flightFs)}</legend>
        <div class="stay-box">
          <div class="field"><label for="f-from">${esc(t.fFlightFrom)}</label>
            <input id="f-from" name="flight_from" type="text" maxlength="80" value="${esc(t.fFlightFromDefault)}" placeholder="${esc(t.fFlightFromHint)}" autocomplete="off"></div>
          <div class="sub">
            <span class="sub-label">${esc(t.fFlightTrip)}</span>
            <div class="seg">${segOptions('flight_trip', FLIGHT_TRIPS, lang, 'return')}</div>
          </div>
          <div class="sub">
            <span class="sub-label">${esc(t.fFlightClass)}</span>
            <div class="seg seg-3">${segOptions('flight_class', FLIGHT_CLASSES, lang, 'economy')}</div>
          </div>
          <div class="sub">
            <span class="sub-label">${esc(t.fFlightTime)}</span>
            <div class="seg seg-5">${segOptions('flight_time', FLIGHT_TIMES, lang, 'any')}</div>
          </div>
        </div>
      </fieldset>
      <div class="field">
        <label for="f-dest">${esc(t.fDestination)}</label>
        <input id="f-dest" name="destination" type="text" placeholder="${esc(t.fDestinationHint)}" value="${esc(preset.destination || '')}" autocomplete="off">
      </div>
      <div class="row2">
        <div class="field"><label for="f-depart">${esc(t.fDepart)}</label><input id="f-depart" name="depart_date" type="date"></div>
        <div class="field" data-return><label for="f-return">${esc(t.fReturn)}</label><input id="f-return" name="return_date" type="date"></div>
      </div>
      <fieldset class="fs travellers">
        <legend>${esc(t.fTravellers)}</legend>
        <div class="row3">
          <div class="field"><label for="f-adults">${esc(t.fAdults)}</label>
            <div class="stepper"><button type="button" data-step="-1" aria-label="${esc(t.less)}">−</button><input id="f-adults" name="adults" type="number" inputmode="numeric" min="1" max="50" value="${preset.adults || 2}"><button type="button" data-step="1" aria-label="${esc(t.more)}">+</button></div></div>
          <div class="field"><label for="f-children">${esc(t.fChildren)}</label>
            <div class="stepper"><button type="button" data-step="-1" aria-label="${esc(t.less)}">−</button><input id="f-children" name="children" type="number" inputmode="numeric" min="0" max="50" value="0"><button type="button" data-step="1" aria-label="${esc(t.more)}">+</button></div></div>
          <div class="field"><label for="f-infants">${esc(t.fInfants)} <small>${esc(t.fInfantsHint)}</small></label>
            <div class="stepper"><button type="button" data-step="-1" aria-label="${esc(t.less)}">−</button><input id="f-infants" name="infants" type="number" inputmode="numeric" min="0" max="20" value="0"><button type="button" data-step="1" aria-label="${esc(t.more)}">+</button></div></div>
        </div>
      </fieldset>
      <fieldset class="fs">
        <legend>${esc(t.fPayment)}</legend>
        <div class="seg">
          <label><input type="radio" name="payment" value="full" checked><span>${esc(t.payFull)}</span></label>
          <label><input type="radio" name="payment" value="installments"${preset.installments ? ' checked' : ''}><span>${esc(t.payInstall)}</span></label>
        </div>
        <p class="pay-hint">${installmentMark(22)}<span>${esc(t.payInstallHint(partner(ctx)))}${appLinksInline(ctx)}</span></p>
      </fieldset>
      <div class="field"><label for="f-name">${esc(t.fName)} <span class="req">*</span></label><input id="f-name" name="name" type="text" autocomplete="name" required><p class="err" data-err="name" hidden>${esc(t.errName)}</p></div>
      <div class="field"><label for="f-phone">${esc(t.fPhone)} <span class="req">*</span></label><input id="f-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" dir="ltr" placeholder="${esc(t.fPhoneHint)}" required><p class="err" data-err="phone" hidden>${esc(t.errPhone)}</p></div>
      <div class="field"><label for="f-nat">${esc(t.fNationality)} <span class="req">*</span></label><select id="f-nat" name="nationality" required data-combo data-ph="${esc(t.comboType)}" data-none="${esc(t.comboNone)}"><option value="">${esc(t.fNationalityPick)}</option>${countryOptions(ctx, { popular: POPULAR_NATIONALITIES })}</select><p class="err" data-err="nationality" hidden>${esc(t.errNationality)}</p></div>
      <div class="field"><label for="f-email">${esc(t.fEmail)}</label><input id="f-email" name="email" type="email" autocomplete="email" dir="ltr"></div>
      <div class="field"><label for="f-notes">${esc(t.fNotes)}</label><textarea id="f-notes" name="notes" rows="3" placeholder="${esc(t.fNotesHint)}"></textarea></div>
      <p class="err err-form" data-err="form" hidden>${esc(t.errGeneric)}</p>
      <button class="btn btn-primary btn-block btn-lg" type="submit" data-label="${esc(t.submit)}" data-sending="${esc(t.sending)}">${esc(t.submit)}</button>
    </form>

    <div class="book-done" id="book-done" hidden tabindex="-1">
      <div class="done-mark" aria-hidden="true">${icon('check')}</div>
      <h2>${esc(t.doneTitle)}</h2>
      <p class="done-ref">${esc(t.doneRef)}: <b data-ref></b></p>
      <p>${esc(t.doneText)}</p>
      <a class="btn btn-wa" data-wa-summary href="#" target="_blank" rel="noopener">${icon('chat')}${esc(t.doneWa)}</a>
      <form class="rate" id="rate-form">
        <h3>${esc(t.rateTitle)}</h3>
        <div class="rate-stars" role="radiogroup" aria-label="${esc(t.rateHint)}">
          ${[1, 2, 3, 4, 5].map((n) => `<label><input type="radio" name="rating" value="${n}"><span aria-hidden="true">${icon('star')}</span><span class="visually-hidden">${esc(t.stars(n))}</span></label>`).join('')}
        </div>
        <label class="visually-hidden" for="r-comment">${esc(t.rateComment)}</label>
        <textarea id="r-comment" name="comment" rows="3" placeholder="${esc(t.rateComment)}"></textarea>
        <p class="err" data-err="rating" hidden>${esc(t.rateErr)}</p>
        <button class="btn btn-outline" type="submit">${esc(t.rateSubmit)}</button>
      </form>
      <p class="rate-thanks" id="rate-thanks" hidden>${icon('check')}${esc(t.rateThanks)}</p>
      ${(() => { const g = googleRating(ctx); return g ? `<p class="g-nudge"><a href="${esc(g.write)}" target="_blank" rel="noopener">${icon('star')}${esc(t.googleNudge)}</a></p>` : ''; })()}
    </div>
  </div></section>
  <script type="application/json" id="wa-number">${JSON.stringify(String(ctx.settings.whatsapp || '').replace(/\D/g, ''))}</script>`;
  return layout(ctx, { title: t.bookTitle, description: t.bookText, body, pageClass: 'page-book' });
}

export function notFoundPage(ctx) {
  const { t, L } = ctx;
  const body = `<section class="nf"><div class="wrap narrow">
    <p class="nf-code" aria-hidden="true">404</p>
    <h1>${esc(t.notFoundTitle)}</h1>
    <p>${esc(t.notFoundText)}</p>
    <div class="hero-ctas"><a class="btn btn-primary" href="${L('/packages')}">${esc(t.heroCta2)}</a><a class="btn btn-outline" href="${L('/')}">${esc(t.backHome)}</a></div>
  </div></section>`;
  return layout(ctx, { title: t.notFoundTitle, body, noindex: true, pageClass: 'page-404' });
}

export { waLink };
