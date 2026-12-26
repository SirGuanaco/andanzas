// Shortest walk between two tiles: streets are quicker than grass, and houses and water are avoided.
import { T } from './tiles.js';
const COST = { [T.ROAD]: 1, [T.PATH]: 1, [T.PLAZA]: 1, [T.BRIDGE]: 1, [T.GRASS]: 1.7, [T.PARK]: 1.6, [T.MEADOW]: 1.8, [T.SAND]: 1.6, [T.PITCH]: 1.8, [T.FARM]: 2.4, [T.FOREST]: 2.4, [T.CITY]: 1.1, [T.ROCK]: 2.6, [T.SNOW]: 2, [T.DUNE]: 1.8, [T.BUILDING]: 14, [T.WATER]: 40 };
export const walkable = (c) => c !== T.BUILDING && c !== T.WATER;

export function nearestWalkable(g, W, H, x, y) {
  for (let r = 0; r < 12; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < W && Y < H && walkable(g[Y * W + X])) return [X, Y]; }
  return [x, y];
}
export function findPath(g, W, H, [ax, ay], [bx, by]) {
  const s = ay * W + ax, t = by * W + bx, dist = new Float32Array(W * H).fill(Infinity), prev = new Int32Array(W * H).fill(-1), heap = [[0, s]];
  dist[s] = 0;
  const push = (e) => { heap.push(e); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const r = heap[0], e = heap.pop(); if (heap.length) { heap[0] = e; let i = 0; for (;;) { let k = i * 2 + 1; if (k >= heap.length) break; if (k + 1 < heap.length && heap[k + 1][0] < heap[k][0]) k++; if (heap[i][0] <= heap[k][0]) break; [heap[k], heap[i]] = [heap[i], heap[k]]; i = k; } } return r; };
  while (heap.length) {
    const [, i] = pop(); if (i === t) break;
    const x = i % W, y = (i / W) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
      const j = Y * W + X, d = dist[i] + (COST[g[j]] || 2); if (d < dist[j]) { dist[j] = d; prev[j] = i; push([d + Math.abs(X - bx) + Math.abs(Y - by), j]); }
    }
  }
  const out = []; for (let i = t; i !== -1 && i !== s; i = prev[i]) out.push([i % W, (i / W) | 0]);
  return out.reverse();
}
