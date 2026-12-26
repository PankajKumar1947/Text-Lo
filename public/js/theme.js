(() => {
  const root = document.documentElement;
  const key = 'textlo-theme';
  const system = matchMedia('(prefers-color-scheme: dark)');
  let preference;
  let toggle;

  function applyTheme() {
    const dark = preference ? preference === 'dark' : system.matches;
    root.dataset.theme = dark ? 'dark' : 'light';
    if (toggle) {
      toggle.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
      toggle.setAttribute('aria-label', toggle.title);
    }
    window.dispatchEvent(new Event('themechange'));
  }

  // Apply the palette before the first paint, even when storage is unavailable.
  try { preference = localStorage.getItem(key); } catch {}
  applyTheme();
  system.addEventListener('change', applyTheme);
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) {
      preference = event.newValue;
      applyTheme();
    }
  });

  // Bind as soon as markup is ready, before deferred editor downloads finish.
  document.addEventListener('readystatechange', () => {
    toggle = document.querySelector('.theme-toggle');
    toggle.innerHTML = `
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path class="moon" d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10Z"/>
        <g class="sun">
          <circle cx="12" cy="12" r="4"/>
          <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>
        </g>
      </svg>`;
    applyTheme();
    toggle.addEventListener('click', () => {
      preference = root.dataset.theme === 'dark' ? 'light' : 'dark';
      applyTheme();
      try { localStorage.setItem(key, preference); } catch {}
    });
  }, { once: true });
})();
