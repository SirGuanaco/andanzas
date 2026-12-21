// Map tab: the city, your places with the people who were there, missions, fog, HUD.
import * as store from '../store.js';
import { h, icon, sprite, toast, fmtDate, fmtNum } from '../ui.js';
import { nav } from '../nav.js';
import { MapView } from '../map/view.js';
import { exploredMask } from '../map/render.js';
import { makeFrame, toTile, toLatLon, inFrame } from '../map/osm.js';
import { sceneURL } from '../pixel/scenes.js';
import { heartURL } from '../pixel/icons.js';

export function createMapScreen() {
  const root = h('div.screen.mapscreen', { 'aria-label': 'Mapa' });
  const view = new MapView({ onSelect: (p) => showCard(p) });
  const hud = h('div.hud');
  const card = h('div.mapcard.panel', { hidden: true });
  const zoom = h('div.mapbtns',
    h('button.btn', { type: 'button', 'aria-label': 'Acercar', onClick: () => view.zoomIn() }, '+'),
    h('button.btn', { type: 'button', 'aria-label': 'Alejar', onClick: () => view.zoomOut() }, '−'),
    h('button.btn', { type: 'button', 'aria-label': 'Ir a casa', onClick: () => api.home(true) }, icon('casa', 24)));
  const attrib = h('div.attrib', null, '© ', h('a', { href: 'https://www.openstreetmap.org/copyright', target: '_blank', rel: 'noopener' }, 'OpenStreetMap'));
  root.append(view.el, hud, zoom, attrib, card);

  let frame = null, fogKey = '', pct = 0, cityRef = null;

  function tileOf(lat, lon) { const [x, y] = toTile(frame, lat, lon); return [Math.floor(x), Math.floor(y)]; }

  function update() {
    const s = store.get();
    if (!s.city) return;
    if (cityRef !== s.city) { cityRef = s.city; frame = makeFrame(s.city.lat, s.city.lon); view.setCity(s.city); fogKey = ''; }
    const couple = store.couplePeople().map((p) => p.look);
    const stats = store.placeStats();
    const places = [];
    for (const [pid, st] of Object.entries(stats)) {
      const pl = s.places[pid];
      if (!pl || !inFrame(frame, pl.lat, pl.lon)) continue;
      const [tx, ty] = tileOf(pl.lat, pl.lon);
      const top = Object.entries(st.people).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([id]) => s.people[id]?.look).filter(Boolean);
      places.push({ id: pid, tx, ty, looks: [...couple, ...top], count: st.count, name: pl.name });
    }
    const placed = new Set(places.map((p) => p.id));
    const missions = store.missions().filter((m) => s.places[m.placeId] && inFrame(frame, s.places[m.placeId].lat, s.places[m.placeId].lon)).map((m) => {
      const [tx, ty] = tileOf(s.places[m.placeId].lat, s.places[m.placeId].lon);
      return { id: m.id, tx, ty, dx: placed.has(m.placeId) ? 16 : 0, plan: m };
    });
    let home = null;
    if (s.home && inFrame(frame, s.home.lat, s.home.lon)) { const [tx, ty] = tileOf(s.home.lat, s.home.lon); home = { tx, ty, looks: couple }; }
    view.setData({ places, missions, home });

    const anchors = places.map((p) => [p.tx + 0.5, p.ty + 0.5]);
    if (home) anchors.push([home.tx + 0.5, home.ty + 0.5]);
    const key = anchors.map((a) => a.join(',')).join(';');
    if (key !== fogKey) {
      fogKey = key;
      const m = exploredMask(s.city, anchors, 9);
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
    const s = store.get(), days = store.daysTogether();
    hud.replaceChildren(
      h('div.city', { title: s.city.name }, s.city.name),
      h('div.stats',
        h('div.row', { style: { gap: '6px' } },
          days != null ? h('span.chip.days', { title: 'Días juntos' }, h('img.px', { src: heartURL(true, 2), alt: '', style: { width: '18px', height: '16px' } }), `${fmtNum(days)} días`) : null,
          h('button.btn.small.icon', { type: 'button', 'aria-label': 'Ajustes', style: { width: '36px' }, onClick: () => nav.openSettings() }, icon('engranaje', 20))),
        h('span.chip.explored', { title: 'Parte del mapa que habéis descubierto' }, `${pct}% explorado`)));
  }

  function hideCard() { card.hidden = true; card.dataset.id = ''; view.selected = null; view.draw(); }

  function showCard(p) {
    if (!p) return hideCard();
    const s = store.get();
    card.dataset.id = p.id;
    card.dataset.mission = p.mission ? '1' : '';
    const close = h('button.close', { type: 'button', 'aria-label': 'Cerrar', onClick: hideCard }, '×');
    if (p.mission) {
      const m = s.plans[p.id];
      if (!m) return hideCard();
      card.replaceChildren(close,
        h('span.chip', { style: { background: 'var(--yellow)' } }, icon('mision', 16), 'Misión'),
        h('h3', { style: { margin: '8px 34px 2px 0' } }, m.title),
        h('p.muted', null, `${s.places[m.placeId]?.name || ''} · ${fmtDate(m.date)}`),
        h('div.row', { style: { marginTop: '12px' } },
          h('button.btn.small.grow', { type: 'button', onClick: () => nav.openPlan(m.id) }, 'Ver'),
          h('button.btn.small.yes.grow', { type: 'button', onClick: () => { store.completeMission(m.id); hideCard(); api.celebrate(m.placeId); toast('¡Misión cumplida!'); } }, '¡Hecho!')));
    } else {
      const st = store.placeStats()[p.id], pl = s.places[p.id];
      if (!st || !pl) return hideCard();
      const last = st.last;
      card.replaceChildren(close,
        h('div.row', { style: { alignItems: 'flex-start', paddingRight: '28px' } },
          h('img.px', { src: sceneURL({ type: last.type, moment: last.moment, ...store.sceneCast(last) }, 1), width: 65, height: 48, alt: '', style: { border: '2px solid var(--ink)', objectFit: 'cover', width: '65px', height: '48px' } }),
          h('div.grow',
            h('h3', null, pl.name),
            h('p.muted', { style: { fontSize: '15px' } }, `${st.count} ${st.count === 1 ? 'recuerdo' : 'recuerdos'} · ${fmtDate(last.date, { year: true })}`))),
        h('div.row', { style: { marginTop: '12px' } },
          h('button.btn.small.grow', { type: 'button', onClick: () => (st.count === 1 ? nav.openPlan(last.id) : nav.openPlace(p.id)) }, st.count === 1 ? 'Ver recuerdo' : 'Ver recuerdos'),
          h('button.btn.small.yes.grow', { type: 'button', onClick: () => nav.addPlan({ placeId: p.id }) }, '+ Otra vez')));
    }
    card.hidden = false;
  }

  const api = {
    el: root, view, update,
    home(animate = false) {
      const s = store.get();
      if (!s.city) return;
      frame = frame || makeFrame(s.city.lat, s.city.lon);
      const c = s.home && inFrame(frame, s.home.lat, s.home.lon) ? tileOf(s.home.lat, s.home.lon) : [s.city.w / 2, s.city.h / 2];
      return view.centerOnTile(c[0], c[1], animate);
    },
    async focusPlace(placeId, celebrate = false) {
      const pl = store.get().places[placeId];
      if (!pl || !frame || !inFrame(frame, pl.lat, pl.lon)) return false;
      nav.go('mapa');
      if (view.zi < 3) view.setZoom(3);
      const [tx, ty] = tileOf(pl.lat, pl.lon);
      await view.centerOnTile(tx, ty, true);
      if (celebrate) view.celebrate(placeId);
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
        if (view.zi < 3) view.setZoom(3);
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
        icon('diario', 32),
        h('span.grow', h('span.label', null, `Hace ${years} ${years === 1 ? 'año' : 'años'} hoy`), h('br'), h('b', null, p.title)));
      root.append(b);
      setTimeout(() => b.remove(), 12000);
    },
  };
  return api;
}
