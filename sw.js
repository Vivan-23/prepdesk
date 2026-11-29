const CACHE = "prepdesk-shell-v13";
const APP_FILES = ["./", "./index.html", "./today.html", "./records.html", "./habits.html", "./gym.html", "./conversation.html", "./path-settings.html", "./aptitude.html", "./engineer.html", "./journey.css?v=1", "./chapter-theme.css?v=1", "./schedule-core.js?v=1", "./journey-data.js?v=1", "./journey.js?v=2", "./assets/journey-home.png", "./engineer.css?v=1", "./engineer.js?v=2", "./styles.css?v=20261112-reading1", "./app.js?v=20261129-hub1", "./manifest.webmanifest", "./icon.svg", "./data/quant.json?v=20261105-audited4", "./data/reasoning.json?v=20261105-audited4", "./data/verbal.json?v=20261105-audited4", "./data/original.json?v=20261129-original1", "./data/interview_prompts.json?v=20261105-interview1"];
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(APP_FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith("prepdesk-") && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || event.request.method !== "GET") return;
  if (event.request.mode === "navigate") {
    event.respondWith(fetch(event.request).then(response => {
      if (response.ok) { const copy=response.clone(); caches.open(CACHE).then(cache=>cache.put(event.request,copy)); }
      return response;
    }).catch(()=>caches.match(event.request)));
    return;
  }
  event.respondWith(caches.open(CACHE).then(cache => cache.match(event.request)).then(cached => {
    if (cached) return cached;
    return fetch(event.request).then(response => {
      if (response.ok && (url.pathname.includes("/data/images/") || url.pathname.endsWith(".svg"))) {
        const copy = response.clone(); caches.open(CACHE).then(cache => cache.put(event.request, copy));
      }
      return response;
    });
  }));
});
