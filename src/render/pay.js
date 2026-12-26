// صفحة الدفع للعميل وإيصال الدفع

import { esc, fmtPrice } from '../util.js';
import { layout, waHref, partner } from './layout.js';
import { icon } from './icons.js';
import { receiptNo } from '../payments.js';

const S = {
  ar: {
    title: 'دفع لحجزك',
    receiptTitle: 'إيصال دفع',
    forBooking: (ref) => `طلب دفع لحجز رقم ${ref}`,
    name: 'الاسم',
    total: 'إجمالي الحجز',
    paidBefore: 'مدفوع سابقاً',
    after: 'الباقي بعد هذه الدفعة',
    payBtn: (a) => `ادفع ${a} بالبطاقة`,
    secure: 'الدفع يتم في صفحة ثواني الآمنة، المرخّصة من البنك المركزي العُماني. بيانات بطاقتك لا تمر على موقعنا.',
    cards: 'بطاقات الخصم والائتمان',
    test: 'وضع تجريبي: لن يُخصم أي مبلغ من البطاقة.',
    help: 'عندك سؤال عن الدفع؟',
    helpLink: 'راسلنا على واتساب',
    notReady: 'الدفع بالبطاقة غير متاح حالياً. راسلنا على واتساب ونرتب معك طريقة الدفع.',
    cancelled: 'رابط الدفع هذا لم يعد صالحاً. إذا كنت تريد إكمال الدفع راسلنا على واتساب ونرسل لك رابطاً جديداً.',
    notDone: 'لم تكتمل عملية الدفع. تقدر تحاول مرة أخرى.',
    canceledNotice: 'ألغيت عملية الدفع ولم يُسجَّل أي مبلغ.',
    unverified: 'لم نتمكن من التأكد من حالة الدفع الآن. إذا خُصم المبلغ من بطاقتك سيظهر الإيصال هنا خلال دقائق، أو راسلنا على واتساب.',
    errorStart: 'تعذر فتح صفحة الدفع الآن. حاول مرة أخرى بعد قليل.',
    paidHead: 'تم الدفع',
    paidThanks: (n) => `شكراً ${n}، وصلتنا دفعتك.`,
    receiptNo: 'رقم الإيصال',
    date: 'التاريخ',
    booking: 'رقم الحجز',
    method: 'طريقة الدفع',
    desc: 'الوصف',
    totalPaid: 'إجمالي المدفوع',
    remaining: 'الباقي',
    print: 'طباعة الإيصال',
    keep: 'احتفظ بهذا الرابط، هو إيصالك.',
    waPaid: (ref) => `السلام عليكم، دفعت دفعة لحجزي رقم ${ref}`,
    waPay: (ref) => `السلام عليكم، عندي سؤال عن الدفع لحجزي رقم ${ref}`,
    methods: { card: 'بطاقة عبر ثواني', pos: 'بطاقة في المكتب', cash: 'نقداً', transfer: 'تحويل بنكي', installment: 'تقسيط', other: 'أخرى' },
    agency: 'مكتب المثال للسفر والسياحة',
  },
  en: {
    title: 'Pay for your booking',
    receiptTitle: 'Payment receipt',
    forBooking: (ref) => `Payment request for booking ${ref}`,
    name: 'Name',
    total: 'Booking total',
    paidBefore: 'Paid before',
    after: 'Left after this payment',
    payBtn: (a) => `Pay ${a} by card`,
    secure: 'Payment happens on the secure Thawani page, licensed by the Central Bank of Oman. Your card details never pass through our website.',
    cards: 'Debit and credit cards',
    test: 'Test mode: no money will be charged.',
    help: 'Question about the payment?',
    helpLink: 'Message us on WhatsApp',
    notReady: 'Card payment is not available right now. Message us on WhatsApp and we will arrange the payment with you.',
    cancelled: 'This payment link is no longer valid. Message us on WhatsApp and we will send you a new one.',
    notDone: 'The payment was not completed. You can try again.',
    canceledNotice: 'The payment was cancelled and nothing was recorded.',
    unverified: 'We could not confirm the payment yet. If your card was charged, the receipt will appear here within minutes, or message us on WhatsApp.',
    errorStart: 'The payment page could not be opened right now. Please try again shortly.',
    paidHead: 'Paid',
    paidThanks: (n) => `Thank you ${n}, we received your payment.`,
    receiptNo: 'Receipt no.',
    date: 'Date',
    booking: 'Booking',
    method: 'Payment method',
    desc: 'Description',
    totalPaid: 'Total paid',
    remaining: 'Left to pay',
    print: 'Print receipt',
    keep: 'Keep this link, it is your receipt.',
    waPaid: (ref) => `Hello, I made a payment for booking ${ref}`,
    waPay: (ref) => `Hello, I have a question about paying for booking ${ref}`,
    methods: { card: 'Card via Thawani', pos: 'Card at the office', cash: 'Cash', transfer: 'Bank transfer', installment: 'Installments', other: 'Other' },
    agency: 'Demo Travel Agency',
  },
};

function fmtWhen(v, lang) {
  const d = new Date(String(v || '').replace(' ', 'T') + 'Z');
  if (isNaN(d)) return '';
  return new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'ar-OM-u-nu-latn', {
    timeZone: 'Asia/Muscat', day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit',
  }).format(d);
}

const line = (k, v, cls = '') => (v === '' || v === null || v === undefined ? '' : `<div${cls ? ` class="${cls}"` : ''}><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`);

export function payPage(ctx, { payment, booking, summary, notice = '', noticeKind = 'info', th }) {
  const { lang } = ctx;
  const s = S[lang];
  const amt = (v) => fmtPrice(v, lang);
  const first = String(booking.name || '').trim().split(/\s+/)[0] || '';
  const desc = payment.note || booking.package_title || '';
  const methodLabel = payment.method === 'installment' ? `${s.methods.installment} (${partner(ctx)})` : s.methods[payment.method] || s.methods.other;
  const help = `<p class="pay-help">${esc(s.help)} <a href="${esc(waHref(ctx, (payment.status === 'paid' ? s.waPaid : s.waPay)(booking.ref)))}" target="_blank" rel="noopener">${esc(s.helpLink)}</a></p>`;
  const brand = `<div class="pay-brand"><img src="/assets/img/logo-mark.webp" width="129" height="38" alt=""><div><strong>${esc(s.agency)}</strong><span dir="ltr">${esc(ctx.settings.phone1 || '')}</span></div></div>`;
  const noticeHtml = notice ? `<p class="pay-notice ${noticeKind}" role="status">${esc(notice)}</p>` : '';

  let card;
  if (payment.status === 'paid') {
    card = `<article class="pay-card receipt">
      ${brand}
      <header class="pay-head ok">
        <span class="pay-ok" aria-hidden="true">${icon('check')}</span>
        <p class="pay-kicker">${esc(s.paidHead)}</p>
        <p class="pay-amount">${esc(amt(payment.amount))}</p>
        <p class="pay-for">${esc(s.paidThanks(first))}</p>
      </header>
      <dl class="pay-lines">
        ${line(s.receiptNo, receiptNo(payment.id))}
        ${line(s.date, fmtWhen(payment.paid_at || payment.created_at, lang))}
        ${line(s.booking, booking.ref)}
        ${line(s.name, booking.name)}
        ${line(s.desc, desc)}
        ${line(s.method, methodLabel)}
        ${summary.total !== null ? line(s.total, amt(summary.total)) : ''}
        ${line(s.totalPaid, amt(summary.paid))}
        ${summary.remaining !== null ? line(s.remaining, amt(summary.remaining), 'strong') : ''}
      </dl>
      <div class="pay-actions">
        <button class="btn btn-outline" type="button" data-print>${icon('printer')}${esc(s.print)}</button>
      </div>
      <p class="pay-keep">${esc(s.keep)}</p>
    </article>`;
  } else {
    const left = summary.total === null ? null : Math.max(summary.total - summary.paid - Number(payment.amount), 0);
    const usable = payment.status === 'pending';
    card = `<article class="pay-card">
      ${brand}
      <header class="pay-head">
        <p class="pay-kicker">${esc(s.forBooking(booking.ref))}</p>
        <p class="pay-amount">${esc(amt(payment.amount))}</p>
        ${desc ? `<p class="pay-for">${esc(desc)}</p>` : ''}
      </header>
      ${noticeHtml}
      <dl class="pay-lines">
        ${line(s.name, first)}
        ${summary.total !== null ? line(s.total, amt(summary.total)) : ''}
        ${summary.paid ? line(s.paidBefore, amt(summary.paid)) : ''}
        ${!usable
          ? (summary.remaining !== null ? line(s.remaining, amt(summary.remaining)) : '')
          : (left !== null ? line(s.after, amt(left)) : '')}
      </dl>
      ${!usable ? `<p class="pay-notice warn">${esc(s.cancelled)}</p>` : th.enabled ? `
      ${th.live ? '' : `<p class="pay-test">${esc(s.test)}</p>`}
      <form class="pay-form" method="post" action="${esc(ctx.L(`/pay/${payment.token}/checkout`))}">
        <button class="btn btn-primary btn-lg btn-block" type="submit">${icon('lock')}${esc(s.payBtn(amt(payment.amount)))}</button>
      </form>
      <p class="pay-secure">${icon('card')}<span>${esc(s.cards)}. ${esc(s.secure)}</span></p>` : `<p class="pay-notice warn">${esc(s.notReady)}</p>`}
    </article>`;
  }

  const body = `<section class="pay"><div class="wrap pay-wrap">${card}${help}</div></section>`;
  return layout(ctx, {
    title: payment.status === 'paid' ? s.receiptTitle : s.title,
    body,
    noindex: true,
    hideFloat: true,
    pageClass: 'page-pay',
  });
}

export const payStrings = S;
