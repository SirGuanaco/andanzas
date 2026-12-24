// Backgrounds of a scene: rooms (wall + floor patterns) and outdoor places. Colours are parameters,
// so a room can take the colours of a real place (see studio/pixelate.js → palette).
import { rng } from '../pixel/core.js';
import { cached, lt, dk, mix } from '../pixel/paint.js';
import { OUTS, baseOut, SW, SH, HZ } from './outdoors.js';

export { OUTS, SW, SH, HZ };

// ---------------------------------------------------------------- walls
export const WALLS = {
  liso: ['Liso', (g, a) => { g.r(0, 0, SW, 3, dk(a, 0.93)); }],
  rayas: ['Rayas', (g, a, b) => { for (let x = 4; x < SW; x += 12) g.r(x, 0, 5, HZ, b); }],
  papel: ['Papel', (g, a, b) => { for (let y = 5; y < HZ; y += 11) for (let x = (y % 22 === 5 ? 6 : 13); x < SW; x += 14) g.p(x, y - 2, b).r(x - 1, y - 1, 3, 1, b).r(x - 2, y, 5, 1, b).r(x - 1, y + 1, 3, 1, b).p(x, y + 2, b); }],
  lunares: ['Lunares', (g, a, b) => { for (let y = 4; y < HZ; y += 8) for (let x = (y % 16 === 4 ? 4 : 10); x < SW; x += 12) g.r(x, y, 2, 2, b); }],
  ladrillo: ['Ladrillo', (g, a, b) => { for (let y = 0; y < HZ; y += 6) { g.r(0, y + 5, SW, 1, b); for (let x = (y % 12 ? 0 : 7); x < SW; x += 14) g.r(x, y, 1, 5, b); } const r = rng(5); for (let k = 0; k < 26; k++) { const y = Math.floor(r() * 9) * 6, x = Math.floor(r() * 12) * 14 + (y % 12 ? 1 : 8); g.r(x, y, 13, 5, r() < 0.5 ? lt(a, 1.12) : dk(a, 0.92)); } }],
  azulejo: ['Azulejo', (g, a, b) => { for (let y = 0; y < HZ; y += 8) for (let x = 0; x < SW; x += 8) { g.r(x, y, 7, 7, ((x + y) / 8) % 2 ? a : b).r(x, y, 7, 1, lt(((x + y) / 8) % 2 ? a : b, 1.2)); g.r(x + 7, y, 1, 8, dk(a, 0.86)).r(x, y + 7, 8, 1, dk(a, 0.86)); } }],
  metro: ['Metro', (g, a) => { const d = dk(a, 0.86), l = lt(a, 1.4); for (let y = 0; y < HZ; y += 6) for (let x = (y % 12 ? -6 : 0); x < SW; x += 12) g.r(x, y, 11, 1, l).r(x + 11, y, 1, 6, d).r(x, y + 5, 12, 1, d); }],
  madera: ['Madera', (g, a) => { for (let x = 0; x < SW; x += 11) { g.r(x, 0, 1, HZ, dk(a, 0.75)).r(x + 1, 0, 1, HZ, lt(a, 1.12)); g.r(x + 4, (x * 7) % 40, 1, 9, dk(a, 0.88)).r(x + 7, (x * 13) % 44, 1, 6, dk(a, 0.88)); } }],
  piedra: ['Piedra', (g, a, b) => { const r = rng(9); for (let y = 0; y < HZ; y += 9) for (let x = -Math.floor(r() * 8); x < SW;) { const w = 9 + Math.floor(r() * 9); g.b(x, y, w - 1, 8, [a, lt(a, 1.1), dk(a, 0.92)][Math.floor(r() * 3)]); x += w; } void b; }],
  hormigon: ['Hormigón', (g, a) => { for (let x = 0; x < SW; x += 44) g.r(x, 0, 1, HZ, dk(a, 0.86)); g.r(0, 26, SW, 1, dk(a, 0.86)); for (let x = 6; x < SW; x += 44) for (const y of [6, 32]) g.r(x, y, 2, 2, dk(a, 0.8)).r(x + 30, y, 2, 2, dk(a, 0.8)); }],
  shoji: ['Shoji', (g, a, b) => { for (let x = 0; x < SW; x += 22) { g.r(x, 4, 2, HZ - 4, b).r(x + 11, 4, 1, HZ - 4, b); } for (let y = 4; y < HZ; y += 12) g.r(0, y, SW, 1, b); g.r(0, 0, SW, 4, b).r(0, 44, SW, 10, b).r(0, 45, SW, 8, lt(b, 1.15)); }],
  verde: ['Jardín vertical', (g, a, b) => { const r = rng(2); for (let k = 0; k < 420; k++) { const x = r() * SW, y = r() * HZ; g.r(x, y, 3, 2, [a, b, lt(a, 1.2), dk(a, 0.85)][Math.floor(r() * 4)]); } for (let k = 0; k < 16; k++) { const x = r() * SW, y = r() * 44; g.r(x, y, 2, 2, ['#F27BA0', '#FFF6E3', '#F7CF4A'][k % 3]); } }],
  cabina: ['Cabina', (g, a) => { for (let x = 0; x < SW; x += 58) g.r(x, 0, 1, HZ, dk(a, 0.84)); g.r(0, 0, SW, 10, dk(a, 0.94)).r(0, 10, SW, 1, dk(a, 0.8)).r(0, 46, SW, 1, dk(a, 0.84)); }],
};

// ---------------------------------------------------------------- floors
const FH = SH - HZ;
export const FLOORS = {
  madera: ['Tablones', (g, a) => { const d = dk(a, 0.84); for (let y = HZ, k = 0; y < SH; y += 6, k++) { g.r(0, y, SW, 1, d); for (let x = (k * 37) % 48; x < SW; x += 48) g.r(x, y, 1, 6, d); g.r((k * 53) % 150, y + 3, 14, 1, dk(a, 0.93)).r((k * 91) % 140 + 20, y + 2, 8, 1, lt(a, 1.08)); } }],
  espiga: ['Espiga', (g, a, b) => { for (let y = HZ; y < SH; y++) for (let x = 0; x < SW; x++) { const u = Math.floor(x / 8), v = u % 2 ? y + (x % 8) : y - (x % 8); const k = ((v % 8) + 8) % 8; if (k === 0 || x % 8 === 0) g.p(x, y, dk(a, 0.84)); else if (Math.floor(v / 8) % 2) g.p(x, y, b); } }],
  ajedrez: ['Ajedrez', (g, a, b) => { for (let y = HZ, j = 0; y < SH; y += 9, j++) for (let x = 0, i = 0; x < SW; x += 11, i++) g.r(x, y, 11, 9, (i + j) % 2 ? a : b); }],
  baldosa: ['Baldosa', (g, a) => { const d = dk(a, 0.88); for (let y = HZ; y < SH; y += 10) g.r(0, y, SW, 1, d); for (let x = 5; x < SW; x += 15) g.r(x, HZ, 1, FH, d); for (let y = HZ + 2; y < SH; y += 10) for (let x = 7; x < SW; x += 15) g.r(x, y, 4, 1, lt(a, 1.2)); }],
  hidraulico: ['Hidráulico', (g, a, b) => { for (let y = HZ, j = 0; y < SH; y += 13, j++) for (let x = 0; x < SW; x += 16) { g.r(x, y, 16, 1, dk(a, 0.86)).r(x, y, 1, 13, dk(a, 0.86)); g.f([[x + 8.5, y + 2], [x + 14, y + 7], [x + 8.5, y + 12], [x + 3, y + 7]], b).r(x + 7, y + 6, 3, 2, a); for (const [i, k] of [[1, 1], [14, 1], [1, 11], [14, 11]]) g.r(x + i, y + k, 2, 1, b); } }],
  moqueta: ['Moqueta', (g, a, b) => { for (let y = HZ + 3; y < SH; y += 5) for (let x = (y % 10 ? 3 : 8); x < SW; x += 10) g.p(x, y, b).p(x + 1, y, b); }],
  tatami: ['Tatami', (g, a, b) => { for (let y = HZ, j = 0; y < SH; y += 24, j++) { g.r(0, y, SW, 2, b); for (let x = j % 2 ? 0 : 29; x < SW; x += 58) g.r(x, y, 2, 24, b); } for (let y = HZ + 4; y < SH; y += 3) g.r(0, y, SW, 1, dk(a, 0.95)); for (let y = HZ, j = 0; y < SH; y += 24, j++) { g.r(0, y, SW, 2, b); for (let x = j % 2 ? 0 : 29; x < SW; x += 58) g.r(x, y, 2, 24, b); } }],
  cemento: ['Cemento', (g, a) => { const r = rng(4); for (let k = 0; k < 90; k++) g.r(r() * SW, HZ + r() * FH, 1 + r() * 3, 1, r() < 0.5 ? dk(a, 0.94) : lt(a, 1.06)); g.r(0, HZ + 36, SW, 1, dk(a, 0.88)).r(88, HZ, 1, FH, dk(a, 0.88)); }],
  terrazo: ['Terrazo', (g, a, b) => { const r = rng(6); for (let k = 0; k < 190; k++) g.r(r() * SW, HZ + r() * FH, 1 + Math.floor(r() * 2), 1 + Math.floor(r() * 2), [b, dk(a, 0.85), lt(b, 1.2), '#E05A4F', '#F2C14B'][Math.floor(r() * 5)]); }],
  losas: ['Losas', (g, a) => { const d = dk(a, 0.85); for (let y = HZ, j = 0; y < SH; y += 11, j++) { g.r(0, y, SW, 1, d); for (let x = (j % 2) * 13; x < SW; x += 26) g.r(x, y, 1, 11, d); g.r((j * 47) % 140, y + 4, 8, 1, lt(a, 1.1)); } }],
};

// ---------------------------------------------------------------- the whole background
export function backdropCanvas(stage, o) {
  const ctx = { moment: o.moment, weather: o.weather, seed: stage.seed };
  if (stage.out && OUTS[stage.out]) return cached(`out${stage.out}|${o.moment}|${o.weather || ''}|${stage.seed || 0}`, SW, SH, (g) => { g.r(0, 0, SW, SH, baseOut(stage.out, ctx)); OUTS[stage.out][1](g, ctx); }, { ink: false });
  const w = stage.wall || { p: 'liso', c: ['#F3E6D2', '#E8D5B8'] }, f = stage.floor || { p: 'madera', c: ['#C98C5A', '#B57B4E'] };
  return cached(`room${JSON.stringify([w, f])}`, SW, SH, (g) => {
    const [a, b] = [w.c[0], w.c[1] || dk(w.c[0], 0.92)], [c, d] = [f.c[0], f.c[1] || dk(f.c[0], 0.9)];
    g.r(0, 0, SW, HZ, a); (WALLS[w.p] || WALLS.liso)[1](g, a, b);
    if (w.z) { g.r(0, HZ - 15, SW, 15, w.z).r(0, HZ - 16, SW, 1, dk(w.z, 0.6)).r(0, HZ - 15, SW, 1, lt(w.z, 1.2)); for (let x = 6; x < SW; x += 20) g.r(x, HZ - 11, 14, 8, dk(w.z, 0.88)).r(x + 1, HZ - 10, 12, 6, lt(w.z, 1.06)); }
    g.r(0, HZ, SW, FH, c); (FLOORS[f.p] || FLOORS.madera)[1](g, c, d);
    g.r(0, HZ - 3, SW, 3, w.z ? dk(w.z, 0.7) : mix(dk(a, 0.6), dk(c, 0.6))).r(0, HZ, SW, 1, '#2A1F2D');
    g.ctx.fillStyle = 'rgba(42,31,45,.16)'; g.ctx.fillRect(0, HZ + 1, SW, 3);
  }, { ink: false });
}
