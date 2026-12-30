// Offline support for the home-screen web app: the page and fonts are cached up front,
// pictures and music are cached the first time the game loads them. Several games of the same owner share one address on GitHub Pages: only caches with this game's name are cleared.
const CACHE = 'gate-rush-v1';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('gate-rush-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const classic = req.url.includes('classic.html'), isPage = req.mode === 'navigate' || req.url.endsWith('index.html');
  if (isPage) {
    // newest game when online, cached copy when offline
    e.respondWith(fetch(req).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(classic ? 'classic.html' : 'index.html', copy));
      return res;
    }).catch(() => caches.match(classic ? 'classic.html' : 'index.html')));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
    return res;
  })));
});
