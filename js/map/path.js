// Shortest walk between two tiles: streets are quicker than grass, and nothing solid is ever crossed.
import { T } from './tiles.js';
const COST = { [T.ROAD]: 1, [T.PATH]: 1, [T.PLAZA]: 1, [T.BRIDGE]: 1, [T.GRASS]: 1.7, [T.PARK]: 1.6, [T.MEADOW]: 1.8, [T.SAND]: 1.6, [T.PITCH]: 1.8, [T.FARM]: 2.4, [T.FOREST]: 2.4, [T.CITY]: 1.1, [T.ROCK]: 2.6, [T.SNOW]: 2, [T.DUNE]: 1.8 };

// The free tile closest to one. solid: see solid.js.
export function nearestFree(solid, W, H, x, y) {
  x = Math.max(0, Math.min(W - 1, x)); y = Math.max(0, Math.min(H - 1, y));
  for (let r = 0; r < Math.max(W, H); r++) { let best = null, bd = 1e9; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx += Math.abs(dy) === r ? 1 : Math.max(1, r * 2)) { const X = x + dx, Y = y + dy, d = dx * dx + dy * dy - (dy > 0 ? 0.5 : 0); if (X >= 0 && Y >= 0 && X < W && Y < H && !solid[Y * W + X] && d < bd) { bd = d; best = [X, Y]; } } if (best) return best; }
  return [x, y];
}
// If the goal cannot be reached, as close as one can get. Whoever is shut in a corner may squeeze out.
export function findPath(g, solid, W, H, [ax, ay], [bx, by]) {
  const s = ay * W + ax, t = by * W + bx;
  const search = (squeeze) => {
    const dist = new Float64Array(W * H).fill(Infinity), seen = new Uint8Array(W * H), prev = new Int32Array(W * H).fill(-1), heap = [[0, s]]; let count = 0, near = s, nd = Infinity;
    dist[s] = 0;
    const push = (e) => { heap.push(e); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const r = heap[0], e = heap.pop(); if (heap.length) { heap[0] = e; let i = 0; for (;;) { let k = i * 2 + 1; if (k >= heap.length) break; if (k + 1 < heap.length && heap[k + 1][0] < heap[k][0]) k++; if (heap[i][0] <= heap[k][0]) break; [heap[k], heap[i]] = [heap[i], heap[k]]; i = k; } } return r; };
    while (heap.length) {
      const i = pop()[1]; if (seen[i]) continue; seen[i] = 1; const x = i % W, y = (i / W) | 0, d0 = Math.hypot(x - bx, y - by); count++;
      if (d0 < nd && !(squeeze && solid[i])) { nd = d0; near = i; } if (i === t) break;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
        const j = Y * W + X; if (seen[j] || (solid[j] && !squeeze)) continue;
        const d = dist[i] + (solid[j] ? 90 : COST[g[j]] || 2); if (d < dist[j]) { dist[j] = d; prev[j] = i; push([d + Math.abs(X - bx) + Math.abs(Y - by), j]); }
      }
    }
    const out = []; for (let i = near; i !== -1 && i !== s; i = prev[i]) out.push([i % W, (i / W) | 0]);
    return { path: out.reverse(), count, ok: near === t };
  };
  const a = search(false); return a.ok || a.count > 14 ? a.path : search(true).path;
}
