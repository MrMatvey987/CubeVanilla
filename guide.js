/* Инструкция: адрес и версия сервера */
(function () {
  'use strict';
  const C = window.SITE_CONFIG;
  const $ = (s) => document.querySelector(s);
  const address = () => C.port ? C.ip + ':' + C.port : C.ip;

  function init() {
    if (!$('#guideIp')) return;
    $('#guideIp').textContent = address();
    $('#guideIpBox').textContent = address();
    $('#guideVersion').textContent = (C.version || '').split(' — ')[0];
    $('#guideVersionText').textContent = (C.version || '').split(' — ')[0];
    if ($('#guideLauncherName') && C.launcher) $('#guideLauncherName').textContent = C.launcher.name;

    const btn = $('#guideCopyBtn');
    btn.addEventListener('click', async () => {
      try {
        if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(address());
        else {
          const ta = document.createElement('textarea');
          ta.value = address(); ta.style.position = 'fixed'; ta.style.opacity = '0';
          document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
        }
        btn.classList.add('copied');
        $('span', btn).textContent = 'Скопировано!';
        setTimeout(() => { btn.classList.remove('copied'); $('span', btn).textContent = 'Копировать'; }, 1800);
      } catch (e) { /* ignore */ }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
