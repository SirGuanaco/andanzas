// The world map: a pin per town you have been to together, and the way into each town's own map.
import * as store from '../store.js';
import { h, openSheet, toast, closeAllSheets, confirmDialog } from '../ui.js';
import { nav } from '../nav.js';
import { INK, rect } from '../pixel/core.js';
import { charCanvas } from '../pixel/sprites.js';
import { drawHeart } from '../pixel/icons.js';
import { pixelText, textWidth } from '../pixel/text.js';
import { worldCanvas, project, sizeOf, LEVELS } from './land.js';
import { makeFrame, inFrame, buildCityMap } from '../map/osm.js';
import { memoryRow } from '../screens/diary.js';
import { sfx } from '../sound.js';

// Places grouped by town; without a town name, by closeness.
export function towns() {
  const s = store.get(), out = [], home = s.city && { name: s.city.name, lat: s.city.lat, lon: s.city.lon, home: true, plans: [] };
  if (home) out.push(home);
  for (const p of store.memories()) {
    const pl = s.places[p.placeId]; if (!pl) continue;
    let t = out.find((q) => Math.hypot(q.lat - pl.lat, (q.lon - pl.lon) * Math.cos((pl.lat * Math.PI) / 180)) < (pl.town && q.town && pl.town !== q.town ? 0.02 : 0.12));
    if (!t) out.push((t = { name: pl.town || pl.name, country: pl.country, town: pl.town, lat: pl.lat, lon: pl.lon, plans: [] }));
    if (!t.town && pl.town) { t.town = pl.town; t.country = pl.country; }
    t.plans.push(p);
  }
  return out;
}

export function openWorld(placeId = null) {
  const list = towns(), cv = document.createElement('canvas'), ctx = cv.getContext('2d'), box = h('div.worldbox', cv), card = h('div.mapcard.panel', { hidden: true });
  cv.className = 'px';
  const start = (placeId && list.find((t) => t.plans.some((p) => p.placeId === placeId))) || list.find((t) => t.home) || { lat: 30, lon: 0 };
  // Everything here is measured in drawn pixels (2 CSS px each).
  let level = 1, cam = project(start.lat, start.lon, level), W = 0, H = 0, f = 0, sel = null;
  const pins = list.map((t) => ({ t, x: 0, y: 0, ox: 0, oy: 0 }));
  const place = () => { for (const p of pins) { const q = project(p.t.lat, p.t.lon, level); p.x = q[0]; p.y = q[1]; p.ox = p.oy = 0; } spread(); };
  // Pins that would overlap are nudged apart.
  function spread() { for (let k = 0; k < 24; k++) for (const a of pins) for (const b of pins) { if (a === b) continue; const dx = a.x + a.ox - b.x - b.ox, dy = a.y + a.oy - b.y - b.oy, d = Math.hypot(dx, dy) || 0.1, min = a.t.home || b.t.home ? 25 : 14; if (d < min) { const m = (min - d) / 4, ux = (dx || Math.sin(a.x)) / d, uy = (dy || Math.cos(a.y)) / d; a.ox += ux * m; a.oy += uy * m; b.ox -= ux * m; b.oy -= uy * m; } } }
  const clamp = () => { const [ww, wh] = sizeOf(level), mx = W / 2, my = H / 2; cam[0] = W >= ww ? ww / 2 : Math.max(mx, Math.min(ww - mx, cam[0])); cam[1] = H >= wh ? wh / 2 : Math.max(my, Math.min(wh - my, cam[1])); };
  function draw() {
    if (!W) return;
    const ox = Math.round(W / 2 - cam[0]), oy = Math.round(H / 2 - cam[1]), couple = store.couplePeople();
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.fillStyle = '#4A9AD6'; ctx.fillRect(0, 0, W, H); ctx.drawImage(worldCanvas(level), ox, oy);
    const sorted = [...pins].sort((a, b) => a.y - b.y), X = (p) => ox + Math.round(p.x + p.ox), Y = (p) => oy + Math.round(p.y + p.oy);
    for (const p of sorted) {
      ctx.setTransform(1, 0, 0, 1, X(p), Y(p));
      if (p.t.home) { couple.forEach((c, i) => { const x = couple.length > 1 ? i * 13 - 6 : 0; ctx.fillStyle = 'rgba(42,31,45,.3)'; ctx.fillRect(x - 6, 0, 12, 2); ctx.drawImage(charCanvas(c.look, { bob: Math.floor((f + i * 3) / 4) % 2 || undefined }), x - 12, -30); }); if (sel === p) drawHeart(ctx, -5, -41); } else { const up = sel === p ? Math.floor(f / 2) % 2 : 0; ctx.fillStyle = 'rgba(42,31,45,.3)'; ctx.fillRect(-4, 0, 8, 1); rect(ctx, -6, -17 - up, 12, 13, INK); rect(ctx, -7, -16 - up, 14, 11, INK); rect(ctx, -6, -16 - up, 12, 11, sel === p ? '#F7CF4A' : '#FFF6E3'); rect(ctx, -2, -4 - up, 4, 2, INK); rect(ctx, -1, -2 - up, 2, 2, INK); drawHeart(ctx, -5, -15 - up); }
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0); if (!level) return;
    // Names go under, over or beside their pin: wherever they cover nothing.
    const taken = pins.map((p) => (p.t.home ? [X(p) - 18, Y(p) - 30, 36, 32, p] : [X(p) - 7, Y(p) - 17, 14, 19, p]));
    const hits = (x, y, w, ht, p) => taken.some((t) => t[4] !== p && x < t[0] + t[2] + 1 && x + w + 1 > t[0] && y < t[1] + t[3] + 1 && y + ht + 1 > t[1]);
    for (const p of [...pins].sort((a, b) => (b === sel) - (a === sel) || !!b.t.home - !!a.t.home || b.t.plans.length - a.t.plans.length)) {
      const w = textWidth(p.t.name, 'mini') + 5, half = p.t.home ? 20 : 9, top = p.t.home ? 43 : 29, mid = p.t.home ? 14 : 13;
      const spot = [[-(w >> 1), 4], [-(w >> 1), -top], [half, -mid], [-half - w, -mid]].map(([a, b]) => [X(p) + a, Y(p) + b]).find(([x, y]) => !hits(x, y, w, 11, p));
      if (!spot) continue;
      const [x, y] = spot; taken.push([x, y, w, 11, null]);
      rect(ctx, x, y, w, 11, INK); rect(ctx, x + 1, y + 1, w - 2, 9, '#FFF6E3'); pixelText(ctx, p.t.name, x + 3, y + 8, 'mini', INK);
    }
  }
  function resize() { const w = Math.ceil(box.clientWidth / 2), ht = Math.ceil(box.clientHeight / 2); if (!w || !ht) return; W = w; H = ht; cv.width = W; cv.height = H; cv.style.width = W * 2 + 'px'; cv.style.height = H * 2 + 'px'; place(); clamp(); draw(); }
  const zoom = (d, at = [W / 2, H / 2]) => { const n = Math.max(0, Math.min(LEVELS.length - 1, level + d)); if (n === level) return; const k = LEVELS[n] / LEVELS[level]; cam = [(cam[0] + at[0] - W / 2) * k - at[0] + W / 2, (cam[1] + at[1] - H / 2) * k - at[1] + H / 2]; level = n; place(); clamp(); draw(); };
  const pts = new Map(), at = (e) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H]; }; let moved = 0, pinch = 0;
  cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, at(e)); moved = 0; pinch = 0; });
  cv.addEventListener('pointermove', (e) => {
    const o = pts.get(e.pointerId); if (!o) return; const n = at(e); pts.set(e.pointerId, n); moved += Math.abs(n[0] - o[0]) + Math.abs(n[1] - o[1]);
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (!pinch) pinch = d; else if (d / pinch > 1.45 || d / pinch < 0.69) { zoom(d > pinch ? 1 : -1, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]); pinch = d; } return; }
    cam[0] -= n[0] - o[0]; cam[1] -= n[1] - o[1]; clamp(); draw();
  });
  const up = (e) => { if (pts.size === 1 && moved < 4 && e.type === 'pointerup') { const q = at(e), hit = pins.map((p) => [Math.hypot(W / 2 + p.x + p.ox - cam[0] - q[0], H / 2 + p.y + p.oy - cam[1] - 9 - q[1]), p]).sort((a, b) => a[0] - b[0])[0]; pick(hit && hit[0] < 17 ? hit[1] : null); } pts.delete(e.pointerId); pinch = 0; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  let wheel = 0; cv.addEventListener('wheel', (e) => { e.preventDefault(); if (performance.now() - wheel < 220) return; wheel = performance.now(); zoom(e.deltaY < 0 ? 1 : -1, at(e)); }, { passive: false });

  function pick(p) {
    sel = p; draw(); if (!p) { card.hidden = true; return; }
    sfx('tap'); const t = p.t, s = store.get(), own = Object.values(s.cities).find((c) => inFrame(makeFrame(c.lat, c.lon), t.lat, t.lon));
    const go = (id) => { closeAllSheets(); setTimeout(() => { nav.go('mapa'); nav.map.showCity(id); }, 220); };
    card.replaceChildren(h('button.btn.close', { type: 'button', 'aria-label': 'Cerrar', onClick: () => pick(null) }, '×'), h('div.in', h('h3', { style: { marginRight: '40px' } }, t.name),
      h('p.small.muted', null, [t.country, `${t.plans.length} ${t.plans.length === 1 ? 'plan' : 'planes'}`].filter(Boolean).join(' · ')),
      h('div.row.wrap', { style: { marginTop: '10px' } }, t.plans.length ? h('button.btn.small.grow', { type: 'button', onClick: () => openTown(t) }, 'Recuerdos') : null,
        h('button.btn.small.yes.grow', { type: 'button', onClick: () => (t.home ? go(null) : own ? go(own.id) : drawTown(t, go)) }, t.home || own ? 'Ver mapa' : 'Dibujar mapa'))));
    card.hidden = false;
  }
  async function drawTown(t, go) {
    card.replaceChildren(h('div.in', h('h3', null, t.name), h('div.bar', { style: { margin: '12px 0 6px' } }, h('i'))));
    try { const c = await buildCityMap(t.name, t.lat, t.lon, () => {}); const id = store.saveCityMap(c); sfx('win'); go(id); } catch { toast('No se pudo dibujar'); pick(pins.find((p) => p.t === t)); }
  }
  const sheet = openSheet({ tema: 'viaje', title: 'Mundo', className: 'world', render: () => [box, h('div.mapbtns', h('button.btn', { type: 'button', 'aria-label': 'Acercar', onClick: () => zoom(1) }, '+'), h('button.btn', { type: 'button', 'aria-label': 'Alejar', onClick: () => zoom(-1) }, '−')), h('div.worldstats', h('span.chip', null, `${list.length} ${list.length === 1 ? 'ciudad' : 'ciudades'}`)), card] });
  const timer = setInterval(() => { if (cv.isConnected && !document.hidden) { f++; draw(); } }, 200), ro = new ResizeObserver(resize); ro.observe(box);
  sheet.onClose = () => { clearInterval(timer); ro.disconnect(); };
  if (placeId) setTimeout(() => pick(pins.find((p) => p.t.plans.some((q) => q.placeId === placeId)) || null), 60);
  return sheet;
}
function openTown(t) {
  const own = Object.values(store.get().cities).find((c) => inFrame(makeFrame(c.lat, c.lon), t.lat, t.lon));
  const sheet = openSheet({ title: t.name, render: () => [h('div.list', t.plans.filter((p) => store.get().plans[p.id]).map(memoryRow)), own && !t.home ? h('button.btn.small.ghost', { type: 'button', style: { marginTop: '18px' }, onClick: async () => { if (await confirmDialog({ title: '¿Quitar el mapa de esta ciudad?', text: '', yes: 'Quitar' })) { store.deleteCityMap(own.id); nav.map.showCity(null); sheet.close(); } } }, 'Quitar mapa') : null] });
}
