/* ==========================================================================
   Страница оплаты: свой дизайн + QR, деньги принимает провайдер через бэкенд
   ========================================================================== */

(function () {
  'use strict';

  const C = window.SITE_CONFIG;
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));
  const money = (n) => new Intl.NumberFormat('ru-RU').format(n) + ' ₽';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (m) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[m]));

  let order = null;
  try { order = JSON.parse(sessionStorage.getItem('cv_order') || 'null'); } catch (e) { order = null; }

  if (!order) {
    $('#payNoOrder').hidden = false;
    return;
  }

  const cfg = C.paymentPage || {};
  const isDemo = !cfg.apiUrl;
  let paymentId = null;
  let paymentUrl = null;
  let timerId = null;
  let pollId = null;

  /* ── Данные заказа ── */
  const rows = [
    ['Ник игрока', order.nickname],
    ['Товар', order.product]
  ];
  if (order.duration) rows.push(['Срок', order.duration]);
  rows.push(['Способ оплаты', order.payment]);
  if (order.email) rows.push(['Почта', order.email]);

  $('#payOrder').innerHTML = rows.map((r) =>
    `<div class="pay-order-row"><span>${esc(r[0])}</span><b>${esc(r[1])}</b></div>`).join('');
  $('#payAmount').textContent = money(order.amount);
  $('#payIntro').textContent = `Заказ на ${money(order.amount)} ждёт оплаты.`;
  const method = String(order.payment || '');
  const isCard = method === 'Банковская карта';

  if (isCard) {
    // Карта — вводим данные, а не сканируем QR
    $('#payQrPanel').hidden = true;
    $('#payCardPanel').hidden = false;
    $('#payCardPayBtn').textContent = 'Оплатить · ' + money(order.amount);
  } else {
    $('#payCardPanel').hidden = true;
    $('#payQrPanel').hidden = false;
    if (method === 'Криптовалюта') {
      $('.pay-qr-title').textContent = 'Оплата криптовалютой';
      $('#payQrHint').textContent = 'Отсканируй QR-код или скопируй адрес в свой криптокошелёк.';
    } else {
      $('.pay-qr-title').textContent = 'Оплати через СБП';
      $('#payQrHint').textContent = cfg.qrHint || 'Отсканируй QR-код в приложении банка';
    }
    if (isDemo) $('#payDemoNote').hidden = false;
  }

  /* ── QR ── */
  function makeQr(data) {
    try {
      const qr = qrcode(0, 'M');
      qr.addData(data);
      qr.make();
      $('#qrCode').innerHTML = qr.createImgTag(6, 2);
      const img = $('#qrCode img');
      if (img) {
        img.style.width = '100%';
        img.style.height = 'auto';
        img.style.imageRendering = 'pixelated';
        img.alt = 'QR-код оплаты';
      }
      $('#qrLoader').hidden = true;
    } catch (e) {
      $('#qrLoader').textContent = 'Не удалось создать QR-код';
    }
  }

  if (!isCard) {
    if (cfg.apiUrl) {
      fetch(cfg.apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(order)
      })
        .then((r) => r.json())
        .then((data) => {
          paymentId = data.id || data.paymentId || null;
          paymentUrl = data.paymentUrl || data.confirmationUrl || null;
          makeQr(data.qrData || data.qrCode || data.confirmationData || paymentUrl || cfg.demoQrData);
          if (paymentUrl) $('#copyPayLinkBtn').hidden = false;
          if (cfg.statusUrl && paymentId) startPolling();
        })
        .catch(() => {
          makeQr(cfg.demoQrData);
          $('#payStatusText').textContent = 'Не удалось получить QR от провайдера';
        });
    } else {
      const demoData = method === 'Криптовалюта' && cfg.cryptoDemoData
        ? cfg.cryptoDemoData
        : (cfg.demoQrData || 'https://cubevanilla.millida.trade/');
      makeQr(demoData);
    }

    /* ── Таймер ── */
    let left = Math.max(1, cfg.lifetimeMinutes || 15) * 60;
    function tick() {
      left -= 1;
      if (left <= 0) {
        clearInterval(timerId);
        $('#payTimer').textContent = '00:00';
        $('#payStatusText').textContent = 'Время истекло. Оформи заказ заново';
        $('#paidBtn').disabled = true;
        return;
      }
      $('#payTimer').textContent =
        String(Math.floor(left / 60)).padStart(2, '0') + ':' + String(left % 60).padStart(2, '0');
    }
    $('#payTimer').textContent = String(Math.floor(left / 60)).padStart(2, '0') + ':00';
    timerId = setInterval(tick, 1000);
  }

  /* ── Проверка статуса у провайдера ── */
  function checkStatus() {
    if (!cfg.statusUrl || !paymentId) return null;
    const sep = cfg.statusUrl.includes('?') ? '&' : '?';
    return fetch(cfg.statusUrl + sep + 'id=' + encodeURIComponent(paymentId))
      .then((r) => r.json())
      .then((d) => d.status === 'paid')
      .catch(() => false);
  }

  function startPolling() {
    pollId = setInterval(() => {
      checkStatus().then((paid) => { if (paid) finish(); });
    }, 5000);
  }

  /* ── Форма карты (демо: данные никуда не уходят) ── */
  const cNum = $('#payCardNumber'), cExp = $('#payCardExpiry'), cCvv = $('#payCardCvv'), cHold = $('#payCardHolder');

  function detectBrand(v) {
    const d = v.replace(/\D/g, '');
    if (/^4/.test(d)) return 'VISA';
    if (/^(5[1-5]|2[2-7])/.test(d)) return 'Mastercard';
    if (/^220[0-4]/.test(d)) return 'МИР';
    if (/^3[47]/.test(d)) return 'AMEX';
    return '💳';
  }
  function luhn(digits) {
    let sum = 0, alt = false;
    for (let i = digits.length - 1; i >= 0; i--) {
      let n = parseInt(digits.charAt(i), 10);
      if (alt) { n *= 2; if (n > 9) n -= 9; }
      sum += n; alt = !alt;
    }
    return sum % 10 === 0;
  }

  cNum.addEventListener('input', () => {
    const digits = cNum.value.replace(/\D/g, '').slice(0, 19);
    cNum.value = digits.replace(/(.{4})/g, '$1 ').trim();
    $('#payCardBrand').textContent = detectBrand(cNum.value);
  });
  cExp.addEventListener('input', () => {
    let d = cExp.value.replace(/\D/g, '').slice(0, 4);
    if (d.length > 2) d = d.slice(0, 2) + '/' + d.slice(2);
    cExp.value = d;
  });
  cCvv.addEventListener('input', () => { cCvv.value = cCvv.value.replace(/\D/g, '').slice(0, 4); });
  cHold.addEventListener('input', () => { cHold.value = cHold.value.toUpperCase(); });

  $('#payCardForm').addEventListener('submit', (e) => {
    e.preventDefault();
    $$('#payCardForm .field-error').forEach(el => el.textContent = '');
    $$('#payCardForm input').forEach(i => i.classList.remove('invalid'));
    let ok = true;
    const digits = cNum.value.replace(/\D/g, '');
    const m = cExp.value.match(/^(\d{2})\/(\d{2})$/);
    const now = new Date();
    const validExp = !!m && parseInt(m[1], 10) >= 1 && parseInt(m[1], 10) <= 12 &&
      (2000 + parseInt(m[2], 10) > now.getFullYear() ||
       (2000 + parseInt(m[2], 10) === now.getFullYear() && parseInt(m[1], 10) >= now.getMonth() + 1));

    if (digits.length < 15 || !luhn(digits)) {
      cNum.classList.add('invalid');
      $('[data-error-for="cardNumber"]', $('#payCardForm')).textContent = 'Проверь номер карты';
      ok = false;
    }
    if (!validExp) {
      cExp.classList.add('invalid');
      $('[data-error-for="expiry"]', $('#payCardForm')).textContent = 'Укажи корректный срок';
      ok = false;
    }
    if (cCvv.value.length < 3) {
      cCvv.classList.add('invalid');
      $('[data-error-for="cvv"]', $('#payCardForm')).textContent = 'CVV — 3 или 4 цифры';
      ok = false;
    }
    if (cHold.value.trim().length < 3) {
      cHold.classList.add('invalid');
      $('[data-error-for="holder"]', $('#payCardForm')).textContent = 'Укажи имя владельца';
      ok = false;
    }
    if (!$('#payCardAgree').checked) {
      $('[data-error-for="agree"]', $('#payCardForm')).textContent = 'Нужно согласиться с правилами';
      ok = false;
    }
    if (!ok) return;

    // Ничего не сохраняем и не отправляем
    cNum.value = ''; cCvv.value = ''; cHold.value = '';
    $('#payCardBrand').textContent = '💳';
    finish();
  });

  /* ── Завершение ── */
  function finish() {
    clearInterval(timerId);
    clearInterval(pollId);
    $('#payContent').hidden = true;
    $('#paySuccess').hidden = false;
    $('#paySuccessText').textContent =
      `Заказ «${order.product}» для ника ${order.nickname} оплачен. Товар будет выдан на сервере.`;
    $('#paySuccessDetails').innerHTML = [
      `<div><span>Ник</span><b>${esc(order.nickname)}</b></div>`,
      `<div><span>Товар</span><b>${esc(order.product)}</b></div>`,
      `<div><span>Сумма</span><b>${money(order.amount)}</b></div>`
    ].join('');
    sessionStorage.removeItem('cv_order');
  }

  $('#paidBtn').addEventListener('click', () => {
    if (isDemo || !cfg.statusUrl) { finish(); return; }
    $('#payStatusText').textContent = 'Проверяем оплату…';
    const p = checkStatus();
    if (!p) { finish(); return; }
    p.then((paid) => {
      if (paid) finish();
      else $('#payStatusText').textContent = 'Оплата ещё не прошла. Подожди немного.';
    });
  });

  $('#copyPayLinkBtn').addEventListener('click', async () => {
    if (!paymentUrl) return;
    try {
      if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(paymentUrl);
      else {
        const ta = document.createElement('textarea');
        ta.value = paymentUrl; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
      }
      $('#copyPayLinkBtn').textContent = 'Ссылка скопирована!';
      setTimeout(() => { $('#copyPayLinkBtn').textContent = 'Скопировать ссылку на оплату'; }, 1800);
    } catch (e) { /* ignore */ }
  });
})();
