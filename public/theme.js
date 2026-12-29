// Run before first paint; the site still works when storage is disabled.
(() => {
  let saved;
  try { saved = localStorage.getItem('mrio-theme'); } catch { /* Optional preference. */ }
  document.documentElement.dataset.theme = ['light', 'dark'].includes(saved)
    ? saved : (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
})();
