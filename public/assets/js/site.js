// تفاعلات الموقع العامة
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const isEn = document.documentElement.lang === 'en';
  const normDigits = (v) => String(v || '').replace(/[\u0660-\u0669]/g, (c) => c.charCodeAt(0) - 0x0660).replace(/[\u06F0-\u06F9]/g, (c) => c.charCodeAt(0) - 0x06f0);

  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ظل الرأس عند التمرير */
  const header = $('.site-header');
  const onScroll = () => header && header.classList.toggle('scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* خريطة جوجل: نحمّلها بأنفسنا لما تقرب من الشاشة (التحميل الكسول في سفاري الآيفون أحياناً ما يشتغل)،
     ونخفي زر "موقعنا" الثابت وهي ظاهرة عشان ما يغطي أزرارها */
  const maps = $$('.visit-map iframe[data-src]');
  const loadMap = (f) => { if (!f.src) f.src = f.dataset.src; };
  if (maps.length) {
    if ('IntersectionObserver' in window) {
      const mio = new IntersectionObserver((entries) => entries.forEach((e) => {
        if (e.isIntersecting) { loadMap(e.target); mio.unobserve(e.target); }
      }), { rootMargin: '400px 0px' });
      maps.forEach((f) => mio.observe(f));
      const mapFloat = $('.map-float');
      if (mapFloat) {
        const vio = new IntersectionObserver((entries) => {
          document.body.classList.toggle('near-visit', entries.some((e) => e.isIntersecting));
        });
        $$('.visit').forEach((v) => vio.observe(v));
      }
    } else maps.forEach(loadMap);
  }

  /* شريط الأقسام: إظهار القسم الحالي إذا كان خارج الشاشة */
  const subRow = $('.sub-nav-row');
  const subCur = subRow && $('[aria-current]', subRow);
  if (subCur && subRow.scrollWidth > subRow.clientWidth) {
    const r = subCur.getBoundingClientRect(), b = subRow.getBoundingClientRect();
    if (r.left < b.left || r.right > b.right) subRow.scrollLeft += (r.left + r.width / 2) - (b.left + b.width / 2);
  }

  /* الظهور الناعم عند التمرير */
  const revealSel = ['.sec-head', '.pkg', '.visa', '.visa-note', '.service', '.steps li', '.fare', '.about-photo', '.about-copy > *', '.review', '.ad', '.contact-card', '.clocks', '.install-copy', '.sec-foot', '.pkg-sec', '.hours-card', '.band-contact-inner > *', '.empty', '.page-head .wrap > *', '.chips', '.pkg-head > *', '.gallery'];
  const els = $$(revealSel.join(','));
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const el = e.target;
        el.classList.add('in');
        io.unobserve(el);
        setTimeout(() => el.classList.add('settled'), 1100);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
    els.forEach((el) => {
      const sibs = [...el.parentElement.children].filter((c) => c.matches(revealSel.join(',')));
      el.style.setProperty('--i', Math.min(sibs.indexOf(el), 5));
      el.setAttribute('data-reveal', '');
      io.observe(el);
    });
    // احتياط: إظهار كل شيء إذا تأخر المتصفح
    setTimeout(() => els.forEach((el) => { const r = el.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) el.classList.add('in'); }), 900);
  } else {
    els.forEach((el) => el.classList.add('in'));
  }

  /* شريط التقدم عند الانتقال لصفحة أخرى */
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a || a.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || (url.pathname === location.pathname && url.hash)) return;
    document.body.classList.add('is-leaving');
  });
  addEventListener('pageshow', () => document.body.classList.remove('is-leaving'));

  /* القائمة */
  const menu = $('#menu');
  const menuBtn = $('.menu-btn');
  if (menu && menuBtn) {
    $$('.menu-link', menu).forEach((l, i) => l.style.setProperty('--i', i));
    menuBtn.addEventListener('click', () => { menu.showModal(); menuBtn.setAttribute('aria-expanded', 'true'); });
    const close = () => { menu.close(); menuBtn.setAttribute('aria-expanded', 'false'); };
    $('.menu-close', menu).addEventListener('click', close);
    menu.addEventListener('click', (e) => { if (e.target === menu) close(); });
    menu.addEventListener('close', () => menuBtn.setAttribute('aria-expanded', 'false'));
  }

  /* ساعات التوقيت حول العالم: العقارب والوقت واليوم تتحدث كل ثانية حسب منطقة كل مدينة */
  const clockBox = $('.clocks');
  if (clockBox) {
    const am = clockBox.dataset.am || 'AM';
    const pm = clockBox.dataset.pm || 'PM';
    const dayFmt = {};
    const items = $$('[data-tz]', clockBox).map((li) => {
      const tz = li.dataset.tz;
      const parts = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', hour: 'numeric', minute: 'numeric', second: 'numeric' });
      dayFmt[tz] = new Intl.DateTimeFormat(isEn ? 'en-GB' : 'ar-OM', { timeZone: tz, weekday: 'long' });
      return { li, tz, parts, h: $('.wc-h', li), m: $('.wc-m', li), s: $('.wc-s', li), time: $('.wc-time time', li), ampm: $('.wc-time small', li), day: $('.wc-day', li), last: {} };
    });
    // الزاوية تزيد دائماً: لما العقرب يكمل دورة نزيد 360 بدل ما يرجع لورا
    const turn = (it, key, el, deg) => {
      if (!el) return;
      const prev = it.last[key];
      let d = deg;
      if (prev !== undefined) { const base = prev - (((prev % 360) + 360) % 360); d = base + deg; if (d < prev - 0.01) d += 360; }
      it.last[key] = d;
      el.style.transform = `rotate(${d.toFixed(2)}deg)`;
    };
    const tickClocks = () => {
      const now = new Date();
      items.forEach((it) => {
        const o = {};
        it.parts.formatToParts(now).forEach((p) => { o[p.type] = p.value; });
        const h = Number(o.hour) % 24, m = Number(o.minute), sec = Number(o.second);
        turn(it, 'h', it.h, (h % 12) * 30 + m * 0.5);
        turn(it, 'm', it.m, m * 6 + sec * 0.1);
        turn(it, 's', it.s, sec * 6);
        const hm = `${h % 12 || 12}:${String(m).padStart(2, '0')}`;
        if (it.time && it.time.textContent !== hm) it.time.textContent = hm;
        if (it.ampm) it.ampm.textContent = h < 12 ? am : pm;
        if (it.day) { const d = dayFmt[it.tz].format(now); if (it.day.textContent !== d) it.day.textContent = d; }
        it.li.classList.toggle('is-night', h < 6 || h >= 18);
      });
    };
    clockBox.classList.add('no-anim');
    tickClocks();
    requestAnimationFrame(() => requestAnimationFrame(() => clockBox.classList.remove('no-anim')));
    // نبدأ مع بداية الثانية عشان عقرب الثواني يمشي مع الساعة الحقيقية
    setTimeout(() => { tickClocks(); setInterval(tickClocks, 1000); }, 1000 - (Date.now() % 1000));
  }

  /* معرض صور الباقة */
  $$('[data-gallery]').forEach((g) => {
    const track = $('.g-track', g);
    const slides = $$('.g-slide', g);
    const count = $('.g-count b', g);
    if (!track || slides.length < 2) return;
    const rtl = getComputedStyle(g).direction === 'rtl';
    const index = () => Math.round(Math.abs(track.scrollLeft) / track.clientWidth);
    const go = (i) => {
      i = (i + slides.length) % slides.length;
      track.scrollTo({ left: (rtl ? -1 : 1) * i * track.clientWidth, behavior: 'smooth' });
    };
    $('.g-next', g).addEventListener('click', () => go(index() + 1));
    $('.g-prev', g).addEventListener('click', () => go(index() - 1));
    let raf;
    track.addEventListener('scroll', () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => { if (count) count.textContent = index() + 1; });
    }, { passive: true });
  });

  /* شريط الحجز الثابت في صفحة الباقة */
  const sticky = $('[data-sticky-book]');
  const ctas = $('.pkg-ctas');
  if (sticky && ctas && 'IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => {
      const past = !e.isIntersecting && e.boundingClientRect.top < 0;
      document.body.classList.toggle('has-sticky', past);
    }).observe(ctas);
  }

  /* معرض الوجهات: أزرار التنقل، وحركة الصور، وتمرير تلقائي يوقف مع اللمس أو الماوس أو التركيز */
  const dests = $('[data-dests]');
  if (dests) {
    const cards = $$('.dest', dests);
    cards.forEach((c, i) => c.style.setProperty('--k', i % 6));
    const rtl = () => getComputedStyle(dests).direction === 'rtl';
    const atEnd = () => Math.abs(dests.scrollLeft) + dests.clientWidth >= dests.scrollWidth - 8;
    const stepBy = (dir, smooth = true) => {
      const card = cards[0];
      const w = card ? card.getBoundingClientRect().width + parseFloat(getComputedStyle(dests).columnGap || 0) : dests.clientWidth * 0.9;
      dests.scrollBy({ left: w * dir * (rtl() ? -1 : 1), behavior: smooth && !reduceMotion ? 'smooth' : 'auto' });
    };
    let paused = false, visible = false, timer = null, resumeT = null;
    const hold = (ms) => { paused = true; clearTimeout(resumeT); if (ms) resumeT = setTimeout(() => { paused = false; }, ms); };
    $$('[data-dest]').forEach((b) => b.addEventListener('click', () => {
      hold(12000);
      const step = dests.clientWidth * 0.9 * (b.dataset.dest === 'next' ? 1 : -1) * (rtl() ? -1 : 1);
      dests.scrollBy({ left: step, behavior: reduceMotion ? 'auto' : 'smooth' });
    }));
    if (!reduceMotion) {
      dests.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hold(); });
      dests.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') hold(2500); });
      dests.addEventListener('touchstart', () => hold(), { passive: true });
      dests.addEventListener('touchend', () => hold(8000), { passive: true });
      dests.addEventListener('wheel', () => hold(8000), { passive: true });
      dests.addEventListener('focusin', () => hold());
      dests.addEventListener('focusout', () => hold(4000));
      const advance = () => {
        if (paused || !visible || document.hidden) return;
        if (atEnd()) dests.scrollTo({ left: 0, behavior: 'smooth' });
        else stepBy(1);
      };
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(([e]) => {
          visible = e.isIntersecting;
          dests.classList.toggle('is-live', visible);
          if (visible && !timer) timer = setInterval(advance, 4000);
          else if (!visible && timer) { clearInterval(timer); timer = null; }
        }, { threshold: 0.25 }).observe(dests);
      }
    }
  }

  /* ---------- صفحة الدفع والإيصال ---------- */
  // (قبل نموذج الحجز: الكود اللي بعده يوقف إذا الصفحة ما فيها نموذج حجز)
  $$('[data-print]').forEach((b) => b.addEventListener('click', () => window.print()));
  const payForm = $('.pay-form');
  if (payForm) {
    const btn = $('button', payForm);
    payForm.addEventListener('submit', () => { btn.disabled = true; document.body.classList.add('is-leaving'); });
    // الرجوع من صفحة ثواني بزر الرجوع يعيد الزر لحالته
    addEventListener('pageshow', () => { btn.disabled = false; });
  }

  /* ---------- الدفع الفوري: العدد والسعر الكلي ---------- */
  // السعر هنا للعرض فقط، والمبلغ الحقيقي يتحسب في السيرفر
  const co = $('[data-co]');
  if (co) {
    let prices = {};
    try { prices = JSON.parse(co.dataset.prices || '{}'); } catch { prices = {}; }
    const out = $('[data-total]', co);
    const btn = $('.co-pay', co);
    const num = (n) => Number(co.elements[n].value) || 0;
    const fmt = (v) => {
      const r = Math.round(v * 1000) / 1000;
      const s = Number.isInteger(r) ? String(r) : r.toFixed(3).replace(/0+$/, '').replace(/\.$/, '');
      return isEn ? `OMR ${s}` : `${s} ر.ع`;
    };
    const clamp = (input) => {
      const v = Math.min(Number(input.max), Math.max(Number(input.min), parseInt(normDigits(input.value), 10) || 0));
      if (String(v) !== input.value) input.value = v;
    };
    const update = () => {
      ['adults', 'children', 'infants'].forEach((n) => clamp(co.elements[n]));
      const total = (prices.adult || 0) * num('adults') + (prices.child || 0) * num('children') + (prices.infant || 0) * num('infants');
      out.textContent = fmt(total);
      const tooMany = num('infants') > num('adults');
      $('[data-err="infants"]', co).hidden = !tooMany;
    };
    $$('.stepper', co).forEach((s) => {
      const input = $('input', s);
      $$('button', s).forEach((b) => b.addEventListener('click', () => {
        input.value = (Number(input.value) || 0) + Number(b.dataset.step);
        update();
      }));
    });
    co.addEventListener('input', (e) => { if (e.target.type === 'number') update(); });
    co.addEventListener('change', update);
    co.elements.t0.value = String(Date.now());
    co.addEventListener('submit', (e) => {
      update();
      const name = co.elements.name.value.trim();
      const digits = normDigits(co.elements.phone.value).replace(/\D/g, '');
      const bad = { name: name.length < 2, phone: digits.length < 8 || digits.length > 15, infants: num('infants') > num('adults') };
      Object.entries(bad).forEach(([k, v]) => {
        $(`[data-err="${k}"]`, co).hidden = !v;
        if (co.elements[k] && k !== 'infants') co.elements[k].setAttribute('aria-invalid', v ? 'true' : 'false');
      });
      const first = Object.keys(bad).find((k) => bad[k]);
      if (first) {
        e.preventDefault();
        (co.elements[first] || co).focus();
        return;
      }
      btn.disabled = true;
      document.body.classList.add('is-leaving');
    });
    // الرجوع من صفحة ثواني بزر الرجوع يعيد الزر لحالته
    addEventListener('pageshow', () => { btn.disabled = false; document.body.classList.remove('is-leaving'); });
    update();
  }

  /* نموذج الحجز */
  /* اختيار الدولة: العميل يكتب اسم الدولة وتطلع له مع علمها. القائمة الأصلية (select) تظل في النموذج
     للقيمة والتحقق، وتنخفي لما يشتغل الجافاسكربت. */
  const FLAG_W = 24, FLAG_H = 18, FLAG_COLS = 16;
  const flagHTML = (f) => (f === undefined || f === '' ? '<span class="flag flag-none" aria-hidden="true"></span>'
    : `<span class="flag" aria-hidden="true" style="background-position:-${(f % FLAG_COLS) * FLAG_W}px -${Math.floor(f / FLAG_COLS) * FLAG_H}px"></span>`);
  // توحيد الحروف عشان البحث: الهمزات والتاء المربوطة والياء والتشكيل و"ال" في البداية
  const norm = (v) => String(v || '').toLowerCase().normalize('NFKD').replace(/[ً-ٰٟـ̀-ͯ]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/\s+/g, ' ').trim();
  const stripAl = (v) => v.replace(/(^| )ال/g, '$1');
  const comboCommits = [];
  // قبل التحقق من النموذج نثبّت أي اسم دولة مكتوب (لو ضغط إرسال وهو للحين في الخانة)
  if ($('select[data-combo]')) document.addEventListener('submit', () => comboCommits.forEach((fn) => fn()), true);
  $$('select[data-combo]').forEach((sel) => {
    const seen = new Set();
    const items = [];
    const popular = [];
    $$('option', sel).forEach((o) => {
      if (!o.value) return;
      const inPopular = o.parentElement && o.parentElement.tagName === 'OPTGROUP' && o.parentElement === sel.querySelector('optgroup');
      const it = { value: o.value, text: o.textContent, f: o.dataset.f === undefined ? '' : Number(o.dataset.f), key: norm(o.textContent) };
      // كل الأسماء اللي نقبلها لما يكتبها العميل: الرسمي والمختصر والإنجليزي، ومع أو بدون اللي بين القوسين
      it.names = new Set();
      [o.textContent, ...(o.dataset.alt || '').split('|')].forEach((nm) => {
        const full = norm(nm);
        if (!full) return;
        const base = norm(nm.replace(/\(.*?\)/g, ''));
        const inner = (nm.match(/\((.*?)\)/) || [])[1];
        [full, base, inner && norm(inner)].filter(Boolean).forEach((v) => { it.names.add(v); it.names.add(stripAl(v)); });
      });
      if (inPopular) popular.push(it);
      if (!seen.has(o.value)) { seen.add(o.value); items.push(it); }
    });
    const popularLabel = sel.querySelector('optgroup') ? sel.querySelector('optgroup').label : '';
    const allLabel = sel.querySelectorAll('optgroup')[1] ? sel.querySelectorAll('optgroup')[1].label : '';
    const id = sel.id;
    const listId = `${id}-list`;
    sel.id = `${id}-native`;
    sel.hidden = true;
    sel.tabIndex = -1;
    const wrap = document.createElement('div');
    wrap.className = 'cbx';
    wrap.innerHTML = `<div class="cbx-field">${flagHTML('')}<input type="text" id="${id}" role="combobox" aria-autocomplete="none" aria-expanded="false" aria-controls="${listId}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done"><span class="cbx-caret" aria-hidden="true"></span></div><ul class="cbx-list" id="${listId}" role="listbox" hidden></ul><p class="cbx-msg" hidden></p>`;
    sel.after(wrap);
    const input = $('input', wrap);
    const list = $('ul', wrap);
    const flagEl = () => $('.cbx-field .flag', wrap);
    input.placeholder = sel.dataset.ph || '';
    if (sel.required) input.setAttribute('aria-required', 'true');
    // الحقل الأصلي يحوّل التركيز والتمرير ورسائل الخطأ للحقل الجديد
    sel.focus = () => input.focus();
    sel.scrollIntoView = (o) => wrap.scrollIntoView(o);
    new MutationObserver(() => {
      const v = sel.getAttribute('aria-invalid');
      if (v === null) input.removeAttribute('aria-invalid'); else input.setAttribute('aria-invalid', v);
    }).observe(sel, { attributes: true, attributeFilter: ['aria-invalid'] });

    let shown = [];
    let active = -1;
    const current = () => items.find((it) => it.value === sel.value);
    const syncFromSelect = () => {
      const c = current();
      input.value = c ? c.text : '';
      flagEl().outerHTML = flagHTML(c ? c.f : '');
    };
    const setActive = (i) => {
      const opts = $$('[role="option"]', list);
      opts.forEach((li, k) => li.setAttribute('aria-selected', k === i ? 'true' : 'false'));
      active = i;
      if (i >= 0 && opts[i]) { input.setAttribute('aria-activedescendant', opts[i].id); opts[i].scrollIntoView({ block: 'nearest' }); }
      else input.removeAttribute('aria-activedescendant');
    };
    // القائمة كاملة: الأكثر طلباً ثم كل الدول. ما في اقتراحات وهو يكتب، العميل يكتب الاسم كامل أو يختار من هنا
    const render = () => {
      const groups = popular.length ? [[popularLabel, popular], [allLabel, items]] : [['', items]];
      shown = [];
      let html = '';
      groups.forEach(([label, arr]) => {
        if (!arr.length) return;
        if (label) html += `<li class="cbx-group" role="presentation">${label}</li>`;
        arr.forEach((it) => {
          const k = shown.length;
          shown.push(it);
          html += `<li role="option" id="${listId}-${k}" data-k="${k}" aria-selected="false"${it.value === sel.value ? ' data-current' : ''}>${flagHTML(it.f)}<span>${it.text}</span></li>`;
        });
      });
      list.innerHTML = html;
      setActive(-1);
    };
    const open = () => {
      if (!list.hidden) return;
      list.hidden = false;
      wrap.classList.add('is-open');
      input.setAttribute('aria-expanded', 'true');
    };
    const close = () => {
      list.hidden = true;
      wrap.classList.remove('is-open');
      input.setAttribute('aria-expanded', 'false');
      setActive(-1);
    };
    const msg = $('.cbx-msg', wrap);
    const showMsg = (on) => { msg.textContent = on ? (sel.dataset.none || '') : ''; msg.hidden = !on; };
    // يطابق الاسم اللي كتبه العميل مع دولة (الاسم الرسمي أو المختصر أو الإنجليزي)
    const match = (text) => {
      const n = norm(text);
      if (!n) return null;
      const n2 = stripAl(n);
      return items.find((it) => it.names.has(n) || it.names.has(n2)) || null;
    };
    const choose = (it) => {
      const changed = sel.value !== (it ? it.value : '');
      sel.value = it ? it.value : '';
      syncFromSelect();
      close();
      showMsg(false);
      if (changed) sel.dispatchEvent(new Event('change', { bubbles: true }));
    };
    const openFresh = (selectText) => {
      render();
      open();
      // لو فيه دولة مختارة نحدد اسمها عشان يقدر يكتب غيرها على طول (مو وهو يكتب)
      if (selectText && current() && input.value === current().text) requestAnimationFrame(() => { try { if (input.value === current().text) input.select(); } catch (_) {} });
      const c = $('[data-current]', list);
      if (c) c.scrollIntoView({ block: 'nearest' });
    };
    input.addEventListener('focus', () => openFresh(true));
    // ضغطة ثانية على الحقل تفتح القائمة، إلا لو كان يكتب (عشان يقدر يحرك المؤشر)
    input.addEventListener('click', () => { if (list.hidden && (!input.value || (current() && input.value === current().text))) openFresh(false); });
    // وهو يكتب نسكّر القائمة: ما تطلع اختيارات بنص الكلمة
    input.addEventListener('input', () => { close(); showMsg(false); });
    // يثبّت اللي كتبه: لو اسم دولة صحيح نختارها، وإلا رسالة تطلب الاسم كامل
    const commit = () => {
      const typed = input.value.trim();
      if (!typed) { if (sel.value) choose(null); else close(); return; }
      const hit = match(typed);
      if (hit) { choose(hit); return; }
      close();
      const changed = sel.value !== '';
      sel.value = '';
      flagEl().outerHTML = flagHTML('');
      showMsg(true);
      if (changed) sel.dispatchEvent(new Event('change', { bubbles: true }));
    };
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); if (list.hidden) { render(); open(); } setActive(Math.min(shown.length - 1, active + 1)); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(Math.max(0, active - 1)); }
      else if (e.key === 'Enter') { e.preventDefault(); if (!list.hidden && active >= 0) choose(shown[active]); else commit(); }
      else if (e.key === 'Escape') { if (!list.hidden) { e.preventDefault(); syncFromSelect(); close(); } }
    });
    // pointerdown عشان الاختيار يصير قبل ما الحقل يفقد التركيز (الجوال والماوس)
    list.addEventListener('pointerdown', (e) => {
      if (e.target.closest('[role="option"]')) e.preventDefault();
    });
    list.addEventListener('click', (e) => {
      const li = e.target.closest('[role="option"]');
      if (li) choose(shown[Number(li.dataset.k)]);
    });
    $('.cbx-caret', wrap).addEventListener('pointerdown', (e) => { e.preventDefault(); if (list.hidden) input.focus(); else { syncFromSelect(); close(); } });
    comboCommits.push(() => { if (document.activeElement === input || input.value.trim() !== (current() ? current().text : '')) commit(); });
    input.addEventListener('blur', () => {
      setTimeout(() => {
        if (wrap.contains(document.activeElement)) return;
        commit();
      }, 0);
    });
    // لو تغيّر الاختيار من الكود (مثلاً تعبئة تلقائية)
    sel.addEventListener('change', () => { if (document.activeElement !== input) syncFromSelect(); });
    syncFromSelect();
  });

  const form = $('#book-form');
  if (!form) return;
  const T = isEn
    ? { stars: 'stars', wa: (r) => `Hello, I have just sent a booking request on your website.\nRequest number: ${r.ref}` }
    : { stars: 'نجوم', wa: (r) => `السلام عليكم، أرسلت طلب حجز من موقعكم.\nرقم الطلب: ${r.ref}` };

  // إظهار اختيار الباقة عند اختيار "برامج سياحية"
  const pkgField = $('[data-show-if="package"]', form);
  const syncPkg = () => {
    const on = $$('input[name="services"]:checked', form).some((i) => i.value === 'package') || $('#f-package').value;
    if (pkgField) pkgField.hidden = !on;
  };
  form.addEventListener('change', syncPkg);
  syncPkg();

  // باقة حسب الطلب: تظهر مع "برامج سياحية" إذا ما اختار باقة جاهزة
  const tripFs = $('[data-show-if="custom"]', form);
  const syncTrip = () => {
    const pkgOn = $$('input[name="services"]:checked', form).some((i) => i.value === 'package');
    if (tripFs) tripFs.hidden = !(pkgOn && !$('#f-package').value);
  };
  form.addEventListener('change', syncTrip);
  syncTrip();

  // تفاصيل التأشيرة: تظهر مع خدمة التأشيرات، وخيارات الإمارات تظهر عند اختيار الإمارات
  const visaFs = $('[data-show-if="visa"]', form);
  const uaeBox = $('[data-visa="uae"]', form);
  const gccBox = $('[data-visa="gcc"]', form);
  const wantsVisa = () => $$('input[name="services"]:checked', form).some((i) => i.value === 'visa');
  const radioVal = (name) => ($(`input[name="${name}"]:checked`, form) || {}).value || '';
  const syncVisa = () => {
    const on = wantsVisa();
    if (visaFs) visaFs.hidden = !on;
    const uae = on && form.elements.visa_country && form.elements.visa_country.value === 'AE';
    if (uaeBox) uaeBox.hidden = !uae;
    if (gccBox) gccBox.hidden = !(uae && radioVal('visa_type') === 'gcc_resident');
  };
  form.addEventListener('change', syncVisa);
  syncVisa();

  // تفاصيل الإقامة: تظهر مع "حجوزات الفنادق"، والنجوم تظهر لما يختار فندق
  const stayFs = $('[data-show-if="hotel"]', form);
  const starsBox = $('[data-stay="hotel"]', form);
  const wantsHotel = () => $$('input[name="services"]:checked', form).some((i) => i.value === 'hotel');
  const syncStay = () => {
    const on = wantsHotel();
    if (stayFs) stayFs.hidden = !on;
    if (starsBox) starsBox.hidden = !(on && radioVal('stay_type') === 'hotel');
  };
  form.addEventListener('change', syncStay);
  syncStay();

  // تفاصيل الطيران: تظهر مع "تذاكر طيران"، و"ذهاب فقط" يخفي تاريخ العودة
  const flightFs = $('[data-show-if="flights"]', form);
  const returnBox = $('[data-return]', form);
  const wantsFlights = () => $$('input[name="services"]:checked', form).some((i) => i.value === 'flights');
  const syncFlight = () => {
    const on = wantsFlights();
    if (flightFs) flightFs.hidden = !on;
    const oneway = on && radioVal('flight_trip') === 'oneway';
    if (returnBox) returnBox.hidden = oneway;
    if (oneway && form.elements.return_date) form.elements.return_date.value = '';
  };
  form.addEventListener('change', syncFlight);
  syncFlight();

  // أزرار الزيادة والنقصان
  $$('.stepper', form).forEach((s) => {
    const input = $('input', s);
    $$('button', s).forEach((b) => b.addEventListener('click', () => {
      const v = Math.min(Number(input.max || 99), Math.max(Number(input.min || 0), (Number(input.value) || 0) + Number(b.dataset.step)));
      input.value = v;
    }));
  });

  // تاريخ العودة لا يسبق تاريخ السفر
  const dep = $('#f-depart');
  const ret = $('#f-return');
  const todayStr = new Date().toISOString().slice(0, 10);
  if (dep) dep.min = todayStr;
  if (ret) ret.min = todayStr;
  dep && dep.addEventListener('change', () => { if (ret) ret.min = dep.value || todayStr; });

  const showErr = (key, on) => {
    const el = $(`[data-err="${key}"]`, form);
    if (el) el.hidden = !on;
    const input = form.elements[key];
    if (input && input.setAttribute && !(input instanceof RadioNodeList)) input.setAttribute('aria-invalid', on ? 'true' : 'false');
  };

  // أي حقل يتعدّل يخفي رسالة خطئه
  form.addEventListener('change', (e) => {
    const n = e.target && e.target.name;
    if (n && $(`[data-err="${n}"]`, form)) showErr(n, false);
    if (n === 'services') showErr('services', false);
  });

  let booking = null;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const data = Object.fromEntries(fd.entries());
    data.services = fd.getAll('services');
    data.phone = normDigits(data.phone).trim();
    data.lang = isEn ? 'en' : 'ar';
    const visaOn = data.services.includes('visa');
    const uaeOn = visaOn && data.visa_country === 'AE';
    const hotelOn = data.services.includes('hotel');
    const errs = {
      services: !data.services.length,
      visa_purpose: visaOn && !data.visa_purpose,
      visa_country: visaOn && !data.visa_country,
      visa_type: uaeOn && !data.visa_type,
      visa_category: uaeOn && data.visa_type === 'gcc_resident' && !data.visa_category,
      stay_type: hotelOn && !data.stay_type,
      hotel_stars: hotelOn && data.stay_type === 'hotel' && !data.hotel_stars,
      name: String(data.name || '').trim().length < 2,
      phone: String(data.phone || '').replace(/\D/g, '').length < 8,
      nationality: !data.nationality,
    };
    Object.entries(errs).forEach(([k, v]) => showErr(k, v));
    showErr('form', false);
    const first = Object.keys(errs).find((k) => errs[k]);
    if (first) {
      const radio = ['visa_type', 'visa_category', 'visa_purpose', 'stay_type', 'hotel_stars'].includes(first);
      const el = first === 'services' ? $('[data-field="services"]', form) : radio ? $(`[data-err="${first}"]`, form).parentElement : form.elements[first];
      el && el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      if (first !== 'services' && !radio) setTimeout(() => form.elements[first].focus(), 300);
      return;
    }
    const btn = $('button[type="submit"]', form);
    btn.disabled = true;
    btn.textContent = btn.dataset.sending;
    try {
      const res = await fetch('/api/book', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) });
      const out = await res.json().catch(() => ({}));
      if (!res.ok || !out.ok) {
        if (out.fields) Object.keys(out.fields).forEach((k) => showErr(k, true));
        else showErr('form', true);
        throw new Error('failed');
      }
      booking = out;
      showDone(out, data);
    } catch {
      btn.disabled = false;
      btn.textContent = btn.dataset.label;
      if (!$$('.err:not([hidden])', form).length) showErr('form', true);
    }
  });

  function showDone(out, data) {
    const done = $('#book-done');
    const swap = () => {
      form.hidden = true;
      $('.page-head')?.setAttribute('hidden', '');
      done.hidden = false;
      $('[data-ref]', done).textContent = out.ref;
      const num = JSON.parse($('#wa-number')?.textContent || '""');
      let msg = T.wa(out);
      if (out.package_title) msg += `\n${isEn ? 'Package' : 'الباقة'}: ${out.package_title}`;
      if (data.destination) msg += `\n${isEn ? 'Destination' : 'الوجهة'}: ${data.destination}`;
      if (data.depart_date) msg += `\n${isEn ? 'Travel date' : 'تاريخ السفر'}: ${data.depart_date}`;
      const optText = (name) => { const el = form.elements[name]; return el && el.selectedIndex > 0 ? el.options[el.selectedIndex].text : ''; };
      const radioText = (name) => { const r = $(`input[name="${name}"]:checked`, form); return r ? r.nextElementSibling.textContent : ''; };
      if (data.services.includes('visa') && data.visa_country) {
        const parts = [radioText('visa_purpose'), optText('visa_country')];
        if (data.visa_country === 'AE') { parts.push(radioText('visa_type')); if (data.visa_type === 'gcc_resident') parts.push(radioText('visa_category')); }
        msg += `\n${isEn ? 'Visa' : 'التأشيرة'}: ${parts.filter(Boolean).join(isEn ? ' - ' : ' - ')}`;
      }
      if (data.services.includes('hotel') && data.stay_type) {
        const stay = [radioText('stay_type')];
        if (data.stay_type === 'hotel' && data.hotel_stars) stay.push(radioText('hotel_stars'));
        const rooms = Number(data.hotel_rooms) || 1;
        const roomsText = isEn ? `${rooms} room${rooms > 1 ? 's' : ''}` : rooms === 1 ? 'غرفة واحدة' : rooms === 2 ? 'غرفتين' : `${rooms} غرف`;
        msg += `\n${isEn ? 'Stay' : 'الإقامة'}: ${stay.filter(Boolean).join(' ')}${isEn ? ', ' : '، '}${roomsText}`;
      }
      if (data.services.includes('flights')) {
        const fl = [data.flight_from ? `${isEn ? 'from' : 'من'} ${data.flight_from}` : '', radioText('flight_trip'), radioText('flight_class'), radioText('flight_time')].filter(Boolean);
        if (fl.length) msg += `\n${isEn ? 'Flight' : 'الطيران'}: ${fl.join(isEn ? ', ' : '، ')}`;
      }
      if (tripFs && !tripFs.hidden) {
        const trip = [radioText('trip_kind'), data.trip_days ? (isEn ? `${data.trip_days} days` : `${data.trip_days} أيام`) : '', radioText('hotel_level'), data.budget].filter(Boolean);
        if (trip.length) msg += `\n${isEn ? 'Package built for me' : 'باقة حسب طلبي'}: ${trip.join(isEn ? ', ' : '، ')}`;
      }
      if (data.nationality) msg += `\n${isEn ? 'Nationality' : 'الجنسية'}: ${optText('nationality')}`;
      const tv = [`${Number(data.adults) || 1} ${isEn ? 'adult' : 'بالغ'}`];
      if (Number(data.children)) tv.push(`${data.children} ${isEn ? 'child' : 'طفل'}`);
      if (Number(data.infants)) tv.push(`${data.infants} ${isEn ? 'infant' : 'رضيع'}`);
      msg += `\n${isEn ? 'Travellers' : 'المسافرون'}: ${tv.join(isEn ? ', ' : '، ')}`;
      if (data.payment === 'installments') msg += `\n${isEn ? 'Payment: installments with the installment company' : 'طريقة الدفع: بالتقسيط عبر شركة التقسيط'}`;
      $('[data-wa-summary]', done).href = `https://wa.me/${num}?text=${encodeURIComponent(msg)}`;
      scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
      done.focus({ preventScroll: true });
    };
    // الانتقال الحركي اختياري: إذا انلغى (مثلاً الصفحة مخفية أو العميل طلع من التطبيق) نعرض النتيجة على أي حال
    let shown = false;
    const show = () => { if (!shown) { shown = true; swap(); } };
    if (document.startViewTransition && !document.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      try {
        const vt = document.startViewTransition(show);
        vt.ready.catch(() => {});
        vt.finished.catch(() => {}).finally(show);
      } catch { show(); }
      setTimeout(show, 1500);
    } else show();
  }

  /* التقييم بالنجوم */
  const rate = $('#rate-form');
  if (rate) {
    const labels = $$('.rate-stars label', rate);
    const paint = (n) => labels.forEach((l, i) => l.classList.toggle('lit', i < n));
    labels.forEach((l, i) => {
      l.addEventListener('mouseenter', () => paint(i + 1));
      l.addEventListener('mouseleave', () => paint(Number(rate.elements.rating.value) || 0));
    });
    rate.addEventListener('change', () => { paint(Number(rate.elements.rating.value) || 0); $('[data-err="rating"]', rate).hidden = true; });
    rate.addEventListener('submit', async (e) => {
      e.preventDefault();
      const rating = Number(rate.elements.rating.value);
      if (!rating) { $('[data-err="rating"]', rate).hidden = false; return; }
      const btn = $('button[type="submit"]', rate);
      btn.disabled = true;
      try {
        const res = await fetch('/api/review', {
          method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ token: booking && booking.token, rating, comment: rate.elements.comment.value }),
        });
        if (!res.ok && res.status !== 409) throw new Error('failed');
        rate.hidden = true;
        $('#rate-thanks').hidden = false;
      } catch {
        btn.disabled = false;
      }
    });
  }

})();
