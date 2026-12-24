// Offline support. The whole app is kept on the phone and served from there, so it opens at once and without
// a connection. RAISE THE VERSION ON EVERY PUBLISH: that is what makes phones fetch the new files.
// Map APIs and Firestore are never kept here (Firestore has its own offline copy).
const CACHE = 'andanzas-v4';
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

// Same version as in js/cloud.js.
const SDK = ['app', 'auth', 'firestore'].map((m) => `https://www.gstatic.com/firebasejs/12.6.0/firebase-${m}.js`);
const FONTS = 'https://fonts.googleapis.com/css2?family=Pixelify+Sans:wght@400;500;600;700&family=Silkscreen&display=swap';
const LAST = { ignoreVary: true };

// The app must open without a connection right after the first visit, so its libraries and letters are kept too.
async function install() {
  const c = await caches.open(CACHE);
  await c.addAll([...SHELL.map((u) => new Request(u, { cache: 'reload' })), ...SDK]);        // skip the browser's own cache: no mixing versions
  try {
    const r = await fetch(FONTS), css = await r.clone().text();
    await c.put(FONTS, r);
    const latin = [...css.matchAll(/\/\* latin(?:-ext)? \*\/[^}]*?url\(([^)]+)\)/g)].map((m) => m[1]);
    await c.addAll([...new Set(latin)]);
  } catch { /* it falls back to a system font */ }
}
self.addEventListener('install', (e) => e.waitUntil(install().then(() => self.skipWaiting())));

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url), here = url.origin === location.origin;
  const lib = url.href.startsWith('https://www.gstatic.com/firebasejs/') || url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (!here && !lib) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const page = here && e.request.mode === 'navigate' && url.pathname === new URL('./', location).pathname;
    const hit = await c.match(page ? 'index.html' : url.href, LAST);
    if (hit) return hit;
    const r = await fetch(e.request);
    if (lib && r.ok) c.put(url.href, r.clone());
    return r;
  })());
});
