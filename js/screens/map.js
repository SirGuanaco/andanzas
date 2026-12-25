// Map tab: the city, your places with the people who were there, missions, fog, HUD.
import * as store from '../store.js';
import { h, icon, heart, portrait, toast, fmtDate, fmtNum } from '../ui.js';
import { nav } from '../nav.js';
import { MapView } from '../map/view.js';
import { exploredMask, momentNow, seasonOf } from '../map/render.js';
import { makeFrame, toTile, toLatLon, inFrame } from '../map/osm.js';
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
    h('button.btn', { type: 'button', 'aria-label': 'Acercar', onClick: () => view.zoomIn() }, '+'),
    h('button.btn', { type: 'button', 'aria-label': 'Alejar', onClick: () => view.zoomOut() }, '−'),
    h('button.btn.yes', { type: 'button', 'aria-label': 'Casa', onClick: () => nav.openHouse() }, icon('casa')));
  const attrib = h('div.attrib', null, '© ', h('a', { href: 'https://www.openstreetmap.org/copyright', target: '_blank', rel: 'noopener' }, 'OpenStreetMap'));
  root.append(view.el, hud, zoom, attrib, card);

  let frame = null, fogKey = '', pct = 0, cityRef = null, tripId = null;
  const cityNow = () => (tripId && store.get().cities[tripId]) || store.get().city;
  const env = (c) => ({ moment: momentNow(), season: seasonOf(c.lat), xmas: new Date().getMonth() === 11 });
  const tune = () => { root.dataset.tema = momentNow() === 'noche' ? 'noche' : 'mapa'; }; tune();
  setInterval(() => { tune(); if (cityRef && !root.hidden) view.setCity(cityRef, env(cityRef)); }, 60000);

  function tileOf(lat, lon) { const [x, y] = toTile(frame, lat, lon); return [Math.floor(x), Math.floor(y)]; }

  function update() {
    const s = store.get();
    if (!s.city) return;
    const c = cityNow();
    if (cityRef !== c) { cityRef = c; frame = makeFrame(c.lat, c.lon); view.setCity(c, env(c)); fogKey = ''; }
    const couple = store.couplePeople().map((p) => p.look);
    const stats = store.placeStats();
    const places = [];
    for (const [pid, st] of Object.entries(stats)) {
      const pl = s.places[pid];
      if (!pl || !inFrame(frame, pl.lat, pl.lon)) continue;
      const [tx, ty] = tileOf(pl.lat, pl.lon);
      const top = Object.entries(st.people).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([id]) => s.people[id]?.look).filter(Boolean);
      places.push({ id: pid, tx, ty, looks: [...couple, ...top], nc: couple.length, count: st.count, name: pl.name, type: st.last.type, venue: st.last.venue || pl.venue });
    }
    const placed = new Set(places.map((p) => p.id));
    const missions = store.missions().filter((m) => s.places[m.placeId] && inFrame(frame, s.places[m.placeId].lat, s.places[m.placeId].lon)).map((m) => {
      const [tx, ty] = tileOf(s.places[m.placeId].lat, s.places[m.placeId].lon);
      return { id: m.id, tx, ty, dx: placed.has(m.placeId) ? 16 : 0, plan: m };
    });
    let home = null;
    if (s.home && inFrame(frame, s.home.lat, s.home.lon)) { const [tx, ty] = tileOf(s.home.lat, s.home.lon); home = { tx, ty, looks: couple }; }
    view.setData({ places, missions, home, walkers: [...couple, ...store.pets().slice(0, 2).map((p) => p.look)], pair: couple.length > 1 });

    const anchors = places.map((p) => [p.tx + 0.5, p.ty + 0.5]);
    if (home) anchors.push([home.tx + 0.5, home.ty + 0.5]);
    const key = anchors.map((a) => a.join(',')).join(';');
    if (key !== fogKey) {
      fogKey = key;
      const m = exploredMask(c, anchors, 9);
      pct = m.pct;
      view.setFog(m.mask);
    }
    renderHud();
    if (!card.hidden && card.dataset.id) {
      const p = places.find((q) => q.id === card.dataset.id) || missions.find((q) => q.id === card.dataset.id);
      p ? showCard(card.dataset.mission ? { ...p, mission: true } : p) : hideCard();
    }
  }

  function renderHud() {
    const s = store.get(), days = store.daysTogether(), me = s.people[s.me];
    hud.replaceChildren(
      h('button.city', { type: 'button', 'aria-label': `${cityRef.name}. Abrir el mundo`, onClick: () => nav.openWorld() }, icon('mundo'), h('span', null, cityRef.name)),
      h('div.btns',
        me ? h('button.btn.icon.me', { type: 'button', 'aria-label': 'Mundos', title: 'Mundos', onClick: () => nav.openWorlds() }, h('span.faceclip', portrait(me.look)), nav.news() ? h('span.dot', null, nav.news()) : null) : null,
        h('button.btn.icon', { type: 'button', 'aria-label': 'Ajustes', title: 'Ajustes', onClick: () => nav.openSettings() }, icon('engranaje'))),
      h('div.stats',
        store.solo() ? h('span.chip.days', null, `${store.memories().length} ${store.memories().length === 1 ? 'plan' : 'planes'}`)
          : days != null ? h('span.chip.days', { title: 'Días juntos' }, heart(), `${fmtNum(days)} ${days === 1 ? 'día' : 'días'}`) : null,
        h('span.chip.explored', null, `${pct}% explorado`)));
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
          h('p.small.muted', null, `${s.places[m.placeId]?.name || ''} · ${fmtDate(m.date)}`),
          h('div.row', { style: { marginTop: '10px' } },
            h('button.btn.small.grow', { type: 'button', onClick: () => nav.openPlan(m.id) }, 'Ver'),
            h('button.btn.small.yes.grow', { type: 'button', onClick: () => { store.completeMission(m.id); hideCard(); sfx('save'); api.celebrate(m.placeId); toast('¡Misión cumplida!'); } }, '¡Hecho!'))));
    } else {
      const st = store.placeStats()[p.id], pl = s.places[p.id];
      if (!st || !pl) return hideCard();
      const last = st.last;
      card.replaceChildren(close, thumb(last),
        h('div.in',
          h('h3', null, pl.name),
          h('p.small.muted', null, fmtDate(last.date)),
          h('div.row', { style: { marginTop: '10px' } },
            h('button.btn.small.grow', { type: 'button', onClick: () => (st.count === 1 ? nav.openPlan(last.id) : nav.openPlace(p.id)) }, st.count === 1 ? 'Ver' : `Ver ${st.count}`),
            h('button.btn.small.yes.grow', { type: 'button', onClick: () => nav.addPlan({ placeId: p.id }) }, 'Repetir'))));
    }
    card.hidden = false;
  }

  const api = {
    el: root, view, update,
    home(animate = false) {
      const s = store.get();
      if (!s.city) return;
      const cc = cityNow(); frame = frame || makeFrame(cc.lat, cc.lon);
      const c = s.home && inFrame(frame, s.home.lat, s.home.lon) ? tileOf(s.home.lat, s.home.lon) : view.places[0] ? [view.places[0].tx, view.places[0].ty] : [cc.w / 2, cc.h / 2];
      return view.centerOnTile(c[0], c[1], animate);
    },
    // Shows your own city or the map of a trip.
    showCity(id = null) { tripId = id; hideCard(); update(); api.home(); },
    cityId: () => tripId,
    async focusPlace(placeId, celebrate = false) {
      const pl = store.get().places[placeId]; if (!pl) return false;
      const holds = (c) => c && inFrame(makeFrame(c.lat, c.lon), pl.lat, pl.lon);
      if (!holds(cityNow())) { const trip = Object.values(store.get().cities).find(holds); if (holds(store.get().city)) tripId = null; else if (trip) tripId = trip.id; else return false; update(); }
      nav.go('mapa');
      view.setZoom(3);
      const [tx, ty] = tileOf(pl.lat, pl.lon);
      await view.centerOnTile(tx, ty, true);
      if (celebrate) view.celebrate(placeId); view.selected = placeId; view.arrive(tx, ty + 1);
      return true;
    },
    async celebrate(placeId) { return api.focusPlace(placeId, true); },
    // Let the user choose a point by moving the map under a crosshair. Resolves [lat, lon] or null.
    pick(text, okLabel = 'Aquí') {
      return new Promise((resolve) => {
        hideCard();
        const wasHidden = root.hidden;
        root.hidden = false; root.classList.add('full'); root.style.zIndex = 50;
        view.resize();
        view.setZoom(3);
        view.picking = true; view.draw(); zoom.hidden = true; card.hidden = true;
        const finish = (v) => {
          view.picking = false; bar.remove(); zoom.hidden = false; root.classList.remove('full'); root.style.zIndex = ''; root.hidden = wasHidden;
          view.resize(); resolve(v);
        };
        const bar = h('div.picker-bar.panel',
          h('p', { style: { marginBottom: '10px' } }, text),
          h('div.row',
            h('button.btn.small.grow', { type: 'button', onClick: () => finish(null) }, 'Cancelar'),
            h('button.btn.small.yes.grow', { type: 'button', onClick: () => { const [tx, ty] = view.centerTile(); finish(toLatLon(frame, tx, ty)); } }, okLabel)));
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
