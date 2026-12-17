// Technamooz AI — public bootstrap (kept external for CSP compatibility)
(() => {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }

  const deferredPromptEvents = [];
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPromptEvents.push(event);
    const button = document.getElementById('btnPwaInstall');
    if (button) button.hidden = false;
  });

  window.__technamoozPwa = {
    takeInstallPrompt() {
      return deferredPromptEvents.shift() || null;
    }
  };
})();
