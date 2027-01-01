// Keeps the game for the time without a network, see service-worker.js. It starts after the page has loaded, so the first letter does not wait.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  // Browsers look for a new version on their own, but each at another time. Asking brings it at every visit.
  const keep = () => navigator.serviceWorker.register('./service-worker.js').then((kept) => { if (kept.active) return kept.update(); }).catch(() => { /* offline, or not allowed here: then the game needs a network, as before */ });
  if (document.readyState === 'complete') keep(); else addEventListener('load', keep);
}
