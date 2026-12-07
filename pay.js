(function () {
  'use strict';

  const API = 'https://cubevanilla-payment.matvejminkevic46.workers.dev';
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
  const money = n => new Intl.NumberFormat('ru-RU').format(n) + ' ₽';

  let order;
  try { order = JSON.parse(sessionStorage.getItem('cv_order') || 'null'); } catch { order = null; }
  if (!order) {
    $('#payNoOrder').hidden = false;
    $('#payContent').hidden = true;
    return;
  }

  const qrFrame = $('#qrFrame');
  const qrTarget = $('#paymentQr');
  const copyButton = $('#copyPayLinkBtn');
  const checkButton = $('#paidBtn');
  const statusText = $('#payStatusText');

  $('#payQrPanel').hidden = false;
  checkButton.textContent = 'Проверить оплату';
  statusText.textContent = 'Создаём защищённый счёт Millida…';

  const rows = [
    ['Ник игрока', order.nickname],
    ['Товар', order.product]
  ];
  if (order.duration) rows.push(['Срок', order.duration]);
  rows.push(['Предпочтительный способ', order.payment], ['Почта', order.email]);
  $('#payOrder').innerHTML = rows.map(r =>
    '<div class="pay-order-row"><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></div>'
  ).join('');

  $('#payIntro').textContent = 'Счёт создаётся. После этого отсканируй QR-код, не покидая CubeVanilla.';
  $('#payAmount').textContent = money(order.amount || 0);

  let invoiceId = sessionStorage.getItem('cv_invoice_id');
  let paymentUrl = sessionStorage.getItem('cv_payment_url') || '';
  let orderToken = sessionStorage.getItem('cv_order_token') || '';
  const invoiceCreatedAt = Number(sessionStorage.getItem('cv_invoice_created_at') || 0);
  const invoiceLifetime = Math.max(1, Number(window.SITE_CONFIG?.paymentPage?.lifetimeMinutes || 15)) * 60 * 1000;

  // Старые счета без ссылки и счета старше срока жизни не восстанавливаем.
  if (invoiceId && (!paymentUrl || !invoiceCreatedAt || Date.now() - invoiceCreatedAt > invoiceLifetime)) {
    sessionStorage.removeItem('cv_invoice_id');
    sessionStorage.removeItem('cv_payment_url');
    sessionStorage.removeItem('cv_order_token');
    sessionStorage.removeItem('cv_invoice_created_at');
    invoiceId = null;
  }
  let busy = false;
  let checking = false;
  let pollId = null;

  function setStatus(message) {
    statusText.textContent = message;
  }

  function showError(message) {
    setStatus(message || 'Не удалось создать счёт. Вернись в магазин и попробуй снова.');
    checkButton.disabled = true;
  }

  function loadQrLibrary(urls) {
    if (window.QRCode) return Promise.resolve(true);
    if (!urls.length) return Promise.resolve(false);
    return new Promise(resolve => {
      const script = document.createElement('script');
      script.src = urls[0];
      script.async = true;
      script.onload = () => resolve(!!window.QRCode);
      script.onerror = () => resolve(false);
      document.head.appendChild(script);
    }).then(ok => ok ? true : loadQrLibrary(urls.slice(1)));
  }

  async function renderQr(url) {
    if (!url) return;
    paymentUrl = url;
    sessionStorage.setItem('cv_payment_url', paymentUrl);
    qrFrame.hidden = false;
    copyButton.hidden = false;
    qrTarget.innerHTML = '<span class="qr-loading">Готовим QR-код…</span>';

    const ready = await loadQrLibrary([
      'https://cdn.jsdelivr.net/npm/qrcodejs@1.0.0/qrcode.min.js',
      'https://unpkg.com/qrcodejs@1.0.0/qrcode.min.js'
    ]);

    if (!ready) {
      qrTarget.textContent = 'Не удалось загрузить генератор QR. Используй кнопку «Скопировать ссылку на оплату».';
      setStatus('Счёт создан, но генератор QR недоступен. Ссылка на оплату готова.');
      return;
    }

    qrTarget.innerHTML = '';
    new window.QRCode(qrTarget, {
      text: paymentUrl,
      width: 224,
      height: 224,
      colorDark: '#111111',
      colorLight: '#ffffff',
      correctLevel: window.QRCode.CorrectLevel.M
    });
    setStatus('QR-код готов. Отсканируй его телефоном для оплаты.');
  }

  async function copyPaymentLink() {
    if (!paymentUrl) return;
    try {
      await navigator.clipboard.writeText(paymentUrl);
      copyButton.textContent = 'Ссылка скопирована';
      setTimeout(() => { copyButton.textContent = 'Скопировать ссылку на оплату'; }, 1800);
    } catch {
      setStatus('Не удалось скопировать автоматически. Разреши доступ к буферу обмена браузера.');
    }
  }

  function showSuccess() {
    if (pollId) clearInterval(pollId);
    $('#payContent').hidden = true;
    $('#paySuccess').hidden = false;
    $('#paySuccessText').textContent = 'Millida подтвердила платёж. Заказ принят.';
    $('#paySuccessDetails').innerHTML =
      '<div><span>Ник</span><b>' + esc(order.nickname) + '</b></div>' +
      '<div><span>Товар</span><b>' + esc(order.product) + '</b></div>' +
      '<div><span>Сумма</span><b>' + esc($('#payAmount').textContent) + '</b></div>';
    sessionStorage.removeItem('cv_order');
    sessionStorage.removeItem('cv_invoice_id');
    sessionStorage.removeItem('cv_payment_url');
  }

  async function checkStatus() {
    if (!invoiceId || checking) return false;
    checking = true;
    try {
      const response = await fetch(API + '/api/invoice/' + encodeURIComponent(invoiceId), {
        cache: 'no-store'
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Не удалось проверить оплату.');

      if (data.paymentUrl && !paymentUrl) renderQr(data.paymentUrl);
      if (data.amountKopecks != null) $('#payAmount').textContent = money(data.amountKopecks / 100);

      if (data.status === 'paid' || data.status === 'delivered') {
        showSuccess();
        return true;
      }

      if (data.status === 'failed' || data.status === 'cancelled' || data.status === 'refunded') {
        if (pollId) clearInterval(pollId);
        setStatus('Счёт отменён или платёж не прошёл. Вернись в магазин и оформи заказ заново.');
        checkButton.disabled = true;
        return false;
      }

      setStatus('Ожидаем оплату. После подтверждения Millida статус обновится автоматически.');
      return false;
    } catch (error) {
      setStatus(error.message || 'Ошибка проверки оплаты.');
      return false;
    } finally {
      checking = false;
    }
  }

  function startPolling() {
    if (pollId) clearInterval(pollId);
    checkStatus();
    pollId = setInterval(checkStatus, 5000);
  }

  async function createInvoice() {
    if (busy) return;
    busy = true;
    checkButton.disabled = true;
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 20000);
      let response;
      try {
        response = await fetch(API + '/api/create-invoice', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            nickname: order.nickname,
            email: order.email,
            productId: order.productId,
            qty: order.qty,
            durationId: order.durationId || '',
            promoCode: order.promoCode || ''
          }),
          signal: controller.signal
        });
      } finally {
        clearTimeout(timeoutId);
      }

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Millida не смогла создать счёт.');
      if (!data.id || !data.paymentUrl) throw new Error('Millida вернула неполную информацию о счёте.');

      invoiceId = String(data.id);
      orderToken = String(data.externalId || '');
      sessionStorage.setItem('cv_invoice_id', invoiceId);
      sessionStorage.setItem('cv_payment_url', data.paymentUrl);
      if (orderToken) sessionStorage.setItem('cv_order_token', orderToken);
      sessionStorage.setItem('cv_invoice_created_at', String(Date.now()));
      $('#payAmount').textContent = money(data.amount);
      renderQr(data.paymentUrl);

      $('#payIntro').textContent = 'Отсканируй QR-код телефоном. Страница CubeVanilla останется открытой.';
      setStatus('Счёт создан. Отсканируй QR-код для перехода на защищённую кассу.');
      checkButton.disabled = false;
      startPolling();
    } catch (error) {
      showError(error.name === 'AbortError'
        ? 'Millida не ответила за 20 секунд. Обнови страницу и попробуй ещё раз.'
        : error.message);
    } finally {
      busy = false;
    }
  }

  copyButton.addEventListener('click', copyPaymentLink);
  checkButton.addEventListener('click', checkStatus);

  if (paymentUrl) renderQr(paymentUrl);
  if (invoiceId) {
    setStatus('Проверяем созданный счёт…');
    checkButton.disabled = false;
    startPolling();
  } else {
    createInvoice();
  }
})();
