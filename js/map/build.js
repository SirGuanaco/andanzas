// Worlds to start from: only the lie of the land, your house and a tree here and there. Everything else
// comes with the memories and the brush.
import { rng } from '../pixel/core.js';
import { T, GW, GH, encode } from './tiles.js';

export const BASES = [['isla', 'Isla'], ['costa', 'Costa'], ['valle', 'Lago'], ['islas', 'Islas'], ['nevado', 'Nieve'], ['vacio', 'Pradera']];

function noise(r, size) {   // soft bumps: random values on a coarse grid, joined smoothly
  const w = Math.ceil(GW / size) + 2, h = Math.ceil(GH / size) + 2, v = Float32Array.from({ length: w * h }, () => r()), s = (t) => t * t * (3 - 2 * t);
  return (x, y) => { const X = x / size, Y = y / size, i = X | 0, j = Y | 0, a = s(X - i), b = s(Y - j), k = j * w + i; return (v[k] * (1 - a) + v[k + 1] * a) * (1 - b) + (v[k + w] * (1 - a) + v[k + w + 1] * a) * b; };
}

export function buildWorld(base = 'isla', seed = 1) {
  const r = rng(seed * 7717 + base.length * 101), W = GW, H = GH, g = new Uint8Array(W * H).fill(T.GRASS), at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? -1 : g[y * W + x]);
  let home = [W >> 1, H >> 1];
  if (base !== 'vacio') {
    const n1 = noise(r, 20), n2 = noise(r, 9), n3 = noise(r, 4), side = r() < 0.5 ? 1 : -1;
    const isles = Array.from({ length: 7 }, (_, i) => [i ? 12 + r() * (W - 24) : W / 2, i ? 12 + r() * (H - 24) : H / 2, i ? 10 + r() * 9 : 21]);
    const lx = W / 2 + side * (20 + r() * 5), ly = H * (0.38 + r() * 0.24), cold = H * (0.26 + r() * 0.08);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const n = n1(x, y) * 0.5 + n2(x, y) * 0.33 + n3(x, y) * 0.17 - 0.5, dx = (x - W / 2) / (W / 2), dy = (y - H / 2) / (H / 2); let e = 1;   // under 0 it is water, just over it, sand
      if (base === 'isla') e = 0.42 - Math.pow(Math.hypot(dx, dy) * 0.98, 3) * 0.6 + n * 0.45;
      else if (base === 'costa') e = 0.5 - dx * side * 0.8 + n * 0.5;
      else if (base === 'islas') { e = -1; for (const [ix, iy, ir] of isles) e = Math.max(e, 0.55 - (Math.hypot(x - ix, y - iy) / ir) * 0.55); e += n * 0.35; }
      else if (base === 'valle') e = (Math.hypot((x - lx) / 13, (y - ly) / 10) - 1) * 0.5 + n * 0.5;
      g[y * W + x] = e < 0 ? T.WATER : e < 0.06 ? T.SAND : base === 'nevado' && y + n * 26 < cold ? T.SNOW : T.GRASS;
    }
    // No lonely tiles.
    for (let k = 0; k < 2; k++) for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const c = at(x, y), nb = [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)]; if (nb.filter((q) => q === c).length < 2) g[y * W + x] = nb.find((q) => q !== c) ?? c; }
    // The house: on dry open ground, as near the middle as it can be.
    let best = null; for (let y = 20; y < H - 20; y++) for (let x = 14; x < W - 14; x++) { let bad = 0; for (let j = -6; j <= 6; j += 2) for (let i = -8; i <= 8; i += 2) if (at(x + i, y + j) !== T.GRASS) bad++; const s = bad * 3 + Math.hypot(x - W / 2, y - H / 2) * 0.6; if (!best || s < best[0]) best = [s, x, y]; }
    home = [best[1], best[2]];
  }
  return { w: W, h: H, grid: encode(g), home };
}
