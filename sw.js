const CACHE = "prepdesk-shell-v26";
const APP_FILES = [
  "./", "./index.html", "./cloud.html", "./cloud.js?v=3", "./cloud-config.js?v=1", "./today.html", "./records.html", "./habits.html", "./gym.html", "./conversation.html", "./conversation-practice.html", "./path-settings.html", "./aptitude.html", "./engineer.html",
  "./journey.css?v=2", "./path-theme.css?v=8", "./chapter-theme.css?v=5", "./schedule-core.js?v=1", "./journey-data.js?v=3", "./journey.js?v=8", "./gym-view.js?v=2",
  "./assets/sword-path.png", "./assets/brush-stroke.svg", "./assets/home-menu-brush.svg", "./home-menu.js?v=1", "./vocabulary-bank.js?v=1", "./vocabulary.js?v=2", "./pronunciation.js?v=2", "./engineer.css?v=1", "./engineer.js?v=3", "./styles.css?v=20261112-reading1", "./app.js?v=20261201-keyaudit1", "./manifest.webmanifest", "./icon.svg",
  "./data/quant.json?v=20261201-keyaudit1", "./data/reasoning.json?v=20261105-audited4", "./data/verbal.json?v=20261201-keyaudit1", "./data/original.json?v=20261201-keyaudit1", "./data/interview_prompts.json?v=20261105-interview1"
];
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
