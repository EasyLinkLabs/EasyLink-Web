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
    for (const el of copy) el.textContent = english ? el.dataset.en : original.get(el);
    document.dispatchEvent(new Event("languagechange:site"));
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

(() => {
  const root = document.documentElement;
  const theme = document.getElementById('theme');
  const system = matchMedia('(prefers-color-scheme: dark)');
  function update() {
    const dark = root.dataset.theme ? root.dataset.theme === 'dark' : system.matches;
    root.classList.toggle('dark', dark);
    theme.title = root.lang === 'en'
      ? (dark ? 'Use light mode' : 'Use dark mode')
      : (dark ? '切换至浅色模式' : '切换至深色模式');
    theme.setAttribute('aria-label', theme.title);
    theme.hidden = false;
  }
  theme.onclick = () => {
    root.dataset.theme = root.classList.contains('dark') ? 'light' : 'dark';
    try { localStorage.setItem('easylink-theme', root.dataset.theme); } catch {}
    update();
  };
  system.addEventListener('change', update);
  document.addEventListener('languagechange:site', update);
  window.addEventListener('pageshow', () => {
    try { root.dataset.theme = localStorage.getItem('easylink-theme') || ''; } catch {}
    update();
  });
  update();
})();
