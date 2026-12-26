// Where each place goes: on free ground, next to what suits it, near home at first and further out as the
// world fills up. The same places always give the same answer, so two phones agree. And the trails between
// them. The rule for both: nothing that was already on the map is removed or covered.
import { hash } from '../pixel/core.js';
import { T, decode } from './tiles.js';
import { grown } from './render.js';
import { propCanvas } from '../scene/props.js';

const LIKES = {
  playa: [T.SAND], surf: [T.SAND], lago: [T.WATER], barco: [T.WATER], puerto: [T.WATER], piscina: [T.PLAZA, T.GRASS], montana: [T.ROCK], mirador: [T.ROCK], nieve: [T.SNOW], esqui: [T.SNOW], hielo: [T.SNOW], escalada: [T.ROCK],
  bosque: [T.FOREST], camping: [T.FOREST], parque: [T.PARK, T.MEADOW], perros: [T.PARK, T.MEADOW], picnic: [T.MEADOW, T.PARK], campo: [T.MEADOW, T.FARM], huerto: [T.FARM, T.MEADOW], caballos: [T.MEADOW], zoo: [T.PARK], estrellas: [T.MEADOW, T.ROCK], bici: [T.PATH, T.MEADOW], globo: [T.MEADOW], golf: [T.MEADOW], desierto: [T.DUNE], carretera: [T.ROAD, T.PATH], feria: [T.GRASS], festival: [T.GRASS, T.MEADOW], castillo: [T.ROCK, T.GRASS], arroceria: [T.SAND], boda: [T.MEADOW],
};
const TOWN = [T.CITY, T.PLAZA, T.ROAD, T.PATH];
const BUILT = new Set([T.WATER, T.BUILDING, T.BRIDGE, T.ROAD, T.PATH, T.PLAZA, T.FARM, T.PITCH]);   // somebody drew it: not to be built over

// The land with everything on it that has to stay: trees, peaks, things and hand-painted tiles.
export function landOf(world) {
  const W = world.w, H = world.h, g = decode(world.grid), kept = new Uint8Array(W * H), put = (x, y, v) => { if (x >= 0 && y >= 0 && x < W && y < H) kept[y * W + x] = Math.max(v, kept[y * W + x]); };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = grown(g, W, H, x, y, 'verano'); if (!o) continue; put(x, y, 1); if (o.t === 'peak') { put(x - 1, y, 1); put(x + 1, y, 1); put(x, y - 1, 1); } }   // a peak needs its range around it
  for (const k in world.things || {}) {
    const p = world.things[k] && propCanvas(world.things[k], null, { moment: 'mañana' }); if (!p) continue;
    const [x, y] = k.split('_').map(Number), r = Math.max(0, Math.round((p.width - 20) / 32)), up = Math.floor(Math.max(0, p.height - 15) / 16); for (let b = y - up; b <= y; b++) for (let a = x - r; a <= x + r; a++) put(a, b, 2);
  }
  for (const k in world.paint || {}) if (world.paint[k]) { const [x, y] = k.split('_').map(Number); put(x, y, 2); }
  return { W, H, g, kept };
}

// What can be walked to from home: 2 on dry land, 1 with a bridge.
function reach({ W, H, g, kept }, home) {
  const out = new Uint8Array(W * H);
  for (const v of [2, 1]) {
    const st = [Math.min(H - 1, home[1] + 1) * W + home[0]], seen = new Uint8Array(W * H); seen[st[0]] = 1;
    while (st.length) { const i = st.pop(), x = i % W; if (!out[i]) out[i] = v; for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < W * H && !seen[j] && !kept[j] && g[j] !== T.BUILDING && (v === 1 || g[j] !== T.WATER)) { seen[j] = 1; st.push(j); } }
  }
  return out;
}
const sums = (W, H, f) => { const s = new Float64Array((W + 1) * (H + 1)); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) s[(y + 1) * (W + 1) + x + 1] = f(y * W + x) + s[y * (W + 1) + x + 1] + s[(y + 1) * (W + 1) + x] - s[y * (W + 1) + x]; return (x0, y0, x1, y1) => { x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(W - 1, x1) + 1; y1 = Math.min(H - 1, y1) + 1; return s[y1 * (W + 1) + x1] - s[y0 * (W + 1) + x1] - s[y1 * (W + 1) + x0] + s[y0 * (W + 1) + x0]; }; };

// land: see landOf; taken: [[x, y], …]. Returns [x, y], always.
export function findSpot(land, venue, id, home, taken) {
  const { W, H, g, kept } = land, like = LIKES[venue], want = like || TOWN, seed = [...String(id)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7);
  const m = (land.memo = land.memo || {}); m.reach = m.reach || reach(land, home);
  m.mine = m.mine || sums(W, H, (i) => (kept[i] > 1 || g[i] === T.WATER || g[i] === T.BUILDING ? 1 : 0)); m.tree = m.tree || sums(W, H, (i) => (kept[i] === 1 ? 1 : 0)); m.built = m.built || sums(W, H, (i) => (BUILT.has(g[i]) ? 1 : 0)); m.bare = m.bare || sums(W, H, (i) => (g[i] === T.GRASS || g[i] === T.CITY ? 1 : 0));
  const near = sums(W, H, (i) => (want.includes(g[i]) ? 1 : 0));
  // [gap across, gap down, how strict]. A building hides four tiles behind it, and its ground is five wide.
  for (const [gx, gy, lax] of [[6, 8, 0], [5, 7, 0], [5, 6, 0], [4, 5, 0], [5, 7, 1], [4, 5, 1], [3, 4, 2]]) {
    let best = null; const full = new Uint8Array(W * H);
    for (const [a, b] of [home, ...taken]) for (let y = Math.max(0, b - gy + 1); y < Math.min(H, b + gy); y++) full.fill(1, y * W + Math.max(0, a - gx + 1), y * W + Math.min(W, a + gx));
    for (let y = 6; y < H - 3; y++) for (let x = 3; x < W - 3; x++) {
      if (full[y * W + x]) continue; const rx = lax ? 1 : 2, up = lax ? 3 : 4, way = m.reach[(y + 1) * W + x];
      if (m.mine(x - rx, y - up, x + rx, y + 1) || (lax < 2 && (!way || m.built(x - rx, y - 1, x + rx, y + 1)))) continue;
      const trees = m.tree(x - rx, y - up, x + rx, y + 1); if (trees && (!lax || m.tree(x - 1, y - 1, x + 1, y + 1))) continue;
      const ok = Math.min(12, near(x - 2, y - 2, x + 2, y + 1) + near(x - 4, y - 5, x + 4, y + 3) * 0.5), plain = m.bare(x - 2, y - 1, x + 2, y + 1);
      const s = ok * (like ? 4 : 1) + (like ? 0 : plain * 0.3) - Math.hypot(x - home[0], y - home[1]) * 0.75 - trees * 2 - (way < 2 ? 25 : 0) + hash(seed, x, y) * 5;
      if (!best || s > best[0]) best = [s, x, y];
    }
    if (best) return [best[1], best[2]];
  }
  return [3 + Math.floor(hash(seed, 1) * (W - 6)), 5 + Math.floor(hash(seed, 2) * (H - 9))];
}

// Trails: each place is joined to the nearest thing already joined, starting at home. They go around
// whatever is there, and where there is no way around they stop on one side and go on at the other.
const STEP = { [T.ROAD]: 0.4, [T.PATH]: 0.4, [T.PLAZA]: 0.5, [T.BRIDGE]: 0.5, [T.CITY]: 0.8, [T.MEADOW]: 1.3, [T.FOREST]: 1.6, [T.ROCK]: 2, [T.SNOW]: 1.5, [T.FARM]: 6, [T.PITCH]: 6, [T.BUILDING]: 60, [T.WATER]: 14 };
const HARD = new Set([T.FARM, T.PITCH]);
export function trails(world, home, places) {
  const { W, H, g, kept } = landOf(world);
  const on = new Set([(home[1] + 1) * W + home[0]]), blocked = new Set();
  const front = ([x, y]) => Math.min(H - 1, y + 1) * W + x;
  for (const p of [home, ...places]) for (let j = -2; j <= 0; j++) for (let i = -1; i <= 1; i++) blocked.add((p[1] + j) * W + p[0] + i);
  const far = (p) => Math.hypot(p[0] - home[0], p[1] - home[1]);
  for (const p of [...places].sort((a, b) => far(a) - far(b) || a[0] - b[0] || a[1] - b[1])) {
    const s = front(p); if (on.has(s)) continue;
    const dist = new Map([[s, 0]]), prev = new Map(), buckets = [[s]]; let goal = -1;   // a queue by tenths of cost
    for (let b = 0; b < buckets.length && goal < 0 && b < 6000; b++) for (const i of buckets[b] || []) {
      if (dist.get(i) * 10 < b - 1) continue; if (on.has(i)) { goal = i; break; }
      const x = i % W, y = (i / W) | 0;
      for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = Y * W + X, d = dist.get(i) + (blocked.has(j) && !on.has(j) ? 40 : kept[j] ? 40 : STEP[g[j]] || 1); if (d < (dist.get(j) ?? 1e9)) { dist.set(j, d); prev.set(j, i); const k = Math.max(b, Math.round(d * 10)); (buckets[k] = buckets[k] || []).push(j); } }
    }
    for (let i = goal; i >= 0 && i !== undefined; i = prev.get(i) ?? -1) on.add(i);
    on.add(s);
  }
  for (const i of [...on]) if (kept[i] || HARD.has(g[i])) on.delete(i);
  return on;
}
