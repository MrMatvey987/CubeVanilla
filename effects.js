/* ==========================================================================
   Эффекты: preloader, летающие кубы Майнкрафт, подсветка карточек
   ========================================================================== */

(function () {
  'use strict';

  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Отличаем первый вход / обновление от переходов внутри сайта
  const navEntry = (performance.getEntriesByType && performance.getEntriesByType('navigation')[0]) || {};
  const internalNav = sessionStorage.getItem('cv_internal_nav') === '1';
  sessionStorage.removeItem('cv_internal_nav');
  const skipLoading = internalNav || navEntry.type === 'back_forward';

  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a');
    if (!a || a.target) return;
    const href = a.getAttribute('href') || '';
    if (/\.html(?:[?#]|$)/.test(href)) sessionStorage.setItem('cv_internal_nav', '1');
  }, true);

  /* ── Загрузка ── */
  function initPreloader() {
    const pre = document.getElementById('preloader');
    if (!pre) return;
    if (skipLoading) { pre.remove(); return; }
    const pct = document.getElementById('preloadPct');
    const status = document.getElementById('preloadStatus');
    const bar = pre.querySelector('.preloader-bar span');
    const duration = reduceMotion ? 200 : 1000; // ровно 1 секунда при входе/обновлении
    const messages = [
      [0, 'Подключаемся к серверу…'],
      [28, 'Загружаем ванильный мир…'],
      [55, 'Готовим Cube Visuals…'],
      [78, 'Проверяем онлайн…'],
      [94, 'Почти готово…']
    ];

    let start = null;
    let done = false;
    function tick(now) {
      if (start === null) start = now;
      const elapsed = now - start;
      const p = Math.min(100, Math.round((elapsed / duration) * 100));
      if (pct) pct.textContent = p + '%';
      if (bar) bar.style.width = p + '%';
      for (const [at, text] of messages) {
        if (p >= at && status && status.textContent !== text) status.textContent = text;
      }
      if (p < 100 && !done) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);

    function finish() {
      if (done) return;
      done = true;
      if (pct) pct.textContent = '100%';
      if (bar) bar.style.width = '100%';
      pre.classList.add('done');
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
      setTimeout(() => pre.remove(), 420);
    }
    setTimeout(finish, duration);
    // safety net
    setTimeout(finish, duration + 1200);
  }

  /* ── Верхняя полоса загрузки (как у браузера) ── */
  function initTopLoading() {
    // Полоса загрузки есть только на главной и только при входе/обновлении
    if (!document.getElementById('preloader') || skipLoading) return;
    let bar = document.getElementById('topLoading');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'topLoading';
      bar.className = 'top-loading is-loading';
      bar.innerHTML = '<i></i>';
      document.body.appendChild(bar);
    }
    const fill = bar.querySelector('i');

    // Индикатор загрузки ровно 3 секунды, затем режим прокрутки
    setTimeout(() => {
      bar.classList.remove('is-loading');
      bar.classList.add('is-scroll');
      updateScroll();
    }, 1000);

    function updateScroll() {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      const pct = h > 0 ? Math.min(100, Math.max(0, (window.scrollY / h) * 100)) : 0;
      fill.style.width = pct + '%';
    }
    let ticking = false;
    window.addEventListener('scroll', () => {
      if (bar.classList.contains('is-loading') || ticking) return;
      requestAnimationFrame(() => { updateScroll(); ticking = false; });
      ticking = true;
    }, { passive: true });
  }

  /* ── Летающие кубы Майнкрафт ── */
  function initFloatingBlocks() {
    const canvas = document.getElementById('blockCanvas');
    if (!canvas || reduceMotion) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const palette = [
      ['#6bbf72', '#4a9355', '#357642'], // трава
      ['#8d6e51', '#6b4f38', '#4e3727'], // земля
      ['#9aa3ad', '#707983', '#4f5760'], // камень
      ['#b9c4cc', '#8d99a3', '#68737d'], // железо
      ['#d5a45c', '#a97b3c', '#805a29'], // песок
      ['#8e7bc4', '#6a579d', '#4c3d75']  // аметист
    ];

    let w = 0, h = 0, blocks = [], raf = 0, last = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    function resize() {
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(22, Math.max(10, Math.floor(w / 90)));
      blocks = Array.from({ length: count }, () => spawn(true));
    }

    function spawn(initial) {
      const size = 10 + Math.random() * 22;
      return {
        x: Math.random() * w,
        y: initial ? Math.random() * h : h + 60,
        size: size,
        speed: 0.12 + Math.random() * 0.42,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.004,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.08 + Math.random() * 0.16,
        color: palette[Math.floor(Math.random() * palette.length)]
      };
    }

    function cube(b, time) {
      const s = b.size, hh = s * 0.5, H = s * 1.15;
      ctx.save();
      ctx.translate(b.x + Math.sin(time * 0.0004 + b.phase) * 16, b.y);
      ctx.rotate(b.rot);
      ctx.globalAlpha = b.alpha;

      ctx.fillStyle = b.color[0];
      ctx.beginPath();
      ctx.moveTo(0, -hh); ctx.lineTo(s, -hh / 2); ctx.lineTo(0, 0); ctx.lineTo(-s, -hh / 2);
      ctx.closePath(); ctx.fill();

      ctx.fillStyle = b.color[1];
      ctx.beginPath();
      ctx.moveTo(-s, -hh / 2); ctx.lineTo(0, 0); ctx.lineTo(0, H); ctx.lineTo(-s, H - hh / 2);
      ctx.closePath(); ctx.fill();

      ctx.fillStyle = b.color[2];
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(s, -hh / 2); ctx.lineTo(s, H - hh / 2); ctx.lineTo(0, H);
      ctx.closePath(); ctx.fill();

      ctx.fillStyle = 'rgba(255,255,255,.16)';
      ctx.fillRect(-s * 0.55, H - hh * 0.3, s * 0.22, s * 0.18);
      ctx.restore();
    }

    function frame(time) {
      const dt = Math.min(40, time - last || 16);
      last = time;
      ctx.clearRect(0, 0, w, h);
      blocks.forEach((b) => {
        b.y -= b.speed * dt * 0.1;
        b.rot += b.rotSpeed * dt;
        if (b.y < -80) Object.assign(b, spawn(false));
        cube(b, time);
      });
      raf = requestAnimationFrame(frame);
    }

    resize();
    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) cancelAnimationFrame(raf);
      else { last = performance.now(); raf = requestAnimationFrame(frame); }
    });
    raf = requestAnimationFrame(frame);
  }

  /* ── Подсветка карточек за курсором ── */
  function initCardSpotlight() {
    if (reduceMotion) return;
    document.addEventListener('mousemove', (e) => {
      const card = e.target.closest('.card, .pay-card, .quick-buy, .currency-calc');
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', ((e.clientX - r.left) / r.width) * 100 + '%');
      card.style.setProperty('--my', ((e.clientY - r.top) / r.height) * 100 + '%');
    }, { passive: true });
  }

  /* ── Появление блоков при скролле (усиленное) ── */
  function initRevealEnhance() {
    if (!('IntersectionObserver' in window)) return;
    // Лёгкая очередность для соседних блоков
    const counters = new Map();
    document.querySelectorAll('.reveal').forEach((el) => {
      const parent = el.parentElement || document.body;
      const i = counters.get(parent) || 0;
      counters.set(parent, i + 1);
      el.style.setProperty('--reveal-delay', Math.min(i, 7) * 110 + 'ms');
    });
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        // Анимация проигрывается заново при каждом входе в кадр
        en.target.classList.toggle('visible', en.isIntersecting);
      });
    }, { threshold: 0.12 });
    document.querySelectorAll('.reveal:not(.visible)').forEach(el => io.observe(el));
  }

  document.addEventListener('DOMContentLoaded', () => {
    initPreloader();
    initTopLoading();
    initFloatingBlocks();
    initCardSpotlight();
    initRevealEnhance();
  });
})();
