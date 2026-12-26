// Tile grid → pixel-art world (16 px tiles): mountains, woods, roofs and façades, seasonal trees, lit
// windows at night, the trails between places and whatever was painted by hand.
import { INK, canvas, rect, px, disc, hash } from '../pixel/core.js';
import { pen, cached, lt, dk, mix } from '../pixel/paint.js';
import { T, decode } from './tiles.js';
import { GAME_PAL } from '../pixel/palette.js';
import { PX_CHARS, propCanvas } from '../scene/props.js';
import { LIGHT, lit } from './light.js';

export const TS = 16;
const C = {
  grass: '#8CCB6E', meadow: '#98D277', park: '#82C465', forest: '#62A55C', water: '#5FB2E6', deep: '#4A9AD6', foam: '#D8F0FC',
  sand: '#F3E1A6', sandd: '#E2C985', road: '#A8A2B6', roadd: '#8D879E', dash: '#F7EFD8', walk: '#EFE1BC', walkd: '#D6C294',
  stone: '#E6DCCC', stoned: '#D2C4AE', pitch: '#7BC66A', plank: '#C98C5A', plankd: '#A86F45', rail: '#7A4A30', gold: '#F7CF4A',
};
export const ROOFS = ['#E07A5F', '#C9604F', '#5B7FD0', '#4FA38C', '#E9A050', '#8E6CC8', '#B98A66', '#6E89A8'];
export const WALLS = ['#F6E8CF', '#F3D3B4', '#E3EBD8', '#F2C9C0', '#DDE4F0', '#EFE0A8'];
export const COLORS = C;
export const SLAB = '#DDD5DC';
const SLABD = '#C9BFCC';
export const ROCKY = '#C3B2A6', SNOW = '#EEF3FA', DUNE = '#F0C987';
const isPaved = (c) => c === T.ROAD || c === T.PATH || c === T.PLAZA || c === T.BRIDGE;

export function seasonOf(lat, month = new Date().getMonth()) { const m = lat < 0 ? (month + 6) % 12 : month; return m <= 1 || m === 11 ? 'invierno' : m <= 4 ? 'primavera' : m <= 7 ? 'verano' : 'otono'; }
export function momentNow(d = new Date()) { const k = d.getHours(); return k >= 7 && k < 17 ? 'mañana' : k >= 17 && k < 20 ? 'tarde' : 'noche'; }

export const LEAVES = { verano: ['#3E8E57', '#4E9A55', '#357D4C'], primavera: ['#4E9A55', '#F2A8C0', '#62B46C'], otono: ['#D98B3F', '#C9604F', '#E2B04A'], invierno: ['#5E8A6A', '#6E8C78', '#4F7A5E'] };
const BULBS = [[7, 8, '#F7CF4A'], [12, 6, '#FF7A6B'], [10, 12, '#7FD8FF'], [14, 11, '#F7CF4A'], [6, 12, '#FF9CC0']];
function tree(kind, col) {
  return cached(`mt${kind}${col}`, 20, 24, (g) => {
    if (kind === 'pine') { g.r(9, 18, 3, 5, '#7A4A30'); for (let k = 0; k < 3; k++) g.f([[10, 1 + k * 5], [14.5 + k * 1.5, 8 + k * 5], [5.5 - k * 1.5, 8 + k * 5]], k % 2 ? dk(col, 0.86) : col); g.r(7, 6, 2, 1, lt(col)).r(6, 11, 2, 1, lt(col)); } else {
      g.r(9, 15, 3, 7, '#8A5A3C').d(10, 9, 7.6, dk(col, 0.82)).d(9.4, 8, 6.4, col).d(7.6, 6, 2.6, lt(col, 1.2)); for (const [x, y] of [[13, 11], [8, 13], [14, 7], [5, 10]]) g.p(x, y, dk(col, 0.7));
    }
  });
}

function ground(ctx, x, y, tx, ty, base) {
  rect(ctx, x, y, TS, TS, base);
  const d = dk(base, 0.85), l = lt(base, 1.22);
  for (let k = 0; k < 2; k++) { const hx = Math.floor(hash(tx, ty, k) * 13), hy = Math.floor(hash(ty, tx, k + 7) * 14); px(ctx, x + hx, y + hy, d); px(ctx, x + hx + 2, y + hy, d); px(ctx, x + hx + 1, y + hy + 1, d); }
  if (hash(tx, ty, 9) < 0.5) px(ctx, x + Math.floor(hash(tx, ty, 3) * 16), y + Math.floor(hash(tx, ty, 4) * 16), l);
}
function flower(ctx, x, y, col) { px(ctx, x + 1, y, col); px(ctx, x, y + 1, col); px(ctx, x + 2, y + 1, col); px(ctx, x + 1, y + 2, col); px(ctx, x + 1, y + 1, C.gold); }

// Building tiles → lots of up to 4×3 tiles, so blocks look like houses and not like a pattern.
export function lots(g, W, H) {
  const used = new Uint8Array(W * H), out = [];
  const free = (x, y) => x < W && y < H && g[y * W + x] === T.BUILDING && !used[y * W + x];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!free(x, y)) continue;
    const want = 2 + Math.floor(hash(x, y, 21) * 3), tall = 2 + (hash(x, y, 22) < 0.35 ? 1 : 0);
    let w = 1; while (w < want && free(x + w, y)) w++;
    let h = 1; for (; h < tall; h++) { let ok = true; for (let k = 0; k < w; k++) if (!free(x + k, y + h)) ok = false; if (!ok) break; }
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) used[(y + j) * W + x + i] = 1;
    out.push({ x, y, w, h, k: hash(x, y, 23), wins: [] });
  }
  return out;
}
function building(ctx, b, lit, street) {
  const g = pen(ctx), X = b.x * TS, Y = b.y * TS, w = b.w * TS, h = b.h * TS, roof = ROOFS[Math.floor(b.k * 97) % ROOFS.length], wall = WALLS[Math.floor(b.k * 53) % WALLS.length];
  const fh = b.h > 1 ? 15 + (b.floors > 1 ? (b.h - 1) * 8 : 0) : 9, rh = h - fh, flat = b.k > 0.62 && b.h > 1, d = dk(roof, 0.8), l = lt(roof, 1.25);
  g.r(X, Y, w, h, INK);
  if (flat) { g.r(X + 1, Y + 1, w - 2, rh, '#CFC6D6').r(X + 3, Y + 3, w - 6, rh - 4, '#B9B0C4').r(X + 3, Y + 3, w - 6, 1, '#A59CB4'); if (b.k > 0.8) g.r(X + 5, Y + 5, Math.min(12, w - 12), rh - 9, '#6BB05A').r(X + 6, Y + 6, 3, 2, '#8CCB6E').r(X + 11, Y + 7, 2, 2, '#F27BA0'); else g.r(X + w - 13, Y + 5, 7, 6, INK).r(X + w - 12, Y + 6, 5, 4, '#8E8AA0').r(X + 6, Y + 6, 5, 3, '#8E8AA0'); } else {
    g.r(X + 1, Y + 1, w - 2, rh, roof).r(X + 1, Y + 1, w - 2, 2, l); for (let y = 5; y < rh; y += 4) { g.r(X + 1, Y + y, w - 2, 1, d); for (let x = (y % 8 === 5 ? 3 : 7); x < w - 1; x += 8) g.r(X + x, Y + y - 3, 1, 3, d); }
    if (b.w > 2 && b.k < 0.4) g.r(X + w - 11, Y, 6, 7, INK).r(X + w - 10, Y + 1, 4, 5, '#C98670').r(X + w - 10, Y + 1, 4, 1, '#F0D2BC'); if (b.k > 0.3 && b.k < 0.5 && b.w > 1) g.r(X + 6, Y + 6, 7, 6, INK).r(X + 7, Y + 7, 5, 4, '#9AD3F0').p(X + 8, Y + 8, '#FFFFFF');
  }
  g.r(X + 1, Y + rh + 1, w - 2, fh - 2, wall).r(X + 1, Y + rh + 1, w - 2, 1, dk(wall, 0.84)).r(X, Y + rh, w, 1, INK);
  // In the middle of town the houses are blocks of flats: a row of windows for each floor.
  for (let y = Y + rh + 3; y < Y + h - 16; y += 8) for (let i = 0; i < b.w * 2; i++) { const x = X + i * 8 + 2; g.r(x, y, 4, 5, dk(wall, 0.6)).r(x + 1, y, 2, 4, '#8CC7E8'); b.wins.push([x + 1, y, 2, 4]); }
  const door = Math.floor(b.k * 31) % b.w, shop = b.h > 1 && street && b.k * 7 % 1 < 0.5, aw = ['#E05A4F', '#3FA39A', '#F2B63C', '#5B7FD0'][Math.floor(b.k * 41) % 4];
  for (let i = 0; i < b.w; i++) {
    const x = X + i * TS, y = fh < 12 ? Y + rh : Y + h - 15;
    if (fh < 12) { if (i === door) g.r(x + 5, y + 3, 6, 5, INK).r(x + 6, y + 4, 4, 4, '#8A5A3C'); else { g.r(x + 5, y + 3, 6, 4, dk(wall, 0.6)).r(x + 6, y + 4, 4, 2, '#8CC7E8'); b.wins.push([x + 6, y + 4, 4, 2]); } continue; }
    if (i === door) { g.r(x + 4, y + 5, 8, 9, INK).r(x + 5, y + 6, 6, 8, '#8A5A3C').r(x + 5, y + 6, 6, 1, '#B57B4E').p(x + 9, y + 10, C.gold); } else if (shop) { g.r(x + 2, y + 7, 12, 7, INK).r(x + 3, y + 8, 10, 5, '#A9DCF2').r(x + 4, y + 9, 3, 1, '#FFFFFF'); b.wins.push([x + 3, y + 8, 10, 5]); for (let k = 0; k < 14; k += 2) g.r(x + 1 + k, y + 4, 2, 4, (k / 2) % 2 ? '#FFF6E3' : aw); g.r(x + 1, y + 3, 14, 1, INK); } else for (const wx of [2, 9]) { g.r(x + wx, y + 4, 5, 6, dk(wall, 0.6)).r(x + wx + 1, y + 5, 3, 4, '#8CC7E8').p(x + wx + 1, y + 5, '#FFFFFF'); b.wins.push([x + wx + 1, y + 5, 3, 4]); }
  }
  void lit;
}

// How built-up each tile is, for blocks of flats in the middle of town.
function density(g, W, H) {
  const sum = new Float32Array((W + 1) * (H + 1)), out = new Float32Array(W * H), R = 4;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = g[y * W + x]; sum[(y + 1) * (W + 1) + x + 1] = (c === T.BUILDING || c === T.PLAZA || c === T.ROAD || c === T.CITY ? 1 : 0) + sum[y * (W + 1) + x + 1] + sum[(y + 1) * (W + 1) + x] - sum[y * (W + 1) + x]; }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const x0 = Math.max(0, x - R), x1 = Math.min(W, x + R + 1), y0 = Math.max(0, y - R), y1 = Math.min(H, y + R + 1); out[y * W + x] = (sum[y1 * (W + 1) + x1] - sum[y0 * (W + 1) + x1] - sum[y1 * (W + 1) + x0] + sum[y0 * (W + 1) + x0]) / ((x1 - x0) * (y1 - y0)); }
  return out;
}
// The grid as it is drawn: over the land, the trails.
const SOFT = new Set([T.GRASS, T.MEADOW, T.PARK, T.FOREST, T.SAND, T.ROCK, T.SNOW, T.DUNE, T.FARM, T.PITCH]);
export function withTrails(world) {
  const g = decode(world.grid);
  if (world.trails) for (const i of world.trails) { if (SOFT.has(g[i])) g[i] = T.PATH; else if (g[i] === T.WATER) g[i] = T.BRIDGE; }
  return g;
}
// Under a trail, the ground around it shows.
const UNDER = [T.SAND, T.SNOW, T.DUNE, T.ROCK, T.FOREST, T.MEADOW, T.PARK];
function peak(ctx, x, y, h, snow) {
  const g = pen(ctx), H = 15 + Math.floor(h * 6), W = 20 + Math.floor(h * 6), X = x + 8 - (W >> 1), Y = y + 15 - H, c = '#A08E9A';
  g.f([[X - 1, y + 16], [X + W / 2 - 1, Y - 2], [X + W / 2 + 1, Y - 2], [X + W + 1, y + 16]], INK).f([[X, y + 15], [X + W / 2, Y - 1], [X + W, y + 15]], c).f([[X + W / 2, Y - 1], [X + W, y + 15], [X + W / 2 + 2, y + 15], [X + W / 2 - 2, Y + H / 2]], dk(c, 0.78)).f([[X + 3, y + 15], [X + W / 2, Y + 1], [X + W / 2 - 2, Y + H * 0.6]], lt(c, 1.2));
  if (snow || h > 0.55) g.f([[X + W / 2, Y - 1], [X + W / 2 + W * 0.17, Y + H * 0.36], [X + W / 2 + 1, Y + H * 0.3], [X + W / 2 - 1, Y + H * 0.44], [X + W / 2 - W * 0.17, Y + H * 0.36]], '#FFFFFF');
}
// Your own pixels, 16×16 per tile: { 'x_y': 256 characters of the game's palette }.
export function drawPaint(ctx, paint, ts, x0 = 0, y0 = 0, x1 = 1e9, y1 = 1e9) {
  if (!paint) return; const k = TS / ts;
  for (const key in paint) { const [tx, ty] = key.split('_').map(Number), s = paint[key]; if (!s || tx < x0 || ty < y0 || tx > x1 || ty > y1) continue; for (let b = 0; b < ts; b++) for (let a = 0; a < ts; a++) { const c = s[(b * k + (k >> 1)) * TS + a * k + (k >> 1)]; if (c && c !== '.') px(ctx, tx * ts + a, ty * ts + b, GAME_PAL[PX_CHARS.indexOf(c)] || INK); } }
}

// Ground without trees: around your house, and only what a place or a thing stands on. Nothing is lost:
// move it, and the trees are there again.
export function clearings(world) {
  const s = new Set(), W = world.w, add = (x, y, rx, up, down) => { for (let b = y - up; b <= y + down; b++) for (let a = Math.max(0, x - rx); a <= Math.min(W - 1, x + rx); a++) s.add(b * W + a); };
  if (world.home) add(world.home.x, world.home.y, 2, 3, 1);
  for (const [x, y] of world.spots || []) add(x, y, 1, 1, 1);
  for (const k in world.things || {}) { const p = world.things[k] && propCanvas(world.things[k], null, { moment: 'mañana' }); if (!p) continue; const [x, y] = k.split('_').map(Number); add(x, y, Math.ceil((p.width - 14) / 32), Math.min(2, Math.floor(p.height / 24)), p.height > 20 ? 1 : 0); }
  return s;
}
// What grows on a tile, or null: a tree, a peak, a cactus, a parasol. The one place that decides it, so
// what is drawn and what cannot be walked through are always the same.
export function grown(g, W, H, tx, ty, season, clear) {
  const i = ty * W + tx, c = g[i], h = hash(tx, ty), x = tx * TS, y = ty * TS; if (clear?.has(i)) return null;
  const leaf = LEAVES[season] || LEAVES.verano, tr = (x, y, k, col) => ({ t: 'tree', x, y, k, c: col }), n = (a, b) => g[Math.max(0, Math.min(H - 1, ty + b)) * W + Math.max(0, Math.min(W - 1, tx + a))];
  switch (c) {
    case T.PARK: return h < 0.34 ? tr(x, y, 'round', leaf[Math.floor(h * 60) % 3]) : null;
    case T.FOREST: return h < 0.78 ? tr(x + Math.floor(hash(tx, ty, 5) * 5) - 2, y + Math.floor(hash(tx, ty, 6) * 4) - 2, h < 0.4 ? 'pine' : 'round', h < 0.4 ? '#2F7A4E' : leaf[Math.floor(h * 60) % 3]) : null;
    case T.SNOW: return h < 0.16 ? tr(x, y - 2, 'pine', '#5E9A84') : h > 0.93 && n(0, -1) === T.SNOW ? { t: 'peak', x, y, h: 1, snow: true } : null;
    case T.CITY: return h < 0.16 ? tr(x, y - 1, 'round', leaf[Math.floor(h * 60) % 3]) : null;
    case T.GRASS: return h < 0.02 ? tr(x, y - 2, 'round', leaf[0]) : null;
    // Peaks stand on every other tile of the range, never on its edge.
    case T.ROCK: return (tx + ty) % 2 === 0 && [n(1, 0), n(-1, 0), n(0, -1)].every((q) => q === T.ROCK || q === T.SNOW) ? { t: 'peak', x, y, h, snow: n(0, -1) === T.SNOW } : null;
    case T.DUNE: return h < 0.05 ? { t: 'cactus', x, y } : null;
    case T.SAND: return h < 0.05 && season !== 'invierno' ? { t: 'sun', x, y, h } : null;
    default: return null;
  }
}
const peaksDrawn = new Map();
// A tree or a peak once more, over someone who stands behind it.
export function drawGrown(ctx, o, { moment, xmas } = {}) {
  if (o.t === 'tree') { ctx.drawImage(lit(tree(o.k, o.c), moment), o.x - 2, o.y - 8); if (xmas) bulbs(ctx, o); }
  else if (o.t === 'peak') { const k = `${o.h}${o.snow}`; let cv = peaksDrawn.get(k); if (!cv) { const [c, x] = canvas(48, 48); peak(x, 16, 28, o.h, o.snow); peaksDrawn.set(k, (cv = c)); } ctx.drawImage(lit(cv, moment), o.x - 16, o.y - 28); }
}
function bulbs(ctx, o) { if (hash(o.x, o.y, 51) < 0.45) for (const [bx, by, c] of BULBS) px(ctx, o.x - 2 + bx, o.y - 8 + by, c); }

// opts: { moment, season, xmas }. `world`: { w, h, grid, trails?, paint? }. With `into` and `area`
// (tiles x0, y0, x1, y1) only that part is drawn again, for the editor.
export function renderTerrain(world, { moment = 'mañana', season = 'verano', xmas = false } = {}, into = null, area = null) {
  const W = world.w, H = world.h, g = withTrails(world), town = density(g, W, H), night = moment === 'noche';
  const [cv, ctx] = into ? [into, into.getContext('2d')] : canvas(W * TS, H * TS), [ax, ay, bx, by] = area ? [Math.max(0, area[0] - 2), Math.max(0, area[1] - 2), Math.min(W - 1, area[2] + 2), Math.min(H - 1, area[3] + 3)] : [0, 0, W - 1, H - 1];
  if (area) { ctx.save(); ctx.beginPath(); ctx.rect((area[0] - 1) * TS, (area[1] - 1) * TS, (area[2] - area[0] + 3) * TS, (area[3] - area[1] + 3) * TS); ctx.clip(); }
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? g[Math.max(0, Math.min(H - 1, y)) * W + Math.max(0, Math.min(W - 1, x))] : g[y * W + x]);
  const trees = [], lamps = [], clear = clearings(world), grassTint = season === 'otono' ? '#E2C46E' : season === 'invierno' ? '#B9C9A8' : null, tint = (c) => (grassTint ? mix(c, grassTint, 0.28) : c);
  const G = { grass: tint(C.grass), meadow: tint(C.meadow), park: tint(C.park), forest: tint(C.forest) };
  const spots = []; const water = [];

  const peaks = [];
  for (let ty = ay; ty <= by; ty++) for (let tx = ax; tx <= bx; tx++) {
    const c = g[ty * W + tx], x = tx * TS, y = ty * TS, n = (dx, dy) => at(tx + dx, ty + dy), h = hash(tx, ty), up = grown(g, W, H, tx, ty, season, clear);
    if (up) (up.t === 'tree' ? trees : up.t === 'peak' ? peaks : up.t === 'sun' ? spots : []).push(up);
    switch (c) {
      case T.PARK: ground(ctx, x, y, tx, ty, G.park); if (h >= 0.34 && h < 0.5 && season !== 'invierno') flower(ctx, x + 4 + (Math.floor(h * 20) % 8), y + 6, ['#F27BA0', '#FFFFFF', '#F7CF4A'][Math.floor(h * 30) % 3]); break;
      case T.FOREST: ground(ctx, x, y, tx, ty, G.forest); break;
      case T.MEADOW: ground(ctx, x, y, tx, ty, G.meadow); if (h < 0.3 && season !== 'invierno') flower(ctx, x + 3 + Math.floor(hash(tx, ty, 2) * 9), y + 3 + Math.floor(hash(tx, ty, 8) * 9), ['#F27BA0', '#FFFFFF', '#F7CF4A'][Math.floor(h * 30) % 3]); break;
      case T.FARM: { const a = (Math.floor(tx / 5) + Math.floor(ty / 4)) % 3, cc = [['#C9D98A', '#B0C46A'], ['#E6CF7E', '#D4B95E'], ['#A9CC74', '#90B65C']][a]; for (let k = 0; k < TS; k += 4) { rect(ctx, x, y + k, TS, 2, cc[0]); rect(ctx, x, y + k + 2, TS, 2, cc[1]); } if (tx % 5 === 0) rect(ctx, x, y, 1, TS, dk(cc[1], 0.84)); if (ty % 4 === 0) rect(ctx, x, y, TS, 1, dk(cc[1], 0.84)); break; }
      case T.WATER: {
        rect(ctx, x, y, TS, TS, C.water); water.push([tx, ty]);
        const land = (dx, dy) => { const q = n(dx, dy); return q !== T.WATER && q !== T.BRIDGE; }, far = !land(0, -1) && !land(0, 1) && !land(-1, 0) && !land(1, 0) && !land(-2, 0) && !land(2, 0) && !land(0, -2) && !land(0, 2);
        if (far) rect(ctx, x, y, TS, TS, mix(C.water, C.deep, 0.75)); if (h < 0.35) rect(ctx, x + Math.floor(hash(tx, ty, 2) * 10), y + 3 + Math.floor(hash(tx, ty, 3) * 10), 4, 1, lt(C.water, 1.3));
        const inkb = '#3E6E96', shore = (q) => (q === T.SAND ? C.sand : q === T.DUNE ? DUNE : q === T.SNOW ? SNOW : '#C9AE78');
        if (land(0, -1)) { rect(ctx, x, y, TS, 3, shore(n(0, -1))); rect(ctx, x, y + 3, TS, 1, inkb); rect(ctx, x, y + 4, TS, 1, C.foam); }
        if (land(0, 1)) { rect(ctx, x, y + 14, TS, 2, shore(n(0, 1))); rect(ctx, x, y + 13, TS, 1, C.foam); }
        if (land(-1, 0)) { rect(ctx, x, y, 2, TS, shore(n(-1, 0))); rect(ctx, x + 2, y, 1, TS, C.foam); }
        if (land(1, 0)) { rect(ctx, x + 14, y, 2, TS, shore(n(1, 0))); rect(ctx, x + 13, y, 1, TS, C.foam); }
        break;
      }
      case T.SAND: rect(ctx, x, y, TS, TS, C.sand); for (let k = 0; k < 3; k++) px(ctx, x + Math.floor(hash(tx, ty, k) * 16), y + Math.floor(hash(ty, tx, k) * 16), C.sandd); break;
      case T.ROAD: {
        rect(ctx, x, y, TS, TS, C.road); if (h < 0.4) px(ctx, x + Math.floor(hash(tx, ty, 1) * 16), y + Math.floor(hash(tx, ty, 2) * 16), C.roadd);
        const N = isPaved(n(0, -1)), S = isPaved(n(0, 1)), Wt = isPaved(n(-1, 0)), E = isPaved(n(1, 0)), rv = n(0, -1) === T.ROAD || n(0, 1) === T.ROAD, rh = n(-1, 0) === T.ROAD || n(1, 0) === T.ROAD;
        if (!N) rect(ctx, x, y, TS, 2, C.walk); if (!S) rect(ctx, x, y + 14, TS, 2, C.walk); if (!Wt) rect(ctx, x, y, 2, TS, C.walk); if (!E) rect(ctx, x + 14, y, 2, TS, C.walk);
        if (rh && !rv) rect(ctx, x + 4, y + 7, 7, 1, C.dash); else if (rv && !rh) rect(ctx, x + 7, y + 4, 1, 7, C.dash);
        if (hash(tx, ty, 31) < 0.1 && (!N || !S || !Wt || !E)) lamps.push([x + (Wt ? 12 : 1), y - 6]);
        break;
      }
      case T.PATH: {
        const nb = [n(0, -1), n(0, 1), n(-1, 0), n(1, 0)], urban = nb.some((q) => q === T.BUILDING || q === T.CITY), un = UNDER.find((q) => nb.includes(q));
        ground(ctx, x, y, tx, ty, { [T.SAND]: C.sand, [T.SNOW]: SNOW, [T.DUNE]: DUNE, [T.ROCK]: ROCKY, [T.FOREST]: G.forest, [T.MEADOW]: G.meadow, [T.PARK]: G.park }[un] || G.grass);
        if (urban) { rect(ctx, x, y, TS, TS, C.walk); if (!isPaved(nb[0])) rect(ctx, x, y, TS, 1, C.walkd); if (!isPaved(nb[1])) rect(ctx, x, y + 15, TS, 1, C.walkd); if (!isPaved(nb[2])) rect(ctx, x, y, 1, TS, C.walkd); if (!isPaved(nb[3])) rect(ctx, x + 15, y, 1, TS, C.walkd); if (h < 0.4) { px(ctx, x + Math.floor(hash(tx, ty, 1) * 14) + 1, y + Math.floor(hash(tx, ty, 2) * 14) + 1, C.walkd); px(ctx, x + Math.floor(hash(tx, ty, 5) * 14) + 1, y + Math.floor(hash(tx, ty, 7) * 14) + 1, C.walkd); } if (hash(tx, ty, 31) < 0.07) lamps.push([x + 11, y - 5]); break; }
        const arms = [[0, -1, 5, 0, 6, 8], [0, 1, 5, 8, 6, 8], [-1, 0, 0, 5, 8, 6], [1, 0, 8, 5, 8, 6]];
        rect(ctx, x + 4, y + 4, 8, 8, C.walkd); for (const [dx, dy, ax, ay, aw, ah] of arms) if (isPaved(n(dx, dy))) rect(ctx, x + ax - (dx ? 0 : 1), y + ay - (dy ? 0 : 1), aw + (dx ? 0 : 2), ah + (dy ? 0 : 2), C.walkd);
        for (const [dx, dy, ax, ay, aw, ah] of arms) if (isPaved(n(dx, dy))) rect(ctx, x + ax, y + ay, aw, ah, C.walk); rect(ctx, x + 5, y + 5, 6, 6, C.walk);
        break;
      }
      case T.PLAZA: rect(ctx, x, y, TS, TS, (tx + ty) % 2 ? C.stone : '#DED2BE'); rect(ctx, x, y, TS, 1, C.stoned); rect(ctx, x, y, 1, TS, C.stoned); rect(ctx, x + 5, y + 5, 6, 6, (tx + ty) % 2 ? '#DDD0BB' : C.stone); break;
      case T.PITCH: rect(ctx, x, y, TS, TS, (tx + ty) % 2 ? C.pitch : '#86CF72'); if (n(0, -1) !== T.PITCH) rect(ctx, x, y + 1, TS, 1, '#FFFFFF'); if (n(0, 1) !== T.PITCH) rect(ctx, x, y + 14, TS, 1, '#FFFFFF'); if (n(-1, 0) !== T.PITCH) rect(ctx, x + 1, y, 1, TS, '#FFFFFF'); if (n(1, 0) !== T.PITCH) rect(ctx, x + 14, y, 1, TS, '#FFFFFF'); break;
      case T.BRIDGE: {
        const v = isPaved(n(0, -1)) || isPaved(n(0, 1)); rect(ctx, x, y, TS, TS, C.plank);
        if (v) { for (let k = 1; k < TS; k += 3) rect(ctx, x, y + k, TS, 1, C.plankd); if (!isPaved(n(-1, 0))) rect(ctx, x, y, 2, TS, C.rail); if (!isPaved(n(1, 0))) rect(ctx, x + 14, y, 2, TS, C.rail); } else { for (let k = 1; k < TS; k += 3) rect(ctx, x + k, y, 1, TS, C.plankd); rect(ctx, x, y, TS, 2, C.rail); rect(ctx, x, y + 14, TS, 2, C.rail); }
        break;
      }
      case T.BUILDING: break;
      case T.ROCK: {
        ground(ctx, x, y, tx, ty, ROCKY); if (h < 0.2) { rect(ctx, x + 3, y + 10, 5, 3, dk(ROCKY, 0.8)); rect(ctx, x + 3, y + 10, 4, 1, lt(ROCKY, 1.3)); }
        break;
      }
      case T.SNOW: ground(ctx, x, y, tx, ty, SNOW); break;
      case T.DUNE: { rect(ctx, x, y, TS, TS, DUNE); const o = Math.floor(hash(tx, ty, 2) * 6); rect(ctx, x + o, y + 5, 9, 1, dk(DUNE, 0.88)); rect(ctx, x + o + 2, y + 4, 5, 1, lt(DUNE, 1.3)); rect(ctx, x + ((o * 3) % 7), y + 12, 7, 1, dk(DUNE, 0.88)); if (up) { rect(ctx, x + 7, y + 3, 3, 10, INK); rect(ctx, x + 8, y + 4, 1, 8, '#4E9A55'); rect(ctx, x + 4, y + 6, 3, 1, '#4E9A55'); rect(ctx, x + 4, y + 4, 1, 2, '#4E9A55'); } break; }
      case T.CITY: {
        rect(ctx, x, y, TS, TS, SLAB); rect(ctx, x, y + 7, TS, 1, SLABD); rect(ctx, x, y + 15, TS, 1, SLABD); rect(ctx, x + 7, y, 1, 7, SLABD); rect(ctx, x + 15, y + 8, 1, 7, SLABD);
        if (up) { rect(ctx, x + 3, y + 9, 10, 6, C.roadd); rect(ctx, x + 4, y + 10, 8, 4, '#A9835F'); }
        break;
      }
      default: ground(ctx, x, y, tx, ty, G.grass);
    }
  }
  const bs = lots(g, W, H).filter((b) => b.x <= bx && b.x + b.w >= ax && b.y <= by && b.y + b.h >= ay);
  peaks.sort((a, b) => a.y - b.y).forEach((p) => peak(ctx, p.x, p.y, p.h, p.snow));
  for (const b of bs) { let street = false; for (let i = 0; i < b.w; i++) if (isPaved(at(b.x + i, b.y + b.h))) street = true; b.floors = town[b.y * W + b.x] > 0.62 ? b.h : 1; building(ctx, b, night, street); }
  for (const { x, y, h: k } of spots) { const c = ['#E05A4F', '#5B7FD0', '#F7CF4A'][Math.floor(k * 1000) % 3]; disc(ctx, x + 8, y + 7, 7, INK); disc(ctx, x + 8, y + 7, 6, c); rect(ctx, x + 7, y + 1, 2, 12, '#FFF6E3'); rect(ctx, x + 2, y + 6, 12, 2, '#FFF6E3'); }
  trees.sort((a, b) => a.y - b.y);
  for (const { x, y, k, c } of trees) { ctx.fillStyle = 'rgba(42,31,45,.18)'; ctx.fillRect(x + 1, y + 13, 14, 3); ctx.drawImage(tree(k, c), x - 2, y - 8); }
  for (const [x, y] of lamps) { rect(ctx, x + 1, y + 3, 1, 9, INK); rect(ctx, x, y, 3, 3, INK); px(ctx, x + 1, y + 1, C.gold); }
  drawPaint(ctx, world.paint, TS, ax, ay, bx, by);
  if (moment === 'tarde') { ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = LIGHT.tarde; ctx.fillRect(0, 0, cv.width, cv.height); ctx.globalCompositeOperation = 'source-over'; }
  if (night) {
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = LIGHT.noche; ctx.fillRect(0, 0, cv.width, cv.height); ctx.globalCompositeOperation = 'source-over';
    for (const [x, y] of lamps) { ctx.globalAlpha = 0.16; disc(ctx, x + 1, y + 4, 15, '#FFE9A8'); ctx.globalAlpha = 0.2; disc(ctx, x + 1, y + 4, 9, '#FFE9A8'); ctx.globalAlpha = 1; rect(ctx, x, y, 3, 3, '#FFF3C4'); }
  }
  if (xmas) for (const o of trees) bulbs(ctx, o);
  if (moment !== 'mañana') for (const b of bs) for (const [i, w] of b.wins.entries()) if (hash(b.x * 7 + i, b.y, 41) < (night ? 0.5 : 0.25)) { rect(ctx, w[0], w[1], w[2], w[3], hash(b.x, i, b.y) < 0.8 ? '#FCE08A' : '#FFC27A'); px(ctx, w[0], w[1], '#FFF6D8'); }
  if (area) ctx.restore();
  return { cv, water, lots: bs };
}
