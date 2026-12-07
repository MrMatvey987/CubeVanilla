/* ==========================================================================
   ЛОГИКА САЙТА — редактировать не нужно, всё в config.js
   ========================================================================== */

(function () {
  'use strict';

  const C = window.SITE_CONFIG;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const money = (n) => new Intl.NumberFormat('ru-RU').format(n) + ' ₽';
  const esc = (s) => String(s).replace(/[&<>"']/g, (m) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[m]));
  const address = () => C.port ? `${C.ip}:${C.port}` : C.ip;

  const SVG_ICONS = {
    vk: '<svg viewBox="0 0 24 24"><path d="M12.1 17.2c-4.4 0-7.1-3.3-7.3-8.7h3.2c.1 3.6 1.6 5.6 4.1 5.9V8.5h3v4.8c2.3-.2 3.7-1.9 3.9-5.8h3c-.2 5.4-2.8 8.7-6.9 8.7H12.1zm7.9-11.5c-.4 0-.7-.3-.7-.7s.3-.7.7-.7.7.3.7.7-.3.7-.7.7z"/></svg>',
    telegram: '<svg viewBox="0 0 24 24"><path d="M21.9 4.3 18.5 20c-.3 1.2-1 1.5-2 .9l-3.5-2.6-1.7 1.6c-.2.2-.4.4-.8.4l.3-3.9 7.1-6.4c.3-.3-.1-.5-.5-.2L7.6 15.1l-3.8-1.2c-.8-.3-.8-.8.2-1.2l14.8-5.7c.7-.3 1.3.2 1.1 1.3z"/></svg>',
    discord: '<svg viewBox="0 0 24 24"><path d="M19.3 5.3a16 16 0 0 0-4-1.2l-.5 1a15 15 0 0 1 3.5 1.1A13.6 13.6 0 0 0 12 4.7c-2.3 0-4.5.4-6.3 1.5a15 15 0 0 1 3.5-1.1l-.5-1a16 16 0 0 0-4 1.2C2.1 9.3 1.3 13.2 1.7 17a16 16 0 0 0 4.8 2.4l1-1.6a11 11 0 0 1-1.7-.8l.4-.3a11.4 11.4 0 0 0 9.6 0l.4.3a11 11 0 0 1-1.7.8l1 1.6a16 16 0 0 0 4.8-2.4c.5-4.4-.8-8.3-3-11.7zM8.6 14.9c-1 0-1.7-.9-1.7-1.9s.7-1.9 1.7-1.9 1.7.9 1.7 1.9-.8 1.9-1.7 1.9zm6.8 0c-1 0-1.7-.9-1.7-1.9s.7-1.9 1.7-1.9 1.7.9 1.7 1.9-.7 1.9-1.7 1.9z"/></svg>',
    youtube: '<svg viewBox="0 0 24 24"><path d="M22.5 7.2a2.8 2.8 0 0 0-2-2C18.6 4.7 12 4.7 12 4.7s-6.6 0-8.5.5a2.8 2.8 0 0 0-2 2C1 9 1 12 1 12s0 3 .5 4.8a2.8 2.8 0 0 0 2 2c1.9.5 8.5.5 8.5.5s6.6 0 8.5-.5a2.8 2.8 0 0 0 2-2c.5-1.8.5-4.8.5-4.8s0-3-.5-4.8zM9.8 15.3V8.7l5.7 3.3-5.7 3.3z"/></svg>',
    tiktok: '<svg viewBox="0 0 24 24"><path d="M16.5 2h-3v13.2a2.6 2.6 0 1 1-2.6-2.6c.3 0 .6 0 .9.1V9.6a5.6 5.6 0 1 0 4.7 5.5V8.1a6.5 6.5 0 0 0 3.8 1.2V6.3a3.6 3.6 0 0 1-3.8-4.3z"/></svg>',
    instagram: '<svg viewBox="0 0 24 24"><path d="M12 2.2c3.2 0 3.6 0 4.9.1 1.2.1 1.9.2 2.3.4.6.2 1 .5 1.4.9.4.4.7.8.9 1.4.2.4.3 1.1.4 2.3.1 1.3.1 1.7.1 4.9s0 3.6-.1 4.9c-.1 1.2-.2 1.9-.4 2.3-.2.6-.5 1-.9 1.4-.4.4-.8.7-1.4.9-.4.2-1.1.3-2.3.4-1.3.1-1.7.1-4.9.1s-3.6 0-4.9-.1c-1.2-.1-1.9-.2-2.3-.4-.6-.2-1-.5-1.4-.9-.4-.4-.7-.8-.9-1.4-.2-.4-.3-1.1-.4-2.3-.1-1.3-.1-1.7-.1-4.9s0-3.6.1-4.9c.1-1.2.2-1.9.4-2.3.2-.6.5-1 .9-1.4.4-.4.8-.7 1.4-.9.4-.2 1.1-.3 2.3-.4 1.3-.1 1.7-.1 4.9-.1zm0 1.8c-3.1 0-3.5 0-4.8.1-.9 0-1.4.2-1.8.3-.5.2-.8.4-1.1.7-.3.3-.5.6-.7 1.1-.1.4-.3.9-.3 1.8-.1 1.3-.1 1.7-.1 4.8s0 3.5.1 4.8c0 .9.2 1.4.3 1.8.2.5.4.8.7 1.1.3.3.6.5 1.1.7.4.1.9.3 1.8.3 1.3.1 1.7.1 4.8.1s3.5 0 4.8-.1c.9 0 1.4-.2 1.8-.3.5-.2.8-.4 1.1-.7.3-.3.5-.6.7-1.1.1-.4.3-.9.3-1.8.1-1.3.1-1.7.1-4.8s0-3.5-.1-4.8c0-.9-.2-1.4-.3-1.8-.2-.5-.4-.8-.7-1.1-.3-.3-.6-.5-1.1-.7-.4-.1-.9-.3-1.8-.3-1.3-.1-1.7-.1-4.8-.1zm0 3.1a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 1.8a3.1 3.1 0 1 0 0 6.2 3.1 3.1 0 0 0 0-6.2zm6.4-3.2a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4z"/></svg>',
    github: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.9c-2.8.6-3.4-1.2-3.4-1.2-.4-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.6 1 1.6 1 .9 1.6 2.4 1.1 2.9.9.1-.7.4-1.1.6-1.4-2.2-.2-4.6-1.1-4.6-5 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.7 0 0 .8-.3 2.7 1a9.4 9.4 0 0 1 5 0c1.9-1.3 2.7-1 2.7-1 .5 1.4.2 2.4.1 2.7.6.7 1 1.6 1 2.7 0 3.9-2.4 4.8-4.6 5 .4.3.7 1 .7 2v2.9c0 .3.2.6.7.5A10 10 0 0 0 12 2z"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M17.5 3h3.2l-7 8 8.2 10h-6.4l-5-6.1-5.8 6.1H1.5l7.5-8.6L1 3h6.6l4.5 5.6L17.5 3zm-1.1 16h1.8L7.7 4.9H5.8L16.4 19z"/></svg>'
  };

  /* ═══ ОБЩЕЕ ═══ */

  function initCommon() {
    // Снимаем блокировку скролла после переходов между страницами
    document.body.style.overflow = '';
    document.documentElement.style.overflow = '';

    const setLogo = (markSel, imgSel, textSel) => {
      const mark = $(markSel), img = $(imgSel), text = $(textSel);
      if (text) text.textContent = C.serverName;
      if (mark) mark.textContent = C.logoLetter;
      if (img && C.logoUrl) {
        img.src = C.logoUrl;
        img.hidden = false;
        img.onerror = () => { img.hidden = true; if (mark) mark.hidden = false; };
        img.onload = () => { if (mark) mark.hidden = true; };
      }
    };
    setLogo('#logoMark', '#logoImg', '#logoText');
    setLogo('#footerLogoMark', '#footerLogoImg', '#footerLogoText');

    if ($('#footerName')) $('#footerName').textContent = C.brandName;
    if ($('#footerText')) {
      $('#footerText').textContent = C.footerText || '';
      $('#footerText').hidden = !C.footerText;
    }
    if ($('#year')) $('#year').textContent = new Date().getFullYear();
    if ($('#heroTagline')) $('#heroTagline').textContent = C.tagline;
    if ($('#heroDescription')) $('#heroDescription').textContent = C.description;
    if ($('#statVersion')) $('#statVersion').textContent = C.version.replace(' — 1.21.11', '');
    if ($('#statMax')) $('#statMax').textContent = C.maxPlayers || 70;
    if ($('#rulesIp')) $('#rulesIp').textContent = 'Адрес для входа: ' + address();

    if (C.launcher && $('#launcherName')) {
      $('#launcherName').textContent = C.launcher.name;
      $('#launcherDesc').textContent = C.launcher.description;
      $('#launcherClients').innerHTML = (C.launcher.clients || [])
        .map(cl => `<span>${esc(cl)}</span>`).join('');
    }
    if ($('#rulesIntro')) $('#rulesIntro').textContent = 'Правила созданы для того, чтобы играть было комфортно всем. Прочитай их перед входом на сервер — незнание не освобождает от ответственности.';
    if ($('#ipValue')) $('#ipValue').textContent = address();
    if ($('#footerIp')) $('#footerIp').textContent = address();

    if ($('#footerLinks')) {
      $('#footerLinks').innerHTML = C.footerLinks.map(l => `<a href="${esc(l.url)}">${esc(l.name)}</a>`).join('');
    }
    if ($('#socials')) {
      $('#socials').innerHTML = C.socials.map(s => {
        const inner = /^https?:\/\//i.test(s.icon) || s.icon.includes('/')
          ? `<img src="${esc(s.icon)}" alt="${esc(s.name)}" />`
          : (SVG_ICONS[s.icon] || SVG_ICONS.vk);
        return `<a class="social-link" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer"
                  title="${esc(s.name)}" style="--social-color:${esc(s.color || '#8b6cff')}">${inner}</a>`;
      }).join('');
      $$('.social-link').forEach(el => {
        el.addEventListener('mouseenter', () => { el.style.background = el.style.getPropertyValue('--social-color'); });
        el.addEventListener('mouseleave', () => { el.style.background = ''; });
      });
    }

    initCopy();
    initModals();
    loadOnline();
  }

  function initCopy() {
    const btn = $('#copyIpBtn');
    if (!btn) return;
    const ip = $('#ipValue').textContent;
    btn.addEventListener('click', async () => {
      try {
        if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(ip);
        else {
          const ta = document.createElement('textarea');
          ta.value = ip; ta.style.position = 'fixed'; ta.style.opacity = '0';
          document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
        }
        btn.classList.add('copied');
        $('span', btn).textContent = 'Скопировано!';
        setTimeout(() => { btn.classList.remove('copied'); $('span', btn).textContent = 'Копировать IP'; }, 1800);
      } catch (e) { /* ignore */ }
    });
    const play = $('#playBtn');
    if (play) play.addEventListener('click', () => btn.click());
  }

  /* Статус сервера: Запускается → Онлайн / Офлайн. Фейковых чисел нет. */
  function setServerState(state, text) {
    const badge = $('#heroBadge');
    if (badge) {
      badge.classList.remove('badge-online', 'badge-offline', 'badge-starting');
      badge.classList.add('badge-' + state);
    }
    if ($('#heroStatus')) $('#heroStatus').textContent = text;
  }

  async function loadOnline() {
    setServerState('starting', 'Запускается…');

    try {
      const url = C.onlineApi.replace('{address}', encodeURIComponent(address()));
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 7000);
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timer);
      if (!res.ok) throw new Error('API error');
      const data = await res.json();

      if (!data.online) {
        setServerState('offline', 'Офлайн');
        if ($('#statOnline')) $('#statOnline').textContent = '0';
        if ($('#statMax')) $('#statMax').textContent = C.maxPlayers || 70;
        if ($('#quickOnline')) $('#quickOnline').textContent = 'Сервер офлайн';
        return;
      }

      const online = data.players && data.players.online != null ? data.players.online : 0;
      const max = C.maxPlayers || 70;
      if ($('#statOnline')) $('#statOnline').textContent = online;
      if ($('#statMax')) $('#statMax').textContent = max;
      if ($('#statVersion') && data.version) {
        $('#statVersion').textContent = data.version.replace(' — 1.21.11', '');
      }
      setServerState('online', `Онлайн · ${online}`);
      if ($('#quickOnline')) $('#quickOnline').textContent = `Онлайн: ${online} / ${max}`;
    } catch (e) {
      setServerState('offline', 'Офлайн');
      if ($('#statOnline')) $('#statOnline').textContent = '—';
      if ($('#statMax')) $('#statMax').textContent = C.maxPlayers || 70;
      if ($('#quickOnline')) $('#quickOnline').textContent = 'Сервер офлайн';
    }
  }

  function initModals() {
    $$('.modal').forEach(modal => {
      modal.addEventListener('click', (e) => {
        if (e.target.hasAttribute('data-close') || e.target.closest('[data-close]')) closeModal(modal);
      });
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') $$('.modal.open').forEach(closeModal);
    });
  }
  function openModal(el) { if (el) { el.classList.add('open'); document.body.style.overflow = 'hidden'; } }
  function closeModal(el) { el.classList.remove('open'); document.body.style.overflow = ''; }

  function initReveal() {
    const els = $$('.reveal');
    if (!('IntersectionObserver' in window) || !els.length) {
      els.forEach(el => el.classList.add('visible'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach(en => {
        if (en.isIntersecting) { en.target.classList.add('visible'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12 });
    els.forEach(el => io.observe(el));
  }

  /* ═══ ГЛАВНАЯ: валюта + магазин ═══ */

  function allProducts() {
    return [...C.currency, ...C.shop.privileges, ...C.shop.cases, ...C.shop.services];
  }
  function findProduct(id) { return allProducts().find(p => p.id === id); }

  function productCard(p, compact) {
    const badge = p.badge ? `<span class="card-badge ${esc(p.badgeType || '')}">${esc(p.badge)}</span>` : '';
    if (compact) {
      return `<article class="currency-card" data-product-id="${esc(p.id)}">
        ${badge}
        <div class="currency-card-icon" style="background:${esc(p.gradient)}">${esc(p.icon)}</div>
        <div class="currency-card-info">
          <h4>${esc(p.title)}</h4>
          <span>от ${money(p.price)}</span>
        </div>
        <button class="currency-buy buy-btn">+</button>
      </article>`;
    }
    const list = p.features ? `<ul class="card-features">${p.features.map(f => `<li>${esc(f)}</li>`).join('')}</ul>`
      : p.drops ? `<ul class="case-drops">${p.drops.map(d => `<li>${esc(d)}</li>`).join('')}</ul>` : '';
    return `<article class="card" data-product-id="${esc(p.id)}">
      <div class="card-media" style="background:${esc(p.gradient)}">${badge}<span class="card-media-icon">${esc(p.icon)}</span></div>
      <h3 class="card-title">${esc(p.title)}</h3>
      <p class="card-desc">${esc(p.description)}</p>
      ${list}
      <div class="card-price-row"><span class="card-price">${p.isCurrency ? 'от ' : ''}${money(p.price)}</span></div>
      <button class="btn btn-primary buy-btn">Купить</button>
    </article>`;
  }

  function initHome() {
    const grid = $('#shopGrid');
    if (!grid) return;

    const titles = { privileges: 'Привилегии', cases: 'Кейсы', services: 'Услуги', currency: 'Валюта' };
    const listFor = (tab) => tab === 'currency' ? C.currency : C.shop[tab];
    Object.keys(titles).forEach(k => { const el = $('#count-' + k); if (el) el.textContent = listFor(k).length; });

    let activeTab = 'privileges';
    function render() {
      const q = $('#shopSearch').value.trim().toLowerCase();
      const list = listFor(activeTab).filter(p =>
        !q || p.title.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)
      );
      grid.innerHTML = list.map(p => productCard(p)).join('');
      $('#shopEmpty').hidden = list.length > 0;
      $('#shopTabTitle').textContent = titles[activeTab];
      $('#shopTabCount').textContent = list.length + ' товаров';
      grid.classList.remove('tab-enter');
      void grid.offsetWidth;
      grid.classList.add('tab-enter');
    }

    $$('.shop-tab[data-tab]').forEach(tab => {
      tab.addEventListener('click', () => {
        $$('.shop-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        activeTab = tab.dataset.tab;
        render();
      });
    });
    $('#shopSearch').addEventListener('input', render);
    render();
  }

  /* ═══ ПРАВИЛА ═══ */

  function initRules() {
    if (!$('#rulesList')) return;
    const cats = C.rules;
    const total = cats.reduce((n, c) => n + c.items.length, 0);
    $('#rulesCount').textContent = total;
    $('#rulesCategories').textContent = cats.length;

    $('#rulesNav').innerHTML = cats.map((c, i) =>
      `<a href="#rule-cat-${i}" class="rules-nav-link" data-cat="${i}">${esc(c.icon)} <span class="rules-nav-name">${esc(c.category)}</span> <b>${c.items.length}</b></a>`
    ).join('');

    $('#rulesNav').addEventListener('click', (e) => {
      const link = e.target.closest('.rules-nav-link');
      if (!link) return;
      $$('.rules-nav-link').forEach(l => l.classList.remove('active'));
      link.classList.add('active');
    });

    let navObserver = null;

    function render(query = '') {
      const q = query.trim().toLowerCase();
      let globalIndex = 0;
      $('#rulesList').innerHTML = cats.map((c, i) => {
        const items = c.items.filter(it => !q ||
          it.title.toLowerCase().includes(q) || it.text.toLowerCase().includes(q) ||
          (it.details && it.details.some(d => d.toLowerCase().includes(q))));
        if (!items.length) return '';
        return `<section class="rules-category" id="rule-cat-${i}">
          <div class="rules-category-head">
            <span class="rules-category-icon">${esc(c.icon)}</span>
            <div><h3>${esc(c.category)}</h3><p>${items.length} правил</p></div>
          </div>
          <ol class="rule-list">
            ${items.map(it => {
              globalIndex++;
              const details = it.details ? `
                <button type="button" class="rule-details-toggle"><span class="rule-details-text">Подробнее</span><span class="rule-details-icon">▾</span></button>
                <ul class="rule-details">${it.details.map(d => `<li>${esc(d)}</li>`).join('')}</ul>` : '';
              const note = it.note ? `<p class="rule-note">${esc(it.note)}</p>` : '';
              return `<li class="rule-item${it.details ? ' has-details' : ''}${it.allowed ? ' allowed' : ''}" data-num="${String(globalIndex).padStart(2, '0')}">
                <div class="rule-body"><h4>${esc(it.title)}</h4><p>${esc(it.text)}</p>${note}${details}</div>
              </li>`;
            }).join('')}
          </ol>
        </section>`;
      }).join('');
      if (!$('#rulesList').innerHTML) $('#rulesList').innerHTML = '<div class="empty-state">Ничего не найдено</div>';

      if (navObserver) navObserver.disconnect();
      if ('IntersectionObserver' in window) {
        navObserver = new IntersectionObserver((entries) => {
          entries.forEach(en => {
            if (!en.isIntersecting) return;
            const idx = en.target.id.replace('rule-cat-', '');
            const link = $(`.rules-nav-link[data-cat="${idx}"]`);
            if (link) {
              $$('.rules-nav-link').forEach(l => l.classList.remove('active'));
              link.classList.add('active');
            }
          });
        }, { rootMargin: '-20% 0px -70% 0px' });
        cats.forEach((_, i) => { const el = document.getElementById('rule-cat-' + i); if (el) navObserver.observe(el); });
      }
    }
    render();

    $('#rulesList').addEventListener('click', (e) => {
      const btn = e.target.closest('.rule-details-toggle');
      if (!btn) return;
      const item = btn.closest('.rule-item');
      const open = item.classList.toggle('open');
      $('.rule-details-text', btn).textContent = open ? 'Свернуть' : 'Подробнее';
    });

    $('#rulesSearch').addEventListener('input', (e) => render(e.target.value));
  }

  /* ═══ ПОКУПКА ═══ */

  let currentProduct = null;
  let discount = 0;
  let currentDuration = null;

  const fmt = (n) => new Intl.NumberFormat('ru-RU').format(n);
  const currencyWord = (n) => {
    const a = n % 10, b = n % 100;
    if (a === 1 && b !== 11) return 'валюта';
    if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return 'валюты';
    return 'валют';
  };
  const isPrivilege = (p) => p && C.shop.privileges.some(x => x.id === p.id);
  const durationPrice = (d) => Math.round(currentProduct.price * d.multiplier);

  function currentQty() {
    if (!currentProduct || !currentProduct.isCurrency) return 1;
    const s = $('#checkoutSlider');
    return Math.max(1, parseInt(s ? s.value : 1, 10) || 1);
  }

  function unitPrice() {
    if (currentProduct.isCurrency) return C.currencyRate || currentProduct.price;
    if (isPrivilege(currentProduct) && currentDuration) return durationPrice(currentDuration);
    return currentProduct.price;
  }

  function updateTotal() {
    if (!currentProduct) return;
    const qty = currentQty();
    const unit = unitPrice();
    const total = Math.round(unit * qty * (1 - discount / 100));
    $('#totalValue').textContent = money(total);
    $('#totalOld').textContent = discount ? money(unit * qty) : '';
    $('#toPaymentBtn').textContent = 'Оплатить · ' + money(total);
    if (currentProduct.isCurrency) {
      $('#checkoutQtyDisplay').textContent = `${fmt(qty)} ${currencyWord(qty)} · ${money(unit * qty)}`;
      const cs = $('#checkoutSlider');
      const max = Math.max(1, C.currencyMax || 1000);
      const pct = Math.min(100, Math.max(0, ((qty - 1) / Math.max(1, max - 1)) * 100));
      cs.style.setProperty('--fill', pct + '%');
    }
    if (isPrivilege(currentProduct)) {
      $$('.duration-option').forEach(o => {
        const d = C.durationOptions.find(x => x.id === o.dataset.duration);
        if (d) $('.duration-price', o).textContent = money(durationPrice(d));
      });
    }
  }

  function setStep(step) {
    const first = step === 1;
    $('#checkoutStep1').hidden = !first;
    $('#checkoutStep2').hidden = first;
    $('#actionsStep1').hidden = !first;
    $('#actionsStep2').hidden = first;
    $('#checkoutKicker').textContent = first ? 'ШАГ 1 ИЗ 2 · ДАННЫЕ' : 'ШАГ 2 ИЗ 2 · ОПЛАТА';
    $('#checkoutSub').textContent = first
      ? 'Заполни данные и согласись с правилами сервера.'
      : 'Выбери способ оплаты и подтверди покупку.';
    const wrap = $('#checkoutFormWrap');
    wrap.classList.remove('step-switch');
    void wrap.offsetWidth;
    wrap.classList.add('step-switch');
  }

  function resetPaymentMethods() {
    $('#paymentMethods').innerHTML = C.paymentMethods.map(m => `
      <label class="payment-option">
        <input type="radio" name="payment" value="${esc(m.name)}" />
        <span class="payment-icon">${esc(m.icon)}</span>
        <span class="payment-info"><span class="payment-name">${esc(m.name)}</span><span class="payment-desc">${esc(m.desc)}</span></span>
        <span class="payment-check"></span>
      </label>`).join('');
    $('#payBtn').disabled = true;
    $('[data-error-for="payment"]').textContent = '';
    $$('.payment-option input').forEach(input => {
      input.addEventListener('change', () => {
        $$('.payment-option').forEach(o => o.classList.remove('selected'));
        input.closest('.payment-option').classList.add('selected');
        $('#payBtn').disabled = false;
        $('[data-error-for="payment"]').textContent = '';
      });
    });
  }

  function openCheckout(product, presetQty) {
    currentProduct = product;
    discount = 0;
    currentDuration = null;

    $('#checkoutProductName').textContent = product.title;
    $('#checkoutFormWrap').hidden = false;
    $('#successScreen').hidden = true;
    $('#fieldNickname').value = localStorage.getItem('cv_nickname') || '';
    $('#fieldEmail').value = localStorage.getItem('cv_email') || '';
    $('#fieldPromo').value = '';
    $('#promoMsg').textContent = '';
    $('#promoMsg').className = 'promo-msg';
    $('#fieldAgree').checked = false;
    $('#toPaymentBtn').disabled = true;
    $$('.field input').forEach(i => i.classList.remove('invalid'));
    $$('.field-error').forEach(el => el.textContent = '');

    // Количество валюты — ползунок
    $('#qtyField').hidden = !product.isCurrency;
    if (product.isCurrency) {
      const max = Math.max(1, C.currencyMax || 1000);
      const slider = $('#checkoutSlider');
      slider.max = max;
      slider.value = Math.min(max, Math.max(1, presetQty || C.currencyDefault || 1));
    }

    // Срок привилегии
    $('#durationField').hidden = !isPrivilege(product);
    if (isPrivilege(product) && C.durationOptions.length) {
      currentDuration = C.durationOptions[C.durationOptions.length - 1];
      $('#durationOptions').innerHTML = C.durationOptions.map(d => `
        <label class="duration-option ${d === currentDuration ? 'selected' : ''}" data-duration="${esc(d.id)}">
          ${d.badge ? `<span class="duration-badge">${esc(d.badge)}</span>` : ''}
          <input type="radio" name="duration" value="${esc(d.id)}" ${d === currentDuration ? 'checked' : ''} />
          <span class="duration-label">${esc(d.label)}</span>
          <span class="duration-price">${money(durationPrice(d))}</span>
        </label>`).join('');
      $$('.duration-option input').forEach(input => {
        input.addEventListener('change', () => {
          currentDuration = C.durationOptions.find(d => d.id === input.value);
          $$('.duration-option').forEach(o => o.classList.remove('selected'));
          input.closest('.duration-option').classList.add('selected');
          updateTotal();
        });
      });
    }

    $('#checkoutKicker').textContent = 'ОФОРМЛЕНИЕ ЗАКАЗА';
    $('#checkoutSub').textContent = 'Проверь данные, прими соглашение и перейди к оплате через Millida.';
    $('#toPaymentBtn').disabled = !$('#fieldAgree').checked;
    updateTotal();
    openModal($('#checkoutModal'));
  }

  function initCheckout() {
    if (!$('#checkoutModal')) return;

    document.addEventListener('click', (e) => {
      const btn = e.target.closest('.buy-btn');
      if (!btn) return;
      const product = findProduct(btn.closest('[data-product-id]').dataset.productId);
      if (product) openCheckout(product);
    });

    $('#checkoutSlider').addEventListener('input', updateTotal);

    $('#fieldAgree').addEventListener('change', () => {
      $('#toPaymentBtn').disabled = !$('#fieldAgree').checked;
      if ($('#fieldAgree').checked) $('[data-error-for="agree"]').textContent = '';
    });

    $('#applyPromoBtn').addEventListener('click', () => {
      const code = $('#fieldPromo').value.trim().toUpperCase();
      const msg = $('#promoMsg');
      if (!code) { msg.textContent = 'Введи промокод'; msg.className = 'promo-msg err'; discount = 0; updateTotal(); return; }
      if (C.promoCodes[code]) {
        discount = C.promoCodes[code];
        msg.textContent = `Промокод применён: −${discount}%`;
        msg.className = 'promo-msg ok';
      } else {
        discount = 0;
        msg.textContent = 'Такого промокода нет';
        msg.className = 'promo-msg err';
      }
      updateTotal();
    });
    $('#fieldPromo').addEventListener('input', () => { discount = 0; $('#promoMsg').textContent = ''; updateTotal(); });

    $('#checkoutForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const button = $('#toPaymentBtn');
      if (button.disabled) return;

      const nick = $('#fieldNickname').value.trim();
      const email = $('#fieldEmail').value.trim();
      $$('.field input').forEach(i => i.classList.remove('invalid'));
      $$('.field-error').forEach(el => el.textContent = '');

      let valid = true;
      if (!/^[A-Za-z0-9_]{3,16}$/.test(nick)) {
        $('#fieldNickname').classList.add('invalid');
        $('[data-error-for="nickname"]').textContent = 'Ник: 3–16 символов, латиница, цифры и _.';
        valid = false;
      }
      if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) {
        $('#fieldEmail').classList.add('invalid');
        $('[data-error-for="email"]').textContent = 'Введи корректную почту.';
        valid = false;
      }
      if (!$('#fieldAgree').checked) {
        $('[data-error-for="agree"]').textContent = 'Нужно принять соглашение.';
        valid = false;
      }
      if (!valid) return;

      const qty = currentQty();
      const unit = unitPrice();
      const total = Math.round(unit * qty * (1 - discount / 100));
      const order = {
        nickname: nick,
        email,
        product: currentProduct.title + (currentProduct.isCurrency ? ' × ' + fmt(qty) : ''),
        duration: currentDuration ? currentDuration.label : '',
        amount: total,
        productId: currentProduct.id,
        qty,
        durationId: currentDuration ? currentDuration.id : '',
        promoCode: discount > 0 ? $('#fieldPromo').value.trim().toUpperCase() : '',
        createdAt: Date.now()
      };

      localStorage.setItem('cv_nickname', nick);
      localStorage.setItem('cv_email', email);
      button.disabled = true;
      button.textContent = 'Создаём счёт Millida…';

      try {
        sessionStorage.removeItem('cv_order');
        sessionStorage.removeItem('cv_invoice_id');
        sessionStorage.removeItem('cv_payment_url');
        sessionStorage.removeItem('cv_order_token');
        sessionStorage.removeItem('cv_invoice_created_at');

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 20000);
        let response;
        try {
          response = await fetch('https://cubevanilla-payment.matvejminkevic46.workers.dev/api/create-invoice', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              nickname: nick,
              email,
              productId: currentProduct.id,
              qty,
              durationId: order.durationId,
              promoCode: order.promoCode
            }),
            signal: controller.signal
          });
        } finally {
          clearTimeout(timeout);
        }

        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Не удалось создать счёт Millida.');
        if (!data.id || !data.paymentUrl) throw new Error('Millida вернула неполную информацию о счёте.');

        sessionStorage.setItem('cv_order', JSON.stringify(order));
        sessionStorage.setItem('cv_invoice_id', String(data.id));
        sessionStorage.setItem('cv_payment_url', String(data.paymentUrl));
        if (data.externalId) sessionStorage.setItem('cv_order_token', String(data.externalId));
        sessionStorage.setItem('cv_invoice_created_at', String(Date.now()));

        window.location.assign(data.paymentUrl);
      } catch (error) {
        button.disabled = false;
        button.textContent = 'Оплатить · ' + money(total);
        const message = error.name === 'AbortError'
          ? 'Millida не ответила за 20 секунд. Попробуй ещё раз.'
          : (error.message || 'Не удалось создать счёт.');
        const errorEl = document.querySelector('[data-error-for="payment"]');
        if (errorEl) errorEl.textContent = message;
        else alert(message);
      }
    });
  }

  function initPaymentReturn() {
    const params = new URLSearchParams(window.location.search);
    if (!params.has('payment')) return;

    let order = null;
    try { order = JSON.parse(sessionStorage.getItem('cv_order') || 'null'); } catch {}
    const invoiceId = sessionStorage.getItem('cv_invoice_id');
    if (!invoiceId || !order) return;

    const overlay = document.createElement('div');
    overlay.className = 'modal open';
    overlay.style.zIndex = '99999';
    overlay.innerHTML = `
      <div class="modal-backdrop"></div>
      <div class="modal-card modal-card-sm" role="dialog" aria-modal="true" style="text-align:center">
        <div class="success-icon" id="cvReturnIcon">…</div>
        <h3 class="modal-title" id="cvReturnTitle">Проверяем оплату</h3>
        <p class="modal-sub" id="cvReturnText">Получаем подтверждение от Millida. Не закрывай страницу.</p>
        <div class="success-details" id="cvReturnDetails"></div>
        <button type="button" class="btn btn-primary btn-block" id="cvReturnClose">Закрыть</button>
      </div>`;
    document.body.appendChild(overlay);
    overlay.querySelector('#cvReturnClose').addEventListener('click', () => overlay.remove());

    const title = overlay.querySelector('#cvReturnTitle');
    const message = overlay.querySelector('#cvReturnText');
    const icon = overlay.querySelector('#cvReturnIcon');
    let checking = false;
    let timer = null;

    async function check() {
      if (checking) return;
      checking = true;
      try {
        const response = await fetch('https://cubevanilla-payment.matvejminkevic46.workers.dev/api/invoice/' + encodeURIComponent(invoiceId), { cache: 'no-store' });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Не удалось проверить статус платежа.');
        if (data.status === 'paid' || data.status === 'delivered') {
          if (timer) clearInterval(timer);
          icon.textContent = '✓';
          title.textContent = 'Оплата принята!';
          message.textContent = 'Millida подтвердила платёж. Заказ оформлен.';
          overlay.querySelector('#cvReturnDetails').innerHTML =
            '<div><span>Ник</span><b>' + esc(order.nickname) + '</b></div>' +
            '<div><span>Товар</span><b>' + esc(order.product) + '</b></div>' +
            '<div><span>Сумма</span><b>' + money(order.amount || 0) + '</b></div>';
          sessionStorage.removeItem('cv_order');
          sessionStorage.removeItem('cv_invoice_id');
          sessionStorage.removeItem('cv_payment_url');
          sessionStorage.removeItem('cv_order_token');
          sessionStorage.removeItem('cv_invoice_created_at');
        } else if (['failed', 'cancelled', 'refunded'].includes(data.status)) {
          if (timer) clearInterval(timer);
          icon.textContent = '!';
          title.textContent = 'Платёж не завершён';
          message.textContent = 'Millida сообщает, что счёт отменён или платёж не прошёл. Вернись в магазин и создай новый заказ.';
        } else {
          message.textContent = 'Платёж пока не подтверждён. Статус проверяется автоматически…';
        }
      } catch (error) {
        message.textContent = error.message || 'Ошибка проверки. Повторяем попытку…';
      } finally {
        checking = false;
      }
    }
    check();
    timer = setInterval(check, 5000);
    history.replaceState({}, '', window.location.pathname + window.location.hash);
  }

  function initNav() {
    const toggle = $('#menuToggle');
    if (toggle) toggle.addEventListener('click', () => $('#nav').classList.toggle('open'));
    $$('.nav-link').forEach(link => link.addEventListener('click', () => $('#nav').classList.remove('open')));
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (!C) { console.error('Не найден config.js'); return; }
    initCommon();
    initHome();
    initRules();
    initCheckout();
    initNav();
    initPaymentReturn();
  });
})();
