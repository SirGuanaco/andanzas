// Your invented world: choosing how it starts, its name, and what can be changed later.
import * as store from '../store.js';
import { h, app, icon, openSheet, closeAllSheets, toast, confirmDialog } from '../ui.js';
import { nav } from '../nav.js';
import { BASES, buildWorld } from '../map/build.js';
import { renderFar } from '../map/far.js';
import { seasonOf } from '../map/render.js';
import { drawIcon } from '../pixel/icons.js';
import { rect, INK } from '../pixel/core.js';
import { trails } from '../map/spots.js';
import { decode } from '../map/tiles.js';
import { sfx } from '../sound.js';

const env = () => ({ moment: 'mañana', season: seasonOf(store.get().city?.lat ?? 40), xmas: false });
export const SPARE = () => Math.floor(Math.random() * 9999) + 1;

// The world seen whole, one tile = 2 drawn pixels, with a house and a flag per place.
export function worldPicture(w, spots = []) {
  const cv = renderFar(w, env(), 2), c = cv.getContext('2d'), home = Array.isArray(w.home) ? w.home : [w.home.x, w.home.y];
  for (const [x, y] of spots) { rect(c, x * 2, y * 2 - 4, 1, 6, INK); rect(c, x * 2 + 1, y * 2 - 4, 4, 3, '#E05A4F'); }
  rect(c, home[0] * 2 - 7, home[1] * 2 - 8, 16, 14, INK); rect(c, home[0] * 2 - 6, home[1] * 2 - 7, 14, 12, '#FFF6E3'); drawIcon(c, 'casa', home[0] * 2 - 5, home[1] * 2 - 7);
  cv.className = 'px'; cv.style.width = cv.width * 2 + 'px'; cv.style.height = cv.height * 2 + 'px'; return cv;
}

// Resolves { name, base, seed }, or null. `terrain`: only the lie of the land, the name stays.
export function newWorld({ canCancel = false, cancelIf = null, terrain = false } = {}) {
  return new Promise((resolve) => {
    const root = h('div.screen.full', { 'data-tema': 'portada', style: { zIndex: 56, background: 'var(--paper)' } }); app().append(root);
    let base = 'isla', seed = SPARE(), name = '', over = false;
    const unsub = cancelIf ? store.subscribe(() => cancelIf() && done(null)) : () => {};
    function done(v) { if (over) return; over = true; unsub(); root.remove(); resolve(v); }
    const pic = h('button.worldpic', { type: 'button', 'aria-label': 'Otro terreno', onClick: () => { seed = SPARE(); sfx('spin'); draw(); } }), bases = h('div.seg.bases');
    const input = terrain ? null : h('input.input.grow', { placeholder: 'Nombre', 'aria-label': 'Nombre', maxlength: 24, enterkeyhint: 'done', onInput: (e) => { name = e.target.value; ok.disabled = !name.trim(); }, onKeydown: (e) => { if (e.key === 'Enter') e.target.blur(); } });
    const ok = h('button.btn.yes' + (terrain ? '.block' : ''), { type: 'button', disabled: !terrain, onClick: () => done({ name: name.trim(), base, seed }) }, terrain ? 'Cambiar' : 'Crear');
    function draw() {
      pic.replaceChildren(worldPicture(buildWorld(base, seed)), h('span.dice', icon('dado')));
      bases.replaceChildren(...BASES.map(([k, n]) => h('button.toggle', { type: 'button', 'aria-pressed': String(k === base), onClick: () => { base = k; draw(); } }, n)));
    }
    draw();
    root.append(h('div.pad.stack.newworld',
      h('div.row', canCancel ? h('button.back', { type: 'button', 'aria-label': 'Volver', onClick: () => done(null) }, '←') : null, h('h2', null, terrain ? 'Otro terreno' : store.us('¿Cómo se llama vuestro mundo?', '¿Cómo se llama tu mundo?'))),
      terrain ? null : h('div.row', input, ok), pic, bases, terrain ? ok : null));
  });
}

export function openWorld() {
  const w0 = store.get().world; let name = w0.name;
  const row = (ic, t, go, extra = null) => h('button', { type: 'button', onClick: go }, icon(ic), h('span.grow', null, t), extra);
  const leave = async (go) => { closeAllSheets(); await new Promise((r) => setTimeout(r, 240)); go(); };
  const sheet = openSheet({
    title: w0.name || 'Mundo', className: 'world',
    render: () => {
      const s = store.get(), w = s.world, used = new Set(Object.values(s.plans).map((p) => p.placeId)), spots = Object.values(s.places).filter((p) => used.has(p.id) && !store.isHome(p)).map(store.spotOf).filter(Boolean);
      return h('div.stack',
        h('div.worldpic', worldPicture({ ...w, paint: store.painted(), trails: w.trails ? trails(decode(w.grid), w.w, w.h, [w.home.x, w.home.y], spots) : null }, spots)),
        h('input.input', { value: name, placeholder: 'Nombre', 'aria-label': 'Nombre del mundo', maxlength: 24, onInput: (e) => { name = e.target.value; }, onChange: () => { if (name.trim() && name.trim() !== w.name) { store.renameWorld(name.trim()); sheet.setTitle(name.trim()); } } }),
        h('div.places',
          row('pincel', 'Pintar', () => nav.openPaint()),
          row('casa', 'Mover casa', () => leave(moveHome)),
          row('naturaleza', 'Caminos', () => store.setTrails(!w.trails), h('b', null, w.trails ? 'Sí' : 'No')),
          row('dado', 'Otro terreno', () => leave(otherTerrain))));
    },
  });
  const unsub = store.subscribe(() => { if (document.activeElement?.tagName !== 'INPUT') sheet.refresh(); });
  sheet.onClose = unsub;
  return sheet;
}

export async function moveHome() {
  nav.go('mapa');
  const t = await nav.map.pick({ id: 'casa', ok: 'Aquí' });
  if (t) { store.moveHome(t[0], t[1]); sfx('place'); }
}
async function otherTerrain() {
  const t = await newWorld({ canCancel: true, terrain: true }); if (!t) return;
  const own = Object.keys(store.painted()).length + Object.keys(store.get().world.things).length;
  if (own && !(await confirmDialog({ title: '¿Cambiar el terreno?', text: 'Se borra lo que está pintado. Los recuerdos se quedan.', yes: 'Cambiar', danger: true }))) return;
  store.changeTerrain(t); nav.go('mapa'); nav.map.home(); sfx('win'); toast('¡Mundo nuevo!');
}
