// Pixel editor for your own objects.
import * as store from '../store.js';
import { h, icon, openSheet, toast, confirmDialog } from '../ui.js';
import { INK, canvas } from '../pixel/core.js';
import { PX_CHARS, propCanvas } from '../scene/props.js';
import { trim, fromCanvas } from './pixelate.js';
import { sfx } from '../sound.js';

export const GAME_PAL = ['#2A1F2D', '#4A3B4C', '#8E8AA0', '#C9C2D8', '#FFFFFF', '#FFF6E3', '#F3D9A8', '#D9A45E', '#B57B4E', '#8A5A3C', '#5E3A2A', '#F6CFB4', '#D99A78', '#7A2A2A', '#B8443D', '#E05A4F', '#F27BA0', '#F9C0D0', '#F09A4A', '#F7CF4A', '#FBE79A', '#A6DB82', '#6BB05A', '#3E8E57', '#23583F', '#3FA39A', '#8CDCCB', '#BDE6FA', '#4FB8E8', '#5B7FD0', '#3A4A8A', '#8E6CC8', '#C9A8E8'];
export const LAYER_NAMES = [['floor', 'Suelo'], ['top', 'Mesa'], ['wall', 'Pared'], ['rug', 'Alfombra'], ['hang', 'Techo']];
const TOOLS = [['lapiz', 'taller', 'Lápiz'], ['goma', 'goma', 'Goma'], ['cubo', 'cubo', 'Rellenar'], ['gota', 'gota', 'Coger color'], ['mover', 'mover', 'Mover']];
const SIZES = [16, 24, 32, 48];

const place = (o, n) => {   // centres pixels in an n×n grid
  const g = new Array(n * n).fill(null), dx = Math.floor((n - o.w) / 2), dy = n - o.h - (n > o.h ? 1 : 0);
  for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) { const c = o.pal[PX_CHARS.indexOf(o.px[y * o.w + x])], X = x + dx, Y = y + dy; if (c && X >= 0 && Y >= 0 && X < n && Y < n) g[Y * n + X] = c; }
  return g;
};
const fit = (o) => SIZES.find((s) => s >= Math.max(o.w, o.h)) || 48;

// from: { w, h, pal, px } to start from; item: an object already saved.
export function openDraw({ item = null, from = null, onSaved = null } = {}) {
  const src = item || from;
  let n = src ? fit(src) : 24, g = src ? place(src, n) : new Array(n * n).fill(null);
  let tool = 'lapiz', color = GAME_PAL[15], mirror = false, name = item?.name || '', layer = item?.layer || 'floor', dirty = !!from;
  const undo = [], redo = [];
  const [cv, ctx] = canvas(n, n); cv.className = 'drawgrid';
  const S = 16;

  function paint() {
    cv.width = n * S; cv.height = n * S;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { ctx.fillStyle = g[y * n + x] || ((x + y) % 2 ? '#EDE4F4' : '#FFFFFF'); ctx.fillRect(x * S, y * S, S, S); }
    // the outline the engine will add by itself
    ctx.fillStyle = 'rgba(42,31,45,.35)';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!g[y * n + x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => x + a >= 0 && x + a < n && y + b >= 0 && y + b < n && g[(y + b) * n + x + a])) ctx.fillRect(x * S + 5, y * S + 5, 6, 6);
    ctx.fillStyle = 'rgba(42,31,45,.1)'; for (let k = 1; k < n; k++) { ctx.fillRect(k * S, 0, 1, n * S); ctx.fillRect(0, k * S, n * S, 1); }
    if (mirror) { ctx.fillStyle = 'rgba(224,90,79,.7)'; ctx.fillRect((n * S) / 2 - 1, 0, 2, n * S); }
  }
  const snap = () => { undo.push([n, g.slice()]); if (undo.length > 60) undo.shift(); redo.length = 0; dirty = true; };
  const set = (x, y, c) => { if (x < 0 || y < 0 || x >= n || y >= n) return; g[y * n + x] = c; if (mirror) g[y * n + (n - 1 - x)] = c; };
  const line = (a, b, c) => { const k = Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), 1); for (let i = 0; i <= k; i++) set(Math.round(a[0] + ((b[0] - a[0]) * i) / k), Math.round(a[1] + ((b[1] - a[1]) * i) / k), c); };
  const fill = (x, y, c) => { const o = g[y * n + x]; if (o === c) return; const st = [[x, y]]; while (st.length) { const [a, b] = st.pop(); if (a < 0 || b < 0 || a >= n || b >= n || g[b * n + a] !== o) continue; g[b * n + a] = c; st.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]); } };
  let last = null, start = null, base = null;
  const at = (e) => { const r = cv.getBoundingClientRect(); return [Math.floor(((e.clientX - r.left) / r.width) * n), Math.floor(((e.clientY - r.top) / r.height) * n)]; };
  cv.addEventListener('pointerdown', (e) => {
    e.preventDefault(); cv.setPointerCapture(e.pointerId); const p = at(e);
    if (tool === 'gota') { const c = g[p[1] * n + p[0]]; if (c) { color = c; tool = 'lapiz'; sheet.refresh(); } return; }
    snap(); last = p; start = p; base = g.slice();
    if (tool === 'cubo') { fill(p[0], p[1], color); sfx('place'); last = null; } else if (tool !== 'mover') { set(p[0], p[1], tool === 'goma' ? null : color); sfx('step'); }
    paint(); sheet.refreshFoot();
  });
  cv.addEventListener('pointermove', (e) => {
    if (!last) return; const p = at(e); if (p[0] === last[0] && p[1] === last[1]) return;
    if (tool === 'mover') { const dx = p[0] - start[0], dy = p[1] - start[1]; g = g.map((_, i) => { const x = (i % n) - dx, y = ((i / n) | 0) - dy; return x < 0 || y < 0 || x >= n || y >= n ? null : base[y * n + x]; }); } else line(last, p, tool === 'goma' ? null : color);
    last = p; paint();
  });
  const end = () => { last = null; }; cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);

  const step = (a, b) => { if (!a.length) return; b.push([n, g.slice()]); [n, g] = a.pop(); paint(); sheet.refresh(); };
  const resize = (k) => { if (k === n) return; snap(); const o = pack(); n = k; g = o ? place(o.w > n || o.h > n ? cropTo(o, n) : o, n) : new Array(n * n).fill(null); paint(); sheet.refresh(); };
  const cropTo = (o, k) => { const w = Math.min(o.w, k), ht = Math.min(o.h, k); let px = ''; for (let y = o.h - ht; y < o.h; y++) px += o.px.slice(y * o.w, y * o.w + w); return { ...o, w, h: ht, px }; };
  function pack() {
    const pal = [], ix = new Map(); let px = '';
    for (const c of g) { if (!c) { px += '.'; continue; } if (!ix.has(c)) { if (pal.length >= 64) { px += PX_CHARS[0]; continue; } ix.set(c, pal.length); pal.push(c); } px += PX_CHARS[ix.get(c)]; }
    return trim({ w: n, h: n, pal, px });
  }

  const sheet = openSheet({
    title: item ? item.name || 'Objeto' : 'Nuevo objeto', className: 'draw',
    render: () => [
      h('div.toolbar', TOOLS.map(([k, t, l]) => h('button.toggle', { type: 'button', 'aria-label': l, title: l, 'aria-pressed': String(tool === k), onClick: () => { tool = k; sheet.refresh(); } }, icon(t))),
        h('button.toggle', { type: 'button', 'aria-label': 'Espejo', title: 'Espejo', 'aria-pressed': String(mirror), onClick: () => { mirror = !mirror; paint(); sheet.refresh(); } }, icon('girar')),
        h('button.toggle', { type: 'button', 'aria-label': 'Deshacer', title: 'Deshacer', disabled: !undo.length, onClick: () => step(undo, redo) }, icon('deshacer')),
        h('button.toggle', { type: 'button', 'aria-label': 'Rehacer', title: 'Rehacer', disabled: !redo.length, onClick: () => step(redo, undo) }, icon('rehacer'))),
      cv,
      h('div.swatches.pal', [...new Set([color, ...g.filter(Boolean), ...GAME_PAL])].slice(0, 48).sort((a, b) => ord(a) - ord(b)).map((c) => h('button.swatch', { type: 'button', style: { background: c }, 'aria-label': c, 'aria-pressed': String(c === color), onClick: () => { color = c; if (tool === 'goma' || tool === 'gota') tool = 'lapiz'; sheet.refresh(); } })),
        h('label.swatch.more', { title: 'Otro color' }, '+', h('input', { type: 'color', value: color, 'aria-label': 'Otro color', onChange: (e) => { color = e.target.value; tool = 'lapiz'; sheet.refresh(); } }))),
      h('div.row', { style: { marginTop: '16px' } },
        h('input.input.grow', { value: name, placeholder: 'Nombre', 'aria-label': 'Nombre', maxlength: 24, onInput: (e) => { name = e.target.value; dirty = true; } })),
      h('div.seg', { style: { marginTop: '12px' } }, LAYER_NAMES.map(([k, t]) => h('button.toggle', { type: 'button', 'aria-pressed': String(layer === k), onClick: () => { layer = k; dirty = true; sheet.refresh(); } }, t))),
      h('div.seg', { style: { marginTop: '12px' } }, SIZES.map((k) => h('button.toggle', { type: 'button', 'aria-pressed': String(n === k), onClick: () => resize(k) }, `${k}×${k}`))),
      item ? h('button.btn.small.danger', { type: 'button', style: { marginTop: '22px' }, onClick: async () => { if (await confirmDialog({ title: '¿Borrar este objeto?', text: '', yes: 'Borrar', danger: true })) { store.deleteStuff(item.id); dirty = false; sheet.close(); } } }, 'Borrar') : null,
    ],
    top: true, foot: () => h('button.btn.small.yes', { type: 'button', disabled: !g.some(Boolean), onClick: () => {
      const o = pack(); if (!o) return;
      const id = store.saveStuff({ ...(item ? { id: item.id } : {}), kind: 'object', name: name.trim() || 'Objeto', layer, ...o });
      sfx('save'); toast('Guardado'); sheet.close(); onSaved && setTimeout(() => onSaved(id), 230);
    } }, 'Guardar'),
  });
  paint();
  return sheet;
}
const ord = (c) => { const i = GAME_PAL.indexOf(c); return i < 0 ? -1 : i; };
export const copyOf = (id, colors) => { const cv = propCanvas(id, colors, { moment: 'tarde' }), o = fromCanvas(cv); return trim(stripInk(o)); };
// Takes away the outer outline, because the engine draws it again.
function stripInk(o) {
  const ink = PX_CHARS[o.pal.indexOf(INK.toLowerCase())]; if (!ink) return o;
  const a = [...o.px], at = (x, y) => (x < 0 || y < 0 || x >= o.w || y >= o.h ? '.' : o.px[y * o.w + x]);
  for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) if (at(x, y) === ink && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([p, q]) => at(x + p, y + q) === '.')) a[y * o.w + x] = '.';
  return { ...o, px: a.join('') };
}
