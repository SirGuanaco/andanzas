// Boot, tabs and wiring between screens.
import * as store from './store.js';
import { h, app, icon, toast } from './ui.js';
import { nav } from './nav.js';
import { createMapScreen } from './screens/map.js';
import { diaryScreen } from './screens/diary.js';
import { gangScreen, openPerson, editPerson } from './screens/gang.js';
import { missionsScreen } from './screens/missions.js';
import { openAddPlan } from './screens/add.js';
import { openPlan, openPlace } from './screens/plan.js';
import { openSettings } from './screens/settings.js';
import { startOnboarding } from './screens/onboarding.js';

const TABS = [['mapa', 'Mapa', 'mapa'], ['diario', 'Diario', 'diario'], null, ['pandilla', 'Pandilla', 'pandilla'], ['misiones', 'Misiones', 'mision']];
const RENDER = { diario: diaryScreen, pandilla: gangScreen, misiones: missionsScreen };

let current = 'mapa';
let mapS = null, other = null, tabbar = null;

function renderTabbar() {
  const nMis = store.missions().length;
  const bar = h('nav.tabbar', { 'aria-label': 'Secciones' },
    TABS.map((t) => t
      ? h('button.tab', { type: 'button', 'aria-current': current === t[0] ? 'page' : null, onClick: () => go(t[0]) },
          icon(t[2], 24), t[1],
          t[0] === 'misiones' && nMis ? h('span.dot', { 'aria-label': `${nMis} pendientes` }, nMis) : null)
      : h('button.fab', { type: 'button', 'aria-label': 'Apuntar un plan', onClick: () => openAddPlan({}) }, '+')));
  if (tabbar) tabbar.replaceWith(bar); else app().append(bar);
  tabbar = bar;
}

function renderOther() {
  if (current === 'mapa') { if (other) { other.remove(); other = null; } return; }
  const el = h('main.screen', { 'aria-label': current }, RENDER[current]());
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
}

Object.assign(nav, { refresh: () => renderOther(), go, addPlan: openAddPlan, openPlan, openPerson, editPerson, openPlace, openSettings });
Object.defineProperty(nav, 'map', { get: () => mapS });

store.subscribe(() => {
  if (!store.get().couple || !store.get().city) return;
  if (!mapS) return;
  mapS.update();
  renderOther();
  renderTabbar();
});

window.addEventListener('storage', (e) => { if (e.key === 'andanzas.v1') location.reload(); });

async function start() {
  const s = store.get();
  if (!s.couple || !s.city) {
    await startOnboarding();
    boot();
    toast(`¡Bienvenidos a ${store.get().city.name}!`);
  } else boot();
}

start();

if ('serviceWorker' in navigator && location.hostname !== '127.0.0.1') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
