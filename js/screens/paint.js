// The brush: terrain, things and single pixels, straight on your map.
import * as store from '../store.js';
import { h, icon, openSheet, toast, confirmDialog } from '../ui.js';
import { nav } from '../nav.js';
import { MapView } from '../map/view.js';
import { renderTerrain, seasonOf } from '../map/render.js';
import { BRUSHES, THINGS, decode, encode, T } from '../map/tiles.js';
import { GAME_PAL } from '../pixel/palette.js';
import { canvas } from '../pixel/core.js';
import { PX_CHARS, propCanvas, propDef } from '../scene/props.js';
import { sfx } from '../sound.js';

const TS = 16, BLANK = '.'.repeat(256);
const FLAT = { [T.GRASS]: '#8CCB72', [T.PARK]: '#7DC06A', [T.FOREST]: '#4E9A5C', [T.WATER]: '#5FB2E6', [T.SAND]: '#F3E0AE', [T.ROAD]: '#A9A3B6', [T.PATH]: '#EAD5A4', [T.PLAZA]: '#E6DACB', [T.BUILDING]: '#D9825A', [T.PITCH]: '#79C267', [T.FARM]: '#D9B36A', [T.BRIDGE]: '#B57B4E', [T.MEADOW]: '#A6DB82', [T.CITY]: '#DDD5E0', [T.ROCK]: '#A08E9A', [T.SNOW]: '#EEF3FA', [T.DUNE]: '#F0C987' };
const swatches = new Map();
function tilePic(c, env) {   // a real corner of that terrain
  const key = c + JSON.stringify(env); if (!swatches.has(key)) { const n = 5, t = renderTerrain({ w: n, h: n, grid: encode(new Uint8Array(n * n).fill(c)) }, env).cv, [cv, x] = canvas(24, 24); x.drawImage(t, -28, -28); swatches.set(key, cv.toDataURL()); }
  return h('img.px', { src: swatches.get(key), width: 48, height: 48, alt: '', draggable: 'false' });
}
function thingPic(id) {
  const p = propCanvas(id, null, { moment: 'mañana' }); if (!p) return null;
  const [cv, x] = canvas(30, 30); x.drawImage(p, Math.round(15 - p.width / 2), p.height > 30 ? 0 : 30 - p.height);
  return h('img.px', { src: cv.toDataURL(), width: 60, height: 60, alt: '', draggable: 'false' });
}

export function openPaint() {
  const s0 = store.get(), w0 = s0.world, W = w0.w, H = w0.h, env = { moment: 'mañana', season: seasonOf(s0.city?.lat ?? 40), xmas: false };
  const g = decode(w0.grid), world = { ...w0, things: { ...w0.things }, paint: { ...store.painted() }, trails: null };
  let mode = 'tierra', brush = T.FOREST, size = 3, tool = 'lapiz', thing = 'arbol', color = 15, hand = false, dirty = false;
  const from = { grid: w0.grid, things: { ...w0.things }, paint: { ...world.paint } };
  const undo = []; let stroke = null, ghosts = new Set();
  const view = new MapView(); view.zi = 3;

  // Your places, seen but not touched.
  const spots = nav.map.placesNow().map((p) => ({ ...p, looks: [], nc: 0 }));
  world.trails = new Set(nav.map.trailsNow() || []); world.spots = spots.filter((p) => !p.home).map((p) => [p.tx, p.ty]);

  const snap = () => { undo.push({ g: g.slice(), things: { ...world.things }, paint: { ...world.paint } }); if (undo.length > 40) undo.shift(); dirty = true; };
  const box = (x0, y0, x1, y1) => { if (!stroke.box) stroke.box = [x0, y0, x1, y1]; else { const b = stroke.box; stroke.box = [Math.min(b[0], x0), Math.min(b[1], y0), Math.max(b[2], x1), Math.max(b[3], y1)]; } };
  function terrain(tx, ty) {
    if (tool === 'cubo') {
      if (tx < 0 || ty < 0 || tx >= W || ty >= H) return; const o = g[ty * W + tx]; if (o === brush) return; const st = [[tx, ty]];
      while (st.length) { const [x, y] = st.pop(); if (x < 0 || y < 0 || x >= W || y >= H || g[y * W + x] !== o) continue; g[y * W + x] = brush; world.trails.delete(y * W + x); st.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]); }
      box(0, 0, W - 1, H - 1); sfx('place'); return;
    }
    const r = (size - 1) / 2; let any = false;
    for (let y = ty - r; y <= ty + r; y++) for (let x = tx - r; x <= tx + r; x++) { if (x < 0 || y < 0 || x >= W || y >= H || (size > 3 && Math.abs(x - tx) === r && Math.abs(y - ty) === r)) continue; const i = y * W + x; if (world.trails.delete(i) || g[i] !== brush) { g[i] = brush; ghosts.add(i); any = true; } }
    if (any) box(Math.max(0, tx - r), Math.max(0, ty - r), Math.min(W - 1, tx + r), Math.min(H - 1, ty + r));
  }
  function put(tx, ty, first) {
    if (tx < 0 || ty < 0 || tx >= W || ty >= H) return; const k = `${tx}_${ty}`;
    if (tool === 'goma') { for (const [a, b] of [[0, 0], [0, 1], [0, 2], [1, 0], [-1, 0], [1, 1], [-1, 1]]) { const q = `${tx + a}_${ty + b}`; if (world.things[q]) { delete world.things[q]; sfx('back'); break; } } }
    else { const d = propDef(thing); if (!first && d?.w > 22) return; world.things[k] = thing; sfx('place'); }
    view.setThings(world.things); box(Math.max(0, tx - 4), Math.max(0, ty - 4), Math.min(W - 1, tx + 4), Math.min(H - 1, ty + 4));   // the trees make room
  }
  const land = () => view.land[3].getContext('2d');
  function dot(x, y, c) {
    if (x < 0 || y < 0 || x >= W * TS || y >= H * TS) return; const tx = x >> 4, ty = y >> 4, k = `${tx}_${ty}`, i = (y & 15) * 16 + (x & 15), s = world.paint[k] || BLANK;
    if (s[i] === c) return; const n = s.slice(0, i) + c + s.slice(i + 1); if (n === BLANK) delete world.paint[k]; else world.paint[k] = n;
    if (c === '.') box(tx, ty, tx, ty); else { const l = land(); l.fillStyle = GAME_PAL[PX_CHARS.indexOf(c)]; l.fillRect(x, y, 1, 1); }
  }
  function pour(x, y, c) {   // fills one tile, up to other colours
    const tx = x >> 4, ty = y >> 4, k = `${tx}_${ty}`, a = [...(world.paint[k] || BLANK)], o = a[(y & 15) * 16 + (x & 15)]; if (o === c) return; const st = [[x & 15, y & 15]];
    while (st.length) { const [p, q] = st.pop(); if (p < 0 || q < 0 || p > 15 || q > 15 || a[q * 16 + p] !== o) continue; a[q * 16 + p] = c; st.push([p + 1, q], [p - 1, q], [p, q + 1], [p, q - 1]); }
    world.paint[k] = a.join(''); box(tx, ty, tx, ty); sfx('place');
  }
  function pickColor(x, y) {
    const d = land().getImageData(x, y, 1, 1).data; let best = 0, bd = 1e9; GAME_PAL.forEach((c, i) => { const n = parseInt(c.slice(1), 16), q = (d[0] - (n >> 16)) ** 2 + (d[1] - ((n >> 8) & 255)) ** 2 + (d[2] - (n & 255)) ** 2; if (q < bd) { bd = q; best = i; } });
    color = best; tool = 'lapiz'; panel();
  }
  const between = (a, b, f) => { const k = Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), 1); for (let i = 1; i <= k; i++) f(Math.round(a[0] + ((b[0] - a[0]) * i) / k), Math.round(a[1] + ((b[1] - a[1]) * i) / k)); };
  const flush = () => { if (!stroke?.box) return; world.grid = encode(g); if (view.near) { view.repaint(stroke.box); ghosts.clear(); stroke.box = null; } else view.draw(); };
  let waiting = 0; const soon = () => { if (!waiting) waiting = requestAnimationFrame(() => { waiting = 0; flush(); view.draw(); }); };

  view.painter = {
    get pan() { return hand; }, get faint() { return mode === 'pixel'; },
    down([x, y]) {
      if (hand) return; const p = mode === 'pixel' ? [Math.floor(x), Math.floor(y)] : [Math.floor(x / TS), Math.floor(y / TS)];
      if (mode === 'pixel' && tool === 'gota') { if (p[0] >= 0 && p[1] >= 0 && p[0] < W * TS && p[1] < H * TS) pickColor(p[0], p[1]); return; }
      snap(); stroke = { last: p, box: null };
      if (mode === 'tierra') terrain(p[0], p[1]); else if (mode === 'cosas') put(p[0], p[1], true); else if (tool === 'cubo') pour(p[0], p[1], PX_CHARS[color]); else dot(p[0], p[1], tool === 'goma' ? '.' : PX_CHARS[color]);
      soon(); sheet.refreshFoot();
    },
    move([x, y]) {
      if (!stroke || tool === 'cubo') return; const p = mode === 'pixel' ? [Math.floor(x), Math.floor(y)] : [Math.floor(x / TS), Math.floor(y / TS)]; if (p[0] === stroke.last[0] && p[1] === stroke.last[1]) return;
      between(stroke.last, p, (a, b) => { if (mode === 'tierra') terrain(a, b); else if (mode === 'cosas') put(a, b, false); else dot(a, b, tool === 'goma' ? '.' : PX_CHARS[color]); });
      stroke.last = p; soon();
    },
    up() { if (!stroke) return; if (!view.near && stroke.box) { world.grid = encode(g); view.repaint(stroke.box); ghosts.clear(); } else flush(); stroke = null; sync(); },
    // A second finger moves the map: what the first one did goes back.
    cancel() { if (!stroke) return; stroke = null; back(false); },
    zoom: (d) => zoom(d),
    overlay(ctx, s) {
      if (!view.near) { const t = TS * s; for (const i of ghosts) { ctx.fillStyle = FLAT[g[i]] || '#fff'; ctx.fillRect((i % W) * t, ((i / W) | 0) * t, t, t); } return; }
      if (mode !== 'pixel') return; const z = view.lens, x0 = Math.max(0, Math.floor((view.cam[0] - view.w / 2 / z) / TS)), x1 = Math.min(W, Math.ceil((view.cam[0] + view.w / 2 / z) / TS)), y0 = Math.max(0, Math.floor((view.cam[1] - view.h / 2 / z) / TS)), y1 = Math.min(H, Math.ceil((view.cam[1] + view.h / 2 / z) / TS));
      ctx.fillStyle = 'rgba(42,31,45,.28)'; for (let x = x0; x <= x1; x++) ctx.fillRect(x * TS, y0 * TS, 1 / z, (y1 - y0) * TS); for (let y = y0; y <= y1; y++) ctx.fillRect(x0 * TS, y * TS, (x1 - x0) * TS, 1 / z);
    },
  };
  const sync = () => { tools.querySelector('[data-k="undo"]').disabled = !undo.length; };
  function back(sound = true) {
    const u = undo.pop(); if (!u) return; g.set(u.g); world.things = u.things; world.paint = u.paint; world.grid = encode(g); ghosts.clear();
    view.setThings(world.things); view.repaint([0, 0, W - 1, H - 1]); if (sound) sfx('back'); sync();
  }
  // Terrain is seen from three heights; pixels, through a magnifying glass.
  function zoom(d) { if (mode === 'pixel') { view.lens = Math.max(2, Math.min(6, view.lens + d)); view.clamp(); view.draw(); } else view.setZoom(Math.max(mode === 'cosas' ? 3 : 1, view.zi + d)); }
  function setMode(m) { mode = m; tool = 'lapiz'; hand = false; if (m === 'pixel') { view.zi = 3; view.lens = 3; } else { view.lens = 1; if (m === 'cosas') view.zi = 3; } view.clamp(); view.draw(); panel(); }

  const tools = h('div.toolbar'), pal = h('div.palette'), stage = h('div.paintmap', view.el);
  const tg = (k, ic, name, on, go, off = false) => h('button.toggle', { type: 'button', 'data-k': k, 'aria-label': name, title: name, 'aria-pressed': on == null ? null : String(on), disabled: off, onClick: go }, typeof ic === 'string' ? icon(ic) : ic);
  const use = (t) => () => { tool = t; hand = false; panel(); };
  let shownMode = '';
  function panel() {
    const kits = { tierra: [...[1, 3, 5].map((n) => tg('s' + n, h('i.dotsize', { style: { width: n * 4 + 4 + 'px', height: n * 4 + 4 + 'px' } }), `Pincel ${n}`, !hand && tool === 'lapiz' && size === n, () => { size = n; tool = 'lapiz'; hand = false; panel(); })), tg('cubo', 'cubo', 'Rellenar', !hand && tool === 'cubo', use('cubo'))], cosas: [tg('lapiz', 'pincel', 'Poner', !hand && tool === 'lapiz', use('lapiz')), tg('goma', 'goma', 'Quitar', !hand && tool === 'goma', use('goma'))], pixel: [['lapiz', 'pincel', 'Pintar'], ['goma', 'goma', 'Goma'], ['cubo', 'cubo', 'Rellenar'], ['gota', 'gota', 'Coger color']].map(([k, ic, n]) => tg(k, ic, n, !hand && tool === k, use(k))) };
    tools.replaceChildren(...kits[mode], tg('mano', 'mover', 'Mover el mapa', hand, () => { hand = !hand; panel(); }), tg('undo', 'deshacer', 'Deshacer', null, () => { back(); }, !undo.length));
    const at = shownMode === mode ? pal.scrollLeft : 0; shownMode = mode;
    const own = store.objects().map((o) => 'u:' + o.id), pick = (go) => () => { go(); if (tool !== 'cubo') tool = 'lapiz'; hand = false; panel(); };
    pal.className = 'palette ' + mode;
    pal.replaceChildren(...(mode === 'tierra' ? BRUSHES.map(([c, n]) => h('button', { type: 'button', 'aria-pressed': String(brush === c), onClick: pick(() => { brush = c; }) }, tilePic(c, env), h('span', null, n)))
      : mode === 'cosas' ? [...own, ...THINGS].map((id) => { const p = thingPic(id); return p && h('button', { type: 'button', 'aria-label': propDef(id)?.name || id, title: propDef(id)?.name || id, 'aria-pressed': String(thing === id), onClick: pick(() => { thing = id; }) }, p); }).filter(Boolean)
        : GAME_PAL.map((c, i) => h('button.swatch', { type: 'button', style: { background: c }, 'aria-label': c, 'aria-pressed': String(color === i), onClick: pick(() => { color = i; }) }))));
    pal.scrollLeft = at;
    modes.replaceChildren(...[['tierra', 'Terreno'], ['cosas', 'Cosas'], ['pixel', 'Píxeles']].map(([k, n]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(mode === k), onClick: () => mode !== k && setMode(k) }, n)));
  }
  const modes = h('div.tabs', { role: 'tablist' });

  const sheet = openSheet({
    title: 'Pintar', className: 'paint', top: true,
    guard: async () => !dirty || (await confirmDialog({ title: '¿Salir sin guardar?', text: '', yes: 'Salir', danger: true })),
    render: () => [h('div.paintbox', stage, h('div.paintzoom', h('button.btn', { type: 'button', 'aria-label': 'Acercar', onClick: () => zoom(1) }, '+'), h('button.btn', { type: 'button', 'aria-label': 'Alejar', onClick: () => zoom(-1) }, '−'))), h('div.paintpanel', modes, tools, pal)],
    foot: () => h('button.btn.small.yes', { type: 'button', disabled: !dirty, onClick: () => { store.saveWorld({ grid: encode(g), things: world.things, paint: world.paint, from }); dirty = false; sfx('save'); toast('¡Qué bonito!'); sheet.close(); } }, 'Guardar'),
    onClose: () => view.destroy(),
  });
  panel();
  view.setCity(world, env); view.setData({ places: spots, home: { tx: w0.home.x, ty: w0.home.y, looks: [] } }); view.resize();
  view.cam = nav.map.view.cam.slice(); view.clamp(); view.draw();
  return sheet;
}
