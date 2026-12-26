// Ready-made worlds to start from: noise with a seed gives the lie of the land, and then a village.
import { rng } from '../pixel/core.js';
import { T, GW, GH, encode } from './tiles.js';

export const BASES = [['isla', 'Isla'], ['costa', 'Costa'], ['valle', 'Valle'], ['islas', 'Islas'], ['nevado', 'Nieve'], ['vacio', 'En blanco']];

function noise(r, size) {   // soft bumps: random values on a coarse grid, joined smoothly
  const w = Math.ceil(GW / size) + 2, h = Math.ceil(GH / size) + 2, v = Float32Array.from({ length: w * h }, () => r()), s = (t) => t * t * (3 - 2 * t);
  return (x, y) => { const X = x / size, Y = y / size, i = X | 0, j = Y | 0, a = s(X - i), b = s(Y - j), k = j * w + i; return (v[k] * (1 - a) + v[k + 1] * a) * (1 - b) + (v[k + w] * (1 - a) + v[k + w + 1] * a) * b; };
}

export function buildWorld(base = 'isla', seed = 1) {
  const r = rng(seed * 7717 + base.length * 101), W = GW, H = GH, g = new Uint8Array(W * H).fill(T.GRASS), at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? -1 : g[y * W + x]);
  const set = (x, y, c) => { if (x >= 0 && y >= 0 && x < W && y < H) g[y * W + x] = c; };
  let home = [W >> 1, H >> 1];
  if (base !== 'vacio') {
    const n1 = noise(r, 20), n2 = noise(r, 9), n3 = noise(r, 4), wet = noise(r, 13), side = r() < 0.5 ? 1 : -1;
    const isles = Array.from({ length: 7 }, (_, i) => [i ? 10 + r() * (W - 20) : W / 2, i ? 10 + r() * (H - 20) : H / 2, i ? 9 + r() * 9 : 19]);
    const mx = W * (0.25 + r() * 0.5), my = H * (0.14 + r() * 0.1), bx = W * (0.25 + r() * 0.5);
    const hgt = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const n = n1(x, y) * 0.5 + n2(x, y) * 0.33 + n3(x, y) * 0.17, dx = (x - W / 2) / (W / 2), dy = (y - H / 2) / (H / 2), peak = Math.max(0, 1 - Math.hypot((x - mx) / 22, (y - my) / 15));
      let e;
      if (base === 'isla') e = 0.78 - Math.pow(Math.max(0, Math.hypot(dx * 0.98, dy * 0.98)), 3) * 0.95 + (n - 0.5) * 0.5 + peak * 0.5;
      else if (base === 'costa') e = 0.62 + (n - 0.5) * 0.4 + peak * 0.55 - Math.max(0, (dx * side + 0.45 + (n1(y, x) - 0.5) * 0.5 - 0.95) * 2.2);
      else if (base === 'islas') { e = 0; for (const [ix, iy, ir] of isles) e = Math.max(e, 0.95 - Math.hypot(x - ix, y - iy) / ir * 0.62); e += (n - 0.5) * 0.4 + peak * 0.25; }
      else if (base === 'nevado') e = 0.66 + (n - 0.5) * 0.5 + Math.max(0, 0.5 - dy) * 0.36 + peak * 0.3;
      else e = 0.6 + (n - 0.5) * 0.44 + Math.max(0, Math.abs(dx) - 0.55) * 0.9 + peak * 0.35;
      hgt[y * W + x] = e;
    }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const e = hgt[y * W + x], w = wet(x, y), cold = base === 'nevado' ? 0.1 : 0, i = y * W + x;
      g[i] = e < 0.36 ? T.WATER : e < 0.42 && base !== 'valle' ? T.SAND : e > 1.12 - cold * 1.6 ? T.SNOW : e > 0.96 - cold ? T.ROCK : w > 0.64 ? T.FOREST : w < 0.27 ? T.MEADOW : w > 0.56 && n3(x, y) > 0.5 ? T.PARK : T.GRASS;
    }
    const blob = (cx, cy, rx, ry, c, only) => { for (let y = Math.floor(cy - ry - 2); y <= cy + ry + 2; y++) for (let x = Math.floor(cx - rx - 2); x <= cx + rx + 2; x++) if (Math.hypot((x - cx) / rx, (y - cy) / ry) + (n3(Math.max(0, Math.min(W - 1, x)), Math.max(0, Math.min(H - 1, y))) - 0.5) * 0.5 < 1 && at(x, y) >= 0 && (!only || only.includes(at(x, y)))) set(x, y, c); };
    const land = [T.GRASS, T.MEADOW, T.PARK, T.FOREST];
    // A lake, and a river that leaves the mountain for the sea.
    if (base !== 'islas') {
      const lx = W / 2 + (r() < 0.5 ? -1 : 1) * (15 + r() * 6), ly = H * (0.62 + r() * 0.12); blob(lx, ly, 6, 4.5, T.WATER, land);
      if (base === 'valle' || base === 'nevado') { blob(lx, ly, 8.6, 6.8, T.SAND, land); blob(lx, ly, 6, 4.5, T.WATER); }
      let x = mx, y = my + 5; const dir = Math.sign(lx - mx) || 1;
      for (let k = 0; k < 190 && y < H; k++) { const c = at(Math.round(x), Math.round(y)); if (k > 14 && (c === T.WATER && y > ly - 6)) break; set(Math.round(x), Math.round(y), T.WATER); set(Math.round(x) + 1, Math.round(y), T.WATER); const pull = y < ly ? (lx - x) / Math.max(6, ly - y) : dir * 0.3; x += Math.max(-1, Math.min(1, pull * 0.8 + (r() - 0.5) * 1.5)); y += 0.75; x = Math.max(2, Math.min(W - 4, x)); }
    }
    if (base !== 'nevado') blob(bx, H * 0.86, 8, 4, T.DUNE, [...land, T.SAND]);
    // The village: a square, two streets and a few houses, on the flattest dry ground near the middle.
    let best = null; for (let y = 34; y < H - 26; y += 2) for (let x = 14; x < W - 14; x += 2) { let bad = 0; for (let j = -7; j <= 7; j++) for (let i = -9; i <= 9; i++) { const c = at(x + i, y + j); if (c === T.WATER || c < 0) bad += 3; else if (c === T.ROCK || c === T.SNOW) bad++; } const s = bad + Math.hypot(x - W / 2, y - H / 2) * 0.6; if (!best || s < best[0]) best = [s, x, y]; }
    home = [best[1], best[2]]; const [hx, hy] = home, dry = (x, y) => ![T.WATER, -1].includes(at(x, y));
    for (let j = -8; j <= 8; j++) for (let i = -10; i <= 10; i++) if (Math.hypot(i / 10, j / 8) < 1 && dry(hx + i, hy + j)) set(hx + i, hy + j, T.GRASS);
    for (let j = 3; j <= 6; j++) for (let i = -3; i <= 3; i++) set(hx + i, hy + j, T.PLAZA);
    for (let i = -11; i <= 11; i++) set(hx + i, hy + 7, at(hx + i, hy + 7) === T.WATER ? T.BRIDGE : T.ROAD);
    for (let j = 8; j <= 13; j++) set(hx, hy + j, at(hx, hy + j) === T.WATER ? T.BRIDGE : T.PATH);
    for (const [ox, oy, w, h] of [[-10, 4, 3, 2], [7, 4, 3, 2], [-9, 9, 4, 2], [5, 9, 4, 2]]) { let ok = true; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (!dry(hx + ox + i, hy + oy + j)) ok = false; if (ok) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(hx + ox + i, hy + oy + j, T.BUILDING); }
    const fx = hx + (r() < 0.5 ? -15 : 11), fy = hy - 4; for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) if (land.includes(at(fx + i, fy + j))) set(fx + i, fy + j, T.FARM);
    // No lonely tiles of rock, snow or water.
    for (let k = 0; k < 2; k++) for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const c = at(x, y); if (![T.WATER, T.ROCK, T.SNOW, T.SAND, T.DUNE].includes(c)) continue; const nb = [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)]; if (nb.filter((q) => q === c).length < 1) set(x, y, nb.find((q) => q !== c && q >= 0) ?? T.GRASS); }
  }
  return { w: W, h: H, grid: encode(g), home };
}
