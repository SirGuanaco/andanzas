// Offline support: app files network-first (so updates arrive), fonts and the Firebase SDK cache-first,
// map APIs and Firestore never cached here (Firestore keeps its own offline copy).
const CACHE = 'andanzas-v2';
const SHELL = [
  './', 'index.html', 'css/app.css', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png',
  'js/main.js', 'js/nav.js', 'js/ui.js', 'js/store.js', 'js/cloud.js', 'js/firebase-config.js',
  'js/pixel/core.js', 'js/pixel/sprites.js', 'js/pixel/icons.js', 'js/pixel/scenes.js',
  'js/map/osm.js', 'js/map/demo.js', 'js/map/render.js', 'js/map/view.js',
  'js/screens/map.js', 'js/screens/add.js', 'js/screens/plan.js', 'js/screens/diary.js',
  'js/screens/gang.js', 'js/screens/missions.js', 'js/screens/settings.js', 'js/screens/onboarding.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  const sdk = url.hostname === 'www.gstatic.com' && url.pathname.startsWith('/firebasejs/');
  if (sdk || url.hostname.endsWith('fonts.googleapis.com') || url.hostname.endsWith('fonts.gstatic.com')) {
    e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((r) => {
      const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return r;
    })));
    return;
  }
  if (url.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request).then((hit) => hit || caches.match('index.html'))));
});
