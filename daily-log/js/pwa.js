/**
 * Makes the app installable and usable offline: registers the service worker (sw.js),
 * which keeps a copy of the app's files. Service workers need HTTPS (or localhost), so on a
 * plain http:// LAN address this quietly does nothing and the app works as before.
 */
export function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || !window.isSecureContext) return;
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
