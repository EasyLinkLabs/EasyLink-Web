(() => {
  if (/Android/i.test(navigator.userAgent)) document.documentElement.classList.add('android');
  const toggle = document.getElementById('language');
  const url = new URL(location.href);
  const requested = url.searchParams.get('lang');
  const labels = [...document.querySelectorAll('[data-label]')];
  const copy = [...document.querySelectorAll('[data-en]')];
  const original = new Map([...copy, ...labels].map(el => [el, el.title || el.textContent]));
  let saved;
  try { saved = localStorage.getItem('easylink-language'); } catch {}
  function apply(lang) {
    const english = lang === 'en';
    document.documentElement.lang = english ? 'en' : 'zh-CN';
    document.title = english ? 'EasyLink · Connect your phone and computer' : 'EasyLink · 连接手机与电脑';
    for (const el of copy) el.textContent = english ? el.dataset.en : original.get(el);
    for (const el of labels) {
      el.title = english ? el.dataset.label : original.get(el);
      el.setAttribute('aria-label', el.title);
    }
  }
  apply(requested || saved || (navigator.language.startsWith('zh') ? 'zh' : 'en'));
  toggle.addEventListener('click', () => {
    const next = document.documentElement.lang === 'en' ? 'zh' : 'en';
    apply(next);
    try { localStorage.setItem('easylink-language', next); } catch {}
    url.searchParams.set('lang', next);
    url.hash = location.hash;
    history.replaceState(null, '', url);
  });
})();
