(() => {
  'use strict';
  const KEY = 'winter-envelope:v1';
  const $ = id => document.getElementById(id);
  let busy = false, opened = false, selectedDay = '', storageOK = true;
  // Calendar days follow the visitor's local clock. No identity or server is needed.
  const dayKey = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
  const dayNumber = key => Math.floor(Date.UTC(...key.split('-').map((v,i)=>Number(v)-(i===1?1:0))) / 86400000);
  const hash = value => { let n = 2166136261; for(const c of value) n = Math.imul(n ^ c.charCodeAt(0),16777619); return n >>> 0; };
  function resultForToday() {
    const day = dayKey();
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (_) { storageOK = false; }
    let seed = saved && Number.isInteger(saved.seed) && saved.seed >= 0 ? saved.seed : null;
    if(seed === null) {
      const fallback = hash(navigator.userAgent + navigator.language + Intl.DateTimeFormat().resolvedOptions().timeZone);
      try { seed = crypto.getRandomValues(new Uint32Array(1))[0]; } catch (_) { seed = fallback; }
      // If persistence is unavailable, the fallback stays stable on reload.
      try { localStorage.setItem(KEY,JSON.stringify({seed})); } catch (_) { storageOK = false; seed = fallback; }
    }
    const index = (dayNumber(day) + seed) % PREDICTIONS.length;
    try { localStorage.setItem(KEY,JSON.stringify({seed,day,index})); } catch (_) { storageOK = false; }
    selectedDay = day;
    $('prediction').textContent = PREDICTIONS[index];
    $('date').textContent = new Intl.DateTimeFormat('ru',{day:'numeric',month:'long'}).format(new Date());
    $('storage-note').hidden = storageOK;
  }
  function telegram() {
    try {
      const tg = window.Telegram?.WebApp;
      if(tg && tg.initData) { tg.ready(); tg.expand(); tg.setHeaderColor?.('#300e1b'); tg.setBackgroundColor?.('#300e1b'); return tg; }
    } catch (_) { /* Browser experience remains available. */ }
    return null;
  }
  let tg = null;
  // Load Telegram SDK only when Telegram launch parameters are present.
  if(/tgWebAppData=/.test(location.hash + location.search)) {
    const script = document.createElement('script');
    script.src = 'https://telegram.org/js/telegram-web-app.js';
    script.onload = () => { tg = telegram(); };
    document.head.appendChild(script);
  }
  function close() {
    if(busy) return;
    opened = false;
    $('stage').classList.remove('opened');
    $('letter').setAttribute('aria-hidden','true');
    $('seal').disabled = false;
    $('seal').tabIndex = 0;
    $('open').textContent = 'Открыть предсказание ↗';
    $('status').textContent = 'Ваше послание сохранено на сегодня.';
  }
  function open() {
    if(busy) return;
    if(opened) { close(); return; }
    resultForToday(); busy = true;
    $('open').disabled = true;
    $('seal').disabled = true;
    $('seal').tabIndex = -1;
    $('open').textContent = 'Открываем…';
    $('status').textContent = 'Немного новогоднего волшебства…';
    $('stage').classList.add('opened');
    try { tg?.HapticFeedback?.impactOccurred('light'); } catch (_) {}
    setTimeout(() => {
      busy = false; opened = true;
      $('letter').setAttribute('aria-hidden','false');
      $('open').disabled = false;
      $('open').textContent = 'Закрыть конверт';
      $('status').textContent = 'Завтра Вас ждёт новое предсказание.';
      }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1750);
  }
  $('open').addEventListener('click',open);
  $('seal').addEventListener('click',open);
  document.addEventListener('keydown',e => { if(e.key==='Escape' && opened) close(); });
  function refreshDay() { if(selectedDay !== dayKey() && !busy) { close(); resultForToday(); $('status').textContent='Новый день — новое послание. Откройте конверт.'; } }
  document.addEventListener('visibilitychange',() => { if(!document.hidden) refreshDay(); });
  setInterval(refreshDay,30000);
  resultForToday();
})();
