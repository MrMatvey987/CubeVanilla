/* Страница установки рекомендуемого лаунчера: таймер и автоскачивание */
(function () {
  'use strict';
  const C = window.SITE_CONFIG;
  const $ = (s) => document.querySelector(s);
  const L = C.launcher || {};
  const seconds = Math.max(0, L.waitSeconds || 5);

  function init() {
    if (!$('#installName')) return;
    $('#installName').textContent = L.name || 'Cube Visuals Launcher';
    $('#installDesc').textContent = L.description || '';
    $('#installClients').innerHTML = (L.clients || []).map(c => `<span>${c}</span>`).join('');

    const ring = $('#installRing');
    const circumference = 2 * Math.PI * 52;
    ring.style.strokeDasharray = circumference;
    ring.style.strokeDashoffset = circumference;

    const startBtn = $('#startDownloadBtn');
    const manualBtn = $('#manualDownloadBtn');
    manualBtn.addEventListener('click', download);

    $('#installTimer').textContent = seconds;
    $('#installStatus').textContent = 'Готов к установке';
    $('#installSub').textContent = 'Нажми «Скачать» — начнётся отсчёт ' + seconds + ' секунд.';
    $('#installBar').style.width = '0%';

    startBtn.addEventListener('click', () => {
      startBtn.disabled = true;
      startBtn.hidden = true;
      $('#installStatus').textContent = 'Подготовка скачивания…';

      let left = seconds;
      $('#installTimer').textContent = left;
      $('#installSub').textContent = 'Пожалуйста, подожди ' + left + ' с.';

      const timer = setInterval(() => {
        left -= 1;
        const progress = (seconds - left) / seconds;
        ring.style.strokeDashoffset = circumference * (1 - progress);
        $('#installBar').style.width = (progress * 100) + '%';

        if (left > 0) {
          $('#installTimer').textContent = left;
          $('#installSub').textContent = 'Пожалуйста, подожди ' + left + ' с.';
          return;
        }

        clearInterval(timer);
        $('#installTimer').textContent = '✓';
        $('#installStatus').textContent = 'Скачивание началось';
        $('#installSub').textContent = 'Если файл не скачался — нажми кнопку ниже.';
        manualBtn.hidden = false;
        if (String(L.downloadUrl || '').includes('example.com')) {
          $('#installNote').textContent = 'Сейчас стоит демо-ссылка. Замени launcher.downloadUrl в config.js на ссылку на свой файл.';
        } else {
          $('#installNote').textContent = 'Файл: ' + (L.fileName || 'launcher.exe');
          download();
        }
      }, 1000);
    });
  }

  function download() {
    const url = L.downloadUrl;
    if (!url) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = L.fileName || 'launcher.exe';
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
