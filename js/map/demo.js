// Procedural town used when OpenStreetMap can't be reached.
import { T, GW, GH, encode } from './osm.js';
import { rng } from '../pixel/core.js';

export function demoCity(name = 'Pueblo de ejemplo', lat = 40.4168, lon = -3.7038) {
  const W = GW, H = GH, g = new Uint8Array(W * H), bc = new Uint8Array(W * H), r = rng(42);
  const set = (x, y, c) => { if (x >= 0 && y >= 0 && x < W && y < H) g[y * W + x] = c; };
  const box = (x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, c); };

  box(0, 0, 18, 22, T.FOREST);
  box(60, 0, W - 1, 14, T.FARM);
  // blocks of buildings between a street grid
  const cols = [0, 14, 28, 46, 47, 62, 78, W - 1], rows = [8, 20, 32, 62, 74, 86, 98, 110];
  for (let bi = 0; bi < rows.length - 1; bi++) for (let bj = 0; bj < cols.length - 1; bj++) {
    const x0 = cols[bj] + 2, x1 = cols[bj + 1] - 2, y0 = rows[bi] + 2, y1 = rows[bi + 1] - 2;
    if (x1 - x0 < 3 || y1 - y0 < 3) continue;
    for (let y = y0; y <= y1; y += 3) for (let x = x0; x <= x1; ) {
      const w = 2 + Math.floor(r() * 4), col = Math.floor(r() * 5);
      if (r() < 0.82) for (let yy = y; yy < Math.min(y + 2, y1 + 1); yy++) for (let xx = x; xx < Math.min(x + w, x1 + 1); xx++) { g[yy * W + xx] = T.BUILDING; bc[yy * W + xx] = col; }
      x += w + (r() < 0.3 ? 1 : 0);
    }
  }
  box(48, 64, 76, 84, T.PARK); box(54, 68, 62, 73, T.WATER); box(28, 76, 44, 84, T.PITCH);
  box(30, 22, 44, 30, T.PLAZA);
  for (let x = 0; x < W; x++) { const y = 44 + Math.round(Math.sin(x / 9) * 2); for (let k = 0; k < 4; k++) set(x, y + k, T.WATER); }
  for (const y of rows) box(0, y, W - 1, y, T.ROAD);
  for (const x of cols) box(x, 0, x, 118, T.ROAD);
  box(36, 0, 37, 118, T.ROAD);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (g[i] === T.ROAD) {
      const yy = 44 + Math.round(Math.sin(x / 9) * 2);
      if (y >= yy && y < yy + 4) g[i] = T.BRIDGE;
    }
  }
  box(0, 118, W - 1, 125, T.SAND);
  box(0, 126, W - 1, H - 1, T.WATER);
  for (let k = 0; k < 40; k++) set(Math.floor(r() * W), 118 + Math.floor(r() * 7), T.SAND);
  for (let y = 112; y < 126; y++) set(36, y, T.PATH);
  return { name, lat, lon, w: W, h: H, grid: encode(g), bcol: encode(bc), source: 'demo', createdAt: Date.now() };
}
