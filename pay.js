(function () {
  'use strict';
  const API = 'https://cubevanilla-payment.matvejminkevic46.workers.dev';
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
  const money = n => new Intl.NumberFormat('ru-RU').format(n) + ' ₽';
  let order;
  try { order = JSON.parse(sessionStorage.getItem('cv_order') || 'null'); } catch { order = null; }
  if (!order) { $('#payNoOrder').hidden = false; $('#payContent').hidden = true; return; }

  const cardPanel = $('#payCardPanel');
if (cardPanel) cardPanel.hidden = true;

const qrPanel = $('#payQrPanel');
if (qrPanel) qrPanel.hidden = false;

const qrFrame = $('.qr-frame');
if (qrFrame) qrFrame.hidden = true;

const payTimer = $('.pay-timer');
if (payTimer) payTimer.hidden = true;

const copyPayLinkBtn = $('#copyPayLinkBtn');
if (copyPayLinkBtn) copyPayLinkBtn.hidden = true;

  const rows = [['Ник игрока', order.nickname], ['Товар', order.product]];
  if (order.duration) rows.push(['Срок', order.duration]);
  rows.push(['Способ оплаты', order.payment], ['Почта', order.email]);
  $('#payOrder').innerHTML = rows.map(r => '<div class="pay-order-row"><span>'+esc(r[0])+'</span><b>'+esc(r[1])+'</b></div>').join('');
  $('#payIntro').textContent = 'Создаём счёт у платёжного провайдера.';
  $('#payAmount').textContent = 'Рассчитывается сервером';

  let invoiceId = sessionStorage.getItem('cv_invoice_id');
  let paymentUrl = '';
  let busy = false;
  let pollId = null;

  function showError(message) {
    $('#payStatusText').textContent = message || 'Не удалось создать счёт. Вернись в магазин и попробуй снова.';
    $('#paidBtn').disabled = true;
  }
  async function createInvoice() {
    if (busy) return;
    busy = true;
    try {
      const response = await fetch(API + '/api/create-invoice', {
        method: 'POST', headers: {'Content-Type':'application/json'},
        body: JSON.stringify({
          nickname: order.nickname, email: order.email, productId: order.productId,
          qty: order.qty, durationId: order.durationId || '', promoCode: order.promoCode || ''
        })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Ошибка создания счёта.');
      invoiceId = String(data.id);
      paymentUrl = data.paymentUrl;
      sessionStorage.setItem('cv_invoice_id', invoiceId);
      $('#payAmount').textContent = money(data.amount);
      $('#payIntro').textContent = 'Счёт создан. Перейди на защищённую страницу Millida для оплаты.';
      $('#payStatusText').textContent = 'Счёт готов к оплате.';
      $('#paidBtn').disabled = false;
      $('#paidBtn').textContent = 'Перейти к оплате';
      $('#paidBtn').onclick = () => { if (paymentUrl) window.location.href = paymentUrl; };
      if (paymentUrl) window.location.href = paymentUrl;
    } catch (e) { showError(e.message); }
    finally { busy = false; }
  }
  async function checkStatus() {
    if (!invoiceId) return false;
    try {
      const response = await fetch(API + '/api/invoice/' + encodeURIComponent(invoiceId));
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Ошибка проверки оплаты.');
      if (data.status === 'paid' || data.status === 'delivered') {
        clearInterval(pollId);
        $('#payContent').hidden = true;
        $('#paySuccess').hidden = false;
        $('#paySuccessText').textContent = 'Платёж подтверждён Millida. Информация о заказе сохранена.';
        $('#paySuccessDetails').innerHTML = '<div><span>Ник</span><b>'+esc(order.nickname)+'</b></div><div><span>Товар</span><b>'+esc(order.product)+'</b></div><div><span>Сумма</span><b>'+esc($('#payAmount').textContent)+'</b></div>';
        sessionStorage.removeItem('cv_order');
        sessionStorage.removeItem('cv_invoice_id');
        return true;
      }
      $('#payStatusText').textContent = data.status === 'failed' || data.status === 'cancelled'
        ? 'Счёт отменён или платёж не прошёл. Оформи заказ заново.'
        : 'Платёж пока не подтверждён. Проверяем автоматически…';
      return false;
    } catch (e) {
      $('#payStatusText').textContent = e.message;
      return false;
    }
  }
  if (invoiceId) {
    $('#payAmount').textContent = money(order.amount || 0);
    $('#payStatusText').textContent = 'Проверяем статус платежа…';
    $('#paidBtn').onclick = () => checkStatus();
    $('#paidBtn').textContent = 'Проверить оплату';
    $('#paidBtn').disabled = false;
    checkStatus();
    pollId = setInterval(checkStatus, 5000);
  } else {
    createInvoice();
  }
})();
