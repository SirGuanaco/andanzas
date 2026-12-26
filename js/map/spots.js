// Where each place goes: on ground that suits it, near home at first and further out as the world fills
// up. The same places always give the same answer, so two phones agree. And the trails between them.
import { hash } from '../pixel/core.js';
import { T } from './tiles.js';

const LIKES = {
  playa: [T.SAND], surf: [T.SAND], lago: [T.WATER], barco: [T.WATER], puerto: [T.WATER], piscina: [T.PLAZA, T.GRASS], montana: [T.ROCK], mirador: [T.ROCK], nieve: [T.SNOW], esqui: [T.SNOW], hielo: [T.SNOW], escalada: [T.ROCK],
  bosque: [T.FOREST], camping: [T.FOREST], parque: [T.PARK, T.MEADOW], perros: [T.PARK, T.MEADOW], picnic: [T.MEADOW, T.PARK], campo: [T.MEADOW, T.FARM], huerto: [T.FARM, T.MEADOW], caballos: [T.MEADOW], zoo: [T.PARK], estrellas: [T.MEADOW, T.ROCK], bici: [T.PATH, T.MEADOW], globo: [T.MEADOW], golf: [T.MEADOW], desierto: [T.DUNE], carretera: [T.ROAD, T.PATH], feria: [T.GRASS], festival: [T.GRASS, T.MEADOW], castillo: [T.ROCK, T.GRASS], arroceria: [T.SAND], boda: [T.MEADOW],
};
const TOWN = [T.CITY, T.PLAZA, T.ROAD, T.PATH];

// taken: [[x, y], …]. Returns [x, y], always.
export function findSpot(g, W, H, venue, id, home, taken, things = null) {
  const like = LIKES[venue], want = like || TOWN, seed = [...String(id)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7), at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? -1 : g[y * W + x]);
  // Buildings are taller than wide: more room above and below while there is any.
  for (const [gx, gy] of [[5, 8], [5, 7], [4, 6], [4, 5], [3, 4], [2, 3]]) {
    let best = null; const full = new Uint8Array(W * H);
    for (const [a, b] of [home, ...taken]) for (let y = Math.max(0, b - gy + 1); y < Math.min(H, b + gy); y++) full.fill(1, y * W + Math.max(0, a - gx + 1), y * W + Math.min(W, a + gx));
    for (let y = 6; y < H - 3; y++) for (let x = 3; x < W - 3; x++) {
      if (full[y * W + x]) continue;
      let ok = 0, bad = 0;
      for (let j = -2; j <= 1; j++) for (let i = -1; i <= 1; i++) { const c = at(x + i, y + j); if (c === T.WATER || c === T.BUILDING || c === T.BRIDGE) bad += 4; else if (c === T.ROAD) bad += 1; if (want.includes(c)) ok++; if (things?.has(`${x + i}_${y + j}`)) bad += 1; }
      if (bad > 3) continue;
      if (want[0] === T.WATER || !like) { ok = 0; for (const [i, j] of [[-2, 0], [2, 0], [0, 2], [0, 3], [-3, 1], [3, 1], [0, -3]]) if (want.includes(at(x + i, y + j))) ok += 1.7; }
      const s = Math.min(12, ok) * (like ? 4 : 1) - Math.hypot(x - home[0], y - home[1]) * 0.75 - bad * 2 + hash(seed, x, y) * 5;
      if (!best || s > best[0]) best = [s, x, y];
    }
    if (best) return [best[1], best[2]];
  }
  return [3 + Math.floor(hash(seed, 1) * (W - 6)), 5 + Math.floor(hash(seed, 2) * (H - 9))];
}

// Trails: each place is joined to the nearest thing already joined, starting at home. Returns the tiles.
const STEP = { [T.ROAD]: 0.4, [T.PATH]: 0.4, [T.PLAZA]: 0.5, [T.BRIDGE]: 0.5, [T.CITY]: 0.8, [T.FOREST]: 1.6, [T.ROCK]: 2, [T.SNOW]: 1.5, [T.BUILDING]: 60, [T.WATER]: 7 };
export function trails(g, W, H, home, places) {
  const on = new Set([(home[1] + 1) * W + home[0]]), blocked = new Set();
  const front = ([x, y]) => Math.min(H - 1, y + 1) * W + x;
  for (const p of [home, ...places]) for (let j = -2; j <= 0; j++) for (let i = -1; i <= 1; i++) blocked.add((p[1] + j) * W + p[0] + i);
  const far = (p) => Math.hypot(p[0] - home[0], p[1] - home[1]);
  for (const p of [...places].sort((a, b) => far(a) - far(b) || a[0] - b[0] || a[1] - b[1])) {
    const s = front(p); if (on.has(s)) continue;
    const dist = new Map([[s, 0]]), prev = new Map(), buckets = [[s]]; let goal = -1;   // a queue by tenths of cost
    for (let b = 0; b < buckets.length && goal < 0 && b < 900; b++) for (const i of buckets[b] || []) {
      if (dist.get(i) * 10 < b - 1) continue; if (on.has(i)) { goal = i; break; }
      const x = i % W, y = (i / W) | 0;
      for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = Y * W + X, d = dist.get(i) + (blocked.has(j) && !on.has(j) ? 25 : STEP[g[j]] || 1); if (d < (dist.get(j) ?? 1e9)) { dist.set(j, d); prev.set(j, i); const k = Math.max(b, Math.round(d * 10)); (buckets[k] = buckets[k] || []).push(j); } }
    }
    for (let i = goal; i >= 0 && i !== undefined; i = prev.get(i) ?? -1) on.add(i);
    on.add(s);
  }
  return on;
}
