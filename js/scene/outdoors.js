// The outdoor places, built with the ground kit (terrain.js): the same tiles, trees and houses as the
// map, at the size of the characters. No sky: evening and night are told by the light.
import { INK, rng } from '../pixel/core.js';
import { cached, lt, dk, mix } from '../pixel/paint.js';
import * as T from './terrain.js';

export const SW = 176, SH = 128, HZ = 54;   // HZ: where the back of the place meets the ground
const { C, put, shadow } = T;
const snowy = (o) => o.weather === 'nieve', night = (o) => o.moment === 'noche';
const G = (o, c = C.grass) => (snowy(o) ? mix(c, '#F4F8FF', 0.84) : c);          // ground, white when it snows
const L = (o, c = C.leaf) => (snowy(o) ? mix(c, '#F4F8FF', 0.5) : c);           // leaves
const P = (o, c = C.path) => (snowy(o) ? mix(c, '#F4F8FF', 0.55) : c);
const ROOF = ['#E07A5F', '#5B7FD0', '#4FA38C', '#E9A050', '#C9604F', '#8E6CC8'], WALL = ['#F6E8CF', '#F3D3B4', '#E3EBD8', '#F2C9C0', '#DDE4F0'], AWN = ['#E05A4F', '#3FA39A', '#F2B63C', '#5B7FD0'];
const FLOW = ['#F27BA0', '#FFFFFF', '#F7CF4A', '#E05A4F'];
const flowerbed = (g, o, seed, n, x0, y0, x1, y1) => { if (snowy(o)) return; const r = rng(seed); T.flowers(g, Array.from({ length: n }, (_, i) => [Math.round(x0 + r() * (x1 - x0)), Math.round(y0 + r() * (y1 - y0)), FLOW[i % 4]])); };

// A row of house fronts from side to side, feet at y.
function street(g, o, y, seed, { min = 44, max = 56, x0 = 0, x1 = SW } = {}) {
  const r = rng(seed); let k = Math.floor(r() * 6);
  for (let x = x0 - 2; x < x1;) { let w = 40 + Math.floor(r() * 3) * 7; if (x1 - x - w < 26) w = Math.max(40, x1 - x + 2); const h = min + Math.floor(r() * 3) * Math.floor((max - min) / 2); put(g, T.house({ w, h, wall: WALL[k % 5], roof: snowy(o) ? '#E6EEF8' : ROOF[k % 6], aw: AWN[(k + 1) % 4], lit: night(o) ? 1 : 0, k }), x, y - h); k++; x += w - 1; }
}
const pave = (g, o, x, y, w, h, a = C.stone, l = C.stoned) => T.tiles(g, x, y, w, h, 16, 10, G(o, a), null, G(o, l));

const church = (lit, snow) => cached(`ochurch${lit}${snow}`, 78, 78, (g) => {
  const c = '#F3E0BE', d = dk(c, 0.82), roof = snow ? '#E6EEF8' : '#C9604F', gl = lit ? '#FCE08A' : '#7FB6D8';
  g.r(4, 40, 70, 37, c).f([[1, 41], [39, 24], [77, 41]], roof).f([[8, 41], [39, 28], [70, 41]], c); for (let x = 4; x < 38; x += 5) g.r(x, 39 - (x - 4) * 0.43, 3, 1, dk(roof, 0.76)).r(75 - x, 39 - (x - 4) * 0.43, 3, 1, dk(roof, 0.76));
  g.k(28, 10, 22, 32, c).r(46, 11, 3, 30, d).f([[26, 12], [39, 1], [52, 12]], roof).r(26, 12, 26, 1, INK).r(38, 0, 2, 3, C.gold); g.k(34, 16, 10, 11, '#5A4A5C').r(37, 19, 4, 5, C.gold).r(36, 24, 6, 1, C.gold);
  g.d(39, 35, 5, INK).d(39, 35, 4, gl).r(38, 31, 1, 8, INK).r(35, 35, 8, 1, INK); g.k(29, 52, 20, 25, '#8A5A3C').r(38, 53, 1, 23, INK).r(31, 55, 6, 8, '#A9704A').r(41, 55, 6, 8, '#A9704A').p(36, 66, C.gold).p(41, 66, C.gold).r(26, 49, 26, 3, d).r(26, 48, 26, 1, INK);
  for (const x of [10, 57]) g.k(x, 48, 10, 17, gl).r(x + 4, 49, 1, 15, INK).r(x + 1, 55, 8, 1, INK).r(x - 1, 65, 12, 2, d); g.r(4, 72, 24, 5, d).r(50, 72, 24, 5, d);
});
const castle = (lit, snow) => cached(`ocastle${lit}${snow}`, 112, 66, (g) => { const spire = snow ? '#E6EEF8' : '#5B7FD0';
  const c = '#D8D0E0', d = dk(c, 0.8), l = lt(c, 1.4), gl = lit ? '#FCE08A' : '#4A3B5C';
  const wall = (x, y, w, h) => { g.r(x, y, w, h, c).r(x, y, 2, h, l).r(x + w - 4, y, 4, h, d); for (let b = y + 5, j = 0; b < y + h - 3; b += 7, j++) for (let a = x + 4 + (j % 2) * 7; a < x + w - 8; a += 14) g.r(a, b, 6, 1, d).r(a + 5, b - 3, 1, 3, d); };
  const top = (x, y, w) => { for (let i = 0; i < w - 2; i += 6) g.k(x + i, y, 5, 6, c).r(x + i + 1, y + 1, 3, 1, l); g.r(x, y + 5, w, 1, INK); };
  wall(24, 24, 64, 42); top(24, 18, 66); for (const x of [2, 88]) { wall(x, 18, 22, 48); g.r(x, 18, 1, 48, INK).r(x + 21, 18, 1, 48, INK); g.f([[x - 1, 19], [x + 11, 3], [x + 23, 19]], spire).f([[x + 11, 3], [x + 23, 19], [x + 15, 19]], dk(spire)).r(x - 1, 19, 24, 1, INK); g.k(x + 8, 28, 6, 10, gl); }
  wall(44, 12, 24, 30); g.r(44, 12, 1, 30, INK).r(67, 12, 1, 30, INK).r(44, 42, 24, 1, INK); top(43, 7, 26); g.k(53, 20, 6, 10, gl).r(55, 1, 1, 7, INK).r(56, 1, 8, 4, '#E05A4F'); for (const x of [31, 75]) g.k(x, 34, 6, 9, gl);
  g.r(45, 48, 22, 18, INK).r(47, 46, 18, 3, INK).r(50, 45, 12, 2, INK).r(47, 49, 18, 17, '#8A5A3C'); for (let x = 49; x < 65; x += 4) g.r(x, 49, 1, 17, '#5A3A34'); g.r(47, 54, 18, 1, '#5A3A34').r(47, 60, 18, 1, '#5A3A34');
});
// A row of people seen from the front, far too many to know them.
function crowdRow(g, y, seed) { const r = rng(seed); for (let x = -3; x < SW; x += 9) { const s = ['#EBC0A0', '#D9A47C', '#8A5536', '#F6CFB4'][Math.floor(r() * 4)], hair = ['#3A2620', '#2B2233', '#A0463C', '#E0A95E', '#6B4A3A'][Math.floor(r() * 5)], c = ['#E05A4F', '#F7CF4A', '#4FB8E8', '#FFFFFF', '#F27BA0', '#4FA37A'][Math.floor(r() * 6)], u = Math.floor(r() * 2); g.r(x, y + 7 - u, 9, 7, INK).r(x + 1, y + 8 - u, 7, 6, c).r(x + 1, y - u, 7, 8, INK).r(x + 2, y + 1 - u, 5, 6, s).r(x + 2, y + 1 - u, 5, 2, hair).p(x + 3, y + 4 - u, INK).p(x + 5, y + 4 - u, INK); } }

export const OUTS = {
  jardin: ['Jardín', (g, o) => {
    T.woods(g, 0, SW, 40, { c: [L(o), L(o, '#5FA85A')], rows: 2 }); T.grass(g, 0, 38, SW, SH - 38, G(o));
    for (const x of [-4, 128]) put(g, T.hedge(52, L(o, '#4E9A55')), x, 45);
    shadow(g, 44, 61, 88); put(g, T.house({ w: 84, h: 60, wall: '#F6E8CF', roof: snowy(o) ? '#E6EEF8' : '#E07A5F', lit: night(o) ? 1 : 0, k: 0, home: 1 }), 46, 2);
    T.path(g, [[50, 62, 16, 26], [50, 78, 60, 16], [94, 84, 16, 44]], P(o), P(o, C.pathd));
    flowerbed(g, o, 4, 6, 72, 66, 126, 73); flowerbed(g, o, 11, 7, 6, 66, 40, 92); flowerbed(g, o, 23, 8, 122, 72, 168, 112); T.tall(g, 2, 112, 3, 2, L(o, '#5FA85A'));
  }],
  calle: ['Calle', (g, o) => {
    g.r(0, 0, SW, 56, '#5A4A66'); T.roofs(g, 0, SW, -8, 14, (o.seed || 3) + 40, night(o), 0, snowy(o)); street(g, o, 55, o.seed || 3);
    pave(g, o, 0, 55, SW, 48); shadow(g, 0, 55, SW, 4);
    g.r(0, 102, SW, 3, C.stoned).r(0, 105, SW, 2, INK).r(0, 107, SW, 21, G(o, '#A8A2B6')); for (let x = 5; x < SW; x += 24) g.r(x, 117, 12, 2, '#F7EFD8'); const r = rng(4); for (let k = 0; k < 24; k++) g.r(r() * SW, 109 + r() * 17, 2, 1, G(o, '#8D879E'));
  }],
  plaza: ['Plaza', (g, o) => {
    g.r(0, 0, SW, 56, '#5A4A66'); T.roofs(g, 0, SW, -8, 14, 21, night(o), 0, snowy(o)); street(g, o, 55, 12, { x1: 54, min: 44, max: 52 }); street(g, o, 55, 17, { x0: 124, min: 44, max: 52 }); put(g, church(night(o) ? 1 : 0, snowy(o)), 49, -22);
    T.tiles(g, 0, 55, SW, SH - 55, 16, 12, G(o, '#EADFCB'), G(o, '#DCCDB4'), G(o, '#C9B99E')); shadow(g, 0, 55, SW, 4);
    for (const [k, c] of [[0, '#C9705A'], [3, '#EADFCB']]) T.round(g, 48 + k, 78 + k, 80 - k * 2, 46 - k * 2, 18, G(o, c)); T.tiles(g, 62, 84, 52, 34, 13, 9, G(o, '#EADFCB'), G(o, '#E0C9A8'), G(o, '#CDB99A'));
  }],
  parque: ['Parque', (g, o) => {
    T.woods(g, 0, SW, 44, { c: [L(o), L(o, '#5FA85A')], rows: 2 }); T.grass(g, 0, 40, SW, SH - 40, G(o)); T.woods(g, 0, SW, 46, { c: [L(o), L(o, '#5FA85A')], rows: 1, back: null });
    for (const x of [0, 104]) put(g, T.hedge(72, L(o, '#4E9A55')), x, 46);
    T.path(g, [[78, 46, 20, 40], [60, 80, 56, 16], [60, 88, 20, 44], [96, 88, 20, 44], [66, 92, 44, 40]], P(o), P(o, C.pathd)); T.path(g, [[116, 82, 64, 11]], P(o), P(o, C.pathd));
    flowerbed(g, o, 5, 12, 4, 66, 54, 112); flowerbed(g, o, 8, 7, 122, 98, 168, 116); T.tall(g, 2, 114, 3, 2, L(o, '#5FA85A'));
  }],
  bosque: ['Bosque', (g, o) => {
    T.grass(g, 0, 40, SW, SH - 40, G(o, C.forest)); T.woods(g, 0, SW, 50, { kind: 'pine', c: [L(o, '#3A8054'), L(o, '#2F7450')], rows: 3, step: 13 });
    T.path(g, [[76, 50, 24, 34], [66, 76, 40, 16], [62, 84, 50, 50]], P(o, '#DCC593'), P(o, '#B79A68'));
    for (const [x, y] of [[-4, 74], [178, 76]]) { shadow(g, x - 12, y - 2, 24); put(g, T.pine(L(o)), x - 14, y - 45); }
    T.tall(g, 118, 62, 4, 2, L(o, '#4E9A55')); T.tall(g, 26, 58, 4, 2, L(o, '#4E9A55')); T.tall(g, 146, 106, 3, 2, L(o, '#4E9A55'));
    if (!snowy(o)) for (const [x, y] of [[50, 72], [126, 92], [14, 108]]) g.r(x + 2, y + 4, 2, 3, '#FFF6E3').e(x, y, 5, 4, INK).r(x + 1, y + 1, 4, 3, '#E05A4F').p(x + 2, y + 2, '#FFFFFF').p(x + 4, y + 1, '#FFFFFF');
    put(g, T.boulder('#B4AEC0', 0), 104, 66);
  }],
  montana: ['Montaña', (g, o) => {
    const top = G(o); T.grass(g, 0, 0, SW, 12, top); for (const x of [10, 34, 88, 132, 156]) put(g, T.pine(L(o, C.pine)), x - 14, -34 + (x % 3) * 2);
    T.cliff(g, 0, 10, SW, 16, { top, seed: 2 }); T.grass(g, 0, 28, SW, 8, top); put(g, T.pine(L(o, C.pine)), 134, -10); put(g, T.pine(L(o, C.pine)), 4, -11); put(g, T.bush(L(o)), 88, 18); put(g, T.boulder('#C9B8A8', 0), 36, 23);
    T.cliff(g, 0, 35, SW, 18, { top, seed: 5 }); T.grass(g, 0, 54, SW, SH - 54, top); shadow(g, 0, 54, SW, 4);
    T.stairs(g, 60, 10, 14, 17); T.stairs(g, 60, 35, 14, 19); T.pond(g, 98, 56, 36, 12, 5);
    for (const [y, h] of [[8, 19], [27, 32]]) g.r(108, y, 16, h, INK).r(109, y, 14, h, C.water).r(111, y, 2, h, C.foam).r(116, y, 1, h, C.foam).r(120, y, 2, h, C.foam); g.r(107, 57, 18, 2, C.foam);
    T.path(g, [[60, 57, 14, 30], [60, 80, 46, 14], [66, 84, 46, 50]], P(o), P(o, C.pathd)); flowerbed(g, o, 6, 14, 6, 64, 54, 110); flowerbed(g, o, 9, 7, 124, 78, 168, 104); put(g, T.boulder('#C9B8A8', 1), 24, 62);
  }],
  playa: ['Playa', (g, o) => {
    T.sea(g, 0, 0, SW, 70, 0.55); const i = 118; T.round(g, i - 3, 38, 46, 13, 5, C.foam); put(g, T.boulder('#C9B8A8', 1), i - 2, 31); put(g, T.boulder('#B4A494', 1), i + 18, 32); T.round(g, i + 2, 34, 34, 11, 4, '#B7A795'); T.round(g, i + 3, 32, 32, 9, 4, G(o)); put(g, T.lighthouse(), i + 5, -20); put(g, T.bush(L(o)), i + 22, 26); put(g, T.boat('#E05A4F'), 66, 2); g.r(68, 38, 30, 1, C.foam); put(g, T.boat('#F7CF4A', 0), 18, 14); g.r(20, 50, 30, 1, C.foam);
    g.r(0, 68, SW, 6, '#D9BE82'); T.sand(g, 0, 73, SW, SH - 73, snowy(o) ? G(o, C.sand) : C.sand, C.sandd); T.ripples(g, 0, 80, SW, 46, C.sandd);
    g.r(22, 92, 5, 1, '#F59A3C').r(24, 90, 1, 5, '#F59A3C').p(23, 94, '#F59A3C').p(25, 94, '#F59A3C').r(149, 88, 3, 2, '#F9C0D0').p(150, 87, '#F9C0D0').r(96, 84, 3, 2, '#FFFFFF').p(97, 83, '#FFFFFF');
  }],
  lago: ['Lago', (g, o) => {
    T.woods(g, 0, SW, 24, { c: [L(o), L(o, '#3E8E57')], rows: 2, step: 10 }); T.grass(g, 0, 18, SW, 10, G(o)); T.woods(g, 0, SW, 24, { c: [L(o), L(o, '#3E8E57')], rows: 1, back: null });
    g.r(0, 26, SW, 3, C.bank).r(0, 29, SW, 1, '#3E6E96').r(0, 30, SW, 1, C.foam); T.sea(g, 0, 31, SW, 49, 0.4); T.grass(g, 0, 84, SW, SH - 84, G(o)); g.r(0, 79, SW, 1, C.foam).r(0, 80, SW, 4, C.bank).r(0, 83, SW, 1, dk(C.bank, 0.8)); for (let x = 0; x < SW; x += 7) g.r(x, 84, 3, 1, dk(C.bank, 0.8));
    for (const [x, y, f] of [[14, 44, 1], [26, 50, 0], [148, 40, 1], [66, 38, 0]]) T.lily(g, x, y, f);
    g.r(78, 56, 20, 30, INK); T.planks(g, 79, 57, 18, 28, C.wood, C.woodd, 5); for (const [x, y] of [[76, 54], [97, 54], [76, 78], [97, 78]]) g.k(x, y, 4, 9, '#B57B4E');
    for (const x of [3, 9, 58, 160, 167, 172]) g.r(x, 68, 1, 14, '#3E8E57').r(x + 2, 71, 1, 11, '#4E9A55').r(x - 1, 65, 2, 5, INK).r(x, 65, 1, 4, '#8A5A3C');
    T.path(g, [[80, 86, 17, 14], [62, 96, 52, 34]], P(o), P(o, C.pathd)); flowerbed(g, o, 3, 10, 118, 92, 168, 118); flowerbed(g, o, 4, 6, 34, 92, 54, 118);
  }],
  nieve: ['Nieve', (g, o) => {
    const s = C.snow; T.grass(g, 0, 30, SW, SH - 30, s); T.woods(g, 0, SW, 46, { kind: 'pine', c: ['#5E9A84', '#4F8A76'], rows: 3, step: 13, back: '#3E6E68' });
    for (const x of [8, 32, 56, 152, 174]) { shadow(g, x - 11, 47, 22); put(g, T.pine('#5E9A84', 1), x - 14, 4); }
    shadow(g, 76, 54, 60); put(g, T.cabin(night(o) ? 1 : 0), 78, 6); T.path(g, [[108, 56, 16, 34], [66, 82, 56, 14], [62, 88, 40, 44]], '#DCE6F2', C.snowd);
    for (const x of [0, 132]) put(g, T.fence(x ? 46 : 58, '#C98C5A'), x, 60); for (const [x, y, w] of [[10, 84, 18], [128, 112, 22], [18, 114, 14], [134, 80, 12]]) g.r(x, y, w, 1, C.snowd).r(x + 3, y + 1, w - 6, 1, C.snowd);
    put(g, T.boulder('#C6D0E0', 1), 140, 58);
  }],
  mirador: ['Mirador', (g, o) => {
    T.roofs(g, 0, SW, -10, 6, (o.seed || 21) + 1, night(o), 0.42, snowy(o)); T.roofs(g, 0, SW, 4, 22, (o.seed || 21) + 2, night(o), 0.22, snowy(o)); T.roofs(g, 0, SW, 20, 56, o.seed || 21, night(o), 0, snowy(o));
    g.r(0, 48, SW, 21, 'rgba(42,31,45,.34)'); for (let x = 5; x < SW; x += 12) g.k(x, 53, 6, 13, C.stone).r(x + 2, 54, 1, 11, '#FFFFFF').r(x + 4, 54, 1, 11, C.stoned); g.r(0, 47, SW, 8, INK).r(0, 48, SW, 5, C.stone).r(0, 48, SW, 1, '#FFFFFF').r(0, 52, SW, 1, C.stoned).r(0, 64, SW, 6, INK).r(0, 65, SW, 4, C.stone).r(0, 68, SW, 1, C.stoned);
    pave(g, o, 0, 70, SW, 58, '#EADFCB', '#CDBDA2'); shadow(g, 0, 70, SW, 4); for (const x of [58, 112]) { g.k(x, 42, 12, 28, C.stone).r(x + 1, 43, 3, 26, '#FFFFFF').r(x + 9, 43, 2, 26, C.stoned).r(x - 1, 41, 14, 3, INK).r(x, 42, 12, 1, '#FFFFFF'); put(g, T.bush(L(o)), x - 4, 28); }
  }],
  campo: ['Campo', (g, o) => {
    T.woods(g, 0, SW, 16, { c: [L(o), L(o, '#5FA85A')], rows: 1 }); T.grass(g, 0, 12, SW, SH - 12, G(o, C.meadow));
    const b = snowy(o) ? '#D8CDEB' : '#A98AD8', d = '#7A58B4'; g.r(0, 18, 112, 37, '#B98F62'); for (let y = 18; y < 52; y += 9) for (let x = -4 + ((y / 9) % 2) * 5; x < 108; x += 10) g.e(x, y, 10, 9, INK).e(x + 1, y + 1, 8, 7, d).e(x + 1, y + 1, 7, 5, b).p(x + 3, y + 2, lt(b, 1.5)).p(x + 6, y + 3, lt(b, 1.5)).r(x + 3, y + 8, 5, 1, '#4E9A55');
    put(g, T.barn(night(o) ? 1 : 0), 120, 2); shadow(g, 122, 54, 46); put(g, T.hay(), 158, 40); put(g, T.fence(112), -2, 48);
    T.path(g, [[136, 56, 18, 22], [70, 70, 84, 14], [64, 76, 48, 56]], P(o), P(o, C.pathd)); flowerbed(g, o, 14, 14, 4, 72, 56, 108); flowerbed(g, o, 15, 7, 122, 92, 168, 104); T.tall(g, 146, 62, 4, 1, L(o, '#5FA85A'));
  }],
  puerto: ['Puerto', (g, o) => {
    g.r(0, 0, SW, 18, '#5A4A66'); street(g, o, 18, 31, { min: 44, max: 44 }); g.r(0, 18, SW, 4, C.stone).r(0, 21, SW, 1, C.stoned); g.r(0, 22, SW, 9, INK).r(0, 22, SW, 8, '#A8A0B0'); for (let x = 0; x < SW; x += 12) g.r(x, 22, 1, 8, '#857C92').r(x + 5, 26, 5, 1, '#857C92'); T.sea(g, 0, 31, SW, 42, 0.45);
    for (const [x, y, c, s] of [[8, 26, '#E05A4F', 1], [52, 22, '#5B7FD0', 1], [128, 25, '#F7CF4A', 1], [94, 28, '#4FA37A', 0]]) { put(g, T.boat(c, s), x, y); g.r(x + 3, y + 36, 28, 1, C.foam); }
    g.r(0, 72, SW, 2, INK); T.planks(g, 0, 74, SW, 54, G(o, C.wood), G(o, C.woodd)); g.r(0, 74, SW, 3, '#B57B4E').r(0, 77, SW, 1, C.woodd); for (const x of [40, 130]) g.k(x, 66, 9, 12, '#5A4A5C').r(x + 1, 67, 7, 3, '#8E8AA0').r(x - 1, 69, 11, 1, INK);
  }],
  terraza: ['Terraza', (g, o) => {
    T.roofs(g, 0, SW, -10, 8, 40, night(o), 0.36, snowy(o)); T.roofs(g, 0, SW, 6, 40, 41, night(o), 0.1, snowy(o)); g.r(0, 34, SW, 8, 'rgba(42,31,45,.3)');
    for (let x = -2; x < SW; x += 60) { put(g, T.hedge(58, L(o, '#4E9A55'), 16), x, 34); g.k(x, 46, 58, 11, '#B5654A').r(x + 1, 47, 56, 2, lt('#B5654A', 1.25)).r(x + 1, 53, 56, 3, dk('#B5654A', 0.85)); if (!snowy(o)) for (let k = 5; k < 54; k += 9) g.r(x + k, 37 + (k % 4), 2, 2, FLOW[k % 3]); }
    g.r(0, 57, SW, 1, INK); T.planks(g, 0, 58, SW, 70, G(o, C.wood), G(o, C.woodd)); shadow(g, 0, 58, SW, 4);
  }],
  festival: ['Festival', (g, o) => {
    T.grass(g, 0, 30, SW, 20, G(o)); T.woods(g, 0, SW, 46, { c: [L(o), L(o, '#5FA85A')], rows: 2 }); T.grass(g, 0, 46, SW, SH - 44, G(o));
    g.k(14, 1, 148, 48, '#5A4E86').r(20, 8, 136, 40, night(o) ? '#2A2350' : '#453C78'); for (let x = 16; x < 160; x += 8) g.f([[x, 7], [x + 4, 2], [x + 8, 7]], '#8E8AA0').f([[x + 1.5, 7], [x + 4, 4], [x + 6.5, 7]], '#5A4E86'); g.r(15, 7, 146, 1, INK);
    for (const x of [15, 154]) { g.r(x, 2, 7, 47, '#8E8AA0').r(x + (x > 80 ? 0 : 6), 8, 1, 41, INK); for (let y = 10; y < 46; y += 6) g.r(x + 1, y, 5, 1, '#5A4E86').r(x + 2, y + 3, 3, 1, '#5A4E86'); } for (const x of [30, 57, 84, 111, 138]) g.k(x, 8, 8, 5, '#3B3346').r(x + 2, 11, 4, 1, '#FCE08A');
    g.d(88, 27, 13, '#F27BA0').d(88, 27, 11, night(o) ? '#2A2350' : '#453C78').f([[90, 17], [82, 28], [88, 28], [85, 38], [95, 25], [89, 25], [94, 17]], C.gold);
    g.k(8, 41, 160, 17, '#8E6CC8').r(9, 42, 158, 3, lt('#8E6CC8', 1.3)).r(9, 47, 158, 10, '#4A3F6E'); for (let x = 13; x < 164; x += 10) g.r(x, 49, 6, 6, '#3B3258'); shadow(g, 6, 58, 164, 4);
    g.r(0, 66, SW, 62, 'rgba(154,122,72,.14)'); T.tall(g, -2, 62, 1, 2, L(o, '#5FA85A')); const r = rng(8); for (let k = 0; k < 20; k++) g.r(r() * SW, 72 + r() * 52, 2, 1, ['#F27BA0', '#F7CF4A', '#4FB8E8'][k % 3]);
  }, (g, o, t) => { const cs = ['#F27BA0', '#4FB8E8', '#F7CF4A', '#8CE0A0']; for (let i = 0; i < 5; i++) { const x = 34 + i * 27, c = cs[(i + Math.floor(t / 4)) % 4], tilt = Math.sin(t / 6 + i) * 10; for (let y = 13; y < 41; y++) { const w = (y - 11) * 0.28, X = Math.round(x + (tilt * (y - 13)) / 30); for (let k = -Math.round(w); k <= w; k++) if ((X + k + y) % 2 === 0) g.p(X + k, y, c); } } }],
  estadio: ['Estadio', (g, o) => {
    g.r(0, 0, SW, 46, '#8E8AA0'); for (let j = 0; j < 4; j++) { const y = -3 + j * 11; crowdRow(g, y, 30 + j); g.r(0, y + 11, SW, 3, INK).r(0, y + 12, SW, 1, '#C9C2D8'); }
    for (let x = 0, i = 0; x < SW; x += 44, i++) { const c = ['#E05A4F', '#5B7FD0', '#F7CF4A', '#3FA39A'][i % 4]; g.k(x, 42, 44, 14, c).r(x + 1, 43, 42, 2, lt(c, 1.3)); for (let k = 0; k < 3; k++) g.r(x + 9 + k * 10, 47, 6, 5, '#FFF6E3').r(x + 11 + k * 10, 49, 2, 1, c); }
    for (let y = 56, i = 0; y < SH; y += 12, i++) { T.grass(g, 0, y, SW, 12, G(o, i % 2 ? '#6BB95C' : '#82CB6E')); } shadow(g, 0, 56, SW, 3);
    g.r(0, 62, SW, 2, '#FFFFFF').r(87, 62, 2, 66, '#FFFFFF'); const n = 420; for (let k = 0; k < n; k++) { const a = (k / n) * 6.2832; g.r(88 + Math.cos(a) * 34, 96 + Math.sin(a) * 18, 2, 1, '#FFFFFF'); } g.r(86, 95, 4, 3, '#FFFFFF');
  }],
  piscina: ['Piscina', (g, o) => {
    T.woods(g, 0, SW, 32, { c: [L(o), L(o, '#5FA85A')], rows: 2, step: 12 }); for (const x of [-2, 58, 118]) put(g, T.hedge(60, L(o, '#4E9A55'), 18), x, 25);
    T.tiles(g, 0, 42, SW, 86, 14, 10, G(o, '#F0E2C8'), null, G(o, '#D9C7A6')); shadow(g, 0, 42, SW, 3);
    T.round(g, 9, 50, 158, 44, 8, INK); T.round(g, 10, 51, 156, 42, 8, '#FFFFFF'); T.round(g, 14, 55, 148, 35, 5, INK); T.round(g, 15, 56, 146, 33, 5, '#5CC4E8'); T.within(g, 15, 56, 146, 33, () => { g.r(15, 56, 146, 5, '#3F9CC8'); for (let y = 66; y < 88; y += 8) for (let x = 18; x < 160; x += 12) g.r(x, y, 5, 2, '#E05A4F').r(x + 5, y, 5, 2, '#FFF6E3'); T.waves(g, 18, 60, 140, 28, '#B5E8F8'); });
    for (const x of [138, 146]) g.r(x, 48, 2, 14, '#8E8AA0').r(x, 48, 1, 14, '#FFFFFF'); g.r(138, 57, 10, 1, '#8E8AA0');
  }, (g, o, t) => { for (let k = 0; k < 9; k++) g.r(20 + ((k * 37 + Math.floor(t / 2)) % 130), 62 + ((k * 11) % 25), 4, 1, '#E8F9FE'); }],
  feria: ['Feria', (g, o) => {
    T.woods(g, 0, SW, 34, { c: [L(o), L(o, '#5FA85A')], rows: 2, step: 12 }); T.grass(g, 0, 32, SW, SH - 32, G(o)); for (const [x, c] of [[4, '#E05A4F'], [124, '#5B7FD0']]) { shadow(g, x + 2, 55, 46); put(g, T.tent(c), x, 12); } shadow(g, 62, 48, 50); put(g, T.tent('#F2B63C', 40, 38), 68, 10);
    T.path(g, [[0, 64, SW, 30], [40, 84, 100, 46], [-6, 58, 188, 20]], P(o, '#EBD3A2'), P(o, '#C6A272'), 6); T.path(g, [[-6, 58, 188, 72]], P(o, '#EBD3A2'), P(o, '#C6A272'), 6);
    const cs = ['#E05A4F', '#F7CF4A', '#4FB8E8', '#F27BA0']; for (let x = 0; x < SW; x++) g.p(x, 4 + Math.round(5 * Math.sin((Math.PI * (x % 58)) / 58)), INK); for (let x = 3, i = 0; x < SW; x += 10, i++) { const y = 5 + Math.round(5 * Math.sin((Math.PI * (x % 58)) / 58)); g.f([[x - 1, y], [x + 8, y], [x + 3.5, y + 8]], INK).f([[x, y], [x + 7, y], [x + 3.5, y + 6]], cs[i % 4]); }
  }],
  castillo: ['Castillo', (g, o) => {
    T.grass(g, 0, 30, SW, 20, G(o)); T.woods(g, 0, SW, 48, { c: [L(o), L(o, '#5FA85A')], rows: 2 }); T.grass(g, 0, 48, SW, SH - 46, G(o)); put(g, castle(night(o) ? 1 : 0, snowy(o)), 32, -9);
    g.r(0, 57, SW, 1, C.bank).r(0, 58, SW, 1, '#3E6E96').r(0, 59, SW, 11, C.water).r(0, 59, SW, 1, C.foam).r(0, 69, SW, 1, C.foam).r(0, 70, SW, 2, C.bank); T.waves(g, 0, 60, SW, 9, lt(C.water, 1.45));
    g.r(74, 55, 28, 19, INK); T.planks(g, 76, 55, 24, 18, C.wood, C.woodd, 4); g.r(74, 55, 3, 19, INK).r(75, 55, 1, 18, '#B57B4E').r(99, 55, 3, 19, INK).r(100, 55, 1, 18, '#B57B4E');
    T.path(g, [[78, 74, 20, 24], [66, 90, 44, 40]], P(o), P(o, C.pathd)); for (const x of [58, 108]) put(g, T.bush(L(o)), x, 72); flowerbed(g, o, 21, 10, 34, 84, 60, 116); flowerbed(g, o, 22, 8, 116, 84, 166, 112);
  }],
  desierto: ['Dunas', (g, o) => {
    T.sand(g, 0, 0, SW, SH, '#F0D49A', '#DDB978');
    const dune = (y, a, s, c) => { for (let x = 0; x < SW; x++) { const h = Math.round(a * (0.5 + 0.5 * Math.sin(x / 26 + s)) + a * 0.3 * Math.sin(x / 11 + s * 2)); g.r(x, y - h, 1, 1, '#B98F52').r(x, y - h + 1, 1, 1, '#FBE9BC').r(x, y - h + 2, 1, h + 8, c); if (Math.sin(x / 26 + s) > 0.2 && (x + h) % 2) g.r(x, y - h + 5, 1, 4, '#DDB978'); } };
    g.r(0, 0, SW, 20, '#D9AE6A'); dune(12, 8, 1, '#E3BE7E'); put(g, T.pyramid(), 22, -2); put(g, T.pyramid(), 88, 6); dune(50, 9, 2.4, '#EBCB8C'); dune(64, 8, 5, '#F0D49A'); T.sand(g, 0, 70, SW, 58, '#F0D49A', '#DDB978'); T.ripples(g, 0, 72, SW, 54, '#DDB978'); put(g, T.boulder('#D2A672', 1), 120, 62); put(g, T.boulder('#D2A672', 0), 74, 70);
  }],
  metro: ['Andén', (g, o) => {
    const a = '#F2EADA', d = dk(a, 0.86); g.r(0, 0, SW, HZ, a); for (let y = 0; y < 34; y += 6) for (let x = (y % 12 ? -6 : 0); x < SW; x += 12) g.r(x, y, 11, 1, '#FFFFFF').r(x + 11, y, 1, 6, d).r(x, y + 5, 12, 1, d);
    g.r(0, 11, SW, 8, '#E05A4F').r(0, 11, SW, 1, INK).r(0, 18, SW, 1, INK).k(58, 7, 60, 16, '#FFFFFF').k(61, 9, 54, 12, '#3E5DA8'); for (let k = 0; k < 6; k++) g.r(67 + k * 7, 13, 5, 4, '#FFFFFF');
    g.r(0, 29, SW, 28, INK).r(0, 30, SW, 26, '#DAD4E6').r(0, 30, SW, 2, '#FFFFFF').r(0, 48, SW, 4, '#E05A4F').r(0, 52, SW, 4, '#8E8AA0'); for (let x = 4; x < SW; x += 44) { g.k(x, 34, 22, 12, night(o) ? '#FCE08A' : '#FBEDB8').r(x + 2, 36, 5, 1, '#FFFFFF').k(x + 27, 32, 12, 24, '#C9C2D8').r(x + 33, 33, 1, 22, INK).r(x + 29, 35, 3, 9, '#9AD3F0').r(x + 35, 35, 2, 9, '#9AD3F0'); }
    g.r(0, 57, SW, 4, '#3B3346').r(0, 61, SW, 1, INK).r(0, 62, SW, 4, C.gold); for (let x = 1; x < SW; x += 4) g.r(x, 63, 2, 2, '#C9A02E'); T.tiles(g, 0, 66, SW, 62, 18, 11, '#DAD3CC', null, '#BDB4AE');
  }],
};

// What moves on the ground: waves, waterfalls, butterflies.
// What shows through the gaps (between balusters, behind planters...).
export const baseOut = (out, o) => (['montana', 'feria'].includes(out) ? G(o) : out === 'piscina' ? '#2E5C3C' : '#5A4A66');
export function animateOut(g, out, o, t) {
  const def = OUTS[out]; if (!def) return;
  if (def[2]) def[2](g, o, t);
  if (out === 'playa') { const k = Math.round(2 * Math.sin(t / 7)); for (let x = 0; x < SW; x += 2) { const y = 68 + k + Math.round(1.6 * Math.sin(x / 10 + t / 10)); g.r(x, 64, 2, y - 64, C.water).r(x, y, 2, 2, '#FFFFFF').r(x, y + 2, 2, 1, C.foam); } }
  if (['playa', 'lago', 'puerto', 'castillo'].includes(out)) { const [y0, n] = { playa: [4, 56], lago: [34, 42], puerto: [34, 34], castillo: [61, 7] }[out]; for (let i = 0; i < 9; i++) { const s = (t + i * 7) % 30; if (s < 12) { const x = (i * 41 + 13) % (SW - 8), y = y0 + ((i * 17) % n); g.r(x + 1, y, s < 3 || s > 8 ? 2 : 4, 1, '#FFFFFF'); } } }
  if (out === 'montana') { for (const [y, h] of [[8, 19], [27, 30]]) for (let i = 0; i < 5; i++) g.r(110 + i * 3 - (i > 3 ? 1 : 0), y + ((t * 2 + i * 7) % (h - 5)), 1, 4, '#FFFFFF'); const s = t % 6 < 3; g.r(s ? 104 : 106, 58, 3, 1, '#FFFFFF').r(s ? 126 : 124, 59, 3, 1, '#FFFFFF'); }
  if (o.moment !== 'noche' && !o.weather && ['parque', 'campo', 'bosque', 'montana', 'lago', 'castillo'].includes(out)) for (const [x0, y0, c, s] of [[36, 74, '#FFF6E3', 0], [138, 86, '#F7CF4A', 9]]) { const x = Math.round(x0 + 14 * Math.sin(t / 17 + s) + 4 * Math.sin(t / 5)), y = Math.round(y0 + 7 * Math.sin(t / 11 + s)), w = Math.floor(t / 2) % 2; g.r(x - (w ? 2 : 1), y - 1, w ? 2 : 1, 2, c).r(x + 1, y - 1, w ? 2 : 1, 2, c).r(x, y - 1, 1, 3, INK); }
}
// What shines by itself, over the darkness.
export function glowOut(g, out, o, t) {
  if (o.moment !== 'noche' || o.weather || !['parque', 'campo', 'bosque', 'montana', 'lago', 'castillo'].includes(out)) return;
  for (let i = 0; i < 9; i++) { const k = (t + i * 11) % 46; if (k > 22) continue; const x = Math.round(12 + ((i * 47) % 150) + 6 * Math.sin(t / 14 + i)), y = Math.round(58 + ((i * 31) % 52) + 4 * Math.sin(t / 9 + i * 2)); if (k > 4 && k < 18) g.p(x - 1, y, '#C9C26A').p(x + 1, y, '#C9C26A').p(x, y - 1, '#C9C26A').p(x, y + 1, '#C9C26A'); g.p(x, y, '#FFF9B8'); }
}
// Pixels painted as lit glass stay bright at night: a mask of them, once per background.
const GLASS = new Set([0xfce08a, 0xfff6d8]);
const masks = new WeakMap();
export function litGlass(cv) {
  if (masks.has(cv)) return masks.get(cv);
  const m = document.createElement('canvas'); m.width = cv.width; m.height = cv.height;
  const c = m.getContext('2d'), im = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height), a = im.data; let n = 0;
  for (let i = 0; i < a.length; i += 4) { const on = GLASS.has((a[i] << 16) | (a[i + 1] << 8) | a[i + 2]); a[i] = a[i + 1] = a[i + 2] = 255; a[i + 3] = on ? 255 : 0; if (on) n++; }
  c.putImageData(im, 0, 0); masks.set(cv, n ? m : null); return masks.get(cv);
}
