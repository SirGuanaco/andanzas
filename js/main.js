// Boot, tabs and wiring between screens.
import * as store from './store.js';
import { h, app, icon, toast, topSheet } from './ui.js';
import { nav } from './nav.js';
import { createMapScreen } from './screens/map.js';
import { diaryScreen } from './screens/diary.js';
import { gangScreen, openPerson, editPerson } from './screens/gang.js';
import { missionsScreen } from './screens/missions.js';
import { openAddPlan } from './screens/add.js';
import { openPlan, openPlace } from './screens/plan.js';
import { openSettings } from './screens/settings.js';
import { openHouse } from './screens/house.js';
import { openAlbum, celebrateStamps } from './screens/album.js';
import { openRoulette } from './screens/roulette.js';
import { openRecap } from './screens/recap.js';
import { openWorld } from './world/world.js';
import { buildCityMap, MAP_V } from './map/osm.js';
import { momentNow } from './map/render.js';
import * as cloud from './cloud.js';
import { firebaseConfig } from './firebase-config.js';
import { welcome, whoAreYou, lobby, chooseCity, loadingScreen } from './screens/onboarding.js';
import { chooseWorld, otherOf } from './screens/worlds.js';

const TABS = [['mapa', 'Mapa', 'mapa'], ['diario', 'Diario', 'diario'], null, ['pandilla', 'Pandilla', 'pandilla'], ['misiones', 'Misiones', 'mision']];
const RENDER = { diario: diaryScreen, pandilla: gangScreen, misiones: missionsScreen };

let current = 'mapa';
let mapS = null, other = null, tabbar = null;

function renderTabbar() {
  const nMis = store.missions().length;
  const bar = h('nav.tabbar', { 'aria-label': 'Secciones' },
    TABS.map((t) => t
      ? h('button.tab', { type: 'button', 'aria-current': current === t[0] ? 'page' : null, onClick: () => go(t[0]) },
          icon(t[2]), t[1],
          t[0] === 'misiones' && nMis ? h('span.dot', { 'aria-label': `${nMis} pendientes` }, nMis) : null)
      : h('button.fab', { type: 'button', 'aria-label': 'Apuntar un plan', onClick: () => openAddPlan({}) }, '+')));
  if (tabbar) tabbar.replaceWith(bar); else app().append(bar);
  tabbar = bar;
}

const mapTune = () => (momentNow() === 'noche' ? 'noche' : 'mapa');
function renderOther() {
  if (current === 'mapa') { if (other) { other.remove(); other = null; } return; }
  const el = h('main.screen', { 'aria-label': current, 'data-tema': current === 'diario' ? 'recuerdos' : mapTune() }, RENDER[current]());
  const top = other && other.dataset.tab === current ? other.scrollTop : 0;
  el.dataset.tab = current;
  if (other) other.replaceWith(el); else app().insertBefore(el, tabbar);
  el.scrollTop = top;
  other = el;
}

export function go(tab) {
  if (tab === current && tab !== 'mapa') { other && other.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  current = tab;
  mapS.el.hidden = tab !== 'mapa';
  if (tab === 'mapa') mapS.view.resize();
  renderOther();
  renderTabbar();
}

function boot() {
  app().replaceChildren();
  mapS = createMapScreen();
  app().append(mapS.el);
  renderTabbar();
  mapS.update();
  mapS.view.resize();
  mapS.home();
  mapS.maybeOnThisDay();
  later();
}
let partyTimer;
const later = () => { clearTimeout(partyTimer); partyTimer = setTimeout(celebrateStamps, 2600); };

let andanzas = [], incoming = [];
// Worlds never opened on this phone are announced.
const SEEN = 'andanzas.vistas';
const seen = () => (localStorage.getItem(SEEN) || '').split(',').filter(Boolean);
const see = (...ids) => localStorage.setItem(SEEN, [...new Set([...seen(), ...ids])].join(','));
const isNew = (id) => !seen().includes(id);
const switchAndanza = (id) => { localStorage.setItem('andanzas.aid', id); location.reload(); };
let choosing = false, invited = '';
const CODE = 'andanzas.codigo';
const pendingCode = () => { const c = sessionStorage.getItem(CODE); sessionStorage.removeItem(CODE); return c && c !== cloud.myProfile()?.code ? c : ''; };
async function openWorlds(go = chooseWorld) {
  if (choosing) return;
  choosing = true;
  const aid = await go({ known: andanzas.map((a) => a.id), canCancel: true });
  choosing = false;
  if (aid && aid !== store.get().aid) switchAndanza(aid);
}
// Someone invites you while you play: shown once, at a quiet moment. The dot stays.
function onIncoming(l) {
  incoming = l; mapS?.update();
  const inv = l[0], key = inv && `${inv.id}:${inv.createdAt}`;
  if (!inv || localStorage.getItem('andanzas.invitado') === key || choosing || topSheet() || mapS.view.picking) return;
  localStorage.setItem('andanzas.invitado', key);
  openWorlds(lobby);
}

Object.assign(nav, {
  refresh: () => renderOther(), go, addPlan: openAddPlan, openPlan, openPerson, editPerson, openPlace, openSettings, openHouse, openAlbum, openRoulette, openRecap, openWorld,
  andanzas: () => andanzas, openWorlds: () => openWorlds(), isNew, busy: () => choosing, news: () => incoming.length + andanzas.filter((a) => isNew(a.id)).length,
});
Object.defineProperty(nav, 'map', { get: () => mapS });

store.subscribe(() => {
  if (!store.get().couple || !store.get().city) return;
  if (!mapS) return;
  mapS.update();
  renderOther();
  renderTabbar();
  later();
});

// Maps drawn with older rules are drawn again once, quietly.
async function redraw() {
  const c = store.get().city;
  if (c?.source !== 'osm' || (c.v || 1) >= MAP_V || !navigator.onLine) return;
  try { const n = await buildCityMap(c.name, c.lat, c.lon); if (store.get().city === c) store.redrawCity(n); } catch { /* next time */ }
}

function fatal(title, retry = true) {
  app().replaceChildren(h('div.loading', h('h2', null, title), retry ? h('button.btn.yes', { type: 'button', onClick: () => location.reload() }, 'Reintentar') : null));
}

async function start() {
  // Example data to try things out while developing; never on the published site.
  if (['localhost', '127.0.0.1'].includes(location.hostname) && /[?&]demo/.test(location.search)) { (await import('../dev/demo-data.js')).fill(store, /[?&]demo=vacio/.test(location.search), /[?&]solo\b|[?&]demo=solo/.test(location.search)); await new Promise((r) => setTimeout(r)); boot(); return; }
  // Arriving through someone's link: their code waits until there is a character.
  const code = cloud.normCode(new URLSearchParams(location.search).get('c'));
  if (code) { sessionStorage.setItem(CODE, code); history.replaceState(null, '', location.pathname); }
  if (!firebaseConfig) { fatal('Falta configurar Firebase', false); return; }
  const loader = loadingScreen();
  try { await cloud.init(); } catch (e) { console.warn(e); fatal('Sin conexión'); return; }
  cloud.setErrorHandler((e) => { if (e && e.code === 'permission-denied') toast('Sin permiso para guardar'); });
  loader.remove();

  if (!cloud.myProfile()) {
    if (!cloud.me()) await welcome();
    await whoAreYou();
  }

  let firstList;
  const gotList = new Promise((r) => (firstList = r));
  cloud.watchAndanzas((l) => {
    const before = andanzas.map((a) => a.id);
    andanzas = l.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0)); firstList();
    if (!mapS) return;
    const n = andanzas.find((a) => !before.includes(a.id) && isNew(a.id));
    if (n && !choosing) toast(`¡${otherOf(n)?.name || 'Tu pareja'} ha dicho que sí!`);
    if (andanzas.length !== before.length) mapS.update();
  });
  await gotList;
  if (localStorage.getItem(SEEN) == null) see(...andanzas.map((a) => a.id));

  let aid = localStorage.getItem('andanzas.aid');
  if (!andanzas.some((a) => a.id === aid)) aid = andanzas[0]?.id;
  const guest = pendingCode();
  if (!aid && guest) aid = await lobby({ code: guest, canCancel: true });
  if (!aid) aid = await chooseWorld();
  if (guest && andanzas.length && aid) invited = guest;
  await open(aid);
}

// The other person deleted the Andanza.
function gone() { if (cloud.isLeaving()) return; localStorage.removeItem('andanzas.aid'); location.reload(); }

async function open(aid) {
  localStorage.setItem('andanzas.aid', aid); see(aid);
  const conn = cloud.openAndanza(aid, { onMeta: (d) => (d.closed ? gone() : store.hydrateMeta(d)), onCol: store.hydrateCol });
  store.attach(cloud.me(), aid, conn.sink);
  const loader = loadingScreen();
  await conn.loaded;
  loader.remove();
  let fresh = false;
  if (!store.get().city) {
    const city = await chooseCity({ cancelIf: () => !!store.get().city });
    if (city && !store.get().city) store.setCity(city, andanzas.find((a) => a.city?.createdAt === city.createdAt)?.home);
    fresh = true;
  }
  boot();
  redraw();
  cloud.watchIncoming(onIncoming);
  if (invited) openWorlds((o) => lobby({ ...o, code: invited }));
  if (fresh) toast(store.us(`¡Bienvenidos a ${store.get().city.name}!`, `¡Hola, ${store.get().city.name}!`));
}

start();

// Not on localhost, where files change all the time (add ?sw to try it there).
if ('serviceWorker' in navigator && (!['localhost', '127.0.0.1'].includes(location.hostname) || /[?&]sw\b/.test(location.search))) {
  const had = !!navigator.serviceWorker.controller, t0 = Date.now();
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
  // A new version arrived just as the app was opening: start again with it. Otherwise it waits for the next time.
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && Date.now() - t0 < 8000 && !topSheet()) location.reload(); });
}
