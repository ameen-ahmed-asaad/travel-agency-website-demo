// صفحة الدفع الفوري: العميل يختار العدد ويكتب اسمه ورقمه، والسعر الكلي يطلع تلقائياً، وبعدها "ادفع الآن"
// السعر المعروض هنا للعرض فقط، والمبلغ الحقيقي يتحسب في السيرفر من قاعدة البيانات

import { esc, fmtPrice, imgUrl, parseImages } from '../util.js';
import { layout, waHref } from './layout.js';
import { icon } from './icons.js';
import { LIMITS } from '../instant.js';

const S = {
  ar: {
    title: 'الدفع الفوري',
    kicker: 'احجز وادفع الآن',
    perPerson: 'السعر للشخص',
    adult: 'بالغ', child: 'طفل', infant: 'رضيع',
    childHint: '(من سنتين إلى 11 سنة)', infantHint: '(أقل من سنتين)',
    travellers: 'عدد الأشخاص',
    less: 'إنقاص', more: 'زيادة',
    name: 'الاسم الكامل', phone: 'رقم الهاتف', phoneHint: 'مثال: 9xxxxxxx',
    total: 'المجموع',
    pay: 'ادفع الآن',
    errName: 'اكتب اسمك', errPhone: 'اكتب رقم هاتف صحيح', errInfants: 'كل رضيع يحتاج شخص بالغ معه',
    errTotal: 'تأكد من عدد الأشخاص',
    errStart: 'تعذر فتح صفحة الدفع الآن. حاول مرة أخرى بعد قليل.',
    errBusy: 'وصلتنا طلبات كثيرة الحين. حاول بعد شوي، أو راسلنا على واتساب.',
    errFast: 'تأكد من البيانات واضغط "ادفع الآن" مرة ثانية.',
    secure: 'الدفع في صفحة ثواني الآمنة، المرخّصة من البنك المركزي العُماني. بيانات بطاقتك لا تمر على موقعنا.',
    after: 'بعد الدفع يتأكد حجزك تلقائياً ويطلع لك الإيصال مباشرة.',
    test: 'وضع تجريبي: لن يُخصم أي مبلغ من البطاقة.',
    help: 'عندك سؤال قبل الدفع؟', helpLink: 'راسلنا على واتساب',
    waAsk: (n) => `السلام عليكم، عندي سؤال عن ${n}`,
    agency: 'مكتب المثال للسفر والسياحة',
  },
  en: {
    title: 'Pay now',
    kicker: 'Book and pay now',
    perPerson: 'Price per person',
    adult: 'Adult', child: 'Child', infant: 'Infant',
    childHint: '(2 to 11 years)', infantHint: '(under 2)',
    travellers: 'Number of people',
    less: 'Fewer', more: 'More',
    name: 'Full name', phone: 'Phone number', phoneHint: 'e.g. +968 9xxxxxxx',
    total: 'Total',
    pay: 'Pay now',
    errName: 'Enter your name', errPhone: 'Enter a valid phone number', errInfants: 'Each infant needs an adult with them',
    errTotal: 'Check the number of people',
    errStart: 'The payment page could not be opened right now. Please try again shortly.',
    errBusy: 'We are receiving many requests right now. Please try again shortly, or message us on WhatsApp.',
    errFast: 'Check your details and press "Pay now" again.',
    secure: 'Payment happens on the secure Thawani page, licensed by the Central Bank of Oman. Your card details never pass through our website.',
    after: 'After payment your booking is confirmed automatically and your receipt appears right away.',
    test: 'Test mode: no money will be charged.',
    help: 'Question before paying?', helpLink: 'Message us on WhatsApp',
    waAsk: (n) => `Hello, I have a question about ${n}`,
    agency: 'Demo Travel Agency',
  },
};

export function checkoutPage(ctx, { kind, row, title, prices, values = {}, errors = {}, notice = '', live = false }) {
  const { lang, L, settings } = ctx;
  const s = S[lang];
  const amt = (v) => fmtPrice(v, lang);
  const img = kind === 'package'
    ? ((lang === 'en' && row.image_en) || parseImages(row.images)[0] || '')
    : ((lang === 'en' && row.image_en) || row.image || '');
  const v = { adults: 1, children: 0, infants: 0, name: '', phone: '', ...values };
  const total = prices.adult * v.adults + prices.child * v.children + prices.infant * v.infants;

  const stepper = (key, label, hint, [min, max], price) => `<div class="field co-trav">
      <label for="co-${key}">${esc(label)}${hint ? ` <small>${esc(hint)}</small>` : ''}<span class="co-each">${esc(amt(price))}</span></label>
      <div class="stepper"><button type="button" data-step="-1" aria-label="${esc(s.less)}">−</button><input id="co-${key}" name="${key}" type="number" inputmode="numeric" min="${min}" max="${max}" value="${esc(v[key])}" required><button type="button" data-step="1" aria-label="${esc(s.more)}">+</button></div>
    </div>`;
  const err = (k, msg) => `<p class="err" data-err="${k}"${errors[k] ? '' : ' hidden'}>${esc(msg)}</p>`;

  const body = `<section class="pay checkout"><div class="wrap pay-wrap">
  <article class="pay-card">
    <div class="pay-brand"><img src="/assets/img/logo-mark.webp" width="129" height="38" alt=""><div><strong>${esc(s.agency)}</strong><span dir="ltr">${esc(settings.phone1 || '')}</span></div></div>
    <header class="co-head">
      ${img ? `<img class="co-img" src="${esc(imgUrl(img, true))}" alt="" loading="eager" decoding="async">` : ''}
      <div><p class="pay-kicker">${esc(s.kicker)}</p><h1 class="co-title">${esc(title)}</h1></div>
    </header>
    ${notice ? `<p class="pay-notice warn" role="alert">${esc(notice)}</p>` : ''}
    <form class="co-form" method="post" action="${esc(L(`/checkout/${kind}/${row.id}`))}" data-co novalidate
      data-prices="${esc(JSON.stringify(prices))}" data-lang="${lang}">
      <fieldset class="fs travellers">
        <legend>${esc(s.travellers)} <small>${esc(s.perPerson)}</small></legend>
        <div class="row3">
          ${stepper('adults', s.adult, '', LIMITS.adults, prices.adult)}
          ${stepper('children', s.child, s.childHint, LIMITS.children, prices.child)}
          ${stepper('infants', s.infant, s.infantHint, LIMITS.infants, prices.infant)}
        </div>
        ${err('infants', s.errInfants)}${err('total', s.errTotal)}
      </fieldset>
      <div class="field">
        <label for="co-name">${esc(s.name)} <span class="req">*</span></label>
        <input id="co-name" name="name" type="text" autocomplete="name" required maxlength="120" value="${esc(v.name)}"${errors.name ? ' aria-invalid="true"' : ''}>
        ${err('name', s.errName)}
      </div>
      <div class="field">
        <label for="co-phone">${esc(s.phone)} <span class="req">*</span></label>
        <input id="co-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" dir="ltr" required maxlength="40" placeholder="${esc(s.phoneHint)}" value="${esc(v.phone)}"${errors.phone ? ' aria-invalid="true"' : ''}>
        ${err('phone', s.errPhone)}
      </div>
      <div class="hp" aria-hidden="true"><label>Company<input name="company" tabindex="-1" autocomplete="off"></label></div>
      <input type="hidden" name="t0" value="">
      <div class="co-total" aria-live="polite"><span>${esc(s.total)}</span><output data-total>${esc(amt(total))}</output></div>
      ${live ? '' : `<p class="pay-test">${esc(s.test)}</p>`}
      <button class="btn btn-primary btn-lg btn-block co-pay" type="submit">${icon('lock')}<span>${esc(s.pay)}</span></button>
      <p class="co-after">${icon('check')}<span>${esc(s.after)}</span></p>
      <p class="pay-secure">${icon('card')}<span>${esc(s.secure)}</span></p>
    </form>
  </article>
  <p class="pay-help">${esc(s.help)} <a href="${esc(waHref(ctx, s.waAsk(title)))}" target="_blank" rel="noopener">${esc(s.helpLink)}</a></p>
</div></section>`;

  return layout(ctx, { title: `${s.title}: ${title}`, body, noindex: true, hideFloat: true, pageClass: 'page-pay page-checkout' });
}

export const checkoutStrings = S;
