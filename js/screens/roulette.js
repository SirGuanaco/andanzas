// "¿Qué hacemos?": a slot machine that shuffles your missions, places you've never tried and old
// favourites, and shows the two of you there.
import * as store from '../store.js';
import { h, icon, openSheet, closeAllSheets } from '../ui.js';
import { nav } from '../nav.js';
import { SceneView } from '../scene/view.js';
import { seedOf } from '../scene/venues.js';
import { KINDS, kindOf } from '../plans/catalog.js';
import { momentNow } from '../map/render.js';
import { sfx } from '../sound.js';

const MODES = [['', 'Lo que sea', 'dado'], ['mision', 'Misiones', 'mision'], ['nuevo', 'Algo nuevo', 'sellos'], ['repetir', 'Repetir', 'diario']];
function options() {
  const s = store.get(), mem = store.memories(), done = new Set(mem.map((p) => kindOf(p)?.id)), out = [];
  for (const m of store.missions()) out.push({ k: 'mision', title: m.title, sub: s.places[m.placeId]?.name || '', scene: store.sceneOf(m), go: () => nav.openPlan(m.id) });
  // Not a day for the doctor or the paperwork.
  for (const v of Object.values(KINDS)) if (!done.has(v.id) && !['medico', 'tramites', 'trabajo', 'clase', 'limpiar', 'estudiar', 'mudanza', 'votar', 'cenatrabajo'].includes(v.id)) out.push({ k: 'nuevo', title: v.name, scene: { venue: v.venue, type: v.type, seed: 1 + Math.floor(Math.random() * 500), moment: momentNow(), cast: store.castOf() }, go: () => nav.addPlan({ mission: true, kind: v.id }) });
  const seen = new Set();
  for (const p of mem) {
    if (seen.has(p.placeId)) continue; seen.add(p.placeId);
    const days = p.date ? (Date.parse(store.today()) - Date.parse(p.date)) / 86400000 : 0;
    if (days >= 30 && store.ratingOf(p) >= 4) out.push({ k: 'repetir', title: store.placeName(s.places[p.placeId]) || p.title, sub: '', scene: { ...store.sceneOf(p), cast: store.castOf() }, go: () => nav.addPlan({ placeId: p.placeId, mission: true }) });
  }
  return out;
}

export function openRoulette() {
  const all = options(); let mode = '', cur = null, spinning = false, timer = null;
  const pool = () => all.filter((o) => !mode || o.k === mode);
  // Fair between kinds: first the kind, then the option.
  const draw = () => { const l = pool(), ks = [...new Set(l.map((o) => o.k))], k = ks[Math.floor(Math.random() * ks.length)], q = l.filter((o) => o.k === k && (o !== cur || l.length < 3)); return q[Math.floor(Math.random() * q.length)] || l[0]; };
  const view = new SceneView({ venue: 'parque', type: 'naturaleza', seed: seedOf('x'), moment: momentNow(), cast: store.castOf() });
  const name = h('h2.center', null, '\u00a0'), sub = h('p.muted.center', null, '\u00a0');
  const show = (o) => { cur = o; view.update(o.scene); name.textContent = o.title; sub.textContent = o.sub || '\u00a0'; };
  function spin() {
    if (spinning || !pool().length) return;
    spinning = true; sheet.refreshFoot(); let n = 0; const reel = Array.from({ length: 6 }, draw).filter(Boolean);
    const step = () => { if (!sheet.el.isConnected) return; show(reel[n % reel.length]); sfx('spin'); n++; if (n < 13) { timer = setTimeout(step, 60 + n * n * 2.2); } else { spinning = false; show(draw()); view.love(10); sfx('win'); sheet.refreshFoot(); } };
    step();
  }
  const sheet = openSheet({
    title: store.us('¿Qué hacemos?', '¿Qué hago?'), className: 'roulette',
    render: () => [h('div.scenebox', view.el), h('div.result', name, sub), h('div.seg', { style: { justifyContent: 'center' } }, MODES.filter(([k]) => !k || all.some((o) => o.k === k)).map(([k, n, ic]) => h('button.toggle.ic', { type: 'button', 'aria-pressed': String(mode === k), onClick: () => { mode = k; sheet.refresh(); spin(); } }, icon(ic), n)))],
    foot: () => [h('button.btn', { type: 'button', disabled: spinning, onClick: spin }, icon('dado'), 'Otra'), h('button.btn.primary', { type: 'button', disabled: spinning || !cur, onClick: () => { const o = cur; closeAllSheets(); setTimeout(o.go, 260); } }, '¡Vamos!')],
    onClose: () => { clearTimeout(timer); view.destroy(); },
  });
  setTimeout(spin, 350);
  return sheet;
}
