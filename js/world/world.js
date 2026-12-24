// The world map: a pin per town you have been to together, and the way into each town's own map.
import * as store from '../store.js';
import { h, openSheet, toast, closeAllSheets, confirmDialog } from '../ui.js';
import { nav } from '../nav.js';
import { INK, rect } from '../pixel/core.js';
import { charCanvas } from '../pixel/sprites.js';
import { drawHeart } from '../pixel/icons.js';
import { worldCanvas, project, WW, WH } from './land.js';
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
  cv.className = 'px'; const map = worldCanvas();
  const start = (placeId && list.find((t) => t.plans.some((p) => p.placeId === placeId))) || list.find((t) => t.home) || { lat: 30, lon: 0 };
  let cam = project(start.lat, start.lon), z = 2, W = 0, H = 0, f = 0, sel = null;
  const pins = list.map((t) => { const [x, y] = project(t.lat, t.lon); return { t, x, y, ox: 0, oy: 0 }; });
  // Pins that would overlap are nudged apart.
  function spread() { for (const p of pins) p.ox = p.oy = 0; for (let k = 0; k < 24; k++) for (const a of pins) for (const b of pins) { if (a === b) continue; const dx = (a.x + a.ox - b.x - b.ox) * z, dy = (a.y + a.oy - b.y - b.oy) * z, d = Math.hypot(dx, dy) || 0.1, min = a.t.home || b.t.home ? 46 : 26; if (d < min) { const m = ((min - d) / 2 / z) * 0.5; a.ox += ((dx || Math.sin(a.x)) / d) * m; a.oy += ((dy || Math.cos(a.y)) / d) * m; b.ox -= ((dx || Math.sin(a.x)) / d) * m; b.oy -= ((dy || Math.cos(a.y)) / d) * m; } } }
  const clamp = () => { const mx = W / 2 / z, my = H / 2 / z; cam[0] = mx * 2 >= WW ? WW / 2 : Math.max(mx, Math.min(WW - mx, cam[0])); cam[1] = my * 2 >= WH ? WH / 2 : Math.max(my, Math.min(WH - my, cam[1])); };
  function draw() {
    if (!W) return;
    const dpr = cv.width / W; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.fillStyle = '#5FB2E6'; ctx.fillRect(0, 0, cv.width, cv.height);
    const ox = Math.round((W / 2 - cam[0] * z) * dpr), oy = Math.round((H / 2 - cam[1] * z) * dpr); ctx.drawImage(map, ox, oy, WW * z * dpr, WH * z * dpr);
    const k = 2 * dpr, couple = store.couplePeople();
    for (const p of [...pins].sort((a, b) => a.y - b.y)) {
      const X = ox + (p.x + p.ox) * z * dpr, Y = oy + (p.y + p.oy) * z * dpr; ctx.setTransform(k, 0, 0, k, Math.round(X), Math.round(Y));
      if (p.t.home) { couple.forEach((c, i) => ctx.drawImage(charCanvas(c.look, { bob: Math.floor((f + i * 3) / 4) % 2 || undefined }), -18 + i * 12, -29)); if (sel === p) drawHeart(ctx, -5, -40); } else { const up = sel === p ? Math.floor(f / 2) % 2 : 0; rect(ctx, -6, -16 - up, 12, 11, INK); rect(ctx, -5, -15 - up, 10, 9, sel === p ? '#F7CF4A' : '#FFF6E3'); rect(ctx, -2, -5 - up, 4, 2, INK); rect(ctx, -1, -3 - up, 2, 2, INK); drawHeart(ctx, -5, -14 - up); }
    }
    if (z >= 4) { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.font = '12px Silkscreen, monospace'; ctx.textAlign = 'center'; for (const p of pins) { const x = W / 2 + (p.x + p.ox - cam[0]) * z, y = H / 2 + (p.y + p.oy - cam[1]) * z + 14; const w = ctx.measureText(p.t.name).width; ctx.fillStyle = 'rgba(255,246,227,.85)'; ctx.fillRect(x - w / 2 - 3, y - 10, w + 6, 14); ctx.fillStyle = INK; ctx.fillText(p.t.name, x, y); } }
  }
  function resize() { const r = box.getBoundingClientRect(); if (!r.width) return; W = r.width; H = r.height; const d = Math.min(3, window.devicePixelRatio || 1); cv.width = W * d; cv.height = H * d; cv.style.width = W + 'px'; cv.style.height = H + 'px'; z = Math.max(z, H / WH, 1); clamp(); spread(); draw(); }
  const zoom = (k, at = [W / 2, H / 2]) => { const n = Math.max(Math.max(H / WH, W / WW), Math.min(8, z * k)), wx = cam[0] + (at[0] - W / 2) / z, wy = cam[1] + (at[1] - H / 2) / z; z = n; cam = [wx - (at[0] - W / 2) / z, wy - (at[1] - H / 2) / z]; clamp(); spread(); draw(); };
  const pts = new Map(); let moved = 0, last = 0;
  cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.offsetX, e.offsetY]); moved = 0; last = 0; });
  cv.addEventListener('pointermove', (e) => { const o = pts.get(e.pointerId); if (!o) return; const n = [e.offsetX, e.offsetY]; pts.set(e.pointerId, n); moved += Math.abs(n[0] - o[0]) + Math.abs(n[1] - o[1]); if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (last) zoom(d / last, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]); last = d; return; } cam[0] -= (n[0] - o[0]) / z; cam[1] -= (n[1] - o[1]) / z; clamp(); draw(); });
  const up = (e) => { if (pts.size === 1 && moved < 8 && e.type === 'pointerup') { const hit = pins.map((p) => [Math.hypot(W / 2 + (p.x + p.ox - cam[0]) * z - e.offsetX, H / 2 + (p.y + p.oy - cam[1]) * z - 18 - e.offsetY), p]).sort((a, b) => a[0] - b[0])[0]; pick(hit && hit[0] < 32 ? hit[1] : null); } pts.delete(e.pointerId); last = 0; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', (e) => { e.preventDefault(); zoom(e.deltaY < 0 ? 1.25 : 0.8, [e.offsetX, e.offsetY]); }, { passive: false });

  function pick(p) {
    sel = p; draw(); if (!p) { card.hidden = true; return; }
    sfx('tap'); const t = p.t, s = store.get(), own = Object.values(s.cities).find((c) => inFrame(makeFrame(c.lat, c.lon), t.lat, t.lon));
    const go = (id) => { closeAllSheets(); setTimeout(() => { nav.go('mapa'); nav.map.showCity(id); }, 220); };
    card.replaceChildren(h('button.close', { type: 'button', 'aria-label': 'Cerrar', onClick: () => pick(null) }, '×'), h('h3', { style: { marginRight: '30px' } }, t.name),
      h('p.muted', null, [t.country, `${t.plans.length} ${t.plans.length === 1 ? 'plan' : 'planes'}`].filter(Boolean).join(' · ')),
      h('div.row.wrap', { style: { marginTop: '12px' } }, t.plans.length ? h('button.btn.small.grow', { type: 'button', onClick: () => openTown(t) }, 'Recuerdos') : null,
        h('button.btn.small.yes.grow', { type: 'button', onClick: () => (t.home ? go(null) : own ? go(own.id) : drawTown(t, go)) }, t.home || own ? 'Ver mapa' : 'Dibujar mapa')));
    card.hidden = false;
  }
  async function drawTown(t, go) {
    card.replaceChildren(h('h3', null, t.name), h('div.bar', { style: { margin: '12px 0' } }, h('i')));
    try { const c = await buildCityMap(t.name, t.lat, t.lon, () => {}); const id = store.saveCityMap(c); sfx('win'); go(id); } catch { toast('No se pudo dibujar'); pick(pins.find((p) => p.t === t)); }
  }
  const sheet = openSheet({ title: 'Mundo', className: 'world', render: () => [box, h('div.mapbtns', h('button.btn', { type: 'button', 'aria-label': 'Acercar', onClick: () => zoom(1.5) }, '+'), h('button.btn', { type: 'button', 'aria-label': 'Alejar', onClick: () => zoom(1 / 1.5) }, '−')), h('div.worldstats', h('span.chip', null, `${list.length} ${list.length === 1 ? 'ciudad' : 'ciudades'}`)), card] });
  const timer = setInterval(() => { if (cv.isConnected && !document.hidden) { f++; draw(); } }, 200), ro = new ResizeObserver(resize); ro.observe(box);
  sheet.onClose = () => { clearInterval(timer); ro.disconnect(); };
  if (placeId) setTimeout(() => pick(pins.find((p) => p.t.plans.some((q) => q.placeId === placeId)) || null), 60);
  return sheet;
}
function openTown(t) {
  const own = Object.values(store.get().cities).find((c) => inFrame(makeFrame(c.lat, c.lon), t.lat, t.lon));
  const sheet = openSheet({ title: t.name, render: () => [h('div.list', t.plans.filter((p) => store.get().plans[p.id]).map(memoryRow)), own && !t.home ? h('button.btn.small.ghost', { type: 'button', style: { marginTop: '18px' }, onClick: async () => { if (await confirmDialog({ title: '¿Quitar el mapa de esta ciudad?', text: '', yes: 'Quitar' })) { store.deleteCityMap(own.id); nav.map.showCity(null); sheet.close(); } } }, 'Quitar mapa') : null] });
}
