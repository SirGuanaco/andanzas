// Offline support: app files network-first (so updates arrive), fonts and the Firebase SDK cache-first,
// map APIs and Firestore never cached here (Firestore keeps its own offline copy).
const CACHE = 'andanzas-v3';
const SHELL = [
  './', 'index.html', 'css/app.css', 'manifest.webmanifest', 'fonts/cifras-400.ttf', 'fonts/cifras-700.ttf', 'icons/icon-192.png', 'icons/icon-512.png',
  'js/album.js', 'js/clean.js', 'js/cloud.js', 'js/firebase-config.js', 'js/main.js', 'js/map/demo.js',
  'js/map/landmark.js', 'js/map/osm.js', 'js/map/path.js', 'js/map/render.js', 'js/map/view.js', 'js/nav.js',
  'js/pixel/core.js', 'js/pixel/icons.js', 'js/pixel/items.js', 'js/pixel/paint.js', 'js/pixel/sprites.js',
  'js/scene/backdrops.js', 'js/scene/lazy.js', 'js/scene/props.js', 'js/scene/sky.js', 'js/scene/stage.js',
  'js/scene/venues.js', 'js/scene/view.js', 'js/screens/add.js', 'js/screens/album.js', 'js/screens/diary.js',
  'js/screens/gang.js', 'js/screens/house.js', 'js/screens/legal.js', 'js/screens/map.js', 'js/screens/missions.js',
  'js/screens/onboarding.js', 'js/screens/photos.js', 'js/screens/plan.js', 'js/screens/postcard.js',
  'js/screens/recap.js', 'js/screens/roulette.js', 'js/screens/settings.js', 'js/share.js', 'js/sound.js',
  'js/store.js', 'js/studio/crop.js', 'js/studio/draw.js', 'js/studio/pixelate.js', 'js/studio/room.js',
  'js/studio/studio.js', 'js/ui.js', 'js/world/land.js', 'js/world/world.js',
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
  }).catch(() => caches.match(e.request).then((hit) => hit || (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
