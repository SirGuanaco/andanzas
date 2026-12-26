// Map tab: your world, your places with the people who were there, missions, HUD.
import * as store from '../store.js';
import { h, icon, heart, portrait, toast, fmtDate, fmtNum } from '../ui.js';
import { nav } from '../nav.js';
import { MapView } from '../map/view.js';
import { momentNow, seasonOf } from '../map/render.js';
import { landmark, homeMark } from '../map/landmark.js';
import { trails } from '../map/spots.js';
import { decode } from '../map/tiles.js';
import { KINDS, kindForVenue } from '../plans/catalog.js';
import { thumb } from './diary.js';
import { sfx, soundPrefs, setSound, onSound } from '../sound.js';

export function createMapScreen() {
  const root = h('div.screen.mapscreen', { 'aria-label': 'Mapa' });
  const view = new MapView({ onSelect: (p) => showCard(p) });
  view.onHome = () => { if (!root.hidden) nav.openHouse(); };
  const hud = h('div.hud');
  const card = h('div.mapcard.panel', { hidden: true });
  // One touch silences everything: music and effects.
  const mute = h('button.btn', { type: 'button', onClick: () => setSound('mute', !soundPrefs().mute) });
  const paintMute = () => { const { mute: m } = soundPrefs(); mute.replaceChildren(icon(m ? 'mudo' : 'sonido')); mute.setAttribute('aria-label', m ? 'Poner sonido' : 'Quitar sonido'); mute.title = m ? 'Poner sonido' : 'Quitar sonido'; };
  onSound(paintMute); paintMute();
  const zoom = h('div.mapbtns', mute,
    h('button.btn', { type: 'button', 'aria-label': 'Pintar', title: 'Pintar', onClick: () => nav.openPaint() }, icon('pincel')),
    h('button.btn', { type: 'button', 'aria-label': 'Acercar', onClick: () => view.zoomIn() }, '+'),
    h('button.btn', { type: 'button', 'aria-label': 'Alejar', onClick: () => view.zoomOut() }, '−'),
    h('button.btn.yes', { type: 'button', 'aria-label': 'Casa', onClick: () => nav.openHouse() }, icon('casa')));
  root.append(view.el, hud, zoom, card);

  let drawn = null, key = '', worldRef = null, paintRef = null;
  const env = () => ({ moment: momentNow(), season: seasonOf(store.get().city?.lat ?? 40), xmas: new Date().getMonth() === 11 });
  const tune = () => { root.dataset.tema = momentNow() === 'noche' ? 'noche' : 'mapa'; }; tune();
  setInterval(() => { tune(); if (drawn && !root.hidden) view.setCity(drawn, env()); }, 60000);

  function update() {
    const s = store.get();
    const w = s.world; if (!w) return;
    if (store.settle()) return;        // places without a spot: they get one, and this runs again
    const couple = store.couplePeople().map((p) => p.look);
    const stats = store.placeStats();
    const places = [];
    for (const [pid, st] of Object.entries(stats)) {
      const pl = s.places[pid];
      const at = pl && store.spotOf(pl); if (!at) continue;
      const [tx, ty] = at, kind = KINDS[pl.kind] || kindForVenue(pl.venue || st.last.venue);
      const top = Object.entries(st.people).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([id]) => s.people[id]?.look).filter(Boolean);
      places.push({ id: pid, tx, ty, looks: [...couple, ...top], nc: couple.length, count: st.count, name: store.placeName(pl), home: store.isHome(pl), type: kind?.type || st.last.type, kind, venue: kind?.venue || st.last.venue });
    }
    const placed = new Set(places.map((p) => p.id));
    const missions = store.missions().filter((m) => s.places[m.placeId] && store.spotOf(s.places[m.placeId])).map((m) => {
      const [tx, ty] = store.spotOf(s.places[m.placeId]);
      return { id: m.id, tx, ty, dx: placed.has(m.placeId) ? 16 : 0, plan: m };
    });
    const home = { tx: w.home.x, ty: w.home.y, looks: couple }, out = places.filter((p) => !p.home).map((p) => [p.tx, p.ty]);
    // Drawn again only when the land, the brush or the trails change.
    const k = w.trails + out.map(String).sort().join(';');
    if (worldRef !== w || paintRef !== store.painted() || k !== key) { worldRef = w; paintRef = store.painted(); key = k; drawn = { ...w, spots: out, paint: paintRef, trails: w.trails ? trails(decode(w.grid), w.w, w.h, [w.home.x, w.home.y], out) : null }; view.setCity(drawn, env()); }
    view.setData({ places, missions, home, walkers: [...couple, ...store.pets().slice(0, 2).map((p) => p.look)], pair: couple.length > 1 });
    renderHud();
    if (!card.hidden && card.dataset.id) {
      const p = places.find((q) => q.id === card.dataset.id) || missions.find((q) => q.id === card.dataset.id);
      p ? showCard(card.dataset.mission ? { ...p, mission: true } : p) : hideCard();
    }
  }

  function renderHud() {
    const s = store.get(), days = store.daysTogether(), me = s.people[s.me], n = store.memories().length;
    hud.replaceChildren(
      h('button.city', { type: 'button', 'aria-label': `${s.world.name}. Cambiar el mundo`, onClick: () => nav.openWorld() }, icon('mundo'), h('span', null, s.world.name || 'Mundo')),
      h('div.btns',
        nav.trial ? h('button.btn.small.yes.leave', { type: 'button', onClick: () => nav.leaveTrial() }, 'Salir') : me ? h('button.btn.icon.me', { type: 'button', 'aria-label': 'Mundos', title: 'Mundos', onClick: () => nav.openWorlds() }, h('span.faceclip', portrait(me.look)), nav.news() ? h('span.dot', null, nav.news()) : null) : null,
        h('button.btn.icon', { type: 'button', 'aria-label': 'Ajustes', title: 'Ajustes', onClick: () => nav.openSettings() }, icon('engranaje'))),
      h('div.stats',
        days != null && !store.solo() ? h('span.chip.days', { title: 'Días juntos' }, heart(), `${fmtNum(days)} ${days === 1 ? 'día' : 'días'}`) : null,
        h('span.chip.explored', null, `${fmtNum(n)} ${n === 1 ? 'plan' : 'planes'}`)));
  }

  function hideCard() { card.hidden = true; card.dataset.id = ''; view.selected = null; view.draw(); }

  function showCard(p) {
    if (!p) return hideCard();
    const s = store.get();
    card.dataset.id = p.id;
    card.dataset.mission = p.mission ? '1' : '';
    const close = h('button.btn.close', { type: 'button', 'aria-label': 'Cerrar', onClick: hideCard }, '×');
    if (p.mission) {
      const m = s.plans[p.id];
      if (!m) return hideCard();
      card.replaceChildren(close, thumb(m),
        h('div.in',
          h('h3', null, m.title),
          h('p.small.muted', null, [s.places[m.placeId]?.name, fmtDate(m.date)].filter(Boolean).join(' · ')),
          h('div.row', { style: { marginTop: '10px' } },
            h('button.btn.small.grow', { type: 'button', onClick: () => nav.openPlan(m.id) }, 'Ver'),
            h('button.btn.small.yes.grow', { type: 'button', onClick: () => { store.completeMission(m.id); hideCard(); sfx('save'); api.celebrate(m.placeId); toast('¡Misión cumplida!'); } }, '¡Hecho!'))));
    } else {
      const st = store.placeStats()[p.id], pl = s.places[p.id];
      if (!st || !pl) return hideCard();
      const last = st.last;
      card.replaceChildren(close, thumb(last),
        h('div.in',
          h('h3', null, store.placeName(pl)),
          h('p.small.muted', null, fmtDate(last.date)),
          h('div.row', { style: { marginTop: '10px' } },
            h('button.btn.small.grow', { type: 'button', onClick: () => (st.count === 1 ? nav.openPlan(last.id) : nav.openPlace(p.id)) }, st.count === 1 ? 'Ver' : `Ver ${st.count}`),
            h('button.btn.small.yes.grow', { type: 'button', onClick: () => nav.addPlan({ placeId: p.id }) }, 'Repetir'),
            h('button.btn.small.icon', { type: 'button', 'aria-label': 'Mover', title: 'Mover', onClick: () => movePlace(p) }, icon('mover')))));
    }
    card.hidden = false;
  }

  async function movePlace(p) {
    const t = await api.pick({ id: p.home ? 'casa' : p.id, from: [p.tx, p.ty], ghost: p.home ? null : landmark(p.kind, p.venue, p.type, p.id) }); if (!t) return;
    if (p.home) store.moveHome(t[0], t[1]); else store.movePlace(p.id, t[0], t[1]);
    sfx('place'); view.selected = p.id;
  }

  const api = {
    el: root, view, update,
    home(animate = false) {
      const w = store.get().world; if (!w) return;
      return view.centerOnTile(w.home.x, w.home.y, animate);
    },
    placesNow: () => view.places, trailsNow: () => drawn?.trails || null,
    async focusPlace(placeId, celebrate = false) {
      const pl = store.get().places[placeId]; if (!pl) return false;
      const at = store.spotOf(pl); if (!at) return false;
      nav.go('mapa');
      view.setZoom(3);
      const [tx, ty] = at;
      await view.centerOnTile(tx, ty, true);
      if (celebrate) view.celebrate(placeId); view.selected = placeId; view.arrive(tx, ty + 1);
      return true;
    },
    async celebrate(placeId) { return api.focusPlace(placeId, true); },
    // Something on the map changes place: the map moves under it. Resolves [x, y] or null.
    pick({ id, from = null, ghost = null, ok = 'Aquí' }) {
      return new Promise((resolve) => {
        hideCard();
        const wasHidden = root.hidden;
        root.hidden = false; root.classList.add('full'); root.style.zIndex = 50;
        view.resize();
        view.setZoom(3);
        const w = store.get().world, at = from || [w.home.x, w.home.y]; view.moving = id; view.ghost = ghost || homeMark(true); view.centerOnTile(at[0], at[1]);
        view.picking = true; view.draw(); zoom.hidden = true; card.hidden = true;
        const finish = (v) => {
          view.picking = false; view.moving = null; view.ghost = null; bar.remove(); zoom.hidden = false; root.classList.remove('full'); root.style.zIndex = ''; root.hidden = wasHidden;
          view.resize(); resolve(v);
        };
        const bar = h('div.picker-bar.panel',
          h('div.row',
            h('button.btn.small.grow', { type: 'button', onClick: () => finish(null) }, 'Cancelar'),
            h('button.btn.small.yes.grow', { type: 'button', onClick: () => { const [tx, ty] = view.centerTile(); finish([Math.max(2, Math.min(w.w - 3, Math.floor(tx))), Math.max(4, Math.min(w.h - 3, Math.floor(ty)))]); } }, ok)));
        root.append(bar);
      });
    },
    maybeOnThisDay() {
      const p = store.onThisDay();
      if (!p) return;
      const years = Number(store.today().slice(0, 4)) - Number(p.date.slice(0, 4));
      const b = h('button.banner.panel', { type: 'button', onClick: () => { b.remove(); nav.openPlan(p.id); } },
        icon('diario'),
        h('span.grow', h('span.label', null, `Hace ${years} ${years === 1 ? 'año' : 'años'} hoy`), h('br'), h('b', null, p.title)));
      root.append(b);
      setTimeout(() => b.remove(), 12000);
    },
  };
  return api;
}
