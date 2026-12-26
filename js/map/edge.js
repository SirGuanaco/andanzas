// Where the world ends: the coast, and then open sea. Nobody walks on it and the camera stops there.
import { rect, hash } from '../pixel/core.js';
import { lt, mix } from '../pixel/paint.js';
import { T } from './tiles.js';
import { COLORS as C, SNOW, DUNE, ROCKY } from './render.js';
import { tone } from './light.js';

export const MARGIN = 52;          // pixels of sea to be seen beyond the last tile, near
const shore = (c) => (c === T.SNOW ? SNOW : c === T.DUNE ? DUNE : c === T.ROCK ? ROCKY : C.sand);
// Soft bumps along the coast, 0 to 1.
const wave1 = (i, side, n) => { const a = Math.floor(i / n), f = (i / n) - a, s = f * f * (3 - 2 * f); return hash(a, side, 77) * (1 - s) + hash(a + 1, side, 77) * s; };
const bump = (i, side) => 0.3 + wave1(i, side, 9) * 1.2 + wave1(i, side + 9, 2) * 0.35;      // how far the shore reaches, in tiles

// ctx: already moved to the map's corner. box: what is seen, in pixels of this level. ts: pixels per tile.
export function drawSea(ctx, g, W, H, ts, moment, box) {
  const [x0, y0, x1, y1] = box, w = W * ts, h = H * ts; if (x0 >= 0 && y0 >= 0 && x1 <= w && y1 <= h) return;
  const sea = tone(ts === 16 ? mix(C.water, C.deep, 0.75) : C.water, moment), wave = tone(lt(C.water, 1.3), moment), foam = tone(C.foam, moment), ink = tone('#3E6E96', moment);
  rect(ctx, x0, y0, x1 - x0, y1 - y0, sea);
  const st = Math.max(8, ts);
  for (let b = Math.floor(y0 / st); b * st < y1; b++) for (let a = Math.floor(x0 / st); a * st < x1; a++) { const k = hash(a, b, 5); if (k < 0.22) rect(ctx, a * st + Math.floor(k * 40), b * st + Math.floor(hash(b, a, 6) * (st - 1)), ts > 4 ? 4 : 2, 1, wave); }
  // The coast, in steps of a quarter of a tile. First the foam, then the ground over it.
  const q = Math.max(2, ts >> 2), n = ts / q, f = ts > 4 ? 2 : 1, dry = (c) => c !== T.WATER && c !== T.BRIDGE;
  for (const pass of [0, 1]) for (let side = 0; side < 4; side++) {
    const len = side < 2 ? W : H;
    for (let i = 0; i < len; i++) {
      const c = side === 0 ? g[i] : side === 1 ? g[(H - 1) * W + i] : side === 2 ? g[i * W] : g[i * W + W - 1]; if (!dry(c)) continue;
      const at = i * ts; if (side < 2 ? at + ts < x0 - ts || at > x1 + ts : at + ts < y0 - ts || at > y1 + ts) continue;
      const col = tone(shore(c), moment);
      for (let k = 0; k < n; k++) {
        const d = Math.max(1, Math.round(ts * bump(i + k / n, side))), p = at + k * q, m = pass ? 0 : f, e = pass ? d : d + f + (side === 1 && ts > 4 ? 1 : 0);
        const o = pass ? col : foam;
        if (side === 0) rect(ctx, p - m, -e, q + m * 2, e, o); else if (side === 1) { rect(ctx, p - m, h, q + m * 2, e, o); if (pass && ts > 4) rect(ctx, p, h + d, q, 1, ink); } else if (side === 2) rect(ctx, -e, p - m, e, q + m * 2, o); else rect(ctx, w, p - m, e, q + m * 2, o);
      }
    }
  }
  // The four corners, rounded.
  for (const pass of [0, 1]) for (const [cx, cy, i, iv, ih] of [[0, 0, 0, [0, 2], [0, 0]], [w, 0, W - 1, [0, 3], [W, 0]], [0, h, (H - 1) * W, [H, 2], [0, 1]], [w, h, H * W - 1, [H, 3], [W, 1]]]) {
    if (!dry(g[i])) continue; const rx = Math.round(ts * bump(...iv)), ry = Math.round(ts * bump(...ih)), sx = cx ? 1 : -1, sy = cy ? 1 : -1, e = pass ? 0 : f;
    for (let y = 0; y < ry + e; y++) { const x = Math.round((rx + e) * Math.sqrt(1 - ((y + 0.5) / (ry + e)) ** 2)); rect(ctx, sx > 0 ? cx : cx - x, sy > 0 ? cy + y : cy - y - 1, x, 1, pass ? tone(shore(g[i]), moment) : foam); }
  }
}
