// Place editor: put furniture, drag it, turn it, recolour it, change walls and floor, or take the
// colours of a photo. Works on plain stage data, the same the scene engine draws.
import * as store from '../store.js';
import { h, icon, pic, openSheet, toast, confirmDialog, MOMENTS } from '../ui.js';
import { toURL } from '../pixel/core.js';
import { SW, SH, WALLS, FLOORS, OUTS, HZ, backdropCanvas } from '../scene/backdrops.js';
import { PROPS, CATS, propDef, propCanvas } from '../scene/props.js';
import { VENUES, composeStage, venuesOf } from '../scene/venues.js';
import { drawStage, makeActors, seats } from '../scene/stage.js';
import { lazyScene } from '../scene/lazy.js';
import { TYPES } from '../pixel/icons.js';
import { cleanStage } from '../clean.js';
import { pickImage } from './crop.js';
import { placeColors } from './pixelate.js';
import { GAME_PAL } from './draw.js';
import { sfx } from '../sound.js';
import { songOf } from '../audio/songs.js';

const SWATCH = GAME_PAL.slice(3).concat('#3B3346');
export function propThumb(id, colors) {
  const d = propDef(id), cv = propCanvas(id, colors, { moment: 'tarde' });
  return pic(toURL(`th${id}|${(colors || []).join()}|${d.custom?.rev || ''}`, cv.width, cv.height, (ctx) => ctx.drawImage(cv, 0, 0), 1), cv.width, cv.height);
}
// Wide things take two cells.
export const propWide = (id) => (propDef(id).w > 50 ? '.wide' : '');
const wallURL = (stage) => toURL('bd' + JSON.stringify([stage.wall, stage.floor, stage.out]), SW, SH, (ctx) => ctx.drawImage(backdropCanvas(stage, { moment: 'tarde' }), 0, 0), 1);
const backdrop = (stage, cls = '') => h('span.crop' + cls, h('img.px', { src: wallURL(stage), alt: '', loading: 'lazy' }));

// opts: stage | venue+seed, cast, moment, title, onSave(stage), lock(id) → text when it can't be used yet
export function openRoom({ stage: s0 = null, venue = 'restaurante', seed = 1, cast = store.castOf(), moment = 'tarde', title = 'Decorar', lock = () => null, templates = true, side = '', onSave, foot2 = null }) {
  const n = Math.max(2, cast.length);
  let stage = JSON.parse(JSON.stringify(s0 || composeStage(venue, { seed, n }))), t = 0, sel = null, selActor = null, dirty = false;
  let tab = 'cosas', cat = 'mesas', type = VENUES[stage.venue]?.type || 'cena', closed = false;
  const undo = [], cv = document.createElement('canvas'), ctx = cv.getContext('2d');
  cv.width = SW; cv.height = SH; cv.className = 'scene-live edit';
  let actors = makeActors(stage, cast);
  const o = { get moment() { return moment; }, weather: '', cast, heart: false };
  const draw = () => drawStage(ctx, stage, actors, o, t, { sel: sel, selActor });
  const re = () => { actors = makeActors(stage, cast); cv.dataset.tema = songOf(stage); draw(); };
  const timer = setInterval(() => { if (!cv.isConnected) return; t++; draw(); }, 130);
  const snap = () => { undo.push(JSON.stringify(stage)); if (undo.length > 80) undo.shift(); dirty = true; };
  const change = (fn) => { snap(); fn(); re(); sheet.refresh(); };

  // ------------------------------------------------ touch
  const at = (e) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) * SW) / r.width, ((e.clientY - r.top) * SH) / r.height]; };
  const LAY = { rug: 0, wall: 1, floor: 2, top: 3, hang: 4 };
  function solid(p, x, y) { const c = propCanvas(p.id, p.c, { moment, flip: !!p.f }), X = Math.round(x - (p.x - c.width / 2)), Y = Math.round(y - (p.y - c.height + 1)); if (X < 0 || Y < 0 || X >= c.width || Y >= c.height) return false; const a = c.getContext('2d').getImageData(Math.max(0, X - 1), Math.max(0, Y - 1), 3, 3).data; for (let i = 3; i < a.length; i += 4) if (a[i]) return true; return false; }
  function hitProp(x, y) { const l = stage.props.map((p, i) => [p, i, propDef(p.id)]).filter(([p, , d]) => d && solid(p, x, y)); l.sort((a, b) => (LAY[b[2].layer] ?? 2) - (LAY[a[2].layer] ?? 2) || b[0].y - a[0].y); return l.length ? l[0][1] : null; }
  const hitActor = (x, y) => [...actors].sort((a, b) => b.z - a.z).find((a) => Math.abs(x - a.x) < 8 && y < a.y + 1 && y > a.y - (a.pet ? 17 : 28));
  let drag = null;
  cv.addEventListener('pointerdown', (e) => {
    e.preventDefault(); cv.setPointerCapture(e.pointerId);
    const [x, y] = at(e), a = hitActor(x, y), i = hitProp(x, y);
    const topOver = i != null && a && (LAY[propDef(stage.props[i].id).layer] >= 3 || stage.props[i].y > a.z);
    if (a && !topOver) { selActor = a.i; sel = null; drag = { a, x, y, ox: a.x, oy: a.y, moved: false }; } else if (i != null) { sel = i; selActor = null; const p = stage.props[i]; drag = { i, x, y, ox: p.x, oy: p.y, moved: false, before: JSON.stringify(stage) }; } else { sel = null; selActor = null; }
    draw(); sheet.refresh();
  });
  cv.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const [x, y] = at(e), dx = Math.round(x - drag.x), dy = Math.round(y - drag.y);
    if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 2) return;
    if (!drag.moved) { drag.moved = true; if (drag.before) { undo.push(drag.before); dirty = true; } else snap(); }
    if (drag.a) moveActor(drag.a, drag.ox + dx, drag.oy + dy); else {
      const p = stage.props[drag.i], d = propDef(p.id);
      p.x = Math.max(0, Math.min(SW, drag.ox + dx)); p.y = Math.max(6, Math.min(SH + 12, drag.oy + dy));
      if (d.layer === 'floor' && !stage.out) p.y = Math.max(HZ + 6, p.y);
      actors = makeActors(stage, cast);
    }
    draw();
  });
  const up = () => { if (drag?.moved) sfx('place'); drag = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  // People stick to free chairs; on the floor they just stand.
  function moveActor(a, x, y) {
    if (a.pet) { stage.pets = stage.pets || [[44, 122], [134, 122], [88, 125]].map((q) => ({ x: q[0], y: q[1] })); stage.pets[a.i - 7] = { x: Math.max(6, Math.min(SW - 6, x)), y: Math.max(HZ + 8, Math.min(SH - 1, y)) }; re(); return; }
    stage.spots = stage.spots || []; for (let k = 0; k <= Math.max(a.i, 1); k++) if (!stage.spots[k]) { const b = actors[k]; stage.spots[k] = b ? spot(b) : null; }
    const taken = actors.filter((b) => b.i !== a.i && !b.pet), s = seats(stage).filter((q) => !taken.some((b) => Math.hypot(b.x - q.x, b.y - q.y) < 7)).map((q) => [Math.hypot(q.x - x, q.y - y), q]).sort((p, q) => p[0] - q[0])[0];
    stage.spots[a.i] = s && s[0] < 9 ? spot(s[1]) : { x: Math.max(8, Math.min(SW - 8, x)), y: Math.max(stage.out ? 50 : HZ + 6, Math.min(SH - 2, y)) };
    re();
  }
  const spot = (b) => ({ x: b.x, y: b.y, ...(b.z ? { z: b.z } : {}), ...(b.view && b.view !== 'front' ? { view: b.view } : {}), ...(b.flip ? { flip: 1 } : {}), ...(b.sit ? { sit: 1 } : {}), ...(b.act ? { act: b.act } : {}) });

  // ------------------------------------------------ actions
  function add(id) {
    const why = lock(id); if (why) { toast(why); sfx('back'); return; }
    if (stage.props.length >= 90) { toast('No cabe nada más'); return; }
    const d = propDef(id);
    change(() => {
      const y = d.layer === 'wall' ? 45 : d.layer === 'hang' ? d.h : d.layer === 'top' ? 100 : d.layer === 'rug' ? 122 : 112;
      let x = 88; for (let k = 0; k < 9 && stage.props.some((p) => Math.abs(p.x - x) < 8 && Math.abs(p.y - y) < 6); k++) x = 88 + (k % 2 ? 1 : -1) * 18 * Math.ceil((k + 1) / 2);
      stage.props.push({ id, x, y }); sel = stage.props.length - 1; selActor = null;
    });
    sfx('place');
  }
  const setPat = (key, p) => change(() => { stage.out = null; const cur = stage[key] || { c: key === 'wall' ? ['#F3E6D2', '#E8D5B8'] : ['#C98C5A', '#B57B4E'] }; stage[key] = { ...cur, p }; if (!stage.wall) stage.wall = { p: 'liso', c: ['#F3E6D2', '#E8D5B8'] }; if (!stage.floor) stage.floor = { p: 'madera', c: ['#C98C5A', '#B57B4E'] }; });
  const setCol = (key, i, c) => change(() => { const c2 = [...stage[key].c]; c2[i] = c; stage[key] = { ...stage[key], c: c2 }; });
  async function fromPhoto() {
    const src = await pickImage(); if (!src) return;
    const k = placeColors(src);
    change(() => {
      stage.out = null; stage.wall = { ...(stage.wall || { p: 'liso' }), c: k.wall, ...(stage.wall?.z ? { z: k.accents[0] } : {}) }; stage.floor = { ...(stage.floor || { p: 'madera' }), c: k.floor };
      let j = 0; const by = {};
      for (const p of stage.props) { const d = propDef(p.id); if (!d || d.custom || !d.c?.length || !['asientos', 'mesas', 'luces', 'muebles', 'pared'].includes(d.cat)) continue; if (!by[p.id]) by[p.id] = k.accents[j++ % k.accents.length]; const c = (p.c && p.c.length ? p.c : d.c).slice(); c[c.length - 1] = by[p.id]; p.c = c; }
    });
    sfx('win');
  }

  // ------------------------------------------------ drawers
  const swatches = (cur, on) => h('div.swatches.pal', SWATCH.map((c) => h('button.swatch', { type: 'button', style: { background: c }, 'aria-label': c, 'aria-pressed': String((cur || '').toUpperCase() === c.toUpperCase()), onClick: () => on(c) })), h('label.swatch.more', '+', h('input', { type: 'color', value: cur || '#ffffff', 'aria-label': 'Otro color', onChange: (e) => on(e.target.value) })));
  function tools() {
    if (selActor != null) return h('div.toolbar', h('span.chip', null, actors.find((a) => a.i === selActor)?.name || ''), h('button.toggle', { type: 'button', onClick: () => change(() => { stage.spots = null; stage.pets = null; selActor = null; }) }, 'Sitio automático'));
    const p = stage.props[sel]; if (!p) return null;
    const d = propDef(p.id), nc = d.char || d.custom ? 0 : d.c.length;
    return h('div.proptools',
      h('div.toolbar',
        h('button.toggle', { type: 'button', 'aria-label': 'Girar', title: 'Girar', onClick: () => change(() => { p.f = p.f ? 0 : 1; }) }, icon('girar')),
        h('button.toggle', { type: 'button', 'aria-label': 'Duplicar', title: 'Duplicar', onClick: () => change(() => { stage.props.push({ ...p, x: Math.min(SW - 6, p.x + 14) }); sel = stage.props.length - 1; }) }, icon('duplicar')),
        h('button.toggle.danger', { type: 'button', 'aria-label': 'Quitar', title: 'Quitar', onClick: () => { change(() => { stage.props.splice(sel, 1); sel = null; }); sfx('back'); } }, icon('papelera'))),
      Array.from({ length: Math.min(nc, 2) }, (_, i) => swatches((p.c || d.c)[i] || d.c[i], (c) => change(() => { const cc = (p.c && p.c.length ? p.c : d.c).slice(); for (let k = 0; k < d.c.length; k++) if (!cc[k]) cc[k] = d.c[k]; cc[i] = c; p.c = cc; }))));
  }
  const mine = () => [...store.objects().map((x) => 'u:' + x.id), ...Object.values(store.get().photos).sort((a, b) => b.createdAt - a.createdAt).slice(0, 60).map((x) => 'p:' + x.id)];
  function things() {
    const cats = [...(mine().length ? [['mios', 'Tuyos']] : []), ...CATS];
    if (!cats.some(([k]) => k === cat)) cat = 'mesas';
    const ids = cat === 'mios' ? mine() : Object.values(PROPS).filter((d) => d.cat === cat && d.id !== 'confitero').map((d) => d.id);
    return [h('div.filters', cats.map(([k, t2]) => h('button.toggle', { type: 'button', 'aria-pressed': String(cat === k), onClick: () => { cat = k; sheet.refresh(); } }, t2))),
      h('div.propgrid', ids.map((id) => { const why = lock(id); return h('button' + propWide(id) + (why ? '.locked' : ''), { type: 'button', 'aria-label': propDef(id).name + (why ? ' (bloqueado)' : ''), title: propDef(id).name, onClick: () => add(id) }, propThumb(id)); }))];
  }
  function walls(key) {
    const list = key === 'wall' ? WALLS : FLOORS, cur = stage.out ? null : stage[key];
    return [h('div.patgrid', Object.entries(list).map(([k, [name]]) => h('button', { type: 'button', 'aria-label': name, title: name, 'aria-pressed': String(cur?.p === k), onClick: () => setPat(key, k) }, backdrop({ wall: { p: key === 'wall' ? k : 'liso', c: ['#F2CFA4', '#C9705A'] }, floor: { p: key === 'floor' ? k : 'madera', c: ['#E9DCC4', '#B5835A'] } }, key === 'wall' ? '.up' : '.down')))),
      cur ? [swatches(cur.c[0], (c) => setCol(key, 0, c)), swatches(cur.c[1], (c) => setCol(key, 1, c)),
        key === 'wall' ? h('div', h('button.toggle', { type: 'button', style: { marginTop: '10px' }, 'aria-pressed': String(!!cur.z), onClick: () => change(() => { stage.wall = cur.z ? { p: cur.p, c: cur.c } : { ...cur, z: '#B57B4E' }; }) }, 'Zócalo'), cur.z ? swatches(cur.z, (c) => change(() => { stage.wall = { ...cur, z: c }; })) : null) : null] : null];
  }
  const outs = () => h('div.patgrid.wide', Object.entries(OUTS).map(([k, [name]]) => h('button', { type: 'button', 'aria-label': name, title: name, 'aria-pressed': String(stage.out === k), onClick: () => change(() => { stage.out = k; }) }, backdrop({ out: k }, '.land'))));
  const models = () => [h('div.filters', TYPES.map(([k, t2]) => h('button.toggle', { type: 'button', 'aria-pressed': String(type === k), onClick: () => { type = k; sheet.refresh(); } }, icon(k), t2))),
    h('div.patgrid.wide', venuesOf(type).map((v) => h('button', { type: 'button', 'aria-label': v.name, title: v.name, 'aria-pressed': String(stage.venue === v.id), onClick: () => { change(() => { stage = composeStage(v.id, { seed: stage.venue === v.id ? stage.seed + 1 : stage.seed, n }); sel = null; selActor = null; }); sfx('pop'); } }, lazyScene({ venue: v.id, seed: stage.seed, moment: 'tarde', cast: [] }), h('span', null, v.name))))];

  // side: 'in' (only a room) or 'out' (only a landscape), so that one never turns into the other.
  const TABS = [['cosas', 'Cosas'], ...(side === 'out' ? [] : [['pared', 'Pared'], ['suelo', 'Suelo']]), ...(side === 'in' ? [] : [['fuera', side ? 'Paisaje' : 'Exterior']]), ...(templates ? [['modelos', 'Modelos']] : [])];
  const sheet = openSheet({
    title, className: 'room',
    render: () => [
      h('div.stagebox', cv),
      h('div.toolbar.main',
        h('button.toggle', { type: 'button', 'aria-label': 'Deshacer', title: 'Deshacer', disabled: !undo.length, onClick: () => { stage = JSON.parse(undo.pop()); sel = null; selActor = null; re(); sheet.refresh(); } }, icon('deshacer')),
        templates ? h('button.toggle', { type: 'button', 'aria-label': 'Azar', title: 'Azar', onClick: () => { change(() => { stage = composeStage(stage.venue, { seed: 1 + Math.floor(Math.random() * 9000), n }); sel = null; }); sfx('spin'); } }, icon('dado')) : null,
        side === 'out' ? null : h('button.toggle', { type: 'button', 'aria-label': 'Colores de una foto', title: 'Colores de una foto', onClick: fromPhoto }, icon('camara')),
        h('span.grow'),
        MOMENTS.map(([k]) => h('button.toggle', { type: 'button', 'aria-label': k, title: k, 'aria-pressed': String(moment === k), onClick: () => { moment = k; draw(); sheet.refresh(); } }, icon({ mañana: 'sol', tarde: 'tarde', noche: 'noche' }[k])))),
      foot2 && h('div.roomname', foot2()),
      tools(),
      h('div.tabs', { role: 'tablist' }, TABS.map(([k, t2]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(tab === k), onClick: () => { tab = k; sheet.refresh(); } }, t2))),
      h('div.drawer', { cosas: things, pared: () => walls('wall'), suelo: () => walls('floor'), fuera: outs, modelos: models }[tab]()),
    ],
    top: true, foot: () => [h('button.btn.small.yes', { type: 'button', onClick: () => { dirty = false; const s = cleanStage(stage); sfx('save'); sheet.close(); setTimeout(() => onSave && onSave(s), 230); } }, 'Guardar')],
    guard: async () => !dirty || (await confirmDialog({ title: '¿Salir sin guardar?', text: '', yes: 'Salir', danger: true })),
    onClose: () => { closed = true; clearInterval(timer); },
  });
  re();
  return sheet;
}
