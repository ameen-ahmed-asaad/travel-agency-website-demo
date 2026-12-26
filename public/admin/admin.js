// لوحة تحكم مكتب المثال
(() => {
  'use strict';
  const app = document.getElementById('app');
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const normDigits = (v) => String(v ?? '').replace(/[٠-٩]/g, (c) => c.charCodeAt(0) - 0x0660).replace(/[۰-۹]/g, (c) => c.charCodeAt(0) - 0x06f0).replace(/٫/g, '.');
  const fmt = (n) => (n === null || n === undefined || n === '' ? '' : `${Number(n)} ر.ع`);
  const omr = (n) => `${Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 3 })} ر.ع`;
  const waNum = (phone) => { const d = normDigits(phone).replace(/\D/g, ''); return d.length === 8 ? `968${d}` : d; };
  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); } catch {
      const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select(); document.execCommand('copy'); t.remove();
    }
    toast('تم نسخ الرابط');
  }
  const randomId = (len = 12) => { const a = 'abcdefghijkmnpqrstuvwxyz23456789'; return [...crypto.getRandomValues(new Uint8Array(len))].map((b) => a[b % a.length]).join(''); };
  const thumbUrl = (id) => (id ? `/i/${id}-t.webp` : '');
  const fullUrl = (id) => (id ? `/i/${id}.webp` : '');
  // التاريخ المخزن بتوقيت UTC يُعرض بتوقيت مسقط
  const when = (v) => {
    const d = new Date(String(v || '').replace(' ', 'T') + 'Z');
    if (isNaN(d)) return String(v || '');
    return new Intl.DateTimeFormat('ar-OM-u-nu-latn', { timeZone: 'Asia/Muscat', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(d);
  };

  /* ---------- أيقونات ---------- */
  const P = {
    home: '<path d="M4 11 12 4l8 7v8.5a1 1 0 0 1-1 1h-4.5V15h-5v5.5H5a1 1 0 0 1-1-1z"/>',
    map: '<path d="M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6z"/><path d="M9 4v14M15 6v14"/>',
    plane: '<path d="M10.2 13.8 4 12l1.2-1.4 6 .4 3.6-4.2c.9-1 2.4-1.3 3.2-.5.8.8.5 2.3-.5 3.2L13.3 13l.4 6-1.4 1.2-1.8-6.2-3.3 2.8.2 2.2-1 .9-1.3-2.9-2.9-1.3.9-1 2.2.2z"/>',
    megaphone: '<path d="M4 10v4a1 1 0 0 0 1 1h2l5 4V5L7 9H5a1 1 0 0 0-1 1z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/>',
    calendar: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
    star: '<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 17l-5.2 2.7 1-5.9-4.3-4.1 5.9-.8z"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    more: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-12M9 7V4h6v3"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M3 3l18 18M10.6 6A9.7 9.7 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-3 3.8M6.6 6.7C3.9 8.4 2.5 12 2.5 12S6 18.5 12 18.5a9 9 0 0 0 4.4-1.1M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    up: '<path d="m6 15 6-6 6 6"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    back: '<path d="m9 6 6 6-6 6"/>',
    ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    phone: '<path d="M6.5 3.5h3l1.5 4-2 1.3a10 10 0 0 0 6.2 6.2l1.3-2 4 1.5v3a2 2 0 0 1-2 2A16 16 0 0 1 4.5 5.5a2 2 0 0 1 2-2z"/>',
    chat: '<path d="M4 20l1.3-3.9A8 8 0 1 1 8 18.8z"/><path d="M9.2 8.6c0 3 2.5 6 5.6 6.4l1-1.4-1.6-1-1 .8a4 4 0 0 1-2.2-2.2l.8-1-1-1.6z"/>',
    image: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="m4 18 5-5 4 4 3-3 4 4"/>',
    check: '<path d="m5 12.5 4.2 4.2L19 7"/>',
    logout: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 8l-4 4 4 4M6 12h10"/>',
    translate: '<path d="M4 5h9M8.5 3v2M6 5c.8 3.4 3 6 6 7.5M11 5c-.9 3.6-3.4 6.5-7 8M13 20l4-9 4 9M14.5 17h5"/>',
    passport: '<rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="10" r="3"/><path d="M9 16h6"/>',
    wallet: '<path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3"/><rect x="4" y="8" width="16" height="11" rx="2"/><circle cx="16" cy="13.5" r="1"/>',
    card: '<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h3"/>',
    receipt: '<path d="M6 3.5h12v17l-2-1.3-2 1.3-2-1.3-2 1.3-2-1.3-2 1.3z"/><path d="M9 8h6M9 11.5h6M9 15h3.5"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14.3-4.9L4 8M4 4v4h4M4 13a8 8 0 0 0 14.3 4.9L20 16M20 20v-4h-4"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    fwd: '<path d="m15 6-6 6 6 6"/>',
    star2: '<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 17l-5.2 2.7 1-5.9-4.3-4.1 5.9-.8z"/>',
  };
  const icon = (n, fill = false) => `<svg class="ico" viewBox="0 0 24 24" width="24" height="24" fill="${fill ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ''}</svg>`;

  /* ---------- اتصال بالخادم ---------- */
  async function api(path, { method = 'GET', body, raw } = {}) {
    const res = await fetch(`/api/admin${path}`, {
      method,
      headers: raw ? { 'content-type': raw.type } : body ? { 'content-type': 'application/json' } : {},
      body: raw || (body ? JSON.stringify(body) : undefined),
      credentials: 'same-origin',
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401 && path !== '/login' && path !== '/password') { renderLogin(); throw new Error('unauthorized'); }
    if (!res.ok) { const e = new Error(data.error || 'error'); e.data = data; e.status = res.status; throw e; }
    return data;
  }

  let toastTimer;
  function toast(msg, error = false) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.toggle('error', error);
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
  }
  function confirmBox(text, okLabel = 'حذف', danger = okLabel === 'حذف') {
    const d = $('#confirm');
    $('#confirm-text').textContent = text;
    $('#confirm-ok').textContent = okLabel;
    $('#confirm-ok').className = `btn ${danger ? 'btn-danger' : 'btn-primary'}`;
    d.showModal();
    return new Promise((res) => d.addEventListener('close', () => res(d.returnValue === 'ok'), { once: true }));
  }

  /* ---------- معالجة الصور في المتصفح ---------- */
  async function loadBitmap(file) {
    try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch {
      return await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(file); });
    }
  }
  async function resize(bmp, max) {
    const w0 = bmp.width, h0 = bmp.height;
    const s = Math.min(1, max / Math.max(w0, h0));
    const c = document.createElement('canvas');
    c.width = Math.round(w0 * s); c.height = Math.round(h0 * s);
    const g = c.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(bmp, 0, 0, c.width, c.height);
    let blob = await new Promise((r) => c.toBlob(r, 'image/webp', 0.82));
    if (!blob || blob.type !== 'image/webp') blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.84));
    return blob;
  }
  async function uploadImage(file, { full = 1600, thumb = 800 } = {}) {
    const bmp = await loadBitmap(file);
    const id = randomId();
    const big = await resize(bmp, full);
    await api(`/upload?id=${id}&kind=full`, { method: 'POST', raw: big });
    if (thumb) {
      const small = await resize(bmp, thumb);
      await api(`/upload?id=${id}&kind=thumb`, { method: 'POST', raw: small });
    }
    return id;
  }

  /* ---------- الحقول ---------- */
  // الدفع الفوري: المكتب يكتب السعر مرة وحدة، والعميل يدفع بالبطاقة مباشرة
  const PAY_SECTION = { title: 'الدفع الفوري بالبطاقة', hint: 'اكتب السعر الحقيقي للشخص مرة وحدة، والعميل يختار العدد ويدفع فوراً، والحجز يتأكد تلقائياً. إذا تركتها فاضية يطلع زر الطلب العادي.', fields: [
    { row: [{ k: 'pay_adult', label: 'سعر البالغ (ر.ع)', type: 'num', opt: true, ph: 'مثال: 350' }, { k: 'pay_child', label: 'سعر الطفل (ر.ع)', type: 'num', opt: true, ph: 'مثال: 250' }] },
    { k: 'pay_infant', label: 'سعر الرضيع (ر.ع)', type: 'num', opt: true, ph: 'مثال: 50', hint: 'الطفل من سنتين إلى 11 سنة، والرضيع أقل من سنتين. لو الرضيع مجاني اكتب 0.' },
  ] };
  const CATS = [['family', 'عائلات'], ['couples', 'أزواج وشهر عسل'], ['solo', 'أفراد'], ['umrah', 'عمرة']];
  const FORMS = {
    packages: {
      one: 'الباقة', newTitle: 'باقة جديدة', saved: 'تم حفظ الباقة', added: 'تمت إضافة الباقة',
      sections: [
        { title: 'طريقة إضافة الباقة', fields: [{ k: 'poster', type: 'mode', def: 1, options: [[1, 'صورة إعلانية', 'الصورة فيها كل التفاصيل، ما تحتاج تكتب شي'], [0, 'تفاصيل مكتوبة', 'تكتب السعر والبرنامج والمشمولات']] }] },
        { title: 'صور الباقة', hint: 'أضف صورة واحدة على الأقل. أول صورة هي الغلاف، وتقدر ترفع حتى 12 صورة وتنضغط تلقائياً.', posterTitle: 'صورة الإعلان', posterHint: 'ارفع صورة الإعلان كما هي، وتظهر في الموقع كاملة بدون قص. تقدر تضيف أكثر من صورة.', fields: [{ k: 'images', type: 'images' }] },
        { title: 'الصورة بالإنجليزي', only: 'poster', hint: 'اختيارية: إذا عندك نفس الإعلان بالإنجليزي ارفعه هنا، ويظهر في الموقع الإنجليزي بدل العربي.', fields: [{ k: 'image_en', type: 'image1', label: 'صورة الإعلان بالإنجليزي', opt: true }] },
        { title: 'المعلومات الأساسية', fields: [
          { k: 'title_ar', label: 'اسم الباقة', req: 'details', ph: 'مثال: جورجيا الساحرة', posterHint: 'اختياري: اسم قصير يظهر تحت الصورة وفي رسالة واتساب، مثل "رحلات العمرة".' },
          { k: 'destination_ar', label: 'الوجهة', ph: 'مثال: تبليسي وباتومي، جورجيا', only: 'details' },
          { k: 'category', label: 'التصنيف', type: 'select', options: CATS },
          { row: [{ k: 'days', label: 'عدد الأيام', type: 'num' }, { k: 'nights', label: 'عدد الليالي', type: 'num' }], only: 'details' },
          { row: [{ k: 'price', label: 'السعر (ر.ع)', type: 'num' }, { k: 'old_price', label: 'السعر قبل الخصم', opt: true, type: 'num' }], only: 'details' },
          { k: 'price_note_ar', label: 'ملاحظة السعر', opt: true, ph: 'للشخص', hint: 'تظهر تحت السعر. إذا كتبت "السعر قبل الخصم" تظهر الباقة في صفحة العروض.', only: 'details' },
        ] },
        { title: 'تفاصيل الرحلة', only: 'details', fields: [
          { k: 'summary_ar', label: 'وصف مختصر', type: 'textarea', rows: 3, ph: 'جملتان أو ثلاث عن الرحلة' },
          { k: 'program_ar', label: 'برنامج الرحلة', type: 'textarea', rows: 6, hint: 'اكتب كل يوم في سطر مستقل.', ph: 'الوصول إلى تبليسي والاستقبال في المطار\nجولة في المدينة القديمة\n...' },
          { k: 'includes_ar', label: 'تشمل الباقة', type: 'textarea', rows: 5, hint: 'كل بند في سطر.', ph: 'تذاكر الطيران\nالإقامة 5 ليالٍ مع الإفطار\nالاستقبال والتوديع' },
          { k: 'excludes_ar', label: 'لا تشمل', type: 'textarea', rows: 3, hint: 'كل بند في سطر.', ph: 'التأشيرة\nالمصاريف الشخصية' },
        ] },
        PAY_SECTION,
        { title: 'خيارات العرض', fields: [
          { k: 'visible', type: 'switch', label: 'ظاهرة في الموقع', def: 1 },
          { k: 'featured', type: 'switch', label: 'تظهر في الصفحة الرئيسية', sub: 'وفي لوحة "رحلات هذا الموسم"', def: 1 },
          { k: 'installments', type: 'switch', label: 'متاحة بالتقسيط', def: 1 },
        ] },
        { title: 'النسخة الإنجليزية', en: true, only: 'details', hint: 'اختيارية. إذا تركتها فارغة يظهر النص العربي في الصفحة الإنجليزية.', fields: [
          { k: 'title_en', label: 'Package name' }, { k: 'destination_en', label: 'Destination' }, { k: 'price_note_en', label: 'Price note', ph: 'per person' },
          { k: 'summary_en', label: 'Short description', type: 'textarea', rows: 3 }, { k: 'program_en', label: 'Itinerary (one day per line)', type: 'textarea', rows: 5 },
          { k: 'includes_en', label: 'Included (one per line)', type: 'textarea', rows: 4 }, { k: 'excludes_en', label: 'Not included (one per line)', type: 'textarea', rows: 3 },
        ] },
      ],
    },
    flights: {
      one: 'عرض الطيران', newTitle: 'عرض طيران جديد', saved: 'تم حفظ عرض الطيران', added: 'تمت إضافة عرض الطيران',
      sections: [
        { title: 'طريقة الإضافة', fields: [{ k: 'poster', type: 'mode', def: 1, options: [[1, 'صورة إعلانية', 'الصورة فيها كل التفاصيل، ما تحتاج تكتب شي'], [0, 'تفاصيل مكتوبة', 'تكتب الوجهة والسعر وشركة الطيران']] }] },
        { title: 'صورة الوجهة', posterTitle: 'صورة الإعلان', hint: 'اختيارية.', posterHint: 'ارفع صورة الإعلان كما هي، وتظهر في الموقع كاملة بدون قص.', fields: [{ k: 'image', type: 'image1' }] },
        { title: 'الصورة بالإنجليزي', only: 'poster', hint: 'اختيارية: إذا عندك نفس الإعلان بالإنجليزي ارفعه هنا، ويظهر في الموقع الإنجليزي بدل العربي.', fields: [{ k: 'image_en', type: 'image1', label: 'صورة الإعلان بالإنجليزي', opt: true }] },
        { title: 'الرحلة', fields: [
          { row: [{ k: 'from_ar', label: 'من', ph: 'مسقط', def: 'مسقط', only: 'details' }, { k: 'to_ar', label: 'إلى', req: 'details', ph: 'إسطنبول', posterHint: 'اختياري: الوجهة، وتظهر تحت الصورة وتنكتب في طلب الحجز.' }] },
          { k: 'airline', label: 'شركة الطيران', opt: true, ph: 'مثال: الطيران العماني', only: 'details' },
          { k: 'trip_type', label: 'نوع التذكرة', type: 'select', options: [['return', 'ذهاب وعودة'], ['oneway', 'ذهاب فقط']], only: 'details' },
          { row: [{ k: 'price', label: 'السعر يبدأ من (ر.ع)', type: 'num' }, { k: 'valid_until', label: 'صالح حتى', type: 'date', opt: true }], only: 'details' },
          { k: 'note_ar', label: 'ملاحظة', opt: true, ph: 'مثال: يشمل 30 كغ أمتعة', hint: 'العرض يختفي تلقائياً بعد تاريخ "صالح حتى".', only: 'details' },
          { k: 'visible', type: 'switch', label: 'ظاهر في الموقع', def: 1 },
        ] },
        { title: 'النسخة الإنجليزية', en: true, only: 'details', hint: 'اختيارية.', fields: [
          { row: [{ k: 'from_en', label: 'From', ph: 'Muscat', def: 'Muscat' }, { k: 'to_en', label: 'To' }] }, { k: 'note_en', label: 'Note' },
        ] },
      ],
    },
    visas: {
      one: 'التأشيرة', newTitle: 'تأشيرة جديدة', saved: 'تم حفظ التأشيرة', added: 'تمت إضافة التأشيرة',
      sections: [
        { title: 'طريقة الإضافة', fields: [{ k: 'poster', type: 'mode', def: 1, options: [[1, 'صورة إعلانية', 'الصورة فيها كل التفاصيل، ما تحتاج تكتب شي'], [0, 'تفاصيل مكتوبة', 'تكتب المدة والسعر والمتطلبات']] }] },
        { title: 'صورة الدولة', posterTitle: 'صورة الإعلان', hint: 'اختيارية.', posterHint: 'ارفع صورة الإعلان كما هي، وتظهر في الموقع كاملة بدون قص.', fields: [{ k: 'image', type: 'image1' }] },
        { title: 'الصورة بالإنجليزي', only: 'poster', hint: 'اختيارية: إذا عندك نفس الإعلان بالإنجليزي ارفعه هنا، ويظهر في الموقع الإنجليزي بدل العربي.', fields: [{ k: 'image_en', type: 'image1', label: 'صورة الإعلان بالإنجليزي', opt: true }] },
        { title: 'التأشيرة', fields: [
          { k: 'country_ar', label: 'الدولة', req: 'details', ph: 'مثال: شنغن (أوروبا)', posterHint: 'اختياري: اسم الدولة، ويظهر تحت الصورة ويختار الدولة في طلب التأشيرة.' },
          { k: 'type_ar', label: 'نوع التأشيرة', opt: true, ph: 'مثال: سياحية، دخول متعدد', only: 'details' },
          { row: [{ k: 'processing_ar', label: 'مدة الإنجاز', opt: true, ph: 'مثال: 10 أيام عمل' }, { k: 'stay_ar', label: 'مدة الإقامة', opt: true, ph: 'مثال: حتى 90 يوماً' }], only: 'details' },
          { row: [{ k: 'price', label: 'السعر (ر.ع)', type: 'num', opt: true }, { k: 'price_note_ar', label: 'ملاحظة السعر', opt: true, ph: 'مثال: رسوم الخدمة' }], only: 'details' },
          { k: 'requirements_ar', label: 'المتطلبات', type: 'textarea', rows: 5, opt: true, hint: 'كل متطلب في سطر.', ph: 'جواز ساري 6 أشهر\nصورتان بخلفية بيضاء\nكشف حساب بنكي', only: 'details' },
          { k: 'visible', type: 'switch', label: 'ظاهرة في الموقع', def: 1 },
        ] },
        PAY_SECTION,
        { title: 'النسخة الإنجليزية', en: true, only: 'details', hint: 'اختيارية.', fields: [
          { k: 'country_en', label: 'Country' }, { k: 'type_en', label: 'Visa type' },
          { row: [{ k: 'processing_en', label: 'Processing time' }, { k: 'stay_en', label: 'Length of stay' }] },
          { k: 'price_note_en', label: 'Price note' }, { k: 'requirements_en', label: 'Requirements (one per line)', type: 'textarea', rows: 4 },
        ] },
      ],
    },
    ads: {
      one: 'الإعلان', newTitle: 'إعلان جديد', saved: 'تم حفظ الإعلان', added: 'تمت إضافة الإعلان',
      sections: [
        { title: 'طريقة الإضافة', fields: [{ k: 'poster', type: 'mode', def: 1, options: [[1, 'صورة إعلانية', 'الصورة فيها كل الكلام، وتظهر كاملة بدون نص فوقها'], [0, 'تفاصيل مكتوبة', 'صورة خلفية وعليها عنوان ونص تكتبه']] }] },
        { title: 'صورة الإعلان', hint: 'اختيارية: تظهر خلف العنوان.', posterHint: 'ارفع صورة الإعلان كما هي، وتظهر في الموقع كاملة بدون قص.', fields: [{ k: 'image', type: 'image1' }] },
        { title: 'الصورة بالإنجليزي', only: 'poster', hint: 'اختيارية: إذا عندك نفس الإعلان بالإنجليزي ارفعه هنا، ويظهر في الموقع الإنجليزي بدل العربي.', fields: [{ k: 'image_en', type: 'image1', label: 'صورة الإعلان بالإنجليزي', opt: true }] },
        { title: 'الإعلان', hint: 'يظهر في صفحة العروض.', fields: [
          { k: 'title_ar', label: 'العنوان', req: 'details', ph: 'مثال: تأشيرة شنغن خلال أسبوعين', posterHint: 'اختياري: وصف قصير للصورة، ما يظهر فوقها.' },
          { k: 'text_ar', label: 'النص', type: 'textarea', rows: 2, opt: true, only: 'details' },
          { k: 'link', label: 'عند الضغط على الإعلان', type: 'link' },
          { k: 'visible', type: 'switch', label: 'ظاهر في الموقع', def: 1 },
        ] },
        { title: 'النسخة الإنجليزية', en: true, only: 'details', hint: 'اختيارية.', fields: [{ k: 'title_en', label: 'Title' }, { k: 'text_en', label: 'Text', type: 'textarea', rows: 2 }] },
      ],
    },
  };

  /* ---------- الحالة والتنقل ---------- */
  const state = { me: null, settings: null, cache: {} };
  const TABS = [
    { href: '#/', label: 'الرئيسية', icon: 'home', match: /^#\/?$/ },
    { href: '#/packages', label: 'الباقات', icon: 'map', match: /^#\/packages/ },
    { href: '#/flights', label: 'الطيران', icon: 'plane', match: /^#\/flights/, desk: true },
    { href: '#/visas', label: 'التأشيرات', icon: 'passport', match: /^#\/visas/, desk: true },
    { href: '#/ads', label: 'الإعلانات', icon: 'megaphone', match: /^#\/ads/, desk: true },
    { href: '#/bookings', label: 'الحجوزات', icon: 'calendar', match: /^#\/bookings?(\/|$)/, badge: 'newBookings' },
    { href: '#/accounting', label: 'المحاسبة', icon: 'wallet', match: /^#\/accounting/ },
    { href: '#/reviews', label: 'التقييمات', icon: 'star', match: /^#\/reviews/, badge: 'pendingReviews', desk: true },
    { href: '#/settings', label: 'الإعدادات', icon: 'gear', match: /^#\/settings/, desk: true },
    { href: '#/more', label: 'المزيد', icon: 'more', match: /^#\/(more|flights|visas|ads|settings|reviews)/, badge: 'pendingReviews', mob: true },
  ];

  function shell(title, content, { back } = {}) {
    const h = location.hash || '#/';
    const counts = (state.me && state.me.counts) || {};
    const desk = innerWidth >= 900;
    const tabs = TABS.filter((t) => (desk ? !t.mob : !t.desk)).map((t) => {
      const n = t.badge ? counts[t.badge] : 0;
      return `<a class="tab" href="${t.href}"${t.match.test(h) ? ' aria-current="page"' : ''}>${icon(t.icon)}<span>${t.label}</span>${n ? `<b class="badge">${n}</b>` : ''}</a>`;
    }).join('');
    app.innerHTML = `<div class="shell">
      <nav class="tabs" aria-label="أقسام لوحة التحكم">${tabs}</nav>
      <div class="content">
        <header class="topbar"><div class="wrap topbar-row">
          ${back ? `<a class="icon-btn back" href="${back}" aria-label="رجوع">${icon('back')}</a>` : ''}
          <h1>${esc(title)}</h1>
          <a class="icon-btn" href="/" target="_blank" rel="noopener" aria-label="عرض الموقع">${icon('ext')}</a>
        </div></header>
        <main class="view wrap">${content}</main>
      </div>
    </div>`;
    scrollTo(0, 0);
  }

  async function refreshMe() {
    state.me = await api('/me');
    return state.me;
  }

  async function router() {
    const h = location.hash || '#/';
    const parts = h.replace(/^#\/?/, '').split('/').filter(Boolean);
    try {
      if (!state.me) await refreshMe();
      const [a, b] = parts;
      if (!a) return viewHome();
      if (['packages', 'flights', 'ads', 'visas'].includes(a)) return b ? viewForm(a, b) : viewList(a);
      if (a === 'bookings') return viewBookings(b || '');
      if (a === 'booking' && b) return viewBooking(b);
      if (a === 'accounting') return viewAccounting(b || '');
      if (a === 'reviews') return viewReviews();
      if (a === 'settings') return viewSettings();
      if (a === 'more') return viewMore();
      return viewHome();
    } catch (e) {
      if (e.message !== 'unauthorized') { console.error(e); toast('تعذر تحميل البيانات. تأكد من الاتصال.', true); }
    }
  }
  addEventListener('hashchange', router);
  let lastDesk = innerWidth >= 900;
  addEventListener('resize', () => { const d = innerWidth >= 900; if (d !== lastDesk) { lastDesk = d; router(); } });

  /* ---------- الدخول ---------- */
  function renderLogin() {
    state.me = null;
    app.innerHTML = `<div class="login"><form id="login-form">
      <img src="/assets/img/logo-mark.webp" alt="مكتب المثال" width="143" height="46">
      <h1>لوحة التحكم</h1>
      <p>أدخل كلمة المرور للمتابعة</p>
      <div class="field"><label for="pw">كلمة المرور</label><input id="pw" type="password" autocomplete="current-password" required></div>
      <p class="err" id="login-err" hidden></p>
      <button class="btn btn-primary btn-block btn-lg" type="submit">دخول</button>
    </form></div>`;
    const f = $('#login-form');
    $('#pw').focus();
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = $('button', f);
      btn.disabled = true;
      try {
        await api('/login', { method: 'POST', body: { password: $('#pw').value } });
        await refreshMe();
        if (!location.hash || location.hash === '#/login') location.hash = '#/';
        router();
      } catch (err) {
        const el = $('#login-err');
        el.hidden = false;
        el.textContent = err.status === 429 ? 'محاولات كثيرة. انتظر 15 دقيقة ثم حاول مرة أخرى.' : 'كلمة المرور غير صحيحة.';
        btn.disabled = false;
      }
    });
  }

  /* ---------- الرئيسية ---------- */
  async function viewHome() {
    const me = await refreshMe();
    const c = me.counts;
    if (!state.settings) state.settings = (await api('/settings')).settings;
    const s = state.settings;
    const notes = [];
    if (!me.email.configured || !(s.notify_email || s.email)) {
      notes.push(`إشعارات الحجز بالإيميل غير مفعّلة بعد، لكن كل الحجوزات محفوظة في <a href="#/bookings">صفحة الحجوزات</a>.${!(s.notify_email || s.email) ? ' أضف إيميل استقبال الحجوزات من <a href="#/settings">الإعدادات</a>.' : ''}`);
    }
    shell('لوحة التحكم', `
      <p class="greet">أهلاً بك في مكتب المثال</p>
      <div class="quick">
        <a class="primary" href="#/packages/new">${icon('plus')}إضافة باقة جديدة</a>
        <a href="#/flights/new">${icon('plane')}عرض طيران</a>
        <a href="#/visas/new">${icon('passport')}تأشيرة</a>
        <a href="#/ads/new">${icon('megaphone')}إعلان جديد</a>
      </div>
      <div class="stats">
        <a class="stat${c.newBookings ? ' alert' : ''}" href="#/bookings/new"><strong>${c.newBookings}</strong><span>حجوزات جديدة</span></a>
        <a class="stat${c.pendingReviews ? ' alert' : ''}" href="#/reviews"><strong>${c.pendingReviews}</strong><span>تقييمات تنتظر المراجعة</span></a>
        <a class="stat" href="#/accounting"><strong>${esc(omr(c.collectedMonth))}</strong><span>المحصّل هذا الشهر</span></a>
        <a class="stat" href="#/packages"><strong>${c.packages}</strong><span>باقات</span></a>
      </div>
      ${notes.map((n) => `<p class="note">${n}</p>`).join('')}
      <div id="visits-box"><h2 class="sec-title">زوار الموقع</h2><p class="muted-s">جارٍ تحميل الإحصائيات…</p></div>
    `);
    try {
      const v = await api('/visits');
      const box = $('#visits-box');
      if (box) box.innerHTML = visitsHtml(v);
    } catch {
      const box = $('#visits-box');
      if (box) box.innerHTML = '<h2 class="sec-title">زوار الموقع</h2><p class="muted-s">تعذر تحميل الإحصائيات الآن.</p>';
    }
  }

  /* ---------- زوار الموقع ---------- */
  const SRC = { direct: 'مباشر (رابط محفوظ أو واتساب)', instagram: 'إنستغرام', facebook: 'فيسبوك', google: 'جوجل', whatsapp: 'واتساب', tiktok: 'تيك توك', snapchat: 'سناب شات', x: 'إكس (تويتر)', search: 'محركات بحث أخرى', other: 'مواقع أخرى' };
  const DEV = { mobile: 'جوال', desktop: 'كمبيوتر', tablet: 'تابلت' };
  const PAGES = { '/': 'الرئيسية', '/packages': 'الباقات', '/offers': 'العروض', '/flights': 'الطيران', '/visas': 'التأشيرات', '/services': 'الخدمات', '/about': 'من نحن', '/contact': 'تواصل معنا', '/reviews': 'التقييمات', '/book': 'نموذج الحجز' };
  const pageName = (p) => {
    const en = p === '/en' || p.startsWith('/en/');
    const base = en ? p.slice(3) || '/' : p;
    let name = PAGES[base];
    if (!name && base.startsWith('/packages/')) {
      const id = Number(base.split('/')[2]);
      const pk = (state.cache.packages || []).find((x) => x.id === id);
      name = `باقة: ${pk ? pk.title_ar || 'باقة بصورة إعلانية' : decodeURIComponent(base.split('/')[2] || '').replace(/^\d+-/, '').replace(/-/g, ' ')}`;
    }
    return `${name || p}${en ? ' (إنجليزي)' : ''}`;
  };
  const dayFmt = new Intl.DateTimeFormat('ar', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  const dayLong = (d) => dayFmt.format(new Date(`${d}T00:00:00Z`));
  const visitorsWord = (n) => (n === 1 ? 'زائر واحد' : n === 2 ? 'زائرين' : n >= 3 && n <= 10 ? `${n} زوار` : `${n} زائر`);
  function visitsHtml(v) {
    const trend = (cur, prev, label) => {
      if (!prev) return '';
      const d = Math.round(((cur - prev) / prev) * 100);
      return `<small class="trend ${d >= 0 ? 'up' : 'down'}">${d >= 0 ? '▲' : '▼'} ${Math.abs(d)}٪ ${label}</small>`;
    };
    const tiles = `<div class="stats stats-4">
      <div class="stat"><strong>${v.today.visitors}</strong><span>زائر اليوم</span></div>
      <div class="stat"><strong>${v.calWeek.visitors}</strong><span>زيارة هذا الأسبوع (من السبت)</span></div>
      <div class="stat"><strong>${v.calHalf.visitors}</strong><span>زيارة خلال 6 أشهر</span></div>
      <div class="stat"><strong>${v.calWeek.views}</strong><span>صفحة تصفحوها هذا الأسبوع</span></div>
    </div>`;
    const rows = v.days.slice(-14);
    const ceil = niceCeil(Math.max(...rows.map((x) => x.visitors), 0));
    const last = rows[rows.length - 1].day;
    const bars = rows.map((x) => {
      const h = ceil ? Math.max((x.visitors / ceil) * 100, x.visitors ? 2 : 0) : 0;
      const tip = `${dayLong(x.day)}: ${visitorsWord(x.visitors)}`;
      return `<div class="vbar${x.day === last ? ' cur' : ''}" tabindex="0" style="--h:${h.toFixed(1)}%" data-tip="${esc(tip)}" aria-label="${esc(tip)}">
        ${x.day === last && x.visitors ? `<b>${x.visitors}</b>` : ''}<span class="vbar-x">${Number(x.day.slice(8))}</span></div>`;
    }).join('');
    const chart = `<section class="card chart-card"><h2>الزوار يومياً (آخر 14 يوماً)</h2>
      <div class="vchart"><div class="vchart-axis" aria-hidden="true"><span>${ceil}</span><span>0</span></div><div class="vchart-bars" style="grid-template-columns:repeat(${rows.length},1fr)">${bars}</div></div>
      <p class="muted-s">الأرقام تحت الأعمدة هي يوم الشهر، وآخر عمود هو اليوم.</p></section>`;
    const totalDev = v.devices.reduce((a, x) => a + x.n, 0);
    const devLine = totalDev ? `<p class="muted-s">الأجهزة في آخر 30 يوماً: ${v.devices.map((x) => `${DEV[x.device] || x.device} ${Math.round((x.n / totalDev) * 100)}٪`).join('، ')}</p>` : '';
    return `<h2 class="sec-title">زوار الموقع</h2>
      ${tiles}
      <div class="chart-grid">
        ${chart}
        ${hbars('من وين جاء الزوار (آخر 30 يوماً)', v.sources, (x) => SRC[x.source] || x.source, 'تظهر هنا مصادر الزوار: إنستغرام، جوجل، واتساب وغيرها.')}
      </div>
      <div class="chart-grid">
        ${hbars('أكثر الصفحات زيارة (آخر 30 يوماً)', v.pages, (x) => pageName(x.path), 'تظهر هنا الصفحات الأكثر زيارة.')}
        <section class="card" style="align-content:start">
          <h2>كيف نحسب الزوار</h2>
          <p class="muted-s">الزيارة = جهاز واحد في اليوم، مهما فتح صفحات. لو نفس الشخص رجع يوم ثاني تنحسب زيارة جديدة.</p>
          <p class="muted-s">ما تنحسب زياراتك وأنت مسجّل دخول في لوحة التحكم، ولا محركات البحث والروبوتات. ما نحفظ أرقام IP ولا نستخدم كوكيز.</p>
          ${devLine}
        </section>
      </div>`;
  }

  function viewMore() {
    shell('المزيد', `<div class="items">
      ${[['#/reviews', 'star', 'التقييمات', (state.me && state.me.counts.pendingReviews) || 0], ['#/flights', 'plane', 'عروض الطيران'], ['#/visas', 'passport', 'التأشيرات'], ['#/ads', 'megaphone', 'الإعلانات'], ['#/settings', 'gear', 'الإعدادات ومعلومات التواصل']].map(([h, i, l, n]) =>
        `<a class="item no-thumb" href="${h}" style="text-decoration:none"><div class="item-main" style="display:flex;gap:12px;align-items:center;color:var(--petrol);font-weight:600">${icon(i)}${l}${n ? `<b class="badge" style="position:static;margin-inline-start:auto">${n}</b>` : ''}</div></a>`).join('')}
      <a class="item no-thumb" href="/" target="_blank" rel="noopener" style="text-decoration:none"><div class="item-main" style="display:flex;gap:12px;align-items:center;color:var(--petrol);font-weight:600">${icon('ext')}عرض الموقع</div></a>
      <button class="item no-thumb" id="logout" style="text-align:start;cursor:pointer"><div class="item-main" style="display:flex;gap:12px;align-items:center;color:var(--danger);font-weight:600">${icon('logout')}تسجيل الخروج</div></button>
    </div>`);
    $('#logout').addEventListener('click', logout);
  }
  async function logout() {
    await api('/logout', { method: 'POST' }).catch(() => {});
    renderLogin();
  }

  /* ---------- القوائم ---------- */
  const LIST_TITLES = { packages: ['الباقات', 'إضافة باقة'], flights: ['عروض الطيران', 'إضافة عرض'], ads: ['الإعلانات', 'إضافة إعلان'], visas: ['التأشيرات', 'إضافة تأشيرة'] };

  async function viewList(table) {
    const { items } = await api(`/${table}`);
    state.cache[table] = items;
    const [title, addLabel] = LIST_TITLES[table];
    const row = (it, i) => {
      let thumb = '', main = '', sub = '';
      if (table === 'packages') {
        const imgs = safeImgs(it.images);
        thumb = imgs[0] ? `<img class="thumb" src="${thumbUrl(imgs[0])}" alt="" loading="lazy">` : `<span class="thumb">${icon('image')}</span>`;
        main = it.title_ar || 'باقة بصورة إعلانية';
        sub = [it.poster ? 'صورة إعلانية' : fmt(it.price), it.old_price ? 'عرض' : '', it.featured ? 'في الرئيسية' : ''].filter(Boolean).join('، ');
      } else if (table === 'flights') {
        thumb = it.image ? `<img class="thumb" src="${thumbUrl(it.image)}" alt="" loading="lazy">` : `<span class="thumb">${icon('plane')}</span>`;
        main = it.poster && !it.to_ar ? 'عرض طيران بصورة إعلانية' : `${it.from_ar || 'مسقط'} ← ${it.to_ar}`;
        sub = it.poster ? 'صورة إعلانية' : [fmt(it.price), it.airline, it.valid_until ? `حتى ${it.valid_until}` : ''].filter(Boolean).join('، ');
      } else if (table === 'visas') {
        thumb = it.image ? `<img class="thumb" src="${thumbUrl(it.image)}" alt="" loading="lazy">` : `<span class="thumb">${icon('passport')}</span>`;
        main = it.country_ar || 'تأشيرة بصورة إعلانية';
        sub = it.poster ? 'صورة إعلانية' : [fmt(it.price), it.type_ar, it.processing_ar].filter(Boolean).join('، ');
      } else {
        thumb = it.image ? `<img class="thumb" src="${thumbUrl(it.image)}" alt="" loading="lazy">` : `<span class="thumb">${icon('megaphone')}</span>`;
        main = it.title_ar || 'إعلان بصورة';
        sub = it.poster ? 'صورة إعلانية' : it.text_ar || '';
      }
      return `<div class="item${it.visible ? '' : ' hidden-item'}" data-id="${it.id}">
        ${thumb}
        <div class="item-main"><div class="item-title">${esc(main)}</div><div class="item-sub">${it.visible ? '' : '<span class="pill hidden">مخفي</span> '}${esc(sub)}</div></div>
        <div class="item-actions">
          <a class="mini" href="#/${table}/${it.id}">${icon('edit')}تعديل</a>
          <button class="mini${it.visible ? '' : ' on'}" data-act="toggle">${icon(it.visible ? 'eyeOff' : 'eye')}${it.visible ? 'إخفاء' : 'إظهار'}</button>
          <button class="mini" data-act="up" aria-label="تحريك للأعلى"${i === 0 ? ' disabled' : ''}>${icon('up')}</button>
          <button class="mini" data-act="down" aria-label="تحريك للأسفل"${i === items.length - 1 ? ' disabled' : ''}>${icon('down')}</button>
          <span class="spacer"></span>
          <button class="mini danger" data-act="delete" aria-label="حذف">${icon('trash')}</button>
        </div>
      </div>`;
    };
    shell(title, `
      <div class="list-head"><h2>${items.length ? countLabel(items.length, table) : ''}</h2>
      <a class="btn btn-primary btn-sm" href="#/${table}/new">${icon('plus')}${addLabel}</a></div>
      ${items.length ? `<div class="items">${items.map(row).join('')}</div>` : `<div class="empty-admin"><p>لا يوجد شيء هنا بعد.</p><a class="btn btn-primary" href="#/${table}/new">${icon('plus')}${addLabel}</a></div>`}
    `);
    $$('.item [data-act]').forEach((b) => b.addEventListener('click', async () => {
      const el = b.closest('.item');
      const id = Number(el.dataset.id);
      const act = b.dataset.act;
      const it = items.find((x) => x.id === id);
      try {
        if (act === 'toggle') {
          await api(`/${table}/${id}/toggle`, { method: 'POST', body: { field: 'visible' } });
          toast(it.visible ? 'تم الإخفاء من الموقع' : 'أصبح ظاهراً في الموقع');
          return viewList(table);
        }
        if (act === 'up' || act === 'down') {
          const order = items.map((x) => x.id);
          const i = order.indexOf(id);
          const j = act === 'up' ? i - 1 : i + 1;
          if (j < 0 || j >= order.length) return;
          [order[i], order[j]] = [order[j], order[i]];
          await api(`/${table}/order`, { method: 'POST', body: { order } });
          return viewList(table);
        }
        if (act === 'delete') {
          const name = table === 'flights' ? `${it.from_ar} ← ${it.to_ar}` : table === 'visas' ? it.country_ar : it.title_ar;
          if (!(await confirmBox(`حذف "${name}" نهائياً؟ لا يمكن التراجع.`))) return;
          await api(`/${table}/${id}`, { method: 'DELETE' });
          toast('تم الحذف');
          return viewList(table);
        }
      } catch { toast('تعذر تنفيذ العملية', true); }
    }));
  }
  // العدد مع المعدود: [واحد، اثنان، 3-10 (جمع)، 11+ (مفرد)]
  const arCount = (n, w) => (n === 1 ? w[0] : n === 2 ? w[1] : `${n} ${n <= 10 ? w[2] : w[3]}`);
  // العدد مع المعدود بالعربي: باقة واحدة، باقتان، 3 باقات، 11 باقة
  function countLabel(n, table) {
    const w = { packages: ['باقة واحدة', 'باقتان', 'باقات', 'باقة'], flights: ['عرض واحد', 'عرضان', 'عروض', 'عرضاً'], ads: ['إعلان واحد', 'إعلانان', 'إعلانات', 'إعلاناً'], visas: ['تأشيرة واحدة', 'تأشيرتان', 'تأشيرات', 'تأشيرة'] }[table];
    if (n === 1) return w[0];
    if (n === 2) return w[1];
    return `${n} ${n <= 10 ? w[2] : w[3]}`;
  }
  const safeImgs = (v) => { try { const a = JSON.parse(v || '[]'); return Array.isArray(a) ? a : []; } catch { return []; } };

  /* ---------- النماذج ---------- */
  async function viewForm(table, idStr) {
    const isNew = idStr === 'new';
    const spec = FORMS[table];
    let item = {};
    if (!isNew) item = (await api(`/${table}/${idStr}`)).item;
    let pkgs = [];
    if (table === 'ads') pkgs = state.cache.packages || (await api('/packages')).items;
    if (!state.settings) state.settings = (await api('/settings')).settings;
    const val = (f) => (item[f.k] ?? (isNew && f.def !== undefined ? f.def : ''));
    let images = table === 'packages' ? safeImgs(item.images) : [];
    // صور مفردة حسب المفتاح (image لصورة الإعلان/الوجهة، image_en للنسخة الإنجليزية من صورة الباقة)
    const singles = {};
    spec.sections.flatMap((s) => s.fields.flatMap((f) => f.row || [f])).filter((f) => f.type === 'image1').forEach((f) => { singles[f.k] = item[f.k] || ''; });
    const hasMode = spec.sections.some((s) => s.fields.some((f) => f.type === 'mode'));
    const isPoster = () => hasMode && Number(($('input[name="poster"]:checked', form) || {}).value) === 1;

    const onlyAttr = (x) => (x.only ? ` data-only="${x.only}"` : '');
    const fieldHtml = (f) => {
      if (f.row) return `<div class="row2"${onlyAttr(f)}>${f.row.map(fieldHtml).join('')}</div>`;
      if (f.only) return fieldHtml({ ...f, only: undefined }).replace(/^<(\w+)/, `<$1${onlyAttr(f)}`);
      const id = `f-${f.k}`;
      const reqMark = f.req === 'details' ? ' <span class="req" data-only="details">*</span><span class="opt" data-only="poster"> (اختياري)</span>' : f.req ? ' <span class="req">*</span>' : '';
      const label = f.label ? `<label for="${id}">${esc(f.label)}${reqMark}${f.opt ? ' <span class="opt">(اختياري)</span>' : ''}</label>` : '';
      const hint = (f.hint ? `<p class="hint"${f.posterHint ? ' data-only="details"' : ''}>${esc(f.hint)}</p>` : '') + (f.posterHint ? `<p class="hint" data-only="poster">${esc(f.posterHint)}</p>` : '');
      const ph = f.ph ? ` placeholder="${esc(f.ph)}"` : '';
      switch (f.type) {
        case 'images': return `<div class="imgs" id="imgs"></div>`;
        case 'image1': return `<div class="field">${label}<div class="imgs" data-img1="${f.k}"></div></div>`;
        case 'mode': return `<div class="mode-pick">${f.options.map(([v, l, sub]) => `<label class="mode-opt"><input type="radio" name="${f.k}" value="${v}"${String(item[f.k] ?? (isNew ? f.def : 0)) === String(v) ? ' checked' : ''}><span><b>${esc(l)}</b><small>${esc(sub)}</small></span></label>`).join('')}</div>`;
        case 'switch': return `<label class="switch"><span>${esc(f.label)}${f.sub ? `<small>${esc(f.sub)}</small>` : ''}</span><input type="checkbox" name="${f.k}"${Number(val(f)) ? ' checked' : ''}></label>`;
        case 'select': return `<div class="field">${label}<select id="${id}" name="${f.k}">${f.options.map(([v, l]) => `<option value="${v}"${String(val(f) || f.options[0][0]) === v ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>${hint}</div>`;
        case 'textarea': return `<div class="field">${label}<textarea id="${id}" name="${f.k}" rows="${f.rows || 3}"${ph}>${esc(val(f))}</textarea>${hint}</div>`;
        case 'num': return `<div class="field">${label}<input id="${id}" name="${f.k}" type="text" inputmode="decimal" dir="ltr" value="${esc(val(f))}"${ph}>${hint}</div>`;
        case 'date': return `<div class="field">${label}<input id="${id}" name="${f.k}" type="date" value="${esc(val(f))}">${hint}</div>`;
        case 'link': {
          const cur = val(f);
          const wa = `https://wa.me/${(state.settings.whatsapp || '').replace(/\D/g, '')}`;
          const opts = [['', 'لا شيء'], ['/book', 'صفحة الحجز'], ['/offers', 'صفحة العروض'], ['/packages', 'كل الباقات'], [wa, 'محادثة واتساب'],
            ...pkgs.map((p) => [`/packages/${p.id}-${p.slug}`, `باقة: ${p.title_ar}`])];
          if (cur && !opts.some(([v]) => v === cur)) opts.push([cur, cur]);
          return `<div class="field">${label}<select id="${id}" name="${f.k}">${opts.map(([v, l]) => `<option value="${esc(v)}"${cur === v ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></div>`;
        }
        default: return `<div class="field">${label}<input id="${id}" name="${f.k}" type="text" value="${esc(val(f))}"${ph}${f.req ? ' required' : ''}${f.k.endsWith('_en') ? ' dir="ltr"' : ''}>${hint}</div>`;
      }
    };
    const sectionHtml = (s) => s.en
      ? `<section class="card"${onlyAttr(s)}><details${!isNew && s.fields.some((f) => (f.row ? f.row : [f]).some((x) => item[x.k])) ? ' open' : ''}><summary>${esc(s.title)} <span class="opt" style="font-weight:400;color:var(--muted);font-size:.85rem">(اختياري)</span></summary>
          <div class="form" dir="ltr" lang="en">
            <p class="hint" dir="rtl" lang="ar" style="color:var(--muted);font-size:.88rem">${esc(s.hint || '')}</p>
            <button type="button" class="btn btn-ghost btn-sm" id="translate" dir="rtl">${icon('translate')}ترجمة تلقائية من العربي</button>
            ${s.fields.map(fieldHtml).join('')}
          </div></details></section>`
      : `<section class="card"${onlyAttr(s)}>${s.posterTitle
          ? `<h2 data-only="details">${esc(s.title)}</h2><h2 data-only="poster">${esc(s.posterTitle)}</h2>`
          : `<h2>${esc(s.title)}</h2>`}${s.hint ? `<p class="hint" style="color:var(--muted);font-size:.9rem;margin-top:-8px"${s.posterHint ? ' data-only="details"' : ''}>${esc(s.hint)}</p>` : ''}${s.posterHint ? `<p class="hint" style="color:var(--muted);font-size:.9rem;margin-top:-8px" data-only="poster">${esc(s.posterHint)}</p>` : ''}${s.fields.map(fieldHtml).join('')}</section>`;

    shell(isNew ? spec.newTitle : `تعديل ${spec.one}`, `
      <form class="form form-narrow" id="edit-form" novalidate>
        ${spec.sections.map(sectionHtml).join('')}
        <div class="savebar">
          <button class="btn btn-primary" type="submit">${icon('check')}حفظ</button>
          ${!isNew && table === 'packages' ? `<a class="btn btn-ghost" href="/packages/${item.id}-${esc(item.slug)}" target="_blank" rel="noopener">${icon('ext')}عرض</a>` : ''}
        </div>
      </form>`, { back: `#/${table}` });

    const form = $('#edit-form');

    // صور الباقة
    const imgsBox = $('#imgs');
    const renderImgs = () => {
      if (!imgsBox) return;
      imgsBox.innerHTML = images.map((id, i) => `<div class="img-cell" data-i="${i}">
          <img src="${thumbUrl(id)}" alt="">${i === 0 ? '<span class="cover">الغلاف</span>' : ''}
          <div class="img-tools">
            <button type="button" data-a="first" aria-label="اجعلها الغلاف"${i === 0 ? ' disabled style="visibility:hidden"' : ''}>${icon('star2', true)}</button>
            <button type="button" class="del" data-a="del" aria-label="حذف الصورة">${icon('trash')}</button>
          </div></div>`).join('') +
        (images.length < 12 ? `<label class="img-add">${icon('plus')}<span>إضافة صور</span><input type="file" accept="image/*" multiple></label>` : '');
      $$('[data-a]', imgsBox).forEach((b) => b.addEventListener('click', () => {
        const i = Number(b.closest('.img-cell').dataset.i);
        if (b.dataset.a === 'del') images.splice(i, 1);
        if (b.dataset.a === 'first') images.unshift(images.splice(i, 1)[0]);
        renderImgs();
      }));
      const inp = $('input[type=file]', imgsBox);
      inp && inp.addEventListener('change', async () => {
        const files = [...inp.files].slice(0, 12 - images.length);
        const add = $('.img-add', imgsBox);
        files.forEach(() => add.insertAdjacentHTML('beforebegin', '<div class="img-cell loading"></div>'));
        for (const file of files) {
          try { images.push(await uploadImage(file)); } catch { toast('تعذر رفع إحدى الصور', true); }
        }
        renderImgs();
      });
    };
    renderImgs();

    // الصور المفردة (صورة الإعلان، صورة الدولة، صورة الباقة بالإنجليزي)
    $$('[data-img1]', form).forEach((box) => {
      const k = box.dataset.img1;
      const render = () => {
        box.innerHTML = singles[k]
          ? `<div class="img-cell"><img src="${thumbUrl(singles[k])}" alt=""><div class="img-tools"><span></span><button type="button" class="del" aria-label="حذف الصورة">${icon('trash')}</button></div></div>`
          : `<label class="img-add">${icon('plus')}<span>اختر صورة</span><input type="file" accept="image/*"></label>`;
        const del = $('.del', box);
        del && del.addEventListener('click', () => { singles[k] = ''; render(); });
        const inp = $('input[type=file]', box);
        inp && inp.addEventListener('change', async () => {
          if (!inp.files[0]) return;
          box.innerHTML = '<div class="img-cell loading"></div>';
          try { singles[k] = await uploadImage(inp.files[0], k === 'image_en' || isPoster() ? {} : { full: 1400, thumb: 900 }); } catch { toast('تعذر رفع الصورة', true); }
          render();
        });
      };
      render();
    });

    // إظهار الحقول حسب طريقة إضافة الباقة
    const syncMode = () => {
      if (!hasMode) return;
      const poster = isPoster();
      $$('[data-only]', form).forEach((el) => { el.hidden = (el.dataset.only === 'poster') !== poster; });
    };
    form.addEventListener('change', (e) => { if (e.target.name === 'poster') syncMode(); });
    syncMode();

    // الترجمة التلقائية
    const tr = $('#translate');
    tr && tr.addEventListener('click', async () => {
      const pairs = [];
      $$('[name$="_en"]', form).forEach((en) => {
        const ar = form.elements[en.name.replace(/_en$/, '_ar')];
        if (ar && ar.value.trim() && !en.value.trim()) pairs.push([ar, en]);
      });
      if (!pairs.length) return toast('لا توجد حقول فارغة تحتاج ترجمة');
      tr.disabled = true;
      tr.lastChild.textContent = 'جارٍ الترجمة…';
      try {
        const { texts } = await api('/translate', { method: 'POST', body: { texts: pairs.map(([ar]) => ar.value) } });
        pairs.forEach(([, en], i) => { en.value = texts[i] || ''; });
        toast('تمت الترجمة. راجعها قبل الحفظ');
      } catch { toast('الترجمة غير متاحة الآن. اكتبها يدوياً أو اتركها فارغة', true); }
      tr.disabled = false;
      tr.lastChild.textContent = 'ترجمة تلقائية من العربي';
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = {};
      const all = spec.sections.flatMap((s) => s.fields.flatMap((f) => f.row || [f]));
      for (const f of all) {
        if (f.type === 'images') data.images = images;
        else if (f.type === 'image1') data[f.k] = singles[f.k];
        else if (f.type === 'mode') data[f.k] = Number(($(`input[name="${f.k}"]:checked`, form) || {}).value || 0);
        else if (f.type === 'switch') data[f.k] = form.elements[f.k].checked ? 1 : 0;
        else if (f.type === 'num') data[f.k] = normDigits(form.elements[f.k].value).trim();
        else data[f.k] = form.elements[f.k].value;
      }
      const poster = isPoster();
      const missing = all.find((f) => (f.req === true || (f.req === 'details' && !poster)) && !String(data[f.k] || '').trim());
      if (missing) {
        const el = form.elements[missing.k];
        el.setAttribute('aria-invalid', 'true');
        el.focus();
        return toast(`اكتب ${missing.label}`, true);
      }
      if ('pay_adult' in data) {
        const pv = ['pay_adult', 'pay_child', 'pay_infant'];
        const filled = pv.filter((k) => String(data[k]).trim() !== '');
        const bad = pv.find((k) => String(data[k]).trim() !== '' && !(Number(data[k]) >= 0));
        const missingPay = filled.length && filled.length < 3 ? pv.find((k) => String(data[k]).trim() === '') : '';
        const zeroAdult = !bad && filled.length === 3 && !(Number(data.pay_adult) > 0) ? 'pay_adult' : '';
        const badKey = bad || missingPay || zeroAdult;
        if (badKey) {
          const el = form.elements[badKey];
          el.setAttribute('aria-invalid', 'true');
          el.focus();
          return toast(bad ? 'اكتب السعر بالأرقام' : missingPay ? 'للدفع الفوري اكتب الأسعار الثلاثة (أو اتركها كلها فاضية)' : 'سعر البالغ لازم يكون أكبر من صفر', true);
        }
      }
      if (poster && !(table === 'packages' ? images.length : singles.image)) {
        ($('#imgs') || $('[data-img1="image"]')).scrollIntoView({ behavior: 'smooth', block: 'center' });
        return toast('ارفع صورة الإعلان أولاً', true);
      }
      if (table === 'packages' && !images.length) {
        const go = await confirmBox('الباقة بدون صور. الصور تخلي الباقة أجمل وتجذب العملاء. تحفظها بدون صور؟', 'حفظ بدون صور');
        if (!go) { $('#imgs').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
      }
      const btn = $('button[type=submit]', form);
      btn.disabled = true;
      try {
        if (isNew) await api(`/${table}`, { method: 'POST', body: data });
        else await api(`/${table}/${item.id}`, { method: 'PUT', body: data });
        toast(isNew ? spec.added : spec.saved);
        state.me = null;
        location.hash = `#/${table}`;
      } catch {
        btn.disabled = false;
        toast('تعذر الحفظ. حاول مرة أخرى', true);
      }
    });
  }

  /* ---------- الحجوزات ---------- */
  const STATUS = { new: 'جديد', contacted: 'تم التواصل', confirmed: 'مؤكد', cancelled: 'ملغي' };
  // حجز دفع فوري بدأ الدفع وما كمّله (ما يظهر في "الكل")
  const STATUS_LABEL = { ...STATUS, unpaid: 'لم يكمل الدفع' };
  const statusOptions = (cur) => (cur === 'unpaid' ? '<option value="unpaid" selected disabled>لم يكمل الدفع</option>' : '') + Object.entries(STATUS).map(([k, l]) => `<option value="${k}"${cur === k ? ' selected' : ''}>${l}</option>`).join('');
  const SVC = { flights: 'تذاكر طيران', visa: 'تأشيرة', package: 'برنامج سياحي', hotel: 'فندق أو شقة', transport: 'التنقلات', insurance: 'تأمين سفر', umrah: 'عمرة' };

  async function viewBookings(filter) {
    const { items } = await api(`/bookings${filter ? `?status=${filter}` : ''}`);
    const card = (b) => {
      const svc = safeImgs(b.services).map((k) => SVC[k] || k).join('، ');
      const digits = normDigits(b.phone).replace(/\D/g, '');
      const wa = digits.length === 8 ? `968${digits}` : digits;
      const tel = digits.length === 8 ? `+968${digits}` : `+${digits}`;
      const greet = encodeURIComponent(`السلام عليكم ${b.name.split(' ')[0]}، معك مكتب المثال للسفر والسياحة بخصوص طلبك ${b.ref}`);
      const rows = [
        ['الطلب', b.instant ? 'دفع فوري من الموقع' : ''], ['الخدمة', svc], ['الإقامة', b.stay_label], ['الطيران', b.flight_label], ['التأشيرة', b.visa_label], ['الجنسية', b.nationality_name], ['الباقة', b.package_title], ['باقة حسب الطلب', b.trip_label], ['الوجهة', b.destination], ['السفر', b.depart_date], ['العودة', b.return_date],
        ['المسافرون', b.travellers_label || `${b.adults} بالغ`], ['الدفع', b.payment === 'installments' ? 'بالتقسيط' : 'دفعة كاملة'],
        ['الإيميل', b.email], ['ملاحظات', b.notes], ['وصل الطلب', when(b.created_at)],
      ].filter(([, v]) => v);
      const total = b.total_amount === null || b.total_amount === undefined ? null : Number(b.total_amount);
      const paid = Number(b.paid_amount || 0);
      const rem = total === null ? null : Math.max(total - paid, 0);
      const money = total === null
        ? (paid ? `<div class="bk-money"><span>المدفوع ${esc(omr(paid))}</span><span class="muted-s">المبلغ الكلي لم يُحدد</span></div>` : '')
        : `<div class="bk-money"><span>المبلغ ${esc(omr(total))}</span><span>المدفوع ${esc(omr(paid))}</span><b class="${rem > 0.0005 ? 'due' : 'ok'}">${rem > 0.0005 ? `الباقي ${esc(omr(rem))}` : 'مدفوع بالكامل'}</b></div>`;
      return `<article class="bk" data-id="${b.id}">
        <div class="bk-top"><div><div class="bk-name">${esc(b.name)}</div><div class="bk-ref"><span>${esc(b.ref)}</span>  <span dir="ltr">${esc(b.phone)}</span></div></div><span class="pill ${b.status}">${STATUS_LABEL[b.status] || b.status}</span></div>
        <dl>${rows.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
        ${money}
        <a class="btn btn-ghost btn-sm" href="#/booking/${b.id}">${icon('wallet')}الحساب والدفع${b.pending_count ? ` <span class="pill pending">${b.pending_count === 1 ? 'رابط بانتظار الدفع' : `${arCount(b.pending_count, ['رابط', 'رابطان', 'روابط', 'رابطاً'])} بانتظار الدفع`}</span>` : ''}</a>
        <div class="item-actions" style="border-top:1px solid var(--line)">
          <a class="mini wa" href="https://wa.me/${wa}?text=${greet}" target="_blank" rel="noopener">${icon('chat')}واتساب</a>
          <a class="mini" href="tel:${tel}">${icon('phone')}اتصال</a>
          <select aria-label="حالة الطلب" data-status>${statusOptions(b.status)}</select>
          <span class="spacer"></span>
          <button class="mini danger" data-del aria-label="حذف الطلب">${icon('trash')}</button>
        </div>
      </article>`;
    };
    const filters = [['', 'الكل'], ...Object.entries(STATUS), ['unpaid', STATUS_LABEL.unpaid]];
    shell('الحجوزات', `
      <div class="filters">${filters.map(([k, l]) => `<button type="button" data-f="${k}" aria-pressed="${filter === k}">${l}</button>`).join('')}</div>
      ${items.length ? `<div class="items">${items.map(card).join('')}</div>` : `<div class="empty-admin"><p>${filter ? 'لا توجد طلبات بهذه الحالة.' : 'لم تصل طلبات حجز بعد. أول ما يحجز أحد من الموقع يظهر طلبه هنا.'}</p></div>`}
    `);
    $$('[data-f]').forEach((b) => b.addEventListener('click', () => { location.hash = `#/bookings${b.dataset.f ? '/' + b.dataset.f : ''}`; }));
    $$('[data-status]').forEach((s) => s.addEventListener('change', async () => {
      const id = s.closest('.bk').dataset.id;
      try {
        await api(`/bookings/${id}`, { method: 'PATCH', body: { status: s.value } });
        toast(`تم تغيير الحالة إلى: ${STATUS[s.value]}`);
        await refreshMe();
        viewBookings(filter);
      } catch { toast('تعذر تغيير الحالة', true); }
    }));
    $$('[data-del]').forEach((b) => b.addEventListener('click', async () => {
      if (!(await confirmBox('حذف طلب الحجز نهائياً؟'))) return;
      try {
        await api(`/bookings/${b.closest('.bk').dataset.id}`, { method: 'DELETE' });
      } catch (err) {
        return toast(err.data && err.data.error === 'has_payments' ? 'هذا الحجز عليه دفعات مسجلة فما ينحذف. غيّر حالته إلى "ملغي".' : 'تعذر الحذف', true);
      }
      toast('تم حذف الطلب');
      await refreshMe();
      viewBookings(filter);
    }));
  }

  /* ---------- حساب الحجز والدفع ---------- */
  const PSTATUS = { pending: 'بانتظار الدفع', paid: 'مدفوع', cancelled: 'ملغي' };
  const partnerName = () => (state.settings && state.settings.installment_partner_ar) || 'شركة التقسيط';
  const methodLabel = (m) => ({ card: 'بطاقة عبر ثواني', pos: 'بطاقة في المكتب', cash: 'نقداً', transfer: 'تحويل بنكي', installment: `تقسيط (${partnerName()})`, other: 'أخرى' }[m] || m);
  const RECORD_METHODS = ['cash', 'pos', 'transfer', 'installment', 'other'];

  function payMessage(b, p) {
    const first = String(b.name).trim().split(/\s+/)[0];
    const amt = Number(p.amount).toLocaleString('en-US', { maximumFractionDigits: 3 });
    if (p.status === 'paid') {
      return b.lang === 'en'
        ? `Hello ${first},\nWe received your payment of OMR ${amt} for booking ${b.ref}. Thank you.\nReceipt: ${p.link}`
        : `السلام عليكم ${first}،\nاستلمنا دفعة ${amt} ر.ع لحجزك رقم ${b.ref}. شكراً لك.\nالإيصال: ${p.link}`;
    }
    return b.lang === 'en'
      ? `Hello ${first},\nHere is the payment link for OMR ${amt} for your booking ${b.ref} with Demo Travel Agency:\n${p.link}\nCard payment is secured by Thawani.`
      : `السلام عليكم ${first}،\nهذا رابط دفع ${amt} ر.ع لحجزك رقم ${b.ref} لدى مكتب المثال للسفر والسياحة:\n${p.link}\nالدفع بالبطاقة آمن عبر ثواني.`;
  }

  async function viewBooking(id) {
    const [{ item: b, summary: sm, payments }] = await Promise.all([api(`/bookings/${id}`), state.settings ? null : api('/settings').then((r) => { state.settings = r.settings; })]);
    const pc = (state.me && state.me.payments) || {};
    const wa = waNum(b.phone);
    const svc = safeImgs(b.services).map((k) => SVC[k] || k).join('، ');
    const pct = sm.total ? Math.min(100, Math.round((sm.paid / sm.total) * 100)) : 0;
    const suggest = sm.remaining !== null && sm.remaining > 0 ? sm.remaining : '';
    const rows = [['الخدمة', svc], ['الإقامة', b.stay_label], ['الطيران', b.flight_label], ['التأشيرة', b.visa_label], ['الجنسية', b.nationality_name], ['الباقة', b.package_title], ['باقة حسب الطلب', b.trip_label], ['الوجهة', b.destination], ['السفر', b.depart_date],
      ['المسافرون', b.travellers_label || `${b.adults} بالغ`], ['طلب الدفع', b.payment === 'installments' ? 'بالتقسيط' : 'دفعة كاملة']].filter(([, v]) => v);

    const payRow = (p) => {
      const meta = [methodLabel(p.method), p.note, when(p.paid_at || p.created_at)].filter(Boolean).join('، ');
      const waHref = `https://wa.me/${wa}?text=${encodeURIComponent(payMessage(b, p))}`;
      let acts = '';
      if (p.status === 'pending') {
        acts = `<a class="mini wa" href="${waHref}" target="_blank" rel="noopener">${icon('chat')}إرسال</a>
          <button class="mini" data-copy="${esc(p.link)}">${icon('copy')}نسخ الرابط</button>
          <button class="mini" data-check="${p.id}">${icon('refresh')}تحديث الحالة</button>
          <span class="spacer"></span>
          <button class="mini danger" data-cancel="${p.id}">إلغاء الرابط</button>`;
      } else if (p.status === 'paid') {
        acts = `<a class="mini" href="${esc(p.link)}" target="_blank" rel="noopener">${icon('receipt')}الإيصال</a>
          <a class="mini wa" href="${waHref}" target="_blank" rel="noopener">${icon('chat')}إرسال الإيصال</a>
          <span class="spacer"></span>
          ${p.method === 'card' ? '' : `<button class="mini danger" data-pdel="${p.id}" aria-label="حذف الدفعة">${icon('trash')}</button>`}`;
      } else {
        acts = `<span class="spacer"></span><button class="mini danger" data-pdel="${p.id}" aria-label="حذف">${icon('trash')}</button>`;
      }
      return `<div class="pay-row ${p.status}"><div class="pay-row-top"><strong>${esc(omr(p.amount))}</strong><span class="pill ${p.status === 'paid' ? 'approved' : p.status}">${PSTATUS[p.status]}</span></div>
        <div class="muted-s">${esc(meta)}، <bdi class="nowrap">${esc(p.receipt)}</bdi></div><div class="item-actions">${acts}</div></div>`;
    };

    shell(`حساب ${b.name.split(' ')[0]}`, `<div class="form form-narrow">
      <section class="card">
        <div class="bk-top"><div><div class="bk-name">${esc(b.name)}</div><div class="bk-ref"><span>${esc(b.ref)}</span>  <span dir="ltr">${esc(b.phone)}</span></div></div><span class="pill ${b.status}">${STATUS_LABEL[b.status] || b.status}</span></div>
        <dl class="kv">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
        <div class="item-actions" style="padding-top:12px">
          <a class="mini wa" href="https://wa.me/${wa}" target="_blank" rel="noopener">${icon('chat')}واتساب</a>
          <a class="mini" href="tel:+${wa}">${icon('phone')}اتصال</a>
          <select aria-label="حالة الطلب" id="bk-status" class="mini-select">${statusOptions(b.status)}</select>
        </div>
      </section>

      <section class="card">
        <h2>الحساب</h2>
        <div class="money-grid">
          <div><span>المبلغ الكلي</span><strong>${sm.total === null ? '—' : esc(omr(sm.total))}</strong></div>
          <div><span>المدفوع</span><strong class="ok">${esc(omr(sm.paid))}</strong></div>
          <div><span>الباقي</span><strong class="${sm.remaining ? 'due' : 'ok'}">${sm.remaining === null ? '—' : esc(omr(sm.remaining))}</strong></div>
        </div>
        ${sm.total ? `<div class="meter" role="img" aria-label="مدفوع ${pct}%"><i style="width:${pct}%"></i></div>` : ''}
        <form id="total-form" class="inline-form">
          <div class="field"><label for="total">المبلغ الكلي المتفق عليه (ر.ع)</label><input id="total" name="total" type="text" inputmode="decimal" dir="ltr" value="${sm.total === null ? '' : esc(sm.total)}" placeholder="مثال: 450"></div>
          <button class="btn btn-ghost" type="submit">${icon('check')}حفظ</button>
        </form>
        ${sm.total === null ? '<p class="hint" style="margin-top:-6px">حدد السعر النهائي للحجز، وبعدها يحسب لك المدفوع والباقي تلقائياً.</p>' : ''}
      </section>

      <section class="card">
        <h2>رابط دفع بالبطاقة</h2>
        <p class="hint" style="margin-top:-8px">ترسل الرابط للعميل، يدفع من جواله في صفحة ثواني الآمنة، ويتسجل المبلغ هنا تلقائياً ويوصلك إيميل.</p>
        ${!pc.configured ? '<p class="note" style="margin:0">الدفع بالبطاقة يتفعل بعد فتح حساب تاجر في ثواني وإضافة المفاتيح للموقع. إلى ذلك الوقت سجّل الدفعات المستلمة من الأسفل.</p>' : pc.live ? '' : '<p class="note" style="margin:0">وضع تجريبي: الروابط للتجربة فقط ولا تخصم أي مبلغ.</p>'}
        <form id="link-form" class="form" style="gap:12px">
          <div class="row2">
            <div class="field"><label for="l-amount">المبلغ (ر.ع)</label><input id="l-amount" name="amount" type="text" inputmode="decimal" dir="ltr" value="${esc(suggest)}" required></div>
            <div class="field"><label for="l-note">الوصف <span class="opt">(اختياري)</span></label><input id="l-note" name="note" type="text" placeholder="مثال: الدفعة الأولى"></div>
          </div>
          ${sm.remaining > 0 ? `<div class="chips-admin"><button type="button" data-amt="${sm.remaining}">الباقي كاملاً ${esc(omr(sm.remaining))}</button><button type="button" data-amt="${Math.round((sm.remaining / 2) * 1000) / 1000}">النصف ${esc(omr(Math.round((sm.remaining / 2) * 1000) / 1000))}</button></div>` : ''}
          <button class="btn btn-primary" type="submit"${pc.configured ? '' : ' disabled'}>${icon('link')}إنشاء رابط الدفع</button>
        </form>
      </section>

      <section class="card">
        <h2>تسجيل دفعة مستلمة</h2>
        <p class="hint" style="margin-top:-8px">للدفع في المكتب: نقداً، أو بطاقة في جهاز المكتب، أو تحويل، أو عن طريق ${esc(partnerName())}.</p>
        <form id="rec-form" class="form" style="gap:12px">
          <div class="field"><label for="r-method">طريقة الدفع</label><select id="r-method" name="method">${RECORD_METHODS.map((m) => `<option value="${m}">${esc(methodLabel(m))}</option>`).join('')}</select></div>
          <div class="row2">
            <div class="field"><label for="r-amount">المبلغ (ر.ع)</label><input id="r-amount" name="amount" type="text" inputmode="decimal" dir="ltr" required></div>
            <div class="field"><label for="r-note">ملاحظة <span class="opt">(اختياري)</span></label><input id="r-note" name="note" type="text" placeholder="مثال: عربون"></div>
          </div>
          <button class="btn btn-outline" type="submit">${icon('check')}تسجيل الدفعة</button>
        </form>
      </section>

      <section class="card">
        <h2>سجل الدفعات</h2>
        ${payments.length ? `<div class="pay-rows">${payments.map(payRow).join('')}</div>` : '<p class="muted-s">لا توجد دفعات بعد.</p>'}
      </section>
    </div>`, { back: '#/bookings' });

    const reload = async (msg) => { if (msg) toast(msg); await refreshMe(); viewBooking(id); };
    const amountOf = (form) => normDigits(form.elements.amount.value).trim();

    $('#bk-status').addEventListener('change', async (e) => {
      try { await api(`/bookings/${id}`, { method: 'PATCH', body: { status: e.target.value } }); reload(`تم تغيير الحالة إلى: ${STATUS[e.target.value]}`); }
      catch { toast('تعذر تغيير الحالة', true); }
    });
    $('#total-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try { await api(`/bookings/${id}`, { method: 'PATCH', body: { total_amount: normDigits(e.target.elements.total.value).trim() } }); reload('تم حفظ المبلغ الكلي'); }
      catch { toast('اكتب المبلغ بالأرقام فقط', true); }
    });
    $$('[data-amt]').forEach((x) => x.addEventListener('click', () => { $('#l-amount').value = x.dataset.amt; }));

    $('#link-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.target;
      const btn = $('button[type=submit]', f);
      btn.disabled = true;
      try {
        const { payment } = await api(`/bookings/${id}/payments`, { method: 'POST', body: { kind: 'link', amount: amountOf(f), note: f.elements.note.value } });
        await reload();
        // نفتح نافذة الإرسال مباشرة بعد إنشاء الرابط
        const box = $('#link-ready');
        $('#link-ready-url').value = payment.link;
        $('#link-ready-wa').href = `https://wa.me/${wa}?text=${encodeURIComponent(payMessage(b, payment))}`;
        $('#link-ready-wa').onclick = () => box.close();
        $('#link-ready-copy').onclick = () => copyText(payment.link);
        box.showModal();
      } catch (err) {
        btn.disabled = false;
        toast(err.data && err.data.field === 'amount' ? 'اكتب مبلغاً صحيحاً (100 بيسة على الأقل)' : err.data && err.data.error === 'payments_not_configured' ? 'الدفع بالبطاقة غير مفعّل بعد' : 'تعذر إنشاء الرابط', true);
      }
    });
    $('#rec-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.target;
      try {
        await api(`/bookings/${id}/payments`, { method: 'POST', body: { kind: 'record', amount: amountOf(f), method: f.elements.method.value, note: f.elements.note.value } });
        reload('تم تسجيل الدفعة');
      } catch { toast('اكتب مبلغاً صحيحاً', true); }
    });
    $$('[data-copy]').forEach((x) => x.addEventListener('click', () => copyText(x.dataset.copy)));
    $$('[data-check]').forEach((x) => x.addEventListener('click', async () => {
      x.disabled = true;
      try {
        const r = await api(`/payments/${x.dataset.check}/check`, { method: 'POST' });
        r.paid ? reload('تم الدفع وتسجّل المبلغ') : (toast('لم يدفع العميل بعد'), (x.disabled = false));
      } catch { x.disabled = false; toast('تعذر الاتصال بثواني الآن', true); }
    }));
    $$('[data-cancel]').forEach((x) => x.addEventListener('click', async () => {
      if (!(await confirmBox('إلغاء رابط الدفع؟ ما يقدر العميل يدفع منه بعدها.', 'إلغاء الرابط', true))) return;
      try { await api(`/payments/${x.dataset.cancel}`, { method: 'PATCH', body: { status: 'cancelled' } }); reload('تم إلغاء الرابط'); }
      catch { toast('تعذر الإلغاء', true); }
    }));
    $$('[data-pdel]').forEach((x) => x.addEventListener('click', async () => {
      if (!(await confirmBox('حذف هذه الدفعة من السجل؟'))) return;
      try { await api(`/payments/${x.dataset.pdel}`, { method: 'DELETE' }); reload('تم حذف الدفعة'); }
      catch { toast('تعذر الحذف', true); }
    }));
  }

  /* ---------- المحاسبة ---------- */
  const monthName = (m) => new Intl.DateTimeFormat('ar-OM-u-nu-latn', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${m}-01T00:00:00Z`));
  const shiftMonth = (m, d) => { const [y, mo] = m.split('-').map(Number); const t = new Date(Date.UTC(y, mo - 1 + d, 1)); return t.toISOString().slice(0, 7); };
  const thisMonth = () => new Date(Date.now() + 4 * 3600e3).toISOString().slice(0, 7);

  async function viewAccounting(m) {
    const month = /^\d{4}-\d{2}$/.test(m) ? m : thisMonth();
    const r = await api(`/accounting?month=${month}`);
    if (!state.settings) state.settings = (await api('/settings')).settings;
    const isNow = month === thisMonth();
    const maxM = Math.max(...r.byMethod.map((x) => x.sum), 1);
    shell('المحاسبة', `
      <div class="month-nav">
        <a class="icon-btn light" href="#/accounting/${shiftMonth(month, -1)}" aria-label="الشهر السابق">${icon('back')}</a>
        <h2>${esc(monthName(month))}</h2>
        ${isNow ? '<span class="icon-btn light" aria-hidden="true" style="visibility:hidden"></span>' : `<a class="icon-btn light" href="#/accounting/${shiftMonth(month, 1)}" aria-label="الشهر التالي">${icon('fwd')}</a>`}
      </div>
      <div class="acct-hero">
        <span>المحصّل ${isNow ? 'هذا الشهر' : 'في هذا الشهر'}</span>
        <strong>${esc(omr(r.collected.sum))}</strong>
        <small>${r.collected.n ? `من ${arCount(r.collected.n, ['دفعة واحدة', 'دفعتين', 'دفعات', 'دفعة'])}` : 'لا توجد دفعات مسجلة'}</small>
      </div>
      <div class="stats">
        <a class="stat" href="#acct-out"><strong>${esc(omr(r.outstanding.sum))}</strong><span>مبالغ متبقية عند العملاء</span></a>
        <div class="stat"><strong>${esc(omr(r.pending.sum))}</strong><span>${r.pending.n ? `في ${arCount(r.pending.n, ['رابط واحد', 'رابطين', 'روابط', 'رابطاً'])} بانتظار الدفع` : 'روابط بانتظار الدفع'}</span></div>
        <div class="stat"><strong>${esc(omr(r.sales.sum))}</strong><span>قيمة حجوزات الشهر</span></div>
        <a class="stat" href="/api/admin/accounting.csv?month=${month}" download>${icon('download')}<span>تصدير الشهر إلى Excel</span></a>
      </div>

      ${statsHtml(r, month)}

      ${r.byMethod.length ? `<section class="card" style="margin-top:16px"><h2>حسب طريقة الدفع</h2>
        <div class="bars">${r.byMethod.map((x) => `<div class="bar-row"><div class="bar-label"><span>${esc(methodLabel(x.method))}</span><b>${esc(omr(x.sum))}</b></div><div class="meter"><i style="width:${Math.max(3, Math.round((x.sum / maxM) * 100))}%"></i></div></div>`).join('')}</div>
      </section>` : ''}

      <section class="card" id="acct-out" style="margin-top:16px"><h2>متبقي عند العملاء</h2>
        ${r.outstanding.items.length ? `<div class="acct-list">${r.outstanding.items.map((x) => `<a href="#/booking/${x.id}"><div><b>${esc(x.name)}</b><small>${esc(x.ref)}${x.package_title ? `، ${esc(x.package_title)}` : ''}</small></div><span class="due">${esc(omr(x.remaining))}</span></a>`).join('')}</div>` : '<p class="muted-s">لا توجد مبالغ متبقية. يظهر هنا كل حجز حددت مبلغه ولم يُدفع بالكامل.</p>'}
      </section>

      <section class="card" style="margin-top:16px"><h2>دفعات ${esc(monthName(month))}</h2>
        ${r.payments.length ? `<div class="acct-list">${r.payments.map((p) => `<a href="#/booking/${p.booking_id}"><div><b>${esc(p.name)}</b><small>${esc([methodLabel(p.method), when(p.paid_at)].join('، '))}، <bdi>${esc(p.receipt)}</bdi></small></div><span class="ok">${esc(omr(p.amount))}</span></a>`).join('')}</div>` : '<p class="muted-s">لا توجد دفعات في هذا الشهر. سجّل الدفعات من صفحة "الحساب والدفع" في كل حجز.</p>'}
      </section>
    `);
  }

  /* ---------- الإحصائيات (آخر 12 شهراً) ---------- */
  const monthLong = (m) => new Intl.DateTimeFormat('ar-OM-u-nu-latn', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${m}-01T00:00:00Z`));
  const pct = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : '—');
  const niceCeil = (v) => {
    if (v <= 0) return 0;
    const p = 10 ** Math.floor(Math.log10(v));
    return [1, 2, 2.5, 5, 10].map((k) => k * p).find((x) => x >= v);
  };
  // مخطط أعمدة لسلسلة واحدة: لون واحد، الشهر المختار أغمق، وتلميح عند المرور
  function barChart(title, rows, valueOf, fmtV, month) {
    const ceil = niceCeil(Math.max(...rows.map(valueOf), 0));
    const bars = rows.map((x) => {
      const v = valueOf(x);
      const h = ceil ? Math.max((v / ceil) * 100, v ? 2 : 0) : 0;
      const tip = `${monthLong(x.m)}: ${fmtV(v)}`;
      return `<a class="vbar${x.m === month ? ' cur' : ''}" href="#/accounting/${x.m}" style="--h:${h.toFixed(1)}%" data-tip="${esc(tip)}" aria-label="${esc(tip)}">
        ${x.m === month && v ? `<b>${esc(fmtV(v))}</b>` : ''}<span class="vbar-x">${Number(x.m.slice(5))}</span></a>`;
    }).join('');
    return `<section class="card chart-card"><h2>${esc(title)}</h2>
      <div class="vchart"><div class="vchart-axis" aria-hidden="true"><span>${esc(fmtV(ceil))}</span><span>0</span></div><div class="vchart-bars">${bars}</div></div>
      <p class="muted-s">الأرقام تحت الأعمدة هي رقم الشهر. اضغط على أي شهر لعرض تفاصيله.</p></section>`;
  }
  function hbars(title, rows, label, empty) {
    if (!rows.length) return `<section class="card"><h2>${esc(title)}</h2><p class="muted-s">${esc(empty)}</p></section>`;
    const max = Math.max(...rows.map((x) => x.n), 1);
    return `<section class="card"><h2>${esc(title)}</h2><div class="bars">${rows.map((x) => `<div class="bar-row"><div class="bar-label"><span>${esc(label(x))}</span><b>${x.n}</b></div><div class="meter"><i style="width:${Math.max(3, Math.round((x.n / max) * 100))}%"></i></div></div>`).join('')}</div></section>`;
  }
  function statsHtml(r, month) {
    const S = r.stats;
    if (!S) return '';
    const T = S.totals;
    const tiles = `<div class="stats stats-4">
      <div class="stat"><strong>${T.n}</strong><span>حجوزات في آخر 12 شهراً</span></div>
      <div class="stat"><strong>${pct(T.confirmed, T.n)}</strong><span>نسبة الحجوزات المؤكدة</span></div>
      <div class="stat"><strong>${T.avgValue === null ? '—' : esc(omr(T.avgValue))}</strong><span>متوسط قيمة الحجز</span></div>
      <div class="stat"><strong>${pct(T.inst, T.n)}</strong><span>طلبات بالتقسيط</span></div>
    </div>`;
    const table = `<details class="card table-view"><summary>عرض الأرقام كجدول</summary><div class="tbl-wrap"><table>
      <thead><tr><th>الشهر</th><th>المحصّل</th><th>عدد الدفعات</th><th>الحجوزات</th><th>المؤكدة</th></tr></thead>
      <tbody>${S.months.slice().reverse().map((x) => `<tr${x.m === month ? ' class="cur"' : ''}><td>${esc(monthLong(x.m))}</td><td>${esc(omr(x.collected))}</td><td>${x.payments}</td><td>${x.bookings}</td><td>${x.confirmed}</td></tr>`).join('')}</tbody>
    </table></div></details>`;
    return `<h2 class="sec-title">الإحصائيات <span class="muted-s">آخر 12 شهراً حتى ${esc(monthLong(month))}</span></h2>
      ${tiles}
      <div class="chart-grid">
        ${barChart('المحصّل شهرياً', S.months, (x) => x.collected, (v) => omr(v), month)}
        ${barChart('عدد الحجوزات شهرياً', S.months, (x) => x.bookings, (v) => String(v), month)}
      </div>
      <div class="chart-grid">
        ${hbars('أكثر الوجهات طلباً', S.topDestinations, (x) => x.name, 'تظهر هنا الوجهات والباقات الأكثر حجزاً.')}
        ${hbars('الخدمات المطلوبة', S.services, (x) => SVC[x.service] || x.service, 'تظهر هنا الخدمات الأكثر طلباً.')}
      </div>
      ${table}`;
  }

  /* ---------- التقييمات ---------- */
  const RSTATUS = { pending: 'بانتظار المراجعة', approved: 'منشور', hidden: 'مخفي' };
  async function viewReviews() {
    const { items } = await api('/reviews');
    const stars = (n) => `<span style="color:var(--walnut);display:inline-flex">${[1, 2, 3, 4, 5].map((i) => `<span style="opacity:${i <= n ? 1 : 0.25}">${icon('star', true)}</span>`).join('')}</span>`;
    shell('التقييمات', `
      <p class="muted-s" style="margin-bottom:12px">التقييمات تظهر في الموقع بعد ما تضغط "نشر".</p>
      ${items.length ? `<div class="items">${items.map((r) => `<article class="rev" data-id="${r.id}">
        <div class="bk-top"><div>${stars(r.rating)}<div class="bk-name">${esc(r.name || 'عميل')}</div><div class="muted-s">${esc(when(r.created_at))}${r.booking_ref ? `، طلب ${esc(r.booking_ref)}` : ''}</div></div><span class="pill ${r.status}">${RSTATUS[r.status]}</span></div>
        ${r.comment ? `<blockquote>${esc(r.comment)}</blockquote>` : '<p class="muted-s">بدون ملاحظة</p>'}
        <div class="item-actions">
          ${r.status !== 'approved' ? `<button class="mini on" data-s="approved">${icon('check')}نشر في الموقع</button>` : ''}
          ${r.status !== 'hidden' ? `<button class="mini" data-s="hidden">${icon('eyeOff')}إخفاء</button>` : ''}
          <span class="spacer"></span>
          <button class="mini danger" data-del aria-label="حذف التقييم">${icon('trash')}</button>
        </div></article>`).join('')}</div>` : '<div class="empty-admin"><p>لا توجد تقييمات بعد. بعد كل حجز يُطلب من العميل تقييم تجربته.</p></div>'}
    `);
    $$('[data-s]').forEach((b) => b.addEventListener('click', async () => {
      await api(`/reviews/${b.closest('.rev').dataset.id}`, { method: 'PATCH', body: { status: b.dataset.s } });
      toast(b.dataset.s === 'approved' ? 'تم نشر التقييم' : 'تم إخفاء التقييم');
      await refreshMe();
      viewReviews();
    }));
    $$('[data-del]').forEach((b) => b.addEventListener('click', async () => {
      if (!(await confirmBox('حذف التقييم نهائياً؟'))) return;
      await api(`/reviews/${b.closest('.rev').dataset.id}`, { method: 'DELETE' });
      toast('تم حذف التقييم');
      await refreshMe();
      viewReviews();
    }));
  }

  /* ---------- الإعدادات ---------- */
  async function viewSettings() {
    const s = (state.settings = (await api('/settings')).settings);
    const f = (k, label, opts = {}) => `<div class="field"><label for="s-${k}">${esc(label)}${opts.opt ? ' <span class="opt">(اختياري)</span>' : ''}</label>
      ${opts.area ? `<textarea id="s-${k}" name="${k}" rows="2">${esc(s[k])}</textarea>` : `<input id="s-${k}" name="${k}" type="${opts.type || 'text'}" value="${esc(s[k])}"${opts.ltr ? ' dir="ltr"' : ''}${opts.ph ? ` placeholder="${esc(opts.ph)}"` : ''}>`}
      ${opts.hint ? `<p class="hint">${esc(opts.hint)}</p>` : ''}</div>`;
    let hero = s.hero_image || '';
    shell('الإعدادات', `
      <form class="form form-narrow" id="settings-form">
        <section class="card"><h2>التواصل</h2>
          ${f('phone1', 'رقم الواتساب (24 ساعة)', { ltr: true, hint: 'زر واتساب في كل صفحات الموقع يفتح على هذا الرقم.' })}
          ${f('phone2', 'رقم الاتصال', { ltr: true, opt: true, hint: 'يظهر في الموقع لزر الاتصال.' })}
          ${f('email', 'إيميل المكتب', { type: 'email', ltr: true, opt: true, hint: 'يظهر في صفحة التواصل.' })}
          ${f('notify_email', 'إيميل استقبال الحجوزات', { type: 'email', ltr: true, opt: true, hint: 'كل طلب حجز جديد يوصل لهذا الإيميل. اتركه فارغاً لاستخدام إيميل المكتب.' })}
          <div class="field"><button type="button" class="btn btn-outline btn-sm" id="test-email">${icon('check')}إرسال إيميل تجريبي</button>
            <p class="hint">يرسل رسالة للإيميل المحفوظ عشان تتأكد إن الحجوزات بتوصلك. احفظ الإعدادات قبلها إذا غيّرت الإيميل.</p></div>
          ${f('instagram', 'حساب إنستغرام', { ltr: true, ph: 'demo_travel_agency' })}
          ${f('facebook_name', 'اسم صفحة فيسبوك', { ltr: true, opt: true })}
          ${f('facebook_url', 'رابط صفحة فيسبوك', { ltr: true, opt: true, ph: 'https://www.facebook.com/...' })}
          ${f('maps_url', 'رابط موقع المكتب في خرائط جوجل', { ltr: true, opt: true, hint: 'من خرائط جوجل: مشاركة ثم نسخ الرابط.' })}
          <div class="row2">${f('google_rating', 'تقييم المكتب في جوجل', { ltr: true, opt: true, hint: 'مثال: 5.0' })}${f('google_reviews', 'عدد التقييمات في جوجل', { ltr: true, opt: true, hint: 'مثال: 65' })}</div>
          <p class="hint" style="margin-top:-6px">يظهران في الموقع مع زر "اقرأ تقييماتنا في جوجل". حدّثهما من صفحة المكتب في خرائط جوجل كل فترة.</p>
          ${f('address_ar', 'العنوان')}
          ${f('address_en', 'Address (English)', { ltr: true })}
          ${f('hours_ar', 'أوقات الدوام', { area: true })}
          ${f('hours_en', 'Opening hours (English)', { area: true, ltr: true })}
        </section>
        <section class="card"><h2>رسائل واتساب والتقسيط</h2>
          ${f('wa_message_ar', 'الرسالة الجاهزة عند الضغط على زر واتساب', { area: true })}
          ${f('wa_message_en', 'WhatsApp message (English)', { area: true, ltr: true })}
          ${f('installment_partner_ar', 'اسم شركة التقسيط')}
          ${f('installment_partner_en', 'Installment partner (English)', { ltr: true })}
          ${f('installment_url_ios', 'رابط تطبيق شركة التقسيط (آيفون)', { ltr: true, opt: true })}
          ${f('installment_url', 'رابط تطبيق شركة التقسيط (أندرويد)', { ltr: true, opt: true, hint: 'تظهر أزرار التحميل في قسم التقسيط. اترك الرابط فارغاً لإخفاء زره.' })}
        </section>
        <section class="card"><h2>صورة الواجهة</h2>
          <div class="hero-preview" id="hero-prev">${hero ? `<img src="${fullUrl(hero)}" alt="">` : '<img src="/assets/img/hero.webp" alt="" style="object-position:50% 40%">'}</div>
          <p class="hint">${hero ? 'صورة مرفوعة من المكتب.' : 'الصورة الحالية: صالة المغادرة في مطار مسقط الدولي.'} الأفضل صورة عرضية بجودة عالية.</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <label class="btn btn-ghost btn-sm">${icon('image')}رفع صورة جديدة<input type="file" accept="image/*" id="hero-file" hidden></label>
            ${hero ? `<button type="button" class="btn btn-ghost btn-sm" id="hero-reset">الرجوع لصورة المطار</button>` : ''}
          </div>
        </section>
        <div class="savebar"><button class="btn btn-primary" type="submit">${icon('check')}حفظ الإعدادات</button></div>
      </form>
      <form class="form form-narrow" id="pw-form" style="margin-top:16px">
        <section class="card"><h2>تغيير كلمة المرور</h2>
          <div class="field"><label for="pw-cur">كلمة المرور الحالية</label><input id="pw-cur" type="password" autocomplete="current-password" required></div>
          <div class="field"><label for="pw-new">كلمة المرور الجديدة</label><input id="pw-new" type="password" autocomplete="new-password" minlength="8" required><p class="hint">8 أحرف على الأقل.</p></div>
          <button class="btn btn-outline" type="submit">تغيير كلمة المرور</button>
        </section>
      </form>
      <button class="btn btn-ghost btn-block" id="logout2" style="margin-top:16px">${icon('logout')}تسجيل الخروج</button>
    `);
    const form = $('#settings-form');
    $('#hero-file').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      $('#hero-prev').innerHTML = '<div class="img-cell loading" style="aspect-ratio:auto;height:100%"></div>';
      try {
        hero = await uploadImage(file, { full: 2400, thumb: 0 });
        await api('/settings', { method: 'PUT', body: { hero_image: hero } });
        toast('تم تغيير صورة الواجهة');
        viewSettings();
      } catch { toast('تعذر رفع الصورة', true); }
    });
    const te = $('#test-email');
    te && te.addEventListener('click', async () => {
      te.disabled = true;
      try {
        const r = await fetch('/api/admin/test-email', { method: 'POST', credentials: 'same-origin' }).then((x) => x.json());
        if (r.ok) toast(`انرسل إيميل تجريبي إلى ${r.to.join('، ')}. شوف الوارد أو Junk`);
        else if (r.reason === 'no-key') toast('الإيميل مو مربوط بعد (مفتاح Resend ناقص)', true);
        else if (r.reason === 'no-email') toast('اكتب إيميل المكتب أو إيميل استقبال الحجوزات واحفظ', true);
        else toast(`ما انرسل الإيميل: ${r.error || r.status}`, true);
      } catch { toast('تعذر الاتصال. جرّب مرة ثانية', true); }
      te.disabled = false;
    });
    const reset = $('#hero-reset');
    reset && reset.addEventListener('click', async () => {
      await api('/settings', { method: 'PUT', body: { hero_image: '' } });
      toast('رجعت صورة المطار');
      viewSettings();
    });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(form).entries());
      delete data['hero-file'];
      data.whatsapp = normDigits(data.phone1 || '').replace(/\D/g, '');
      try {
        await api('/settings', { method: 'PUT', body: data });
        state.settings = null;
        toast('تم حفظ الإعدادات');
      } catch { toast('تعذر الحفظ', true); }
    });
    $('#pw-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api('/password', { method: 'POST', body: { current: $('#pw-cur').value, next: $('#pw-new').value } });
        toast('تم تغيير كلمة المرور');
        e.target.reset();
      } catch (err) {
        toast(err.data && err.data.error === 'weak_password' ? 'كلمة المرور الجديدة قصيرة' : 'كلمة المرور الحالية غير صحيحة', true);
      }
    });
    $('#logout2').addEventListener('click', logout);
  }

  router();
})();
