// The city from afar. Not the near map made small, but drawn again with tiles of 8, 4 or 2 pixels,
// so its pixels are as big as everybody else's.
import { canvas, rect, px, hash, INK } from '../pixel/core.js';
import { pen, lt, dk, mix } from '../pixel/paint.js';
import { T, CITY, STREET, civic } from './osm.js';
import { lots, LEAVES, ROOFS, WALLS, COLORS as C, SLAB } from './render.js';

export function renderFar(city, { moment = 'mañana', season = 'verano' } = {}, ts = 8) {
  const W = city.w, H = city.h, { g } = civic(city), night = moment === 'noche', [cv, ctx] = canvas(W * ts, H * ts), p = pen(ctx);
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? T.GRASS : g[y * W + x]);
  const tone = season === 'otono' ? '#E2C46E' : season === 'invierno' ? '#B9C9A8' : null, tint = (c) => (tone ? mix(c, tone, 0.28) : c), leaf = LEAVES[season];
  const BASE = { [T.PARK]: tint(C.park), [T.FOREST]: tint(C.forest), [T.MEADOW]: tint(C.meadow), [T.WATER]: C.water, [T.SAND]: C.sand, [T.ROAD]: ts > 2 ? C.road : '#CFC8DA', [T.PATH]: C.walk, [CITY]: SLAB, [STREET]: '#BDB7C8', [T.PLAZA]: C.stone, [T.PITCH]: C.pitch, [T.BRIDGE]: C.plank, [T.BUILDING]: '#D9C2A8' }, grass = tint(C.grass), trees = [];
  for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) {
    const c = g[ty * W + tx], x = tx * ts, y = ty * ts, h = hash(tx, ty), n = (a, b) => at(tx + a, ty + b);
    let base = BASE[c] || grass;
    if (c === T.FARM) base = [['#C9D98A', '#B0C46A'], ['#E6CF7E', '#D4B95E'], ['#A9CC74', '#90B65C']][(Math.floor(tx / 5) + Math.floor(ty / 4)) % 3][ts > 2 ? 0 : ty % 2];
    rect(ctx, x, y, ts, ts, base);
    if (ts === 2) { if (c === T.FOREST && h < 0.4) px(ctx, x + (h < 0.2 ? 0 : 1), y, dk(leaf[0], 0.9)); else if (c === T.PARK && h < 0.16) px(ctx, x, y, leaf[0]); else if (c === T.WATER && h < 0.05) rect(ctx, x, y, 2, 1, lt(C.water, 1.3)); continue; }
    if (c === T.FARM) { for (let k = 0; k < ts; k += 4) rect(ctx, x, y + k + 2, ts, 1, dk(base, 0.86)); continue; }
    if (c === T.WATER) {
      const land = (a, b) => { const q = n(a, b); return q !== T.WATER && q !== T.BRIDGE; };
      if (h < 0.12) rect(ctx, x + 1, y + (ts >> 1), ts > 4 ? 4 : 2, 1, lt(C.water, 1.3));
      if (land(0, -1)) { rect(ctx, x, y, ts, 1, '#3E6E96'); if (ts > 4) rect(ctx, x, y + 1, ts, 1, C.foam); } if (land(0, 1)) rect(ctx, x, y + ts - 1, ts, 1, C.foam); if (land(-1, 0)) rect(ctx, x, y, 1, ts, C.foam); if (land(1, 0)) rect(ctx, x + ts - 1, y, 1, ts, C.foam);
      continue;
    }
    if (c === T.ROAD) { const paved = (q) => q === T.ROAD || q === T.PATH || q === T.PLAZA || q === T.BRIDGE || q === STREET; if (ts > 4) { if (!paved(n(0, -1))) rect(ctx, x, y, ts, 1, C.walk); if (!paved(n(0, 1))) rect(ctx, x, y + 7, ts, 1, C.walk); if (!paved(n(-1, 0))) rect(ctx, x, y, 1, ts, C.walk); if (!paved(n(1, 0))) rect(ctx, x + 7, y, 1, ts, C.walk); } continue; }
    if (c === T.PLAZA) { if ((tx + ty) % 2) rect(ctx, x, y, ts, ts, C.stoned); continue; }
    if (c === T.PITCH) { if (n(0, -1) !== c) rect(ctx, x, y, ts, 1, '#FFFFFF'); if (n(0, 1) !== c) rect(ctx, x, y + ts - 1, ts, 1, '#FFFFFF'); if (n(-1, 0) !== c) rect(ctx, x, y, 1, ts, '#FFFFFF'); if (n(1, 0) !== c) rect(ctx, x + ts - 1, y, 1, ts, '#FFFFFF'); continue; }
    if (c === T.BRIDGE) { for (let k = 1; k < ts; k += 3) rect(ctx, x + k, y, 1, ts, C.plankd); continue; }
    if (c === CITY && h < 0.1) trees.push([x, y, leaf[Math.floor(h * 60) % 3]]);
    if (c === T.PATH || c === T.BUILDING || c === CITY || c === STREET) continue;
    if (h > 0.9) rect(ctx, x + 1 + Math.floor(h * 97) % 3, y + 2, 2, 1, dk(base, 0.85));
    const dense = c === T.FOREST ? 0.62 : c === T.PARK ? 0.3 : c === T.MEADOW || c === T.SAND ? 0 : 0.03;
    if (h < dense) trees.push([x, y, leaf[Math.floor(h * 60) % 3]]);
  }
  const wins = [];
  if (ts === 2) for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) { if (at(tx, ty) === T.BUILDING) { const r = ROOFS[Math.floor(hash(tx >> 1, ty >> 1, 23) * 97) % ROOFS.length]; rect(ctx, tx * 2, ty * 2, 2, 2, mix(r, '#D9C2A8', 0.35)); if (at(tx, ty + 1) !== T.BUILDING) rect(ctx, tx * 2, ty * 2 + 1, 2, 1, '#8A7484'); if (night && hash(tx, ty, 4) < 0.16) wins.push([tx * 2, ty * 2, 1, 1]); } }
  else for (const b of lots(g, W, H)) {
    const x = b.x * ts, y = b.y * ts, w = b.w * ts, h = b.h * ts, roof = ROOFS[Math.floor(b.k * 97) % ROOFS.length], wall = WALLS[Math.floor(b.k * 53) % WALLS.length], f = ts > 4 ? (b.h > 1 ? 7 : 4) : 2;
    if (ts > 4) {
      p.r(x, y, w + 1, h + 1, INK).r(x + 1, y + 1, w - 1, h - f, roof).r(x + 1, y + 1, w - 1, 1, lt(roof, 1.25)); for (let a = 3; a < h - f; a += 3) p.r(x + 1, y + a, w - 1, 1, dk(roof, 0.84));
      p.r(x + 1, y + h - f, w - 1, 1, INK).r(x + 1, y + h - f + 1, w - 1, f - 2, wall);
      for (let a = 2; a < w - 2; a += 4) if (f > 4) { p.r(x + a, y + h - f + 2, 2, 2, '#6E9FC0'); wins.push([x + a, y + h - f + 2, 2, 2]); }
    } else p.r(x, y, w, h, dk(roof, 0.62)).r(x, y, w - 1, h - 1, roof).r(x, y, w - 1, 1, lt(roof, 1.2)).r(x, y + h - f, w - 1, 1, wall);
  }
  for (const [x, y, c] of trees.sort((a, b) => a[1] - b[1])) {
    if (ts > 4) p.r(x + 2, y - 4, 4, 1, INK).r(x + 1, y - 3, 6, 8, INK).r(x, y - 2, 8, 6, INK).r(x + 2, y - 3, 4, 7, dk(c, 0.8)).r(x + 1, y - 2, 6, 5, dk(c, 0.8)).r(x + 2, y - 3, 3, 4, c).r(x + 1, y - 2, 4, 3, c).r(x + 2, y - 2, 2, 1, lt(c, 1.3)).r(x + 3, y + 5, 2, 2, '#6E4630'); else p.r(x, y, 4, 3, dk(c, 0.62)).r(x, y, 3, 2, c).p(x + 1, y + 3, '#6E4630');
  }
  if (moment === 'tarde' || night) { ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = night ? '#9498DA' : '#FFE2C4'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.globalCompositeOperation = 'source-over'; }
  if (moment !== 'mañana') for (const [x, y, w, h] of wins) if (ts === 2 || hash(x, y, 41) < (night ? 0.5 : 0.25)) rect(ctx, x, y, w, h, '#FCE08A');
  return cv;
}

// The mist, with the same colours as up close.
export function farFog(city, mask, night, ts) {
  const W = city.w, H = city.h, [cv, ctx] = canvas(W * ts, H * ts), F = night ? ['#4A4878', '#7E7CB0', '#9A98C8', '#8C8ABC'] : ['#8F86B0', '#D9D0EA', '#F4F0FA', '#E4DDF0'], un = (x, y) => x < 0 || y < 0 || x >= W || y >= H || !mask[y * W + x], edge = [], inner = [], r = ts / 2;
  const blob = (x, y, k, c) => { ctx.fillStyle = c; const R = r + k; for (let j = -R; j < R; j++) { const w = Math.round(Math.sqrt(Math.max(0, R * R - (j + 0.5) ** 2))); ctx.fillRect(x - w, y + j, w * 2, 1); } };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (un(x, y)) {
    if (!un(x - 1, y) || !un(x + 1, y) || !un(x, y - 1) || !un(x, y + 1) || !un(x - 1, y - 1) || !un(x + 1, y - 1) || !un(x - 1, y + 1) || !un(x + 1, y + 1)) edge.push([x * ts + r, y * ts + r]);
    else inner.push([x, y]);
  }
  const deep = () => { for (const [x, y] of inner) rect(ctx, x * ts, y * ts, ts, ts, F[2]); for (const [x, y] of inner) if (hash(x, y, 3) < (ts > 2 ? 0.06 : 0.02)) rect(ctx, x * ts, y * ts + 1, ts > 2 ? ts - 1 : 4, 1, F[3]); return cv; };
  if (ts === 2) { for (const [x, y] of edge) rect(ctx, x - 1, y - 1, 2, 2, F[1]); return deep(); }
  const k = ts > 4 ? 2 : 1; for (const [x, y] of edge) blob(x, y, k + 1, F[0]); for (const [x, y] of edge) blob(x, y, k, F[1]); for (const [x, y] of edge) blob(x - (ts > 4 ? 1 : 0), y - 1, k - 1, F[2]);
  return deep();
}
