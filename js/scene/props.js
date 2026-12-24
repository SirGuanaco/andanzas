// Catalogue of objects for the scene engine. Every object is a small drawing function with its own
// colours, so the same chair can be red velvet in a theatre or white plastic on a terrace.
// Anchor: bottom centre. Cells keep a 1 px margin for the automatic ink outline.
import { INK, rng } from '../pixel/core.js';
import { cached, flipped, lt, dk, mix } from '../pixel/paint.js';
import { charCanvas, randomLook } from '../pixel/sprites.js';
import { paintSky } from './sky.js';

const WOOD = '#B57B4E', WOODD = '#8A5A3C', METAL = '#8E8AA0', LEAF = '#3E8E57', LEAFD = '#2C6B44', LEAFL = '#62B46C', CREAM = '#FFF6E3', GOLD = '#F7CF4A', RED = '#E05A4F';

export const PROPS = {};
export const CATS = [['mesas', 'Mesas'], ['asientos', 'Asientos'], ['comida', 'Comida'], ['muebles', 'Muebles'], ['pared', 'Pared'], ['luces', 'Luces'], ['plantas', 'Plantas'], ['fuera', 'Fuera'], ['ocio', 'Ocio'], ['fiesta', 'Fiesta'], ['gente', 'Gente']];

function P(id, name, cat, w, h, draw, o = {}) { PROPS[id] = { id, name, cat, w, h, draw, layer: 'floor', c: [], ...o }; }

// ---------------------------------------------------------------- tables
const checks = (g, x, y, w, h, a, b, s = 3) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) g.p(x + i, y + j, (Math.floor(i / s) + Math.floor(j / s)) % 2 ? a : b); };
P('mesa', 'Redonda', 'mesas', 38, 24, (g, [a]) => { g.r(17, 13, 4, 8, dk(a)).e(11, 19, 16, 3, dk(a)).e(1, 4, 35, 11, dk(a)).e(1, 1, 35, 12, a).e(6, 3, 22, 5, lt(a, 1.14)); }, { c: [WOOD], top: 16, tw: 28 });
P('mantel', 'Con mantel', 'mesas', 42, 26, (g, [a, b]) => {
  g.e(1, 1, 39, 12, a); for (let x = 1; x < 41; x++) { const e = Math.sqrt(Math.max(0, 1 - ((x - 20.5) / 20) ** 2)); g.r(x, 7 + e * 5, 1, 11 + (x % 5 < 2 ? 1 : 0), x % 5 === 0 ? dk(a, 0.86) : a); }
  if (b && b !== a) { const im = g.ctx.getImageData(0, 0, 42, 26); for (let y = 0; y < 26; y++) for (let x = 0; x < 42; x++) if (im.data[(y * 42 + x) * 4 + 3] > 0 && (Math.floor(x / 3) + Math.floor(y / 3)) % 2) g.p(x, y, y > 12 && x % 5 === 0 ? dk(b, 0.86) : b); }
  for (let x = 4; x < 38; x++) { const e = Math.sqrt(Math.max(0, 1 - ((x - 20.5) / 20) ** 2)); g.p(x, 7 + e * 5, dk(a, 0.8)); }
}, { c: ['#FFFFFF', RED], top: 18, tw: 32 });
P('larga', 'Larga', 'mesas', 68, 24, (g, [a]) => { g.r(4, 12, 4, 11, dk(a)).r(60, 12, 4, 11, dk(a)).b(1, 1, 66, 13, dk(a)).b(1, 1, 66, 10, a).r(4, 3, 40, 1, lt(a, 1.14)).r(20, 6, 40, 1, lt(a, 1.08)); }, { c: [WOOD], top: 17, tw: 58 });
P('cuadrada', 'Cuadrada', 'mesas', 32, 24, (g, [a]) => { g.r(3, 12, 3, 11, dk(a)).r(26, 12, 3, 11, dk(a)).b(1, 1, 30, 13, dk(a)).b(1, 1, 30, 10, a).r(4, 3, 18, 1, lt(a, 1.16)); }, { c: ['#E8E1D6'], top: 17, tw: 24 });
P('alta', 'Alta', 'mesas', 20, 30, (g, [a]) => { g.r(9, 8, 2, 18, METAL).e(4, 25, 11, 3, METAL).e(1, 3, 17, 6, dk(a)).e(1, 1, 17, 6, a); }, { c: [WOOD], top: 25, tw: 14 });
P('baja', 'De centro', 'mesas', 36, 15, (g, [a]) => { g.r(4, 8, 3, 6, dk(a)).r(29, 8, 3, 6, dk(a)).b(1, 1, 34, 9, dk(a)).b(1, 1, 34, 7, a).r(4, 3, 20, 1, lt(a, 1.15)); }, { c: [WOOD], top: 9, tw: 26 });
P('kotatsu', 'Tatami', 'mesas', 46, 18, (g, [a, b]) => { g.b(1, 6, 44, 11, b).r(3, 12, 40, 1, dk(b)).b(4, 1, 38, 9, dk(a)).b(4, 1, 38, 7, a); }, { c: [WOODD, RED], top: 13, tw: 34 });

// ---------------------------------------------------------------- seats (seat: where and how somebody sits)
P('silla', 'De lado', 'asientos', 17, 26, (g, [a, b]) => { g.r(2, 1, 3, 23, a).r(2, 3, 1, 20, dk(a)).r(2, 14, 13, 3, b).r(2, 16, 13, 1, dk(b)).r(12, 17, 2, 8, a).r(2, 17, 3, 8, dk(a)); }, { c: [WOODD, RED], seats: [{ dx: 0, dy: 0, view: 'side' }] });
P('sillafrente', 'De frente', 'asientos', 20, 26, (g, [a, b]) => { g.b(2, 1, 16, 16, a).b(4, 3, 12, 10, lt(a, 1.15)).r(2, 15, 16, 4, b).r(2, 18, 16, 1, dk(b)).r(3, 19, 2, 6, dk(a)).r(15, 19, 2, 6, dk(a)); }, { c: [WOODD, RED], seats: [{ dx: 0, dy: 0, view: 'front' }] });
P('sillaespalda', 'De espaldas', 'asientos', 20, 24, (g, [a]) => { g.b(2, 1, 16, 15, a).r(5, 4, 10, 2, dk(a)).r(5, 8, 10, 2, dk(a)).r(3, 16, 2, 7, dk(a)).r(15, 16, 2, 7, dk(a)); }, { c: [WOODD], seats: [{ dx: 0, dy: -3, view: 'back', behind: 1 }] });
P('taburete', 'Taburete', 'asientos', 16, 17, (g, [a, b]) => { g.r(3, 5, 2, 11, a).r(11, 5, 2, 11, a).r(4, 11, 8, 1, a).e(1, 1, 13, 5, b).r(3, 5, 10, 1, dk(b)); }, { c: [METAL, RED], seats: [{ dx: 0, dy: -7, view: 'back' }] });
P('tabureteL', 'Taburete lado', 'asientos', 16, 17, (g, [a, b]) => { g.r(3, 5, 2, 11, a).r(11, 5, 2, 11, a).r(4, 11, 8, 1, a).e(1, 1, 13, 5, b).r(3, 5, 10, 1, dk(b)); }, { c: [METAL, RED], seats: [{ dx: 0, dy: -7, view: 'side' }] });
P('sofa', 'Sofá', 'asientos', 64, 28, (g, [a]) => { const l = lt(a, 1.16), d = dk(a); g.b(4, 1, 56, 18, a).r(6, 2, 52, 2, l).r(31, 4, 1, 14, d).b(1, 9, 8, 17, a).b(55, 9, 8, 17, a).r(2, 10, 5, 2, l).r(56, 10, 5, 2, l).r(9, 16, 46, 8, l).r(31, 16, 1, 7, d).r(9, 22, 46, 3, d).r(3, 26, 4, 1, WOODD).r(56, 26, 4, 1, WOODD); }, { c: ['#5B7FD0'], seats: [{ dx: -11, dy: 0, view: 'front' }, { dx: 11, dy: 0, view: 'front' }] });
P('sillon', 'Sillón', 'asientos', 34, 28, (g, [a]) => { const l = lt(a, 1.16), d = dk(a); g.b(4, 1, 26, 18, a).r(7, 2, 20, 2, l).b(1, 9, 7, 17, a).b(26, 9, 7, 17, a).r(2, 10, 4, 2, l).r(27, 10, 4, 2, l).r(8, 16, 18, 7, l).r(8, 22, 18, 3, d); }, { c: ['#E8A04A'], seats: [{ dx: 0, dy: 0, view: 'front' }] });
P('puff', 'Puf', 'asientos', 22, 14, (g, [a]) => { g.e(1, 2, 19, 10, dk(a)).e(1, 1, 19, 8, a).e(5, 2, 9, 3, lt(a)); }, { c: ['#8E6CC8'], seats: [{ dx: 0, dy: -2, view: 'front' }] });
P('cojin', 'Cojín', 'asientos', 22, 9, (g, [a]) => { g.e(1, 1, 19, 6, a).r(4, 6, 14, 1, dk(a)); }, { c: [RED], seats: [{ dx: 0, dy: 0, view: 'side' }], flat: 1 });
P('butaca', 'Butaca', 'asientos', 24, 22, (g, [a]) => { g.b(3, 1, 18, 15, a).r(5, 2, 14, 2, lt(a, 1.2)).r(5, 12, 14, 1, dk(a)).b(1, 9, 4, 12, dk(a)).b(19, 9, 4, 12, dk(a)).r(3, 16, 18, 5, dk(a)); }, { c: ['#B23F3B'], seats: [{ dx: 0, dy: -5, view: 'back', behind: 1 }] });
P('butacaF', 'Butaca de frente', 'asientos', 28, 28, (g, [a]) => { g.b(4, 1, 20, 22, a).r(6, 2, 16, 2, lt(a, 1.2)).r(6, 17, 16, 6, lt(a, 1.12)).b(1, 12, 5, 14, dk(a)).b(22, 12, 5, 14, dk(a)).r(5, 22, 18, 4, dk(a)); }, { c: ['#B23F3B'], seats: [{ dx: 0, dy: 0, view: 'front' }] });
P('tronco', 'Tronco', 'asientos', 30, 13, (g) => g.e(1, 1, 8, 10, '#D9A45E').r(5, 1, 20, 11, WOODD).e(20, 1, 8, 10, '#E2BE86').e(22, 4, 4, 5, WOODD).r(8, 4, 10, 1, dk(WOODD)).r(10, 8, 9, 1, dk(WOODD)), { seats: [{ dx: 0, dy: -4, view: 'side' }] });
P('banco', 'Banco', 'asientos', 50, 23, (g, [a]) => { g.r(3, 1, 44, 3, a).r(3, 5, 44, 3, a).r(3, 13, 44, 4, lt(a, 1.12)).r(3, 16, 44, 1, dk(a)).r(6, 1, 2, 21, INK).r(42, 1, 2, 21, INK); }, { c: [WOOD], seats: [{ dx: -10, dy: 0, view: 'front' }, { dx: 10, dy: 0, view: 'front' }] });
P('tumbona', 'Tumbona', 'asientos', 42, 20, (g, [a, b]) => { g.f([[2, 2], [6, 1], [18, 12], [14, 14]], a).r(14, 11, 25, 4, a).r(16, 11, 4, 4, b).r(24, 11, 4, 4, b).r(32, 11, 4, 4, b).r(8, 13, 2, 6, WOOD).r(34, 15, 2, 4, WOOD); }, { c: ['#4FB8E8', '#FFFFFF'], seats: [{ dx: 0, dy: -4, view: 'side' }] });
P('toalla', 'Toalla', 'asientos', 34, 14, (g, [a, b]) => { g.f([[6, 1], [32, 1], [28, 12], [1, 12]], a); for (let x = 6; x < 30; x += 6) g.f([[x + 2, 1], [x + 4, 1], [x, 12], [x - 2, 12]], b); }, { c: ['#F27BA0', '#FFFFFF'], layer: 'rug', seats: [{ dx: 0, dy: -4, view: 'front' }] });
P('columpio', 'Columpio', 'asientos', 48, 50, (g, [a]) => { g.r(2, 1, 44, 3, a).f([[4, 3], [7, 3], [4, 49], [1, 49]], a).f([[41, 3], [44, 3], [47, 49], [44, 49]], a).r(12, 4, 1, 34, METAL).r(35, 4, 1, 34, METAL).r(11, 37, 26, 3, WOOD); }, { c: [RED], seats: [{ dx: 0, dy: -7, view: 'front' }] });

// ---------------------------------------------------------------- food & drink (goes on tables)
const plate = (g, w = 14, c = '#FFFFFF') => g.e(1, 3, w - 3, 5, dk(c, 0.82)).e(1, 2, w - 3, 5, c);
const F = (id, name, w, h, draw, o) => P(id, name, 'comida', w, h, draw, { layer: 'top', ...o });
F('pizza', 'Pizza', 18, 9, (g) => g.e(1, 1, 15, 6, '#E2A65E').e(2, 2, 13, 4, '#F7CF4A').p(5, 3, RED).p(9, 3, RED).p(12, 4, RED).p(7, 5, RED).p(10, 5, LEAF).p(4, 4, LEAF));
F('pasta', 'Pasta', 14, 8, (g) => plate(g).e(3, 1, 7, 4, '#F2C55C').r(5, 1, 4, 2, RED).p(7, 0, LEAF));
F('sushi', 'Sushi', 18, 8, (g) => { g.b(1, 3, 16, 4, WOODD); for (const [x, c] of [[2, '#F28A6E'], [6, RED], [10, '#F28A6E'], [13, INK]]) g.r(x, 1, 3, 1, c).r(x, 2, 3, 2, '#FFFFFF'); });
F('ramen', 'Ramen', 14, 10, (g) => g.e(1, 1, 11, 4, '#F2C55C').r(1, 3, 12, 2, RED).r(2, 5, 10, 2, RED).r(4, 7, 6, 1, dk(RED)).p(4, 2, LEAF).r(7, 1, 3, 2, '#FFF6E3').p(8, 2, '#F59A3C').r(10, 0, 1, 3, WOODD), { steam: 1 });
F('paella', 'Paella', 24, 9, (g) => { g.r(0, 3, 2, 1, INK).r(22, 3, 2, 1, INK).e(1, 1, 21, 6, '#4A3F48').e(2, 1, 19, 5, '#F2B63C'); for (const [x, y, c] of [[5, 3, RED], [8, 2, LEAF], [11, 4, '#F28A6E'], [14, 2, RED], [17, 3, LEAF], [9, 4, INK], [15, 4, INK]]) g.p(x, y, c).p(x + 1, y, c); }, { steam: 1 });
F('hamburguesa', 'Burger', 14, 10, (g) => plate(g).r(4, 0, 6, 1, '#D98B3F').r(3, 1, 8, 2, '#D98B3F').r(3, 3, 8, 1, LEAFL).r(3, 4, 8, 1, '#7A3B1E').r(3, 5, 8, 1, '#E2A65E').p(5, 1, CREAM).p(8, 1, CREAM));
F('patatas', 'Patatas', 9, 10, (g) => g.r(2, 1, 1, 5, GOLD).r(4, 0, 1, 5, GOLD).r(6, 1, 1, 5, GOLD).r(1, 4, 7, 5, RED).r(3, 5, 3, 2, '#FFFFFF'));
F('tacos', 'Tacos', 18, 8, (g) => { plate(g, 18); for (const x of [2, 7, 12]) g.e(x, 1, 4, 4, '#F2C55C').r(x + 1, 0, 3, 1, LEAFL).p(x + 2, 1, RED); });
F('curry', 'Curry', 16, 8, (g) => g.e(1, 1, 13, 5, '#D8D4E0').e(2, 1, 11, 4, '#E08A2C').r(8, 1, 4, 2, '#FFFFFF').p(5, 2, LEAF).p(4, 3, RED), { steam: 1 });
F('tapas', 'Tapas', 20, 8, (g) => { plate(g, 11).p(4, 3, RED).p(6, 3, '#E2A65E').p(5, 4, RED); g.e(10, 1, 7, 4, '#FFFFFF').r(12, 1, 4, 2, '#F2C55C').p(13, 0, LEAF); });
F('jamon', 'Jamón', 20, 9, (g) => g.b(1, 5, 18, 3, WOOD).e(3, 1, 11, 4, '#B8304A').r(5, 2, 7, 1, '#F2A0A8').r(14, 2, 4, 2, CREAM));
F('marisco', 'Marisco', 20, 9, (g) => { plate(g, 20, '#D8E8F2').e(5, 1, 8, 4, '#E86A5C').r(3, 0, 2, 2, '#E86A5C').r(14, 0, 2, 2, '#E86A5C').p(7, 2, INK).p(11, 2, INK); });
F('carne', 'Carne', 16, 8, (g) => plate(g, 16).e(3, 1, 7, 4, '#8A4A32').r(5, 2, 3, 1, '#C9705A').r(11, 2, 2, 2, LEAFL));
F('ensalada', 'Ensalada', 14, 9, (g) => g.r(2, 0, 4, 3, LEAFL).r(5, 0, 5, 3, LEAF).p(4, 1, RED).p(8, 1, RED).r(1, 3, 12, 2, WOOD).r(2, 5, 10, 2, WOOD).r(4, 7, 6, 1, WOODD));
F('desayuno', 'Tostadas', 18, 8, (g) => plate(g, 18).r(3, 1, 5, 3, '#E2A65E').r(4, 1, 3, 2, '#8CCB6E').r(10, 1, 5, 3, '#FFFFFF').r(12, 1, 2, 2, '#F59A3C'));
F('cafe', 'Cafés', 18, 8, (g) => { for (const x of [1, 10]) g.e(x, 4, 6, 2, '#D8D4E0').r(x + 1, 1, 5, 4, '#FFFFFF').r(x + 1, 1, 5, 1, '#6B4A3A').p(x + 6, 2, '#FFFFFF'); }, { steam: 1 });
F('te', 'Té', 18, 9, (g, [a]) => g.b(2, 2, 8, 6, a).r(4, 0, 4, 2, a).r(10, 3, 2, 2, a).r(13, 4, 4, 4, '#FFFFFF').r(13, 4, 4, 1, '#8CCB6E'), { c: ['#4FA37A'], steam: 1 });
F('tarta', 'Tarta', 16, 11, (g, [a]) => g.e(1, 7, 13, 3, '#D8D4E0').r(3, 3, 10, 5, a).r(3, 3, 10, 2, '#FFF6E3').p(4, 5, '#FFF6E3').p(8, 5, '#FFF6E3').p(11, 5, '#FFF6E3').r(5, 1, 1, 2, RED).r(10, 1, 1, 2, RED).p(7, 2, RED), { c: ['#F27BA0'] });
F('tortitas', 'Tortitas', 14, 10, (g) => plate(g).r(3, 1, 8, 1, '#E2A65E').r(3, 2, 8, 1, '#F2D27E').r(3, 3, 8, 1, '#E2A65E').r(3, 4, 8, 1, '#F2D27E').r(5, 0, 4, 1, GOLD).p(4, 1, '#8A5A3C').p(9, 2, '#8A5A3C'));
F('churros', 'Churros', 16, 9, (g) => g.r(2, 0, 2, 5, '#D98B3F').r(5, 1, 2, 5, '#E2A65E').r(8, 0, 2, 5, '#D98B3F').r(1, 5, 9, 3, '#FFFFFF').r(11, 3, 4, 5, '#FFFFFF').r(11, 3, 4, 1, '#5A3428'));
F('helados', 'Helados', 14, 12, (g) => { for (const [x, c] of [[1, '#F9A8C0'], [8, '#BFE3A0']]) g.d(x + 2.5, 3, 2.5, c).r(x + 1, 5, 3, 1, '#D8D4E0').r(x + 2, 6, 1, 4, '#D8D4E0').r(x + 1, 10, 3, 1, '#D8D4E0').p(x + 2, 0, RED); });
F('palomitas', 'Palomitas', 11, 12, (g) => { g.r(1, 4, 9, 7, RED); for (const x of [2, 5, 8]) g.r(x, 4, 1, 7, '#FFFFFF'); g.r(1, 2, 9, 3, '#FFE9A8').r(3, 0, 4, 2, '#FFF6E3').p(2, 3, '#F7CF4A').p(6, 2, '#F7CF4A'); });
F('vino', 'Vino', 18, 14, (g) => { g.r(8, 1, 2, 4, '#2C5B44').r(7, 5, 4, 8, '#2C5B44').r(7, 8, 4, 3, CREAM); for (const x of [2, 13]) g.r(x, 6, 4, 3, '#B8304A').r(x, 5, 4, 1, '#F4EAF0').r(x + 1, 9, 1, 3, '#F4EAF0').r(x, 12, 4, 1, '#F4EAF0'); });
F('cervezas', 'Cervezas', 16, 11, (g) => { for (const x of [1, 9]) g.r(x, 2, 5, 8, '#F2A93B').r(x, 1, 5, 2, '#FFFFFF').r(x + 5, 4, 1, 4, '#E9E2D6').r(x + 1, 4, 1, 5, '#F9CF7A'); });
F('cocteles', 'Cócteles', 18, 12, (g) => { for (const [x, c] of [[1, '#F0587A'], [10, '#F59A3C']]) g.r(x, 2, 7, 1, c).r(x + 1, 3, 5, 1, c).r(x + 2, 4, 3, 2, c).r(x + 3, 6, 1, 4, '#E8E4F0').r(x + 1, 10, 5, 1, '#E8E4F0').p(x + 6, 0, LEAF).p(x + 5, 1, LEAF); });
F('velas', 'Velas', 10, 11, (g, c, o) => { for (const [x, y] of [[2, 4], [6, 3]]) g.r(x, y, 2, 10 - y, CREAM).p(x + (o.f ? 1 : 0), y - 2, GOLD).r(x, y - 1, 2, 1, '#F59A3C'); }, { anim: 2, light: { dy: -8, r: 20, c: '#F59A3C' } });
F('florero', 'Florero', 12, 15, (g, [a]) => g.r(5, 5, 1, 5, LEAF).r(7, 4, 1, 6, LEAF).d(4, 4, 2, a).d(8, 3, 2.4, a).p(4, 4, GOLD).p(8, 3, GOLD).r(4, 9, 5, 5, '#6CB7E8').r(5, 9, 1, 4, '#C3E5F6'), { c: ['#F27BA0'] });
F('barbacoaPlato', 'Brochetas', 18, 8, (g) => { plate(g, 18); for (const y of [2, 4]) g.r(2, y, 14, 1, WOODD).r(4, y, 2, 1, '#8A4A32').r(7, y, 2, 1, RED).r(10, y, 2, 1, '#8A4A32').r(13, y, 1, 1, LEAFL); });

// ---------------------------------------------------------------- furniture
P('barra', 'Barra', 'muebles', 102, 32, (g, [a, b]) => { g.r(3, 7, 96, 24, a); for (let x = 7; x < 96; x += 16) g.r(x, 12, 12, 15, dk(a)).r(x + 1, 13, 10, 13, lt(a, 1.08)); g.r(1, 1, 100, 7, b).r(1, 1, 100, 2, lt(b, 1.15)).r(3, 8, 96, 2, dk(a, 0.6)).r(3, 29, 96, 2, dk(a, 0.6)); }, { c: ['#8A5A3C', '#E8D5B0'], top: 27, tw: 90 });
P('vitrina', 'Vitrina', 'muebles', 50, 32, (g, [a]) => { g.r(1, 1, 48, 30, a).r(3, 4, 44, 15, '#DDEFF8').r(3, 11, 44, 1, METAL); for (const [x, y, c] of [[6, 7, '#F27BA0'], [15, 7, '#6B4A3A'], [24, 7, GOLD], [33, 7, '#F9A8C0'], [41, 7, '#8CCB6E'], [6, 15, '#E2A65E'], [15, 15, RED], [24, 15, '#E2A65E'], [33, 15, '#6B4A3A'], [41, 15, '#F7CF4A']]) g.r(x - 1, y, 5, 3, c).r(x - 1, y, 5, 1, '#FFFFFF').r(x - 1, y + 3, 5, 1, '#FFFFFF'); g.r(5, 5, 1, 12, '#FFFFFF').r(1, 21, 48, 2, dk(a)).r(1, 1, 48, 2, lt(a)); }, { c: ['#F2A0B4'], top: 29, tw: 40 });
P('nevera', 'Nevera', 'muebles', 24, 42, (g, [a]) => { g.b(1, 1, 22, 40, a).r(2, 15, 20, 1, dk(a, 0.6)).r(3, 3, 2, 10, lt(a)).r(18, 8, 2, 5, METAL).r(18, 18, 2, 8, METAL).p(8, 22, RED).p(9, 22, RED).p(11, 25, GOLD).r(2, 39, 20, 1, dk(a)); }, { c: ['#CFE8E0'] });
P('cocina', 'Cocina', 'muebles', 30, 30, (g, [a], o) => { g.r(1, 5, 28, 24, a).r(1, 1, 28, 5, '#4A3F48').r(4, 13, 22, 12, '#3B3346').r(6, 15, 18, 8, o.f ? '#F59A3C' : '#E08A2C').r(4, 8, 2, 2, INK).r(9, 8, 2, 2, INK).r(14, 8, 2, 2, INK).r(5, 0, 9, 4, METAL).r(14, 1, 3, 1, INK); }, { c: ['#E8E4F0'], anim: 2 });
P('encimera', 'Encimera', 'muebles', 46, 28, (g, [a, b]) => { g.r(1, 5, 44, 22, a).r(1, 1, 44, 5, b).r(1, 1, 44, 1, lt(b)).r(15, 7, 1, 19, dk(a)).r(30, 7, 1, 19, dk(a)).r(11, 14, 2, 3, METAL).r(26, 14, 2, 3, METAL).r(41, 14, 2, 3, METAL).r(20, 2, 12, 3, METAL).r(25, 0, 2, 3, METAL).r(1, 25, 44, 2, dk(a)); }, { c: ['#4FA37A', '#F2E3C6'], top: 25, tw: 38 });
P('estanteria', 'Libros', 'muebles', 38, 46, (g, [a]) => { g.r(1, 1, 36, 44, a).r(3, 3, 32, 11, dk(a, 0.6)).r(3, 16, 32, 11, dk(a, 0.6)).r(3, 29, 32, 12, dk(a, 0.6)); const r = rng(7), cs = [RED, '#5B7FD0', GOLD, '#4FA37A', '#F27BA0', CREAM, '#8E6CC8']; for (const y of [14, 27, 41]) for (let x = 3; x < 34;) { const w = 2 + Math.floor(r() * 2), h = 7 + Math.floor(r() * 4); if (r() < 0.88) g.r(x, y - h, w, h, cs[Math.floor(r() * 7)]).r(x, y - h + 2, w, 1, CREAM); x += w; } }, { c: [WOODD] });
P('botellero', 'Botellero', 'pared', 54, 28, (g, [a]) => { g.r(1, 1, 52, 26, dk(a, 0.7)); const r = rng(3), cs = ['#2C5B44', '#B8304A', '#F2A93B', '#DDEFF8', '#5B7FD0', '#6B4A3A']; for (const y of [13, 25]) { for (let x = 4; x < 50; x += 5) { const c = cs[Math.floor(r() * 6)]; g.r(x, y - 6, 3, 6, c).r(x + 1, y - 9, 1, 3, c).r(x, y - 4, 3, 2, r() < 0.5 ? CREAM : c); } g.r(1, y, 52, 2, a); } g.r(1, 1, 52, 1, a); }, { c: [WOOD], layer: 'wall' });
P('cama', 'Cama', 'muebles', 48, 40, (g, [a, b]) => { g.b(1, 1, 46, 14, b).r(3, 10, 42, 27, '#FFFFFF').r(3, 18, 42, 19, a).r(3, 18, 42, 3, lt(a, 1.25)).b(6, 9, 16, 8, CREAM).b(26, 9, 16, 8, CREAM).r(3, 35, 42, 3, dk(a)).r(2, 36, 3, 3, b).r(43, 36, 3, 3, b); }, { c: ['#8E6CC8', WOODD] });
P('mesilla', 'Mesilla', 'muebles', 18, 18, (g, [a]) => { g.b(1, 1, 16, 16, a).r(3, 6, 12, 4, dk(a)).r(3, 12, 12, 3, dk(a)).p(9, 8, GOLD).p(9, 13, GOLD).r(1, 1, 16, 2, lt(a)); }, { c: [WOOD], top: 16, tw: 12 });
P('alfombra', 'Alfombra', 'muebles', 84, 26, (g, [a, b]) => { g.e(1, 1, 81, 23, a).e(6, 3, 71, 19, b).e(11, 5, 61, 15, a); }, { c: [RED, GOLD], layer: 'rug' });
P('alfombraR', 'Alfombra larga', 'muebles', 90, 30, (g, [a, b]) => { g.r(3, 1, 84, 28, a).r(6, 4, 78, 1, b).r(6, 25, 78, 1, b).r(6, 4, 1, 22, b).r(83, 4, 1, 22, b); for (let x = 12; x < 80; x += 12) g.f([[x, 15], [x + 4, 10], [x + 8, 15], [x + 4, 20]], b); for (let y = 2; y < 29; y += 3) g.r(1, y, 2, 1, b).r(87, y, 2, 1, b); }, { c: ['#5B7FD0', CREAM], layer: 'rug' });
P('chimenea', 'Chimenea', 'muebles', 46, 44, (g, [a], o) => { g.r(6, 1, 34, 14, a).r(1, 13, 44, 4, WOODD).r(4, 17, 38, 26, a); for (let y = 2; y < 42; y += 4) for (let x = 5 + (y % 8 ? 0 : 4); x < 40; x += 8) g.r(x, y, 1, 3, dk(a)); g.r(1, 13, 44, 4, WOODD).r(12, 22, 22, 21, '#2A1F2D').r(15, 39, 16, 3, WOODD).f([[16, 39], [18 + o.f, 30], [21, 34], [23 - o.f, 26], [26, 33], [28 + o.f, 30], [30, 39]], '#F59A3C').f([[19, 39], [22, 33], [24, 35], [27, 39]], GOLD); }, { c: ['#B86A54'], anim: 2, light: { dy: -10, r: 38, c: '#F59A3C' } });
P('caja', 'Caja', 'muebles', 18, 14, (g) => g.r(2, 6, 14, 7, '#5A5470').r(4, 1, 10, 5, '#5A5470').r(5, 2, 8, 3, '#8CE0A0').r(4, 8, 2, 1, CREAM).r(8, 8, 2, 1, CREAM).r(12, 8, 2, 1, RED), { layer: 'top' });
P('perchero', 'Ropa', 'muebles', 44, 36, (g) => { g.r(2, 3, 40, 2, METAL).r(3, 3, 2, 32, METAL).r(39, 3, 2, 32, METAL); [RED, '#5B7FD0', GOLD, '#F27BA0', '#4FA37A', '#3B3346'].forEach((c, i) => g.r(7 + i * 5, 6, 5, 16 + (i % 2) * 5, c).r(7 + i * 5, 6, 1, 16 + (i % 2) * 5, dk(c))); });
P('maniqui', 'Maniquí', 'muebles', 18, 38, (g, [a]) => g.d(9, 5, 4, '#E8D5B0').r(8, 9, 2, 2, '#E8D5B0').r(4, 11, 10, 10, a).f([[4, 20], [14, 20], [17, 29], [1, 29]], a).r(1, 28, 16, 1, dk(a)).r(8, 29, 2, 6, METAL).r(4, 35, 10, 2, METAL), { c: ['#F27BA0'] });
P('mostrador', 'Mostrador', 'muebles', 56, 28, (g, [a]) => { g.r(1, 6, 54, 21, a).r(1, 1, 54, 6, lt(a, 1.2)).r(1, 7, 54, 1, dk(a, 0.6)).r(6, 11, 44, 11, dk(a)).r(1, 25, 54, 2, dk(a, 0.6)); }, { c: ['#5B7FD0'], top: 24, tw: 46 });
P('maletas', 'Maletas', 'muebles', 32, 24, (g, [a, b]) => g.r(7, 1, 4, 5, METAL).b(2, 6, 14, 17, a).r(4, 9, 10, 1, dk(a)).r(4, 14, 10, 1, dk(a)).r(21, 6, 4, 3, METAL).b(17, 9, 14, 14, b).r(19, 12, 10, 1, dk(b)).r(19, 17, 10, 1, dk(b)), { c: [RED, '#3FA39A'] });
P('biombo', 'Biombo', 'muebles', 46, 44, (g, [a]) => { for (let i = 0; i < 3; i++) { const x = 1 + i * 15; g.r(x, 1 + (i % 2) * 2, 14, 41, WOODD).r(x + 2, 3 + (i % 2) * 2, 10, 36, a).r(x + 6, 3 + (i % 2) * 2, 1, 36, WOODD).r(x + 2, 15, 10, 1, WOODD).r(x + 2, 27, 10, 1, WOODD); } }, { c: [CREAM] });

// ---------------------------------------------------------------- on the wall
const W = (id, name, w, h, draw, o) => P(id, name, 'pared', w, h, draw, { layer: 'wall', ...o });
const window_ = (w, h, bars) => (g, [a], o) => { g.r(1, 1, w - 2, h - 2, a); paintSky(g, o, 3, 3, w - 6, h - 6); g.r(3, 3, 1, h - 6, '#FFFFFF'); for (const x of bars) g.r(x, 3, 2, h - 6, a); g.r(3, Math.floor(h / 2) - 1, w - 6, 1, a).r(0, h - 3, w, 2, lt(a)); };
W('ventana', 'Ventana', 36, 32, window_(36, 32, [17]), { c: [WOODD], sky: 1 });
W('ventanal', 'Ventanal', 72, 38, window_(72, 38, [18, 35, 52]), { c: [WOODD], sky: 1 });
W('redonda', 'Ojo de buey', 28, 28, (g, [a], o) => { g.d(14, 14, 13, a); const [cv] = [g.ctx.canvas]; void cv; g.ctx.save(); g.ctx.beginPath(); for (let y = 0; y < 20; y++) { const d = Math.round(Math.sqrt(100 - (y - 9.5) ** 2)); g.ctx.rect(14 - d, 4 + y, d * 2, 1); } g.ctx.clip(); paintSky(g, o, 4, 4, 20, 20); g.ctx.restore(); g.r(13, 4, 2, 20, a).r(4, 13, 20, 2, a); }, { c: [GOLD], sky: 1 });
W('cortinas', 'Cortinas', 52, 40, (g, [a], o) => { paintSky(g, o, 10, 5, 32, 28); g.r(9, 4, 34, 1, WOODD).r(9, 32, 34, 2, WOODD).r(25, 5, 2, 28, WOODD).r(10, 18, 32, 1, WOODD); for (const x of [3, 38]) { g.r(x, 3, 11, 35, a); for (let i = 1; i < 11; i += 3) g.r(x + i, 3, 1, 35, dk(a)); } g.r(1, 1, 50, 2, INK); }, { c: [RED], sky: 1 });
W('puerta', 'Puerta', 28, 44, (g, [a]) => g.r(1, 1, 26, 42, dk(a, 0.7)).r(3, 3, 22, 40, a).r(6, 6, 16, 13, dk(a)).r(7, 7, 14, 11, '#AAD9F3').r(6, 23, 16, 16, dk(a)).r(7, 24, 14, 14, lt(a, 1.1)).r(21, 21, 2, 3, GOLD), { c: [WOOD] });
W('cuadro', 'Cuadro', 28, 22, (g, [a]) => g.r(1, 1, 26, 20, a).r(3, 3, 22, 16, '#AAD9F3').f([[3, 19], [3, 13], [10, 8], [17, 14], [22, 10], [25, 13], [25, 19]], '#5FA05A').d(20, 7, 2, '#FFE6A0').r(3, 16, 22, 3, '#7BC66A'), { c: ['#C9A04E'] });
W('abstracto', 'Abstracto', 24, 28, (g, [a, b]) => g.r(1, 1, 22, 26, INK).r(2, 2, 20, 24, CREAM).d(9, 10, 5, a).r(12, 12, 7, 9, b).r(5, 19, 11, 2, GOLD).r(15, 5, 2, 8, INK), { c: [RED, '#5B7FD0'] });
W('retrato', 'Retrato', 22, 26, (g, [a]) => g.r(1, 1, 20, 24, a).r(3, 3, 16, 20, '#4A5A5E').d(11, 11, 5, '#EBC0A0').r(6, 6, 10, 3, '#3A2620').r(5, 17, 12, 6, '#8E2F3C').p(9, 11, INK).p(13, 11, INK).r(10, 14, 3, 1, '#8E2F3C'), { c: ['#C9A04E'] });
W('poster', 'Póster', 22, 30, (g, [a]) => g.r(1, 1, 20, 28, a).r(3, 3, 16, 14, lt(a, 1.35)).d(11, 10, 5, GOLD).r(4, 20, 14, 2, CREAM).r(6, 24, 10, 1, CREAM), { c: ['#8E6CC8'] });
W('espejo', 'Espejo', 20, 28, (g, [a]) => g.e(1, 1, 17, 25, a).e(3, 3, 13, 21, '#DDEFF8').r(6, 8, 1, 8, '#FFFFFF').r(8, 6, 1, 6, '#FFFFFF'), { c: ['#C9A04E'] });
W('reloj', 'Reloj', 16, 16, (g, [a]) => g.d(8, 8, 7, a).d(8, 8, 5, CREAM).r(8, 4, 1, 5, INK).r(8, 8, 3, 1, INK), { c: [WOODD] });
W('pizarra', 'Pizarra', 32, 26, (g, [a]) => g.r(1, 1, 30, 24, a).r(3, 3, 26, 20, '#33424A').r(8, 5, 16, 2, CREAM).r(6, 10, 12, 1, '#F27BA0').r(22, 10, 4, 1, CREAM).r(6, 13, 10, 1, GOLD).r(22, 13, 4, 1, CREAM).r(6, 16, 13, 1, '#8CCB6E').r(22, 16, 4, 1, CREAM).r(6, 19, 9, 1, CREAM), { c: [WOODD] });
W('tele', 'Tele', 42, 27, (g, c, o) => { g.b(1, 1, 40, 23, '#2A1F2D').r(3, 3, 36, 19, o.f ? '#6CB7E8' : '#7BC66A'); if (o.f) g.r(3, 14, 36, 8, '#F3E1A6').d(30, 8, 3, '#FFE6A0'); else g.r(20, 3, 1, 19, CREAM).d(20.5, 12, 4, CREAM).d(20.5, 12, 3, '#7BC66A'); g.r(17, 24, 8, 2, INK); }, { anim: 2, slow: 1 });
W('noren', 'Noren', 50, 22, (g, [a]) => { g.r(1, 1, 48, 2, WOODD); for (let i = 0; i < 4; i++) g.r(3 + i * 11, 3, 10, 17, a).d(8 + i * 11, 10, 3, CREAM).r(3 + i * 11, 19, 10, 1, dk(a)); }, { c: ['#3E5DA8'] });
W('banderines', 'Banderines', 80, 14, (g, [a, b]) => { for (let i = 0; i < 9; i++) { const x = 2 + i * 9, y = 2 + Math.round(4 * Math.sin((Math.PI * (i + 0.5)) / 9)); g.f([[x, y], [x + 7, y], [x + 3.5, y + 7]], [a, b, GOLD][i % 3]).r(x - 1, y - 1, 9, 1, INK); } }, { c: [RED, '#5B7FD0'] });
W('papelpicado', 'Papel picado', 84, 15, (g) => { [RED, GOLD, '#4FA37A', '#F27BA0', '#5B7FD0', '#F59A3C', '#8E6CC8'].forEach((c, i) => { const x = 2 + i * 12; g.r(x, 2, 10, 9, c).r(x, 11, 2, 2, c).r(x + 4, 11, 2, 2, c).r(x + 8, 11, 2, 2, c).p(x + 3, 5, CREAM).p(x + 6, 5, CREAM).r(x + 3, 8, 4, 1, CREAM); }); g.r(1, 1, 82, 1, INK); });
W('estante', 'Estante', 40, 18, (g, [a]) => g.r(1, 13, 38, 3, a).r(5, 8, 5, 5, RED).d(7, 5, 3.5, LEAFL).r(15, 6, 2, 7, '#5B7FD0').r(17, 5, 2, 8, GOLD).r(19, 7, 2, 6, '#F27BA0').r(28, 9, 6, 4, CREAM).d(31, 6, 3, LEAF), { c: [WOOD] });
W('abanico', 'Abanico', 30, 18, (g, [a]) => { g.ctx.save(); for (let i = 0; i < 15; i++) { const h = Math.round(14 * Math.sin((Math.PI * (i + 0.5)) / 15)); g.r(1 + i * 2, 15 - h, 2, h + 1, i % 2 ? a : lt(a)); } g.ctx.restore(); g.d(15, 15, 2, GOLD); }, { c: [RED] });
W('sombrero', 'Sombrero', 32, 16, (g, [a]) => g.r(11, 1, 10, 8, a).r(10, 6, 12, 2, RED).e(1, 7, 29, 7, a).e(6, 8, 19, 4, dk(a)).r(5, 12, 2, 1, RED).r(12, 13, 2, 1, RED).r(20, 13, 2, 1, RED), { c: ['#E2B65E'] });
W('redpesca', 'Red de pesca', 44, 24, (g) => { for (let i = 0; i < 40; i += 5) { const d = Math.round(18 * Math.sin((Math.PI * (i + 2)) / 42)); g.r(2 + i, 1, 1, d, '#C9B48A'); } for (let y = 4; y < 20; y += 5) g.r(4 + y / 2, y, 38 - y, 1, '#C9B48A'); g.d(12, 12, 3, RED).r(9, 11, 7, 1, CREAM).f([[24, 8], [32, 5], [32, 13]], '#6CB7E8').e(18, 6, 10, 6, '#6CB7E8').p(20, 8, INK); });
W('guitarraP', 'Guitarra', 14, 32, (g, [a]) => g.r(6, 1, 3, 5, INK).r(6, 6, 3, 12, WOODD).d(7.5, 19, 4, a).d(7.5, 25, 5.5, a).d(7.5, 22, 2, INK).r(5, 27, 5, 1, INK), { c: ['#E08A2C'] });
W('diana', 'Diana', 22, 22, (g) => g.d(11, 11, 10, INK).d(11, 11, 8, CREAM).d(11, 11, 6, RED).d(11, 11, 4, CREAM).d(11, 11, 2, '#4FA37A'));
W('neon', 'Neón', 44, 18, (g, [a], o) => { const c = o.f ? a : lt(a, 1.35); g.b(1, 1, 42, 16, '#2A1F3D').r(4, 4, 1, 9, c).r(5, 12, 4, 1, c).r(11, 4, 5, 1, c).r(11, 12, 5, 1, c).r(11, 4, 1, 9, c).r(15, 4, 1, 9, c).r(18, 4, 1, 6, c).r(22, 4, 1, 6, c).p(19, 11, c).p(21, 11, c).p(20, 12, c).r(25, 4, 5, 1, c).r(25, 8, 4, 1, c).r(25, 12, 5, 1, c).r(25, 4, 1, 9, c).r(33, 5, 3, 3, c).r(37, 5, 3, 3, c).r(33, 7, 7, 2, c).r(34, 9, 5, 1, c).r(35, 10, 3, 1, c).p(36, 11, c); }, { c: ['#F27BA0'], anim: 2, slow: 1, light: { dy: -8, r: 24, c: '#F27BA0' } });
W('pantalla', 'Pantalla', 130, 46, (g, c, o) => { g.r(1, 1, 128, 44, '#1A1424').r(4, 3, 122, 40, '#AAD9F3').r(4, 27, 122, 16, '#7BC66A').f([[4, 30], [30, 18], [56, 28], [84, 16], [112, 27], [126, 21], [126, 34], [4, 34]], '#5FA05A').d(34, 12, 5, '#FFE6A0'); const x = 60 + (o.f ? 4 : 0); g.r(x, 26, 9, 9, RED).r(x + 2, 21, 5, 5, '#EBC0A0').r(x + 12, 27, 9, 8, '#5B7FD0').r(x + 14, 22, 5, 5, '#EBC0A0').f([[x + 7, 14], [x + 9, 12], [x + 11, 14], [x + 13, 12], [x + 15, 14], [x + 11, 19]], '#F0587A'); g.r(4, 3, 122, 4, '#1A1424').r(4, 39, 122, 4, '#1A1424'); }, { anim: 2, slow: 1 });
W('pesera', 'Acuario', 112, 42, (g, c, o) => { g.r(1, 1, 110, 40, '#5A5470').r(4, 4, 104, 34, '#3E86C8').r(4, 4, 104, 9, '#6CB7E8').r(4, 33, 104, 5, '#E2C985'); for (const [x, h, a] of [[14, 12, LEAF], [20, 8, '#F27BA0'], [54, 14, LEAF], [82, 9, '#F59A3C'], [88, 13, LEAF]]) for (let y = 0; y < h; y++) g.r(x + ((y + o.f) % 4 < 2 ? 0 : 1), 33 - y, 2, 1, a); for (const [x, y, a, s] of [[28, 14, '#F59A3C', 1], [66, 20, GOLD, -1], [44, 24, '#F27BA0', 1], [94, 12, '#F4F0FA', -1]]) { const X = x + s * o.f * 2; g.e(X, y, 8, 4, a).f(s > 0 ? [[X - 3, y], [X + 1, y + 2.5], [X - 3, y + 5]] : [[X + 12, y], [X + 8, y + 2.5], [X + 12, y + 5]], a).p(s > 0 ? X + 6 : X + 2, y + 1, INK); } g.p(36, 10 - o.f, CREAM).p(70, 12 - o.f, CREAM).p(38, 18, CREAM); }, { anim: 2, slow: 1, light: { dy: -20, r: 50, c: '#6CB7E8' } });

// ---------------------------------------------------------------- lights
const H = (id, name, w, h, draw, o) => P(id, name, 'luces', w, h, draw, { layer: 'hang', ...o });
H('lampara', 'Lámpara', 20, 24, (g, [a]) => g.r(9, 0, 1, 11, INK).f([[7, 11], [12, 11], [18, 19], [1, 19]], a).r(5, 13, 2, 4, lt(a)).r(6, 20, 8, 2, '#FFF3C8'), { c: [GOLD], light: { dy: 4, r: 34, c: '#F7CF4A' } });
H('bombilla', 'Bombilla', 12, 22, (g) => g.r(5, 0, 1, 12, INK).r(4, 12, 3, 2, METAL).d(5.5, 17, 3, '#FFE08A').p(5, 15, '#FFFFFF'), { light: { dy: 0, r: 26, c: '#F7CF4A' } });
H('farolillo', 'Farolillo', 18, 26, (g, [a]) => g.r(8, 0, 1, 5, INK).r(5, 5, 7, 2, INK).e(1, 7, 15, 13, a).r(3, 10, 12, 1, dk(a)).r(2, 13, 14, 1, dk(a)).r(3, 16, 12, 1, dk(a)).r(5, 9, 2, 8, lt(a)).r(5, 20, 7, 2, INK).r(8, 22, 1, 3, GOLD), { c: [RED], light: { dy: -6, r: 28, c: '#F27B5A' } });
H('arana', 'Araña', 44, 26, (g, c, o) => { g.r(21, 0, 2, 10, GOLD).r(5, 16, 34, 2, GOLD).f([[21, 9], [23, 9], [32, 17], [12, 17]], GOLD).d(22, 19, 3, '#DDEFF8'); for (const x of [5, 13, 30, 38]) g.r(x, 11, 2, 5, CREAM).p(x + (o.f ? 1 : 0), 9, GOLD).p(x, 10, '#F59A3C').p(x + 1, 19, '#DDEFF8'); }, { anim: 2, light: { dy: 0, r: 44, c: '#F7CF4A' } });
H('disco', 'Bola disco', 26, 34, (g, c, o) => { g.r(12, 0, 1, 11, INK).d(13, 21, 10, '#C9C2D8'); for (let y = 13; y < 30; y += 3) for (let x = 4; x < 23; x += 3) if (Math.hypot(x + 1 - 13, y + 1 - 21) < 9) g.r(x, y, 2, 2, ['#F27BA0', '#4FB8E8', '#FFFFFF', '#F7CF4A', '#E8E4F0'][(x * 2 + y + o.f * 3) % 5]); }, { anim: 2, light: { dy: 0, r: 40, c: '#F27BA0' } });
H('guirnalda', 'Guirnalda', 176, 22, (g, c, o) => { for (let x = 0; x < 176; x++) g.p(x, 2 + Math.round(6 * Math.abs(Math.sin((Math.PI * x) / 58))), INK); for (let x = 6, i = 0; x < 176; x += 11, i++) { const y = 3 + Math.round(6 * Math.abs(Math.sin((Math.PI * x) / 58))); g.r(x, y, 1, 1, INK).r(x - 1, y + 1, 3, 4, (i + o.f) % 3 ? '#FFE08A' : '#F7CF4A').p(x, y + 1, '#FFFFFF'); } }, { anim: 2, light: { dy: 4, r: 30, c: '#F7CF4A', many: 1 } });
P('pie', 'De pie', 'luces', 20, 46, (g, [a]) => g.f([[6, 1], [14, 1], [18, 13], [2, 13]], a).r(6, 3, 2, 8, lt(a)).r(9, 13, 2, 29, INK).r(4, 42, 12, 3, INK), { c: [GOLD], light: { dy: -36, r: 34, c: '#F7CF4A' } });
P('farola', 'Farola', 'luces', 16, 56, (g) => g.r(7, 14, 2, 38, '#3B3346').r(4, 51, 8, 4, '#3B3346').r(4, 1, 8, 2, '#3B3346').r(3, 3, 10, 10, '#FFE08A').r(3, 3, 1, 10, '#3B3346').r(12, 3, 1, 10, '#3B3346').r(4, 13, 8, 2, '#3B3346').r(5, 5, 2, 5, '#FFFFFF'), { light: { dy: -46, r: 36, c: '#F7CF4A' } });
P('flexo', 'Lamparita', 'luces', 16, 18, (g, [a]) => g.r(7, 8, 2, 7, '#C9A04E').e(3, 14, 10, 3, '#8A5A3C').f([[5, 1], [11, 1], [15, 9], [1, 9]], a).r(6, 2, 2, 5, lt(a, 1.3)).r(1, 8, 14, 1, dk(a)), { c: ['#F2C14B'], layer: 'top', light: { dy: -10, r: 26, c: '#F7CF4A' } });
P('hoguera', 'Hoguera', 'luces', 26, 24, (g, c, o) => { g.f([[2, 19], [22, 23], [23, 20], [3, 16]], WOODD).f([[3, 23], [23, 18], [22, 15], [2, 20]], WOOD).f([[5, 19], [7 + o.f, 8], [10, 12], [13 - o.f, 1], [16, 11], [19 + o.f, 7], [21, 19]], '#F0713C').f([[8, 19], [11, 11], [13, 13], [16, 19]], GOLD); }, { anim: 2, light: { dy: -10, r: 46, c: '#F59A3C' } });

// ---------------------------------------------------------------- plants
P('planta', 'Planta', 'plantas', 24, 32, (g, [a]) => { g.f([[12, 22], [3, 14], [1, 7], [8, 9]], LEAF).f([[12, 22], [21, 14], [23, 6], [15, 9]], LEAF).f([[12, 22], [8, 8], [12, 1], [16, 8]], LEAFL).r(12, 4, 1, 16, LEAFD).f([[12, 22], [5, 18], [2, 19], [8, 22]], LEAFD).r(6, 21, 12, 3, lt(a)).r(7, 24, 10, 7, a).r(7, 24, 2, 7, dk(a)); }, { c: ['#D9584A'] });
P('cactus', 'Cactus', 'plantas', 16, 26, (g, [a]) => g.b(5, 2, 6, 17, '#4FA37A').r(6, 3, 1, 14, LEAFL).r(2, 7, 2, 5, '#4FA37A').r(2, 11, 4, 2, '#4FA37A').r(12, 5, 2, 6, '#4FA37A').r(10, 10, 4, 2, '#4FA37A').p(8, 1, '#F27BA0').r(3, 18, 10, 2, lt(a)).r(4, 20, 8, 5, a), { c: ['#C98C5A'] });
P('macetita', 'Macetita', 'plantas', 12, 13, (g, [a]) => g.d(6, 4, 3.6, LEAFL).p(4, 3, LEAF).p(7, 5, LEAF).r(3, 7, 6, 5, a), { c: [RED], layer: 'top' });
P('arbol', 'Árbol', 'plantas', 44, 52, (g, [a]) => { const d = dk(a, 0.8), l = lt(a, 1.22); g.r(19, 34, 6, 17, WOODD).r(19, 34, 2, 17, dk(WOODD)).d(14, 24, 12, d).d(30, 24, 12, d).d(22, 14, 13, a).d(13, 22, 10, a).d(31, 21, 10, a).d(22, 28, 9, a).d(18, 9, 5, l).d(10, 19, 4, l).d(28, 16, 3, l); for (const [x, y] of [[16, 20], [26, 25], [34, 24], [20, 32], [9, 27], [24, 7]]) g.r(x, y, 3, 1, d).p(x + 1, y + 1, d); }, { c: ['#5FA85A'] });
P('pino', 'Pino', 'plantas', 32, 54, (g, [a]) => { g.r(14, 44, 4, 9, WOODD); for (const [y, w] of [[1, 9], [11, 12], [22, 15]]) { g.f([[16, y], [16 + w, y + 21], [16 - w, y + 21]], a).f([[16, y + 2], [16 - w + 3, y + 18], [16 - w + 6, y + 18]], lt(a)); for (let x = 16 - w; x < 16 + w; x += 4) g.r(x + 1, y + 20, 2, 2, dk(a)); } }, { c: ['#3A8054'] });
P('palmera', 'Palmera', 'plantas', 48, 60, (g) => { for (let y = 16; y < 59; y++) g.r(23 + Math.round(3 * Math.sin((y - 16) / 24)), y, 4, 1, y % 4 === 0 ? WOODD : '#C09060'); for (const [pts, c] of [[[[24, 16], [10, 8], [1, 15], [12, 13]], LEAF], [[[24, 16], [38, 7], [47, 14], [36, 13]], LEAF], [[[24, 16], [12, 16], [5, 27], [16, 21]], LEAFD], [[[24, 16], [37, 16], [44, 27], [33, 21]], LEAFD], [[[24, 16], [18, 3], [24, 1], [28, 6]], LEAFL]]) g.f(pts, c); g.d(23, 18, 2.4, '#7A4A30').d(28, 18, 2.4, '#7A4A30'); });
P('arbusto', 'Arbusto', 'plantas', 28, 18, (g, [a]) => g.d(8, 10, 6.5, a).d(19, 10, 7, a).d(14, 8, 6.5, a).r(4, 13, 20, 4, a).d(11, 6, 2.5, lt(a)).d(20, 7, 2, lt(a)).r(8, 13, 3, 1, dk(a)).r(17, 14, 3, 1, dk(a)), { c: ['#5FA85A'] });
P('flores', 'Flores', 'plantas', 24, 14, (g, [a]) => { for (const [x, y] of [[4, 4], [11, 2], [18, 5]]) g.r(x + 1, y + 3, 1, 9, LEAF).p(x + 2, y + 7, LEAFL).d(x + 1.5, y + 1.5, 2.6, a).p(x + 1, y + 1, GOLD); g.r(2, 11, 20, 2, LEAF); }, { c: ['#F27BA0'] });
P('girasol', 'Girasoles', 'plantas', 26, 32, (g) => { for (const [x, y] of [[6, 7], [18, 5]]) g.r(x, y + 4, 2, 24 - (y - 5), LEAF).r(x + 2, y + 12, 4, 2, LEAFL).d(x + 1, y, 5.5, GOLD).d(x + 1, y, 2.6, '#6B4A3A'); });
P('cerezo', 'Cerezo', 'plantas', 44, 52, (g) => { const a = '#F7A8C4', d = '#E07FA6', l = '#FDD6E4'; g.r(19, 32, 6, 19, '#6B4A4A').f([[21, 36], [10, 26], [12, 24], [23, 33]], '#6B4A4A').d(13, 23, 11, d).d(31, 23, 11, d).d(22, 14, 13, a).d(12, 21, 9, a).d(32, 20, 9, a).d(17, 9, 4, l).d(30, 15, 3, l).d(9, 20, 3, l); for (const [x, y] of [[20, 20], [27, 26], [14, 27], [35, 22], [24, 8]]) g.p(x, y, '#FFFFFF').p(x + 1, y + 1, d); });
P('abeto', 'Árbol de Navidad', 'fiesta', 38, 58, (g, c, o) => { const a = '#2F7A4E'; g.r(16, 49, 6, 8, WOODD); for (const [y, w] of [[7, 9], [18, 13], [30, 17]]) g.f([[19, y - 2], [19 + w, y + 20], [19 - w, y + 20]], a).r(19 - w + 2, y + 19, w * 2 - 4, 1, dk(a)); [[17, 14, 0], [22, 20, 1], [13, 24, 2], [25, 30, 0], [18, 32, 1], [9, 40, 2], [17, 44, 0], [27, 42, 1], [31, 47, 2], [12, 47, 1]].forEach(([x, y, k]) => g.d(x + 1, y + 1, 1.6, [[RED, GOLD, '#4FB8E8'], [GOLD, '#4FB8E8', RED]][o.f][k])); g.d(19, 5, 3, GOLD).p(19, 0, GOLD).r(15, 5, 8, 1, GOLD); }, { anim: 2, light: { dy: -28, r: 34, c: '#F7CF4A' } });

// ---------------------------------------------------------------- outdoors
P('sombrilla', 'Sombrilla', 'fuera', 52, 54, (g, [a, b]) => { g.r(25, 14, 2, 39, WOOD); for (let i = 0; i < 6; i++) g.f([[26, 1], [2 + i * 8, 15], [10 + i * 8, 15]], i % 2 ? b : a); for (let i = 0; i < 6; i++) g.r(2 + i * 8, 15, 8, 2, i % 2 ? dk(b, 0.9) : dk(a)); g.r(25, 0, 2, 2, WOOD); }, { c: [RED, '#FFFFFF'] });
P('castillo', 'Castillo de arena', 'fuera', 32, 24, (g) => g.r(3, 12, 26, 11, '#E8CE8C').r(5, 6, 6, 8, '#F3E1A6').r(21, 6, 6, 8, '#F3E1A6').r(12, 9, 8, 8, '#F3E1A6').r(5, 4, 2, 2, '#F3E1A6').r(9, 4, 2, 2, '#F3E1A6').r(21, 4, 2, 2, '#F3E1A6').r(25, 4, 2, 2, '#F3E1A6').r(14, 16, 4, 7, '#B98F4E').r(15, 1, 1, 8, INK).r(16, 1, 4, 3, RED));
P('barca', 'Barca', 'fuera', 56, 24, (g, [a]) => g.f([[1, 8], [55, 8], [48, 22], [8, 22]], a).r(3, 9, 50, 2, CREAM).f([[5, 16], [51, 16], [48, 22], [8, 22]], dk(a)).r(14, 5, 6, 3, WOOD).r(35, 5, 6, 3, WOOD).f([[24, 4], [26, 3], [40, 18], [38, 19]], WOOD), { c: ['#4FB8E8'] });
P('velero', 'Velero', 'fuera', 44, 50, (g, [a]) => g.r(21, 1, 2, 38, WOODD).f([[24, 3], [24, 33], [42, 33]], CREAM).f([[20, 8], [20, 33], [6, 33]], a).f([[2, 37], [42, 37], [36, 47], [9, 47]], WOOD).r(4, 38, 36, 2, CREAM), { c: [RED] });
P('tienda', 'Tienda', 'fuera', 60, 38, (g, [a]) => g.f([[30, 1], [58, 36], [2, 36]], a).f([[30, 1], [40, 36], [20, 36]], dk(a)).f([[30, 9], [36, 36], [24, 36]], '#2A1F2D').f([[30, 1], [16, 36], [8, 36]], lt(a)).r(29, 0, 2, 3, WOOD), { c: ['#F09A4A'] });
P('fuente', 'Fuente', 'fuera', 54, 42, (g, c, o) => { const s = '#CFC6D6'; g.e(1, 24, 51, 15, dk(s)).e(1, 21, 51, 14, s).e(5, 23, 43, 9, '#6CB7E8').r(24, 10, 6, 18, s).e(14, 10, 25, 7, s).e(17, 10, 19, 4, '#8FD0F2').r(26, 3, 2, 8, '#DDF1FA').r(22 - o.f, 5, 2, 7, '#DDF1FA').r(30 + o.f, 5, 2, 7, '#DDF1FA').r(15, 15 + o.f, 1, 9, '#DDF1FA').r(38, 16 - o.f, 1, 9, '#DDF1FA').p(12, 26 + o.f, CREAM).p(40, 27 - o.f, CREAM); }, { anim: 2 });
P('puesto', 'Puesto', 'fuera', 60, 52, (g, [a, b]) => { for (let i = 0; i < 7; i++) g.r(2 + i * 8, 2, 8, 11, i % 2 ? b : a).e(2 + i * 8, 10, 7, 5, i % 2 ? b : a); g.r(5, 14, 3, 36, WOODD).r(52, 14, 3, 36, WOODD).r(3, 33, 54, 5, WOOD).r(5, 38, 50, 12, WOODD); for (const [x, c] of [[8, RED], [18, '#F59A3C'], [28, LEAFL], [38, GOLD], [47, '#8E6CC8']]) g.d(x + 1, 30, 2.2, c).d(x + 5, 30, 2.2, c).d(x + 3, 28, 2.2, c); for (let x = 8; x < 52; x += 6) g.r(x, 40, 1, 9, dk(WOODD)); }, { c: [RED, '#FFFFFF'], light: { dy: -22, r: 26, c: '#F7CF4A' } });
P('coche', 'Coche', 'fuera', 56, 28, (g, [a]) => g.f([[13, 11], [19, 2], [38, 2], [45, 11]], a).f([[17, 11], [21, 4], [28, 4], [28, 11]], '#DDEFF8').f([[30, 11], [30, 4], [37, 4], [42, 11]], '#DDEFF8').b(2, 11, 52, 11, a).r(4, 12, 46, 1, lt(a)).r(2, 18, 52, 2, dk(a)).d(14, 22, 5, INK).d(42, 22, 5, INK).d(14, 22, 2, METAL).d(42, 22, 2, METAL).r(51, 13, 3, 3, GOLD).r(2, 13, 2, 3, RED), { c: [RED] });
P('bici', 'Bici', 'fuera', 38, 26, (g, [a]) => { for (const x of [8, 29]) g.d(x, 17, 7, INK).d(x, 17, 5.4, '#D8D4E0').r(x, 12, 1, 11, METAL).r(x - 5, 17, 11, 1, METAL); g.f([[8, 16], [14, 7], [16, 7], [10, 18]], a).f([[14, 7], [26, 7], [26, 9], [14, 9]], a).f([[15, 8], [20, 17], [18, 18], [13, 9]], a).f([[26, 8], [20, 17], [18, 17], [24, 8]], a).f([[25, 4], [27, 4], [30, 17], [28, 17]], a).r(11, 4, 6, 2, INK).r(24, 2, 6, 2, INK); }, { c: ['#3FA39A'] });
P('senal', 'Señal', 'fuera', 32, 40, (g, [a, b]) => g.r(15, 3, 3, 36, WOODD).f([[2, 5], [24, 5], [30, 9], [24, 13], [2, 13]], a).f([[30, 16], [8, 16], [2, 20], [8, 24], [30, 24]], b).r(6, 8, 14, 1, CREAM).r(11, 19, 14, 1, CREAM), { c: [RED, '#5B7FD0'] });
P('valla', 'Valla', 'fuera', 48, 20, (g, [a]) => { for (let x = 2; x < 46; x += 9) g.r(x, 3, 5, 16, a).f([[x, 3], [x + 2.5, 0], [x + 5, 3]], a).r(x, 3, 1, 16, lt(a)); g.r(1, 7, 46, 2, dk(a)).r(1, 13, 46, 2, dk(a)); }, { c: ['#F2EAD8'] });
P('munecoNieve', 'Muñeco de nieve', 'fuera', 30, 38, (g, [a]) => g.d(15, 27, 9.5, '#F4F8FC').d(15, 13, 7, '#F4F8FC').d(13, 25, 5, '#FFFFFF').r(8, 5, 14, 2, INK).r(10, 0, 10, 6, INK).r(9, 18, 12, 3, a).r(18, 20, 3, 6, a).p(12, 12, INK).p(17, 12, INK).r(14, 14, 5, 1, '#F59A3C').p(15, 25, INK).p(15, 29, INK).r(1, 20, 6, 1, WOODD).r(23, 20, 6, 1, WOODD), { c: [RED] });
P('roca', 'Roca', 'fuera', 30, 20, (g, [a]) => g.f([[2, 18], [5, 7], [13, 2], [22, 4], [28, 12], [28, 18]], a).f([[5, 9], [13, 3], [18, 5], [10, 11]], lt(a)).f([[20, 18], [28, 13], [28, 18]], dk(a)), { c: ['#A8A2B4'] });
P('cesta', 'Cesta de picnic', 'fuera', 24, 18, (g) => { g.e(4, 0, 15, 12, WOODD).ctx.clearRect(7, 3, 10, 6); g.r(2, 7, 20, 10, '#D9A45E'); for (let y = 9; y < 16; y += 3) g.r(2, y, 20, 1, '#B57B4E'); g.r(2, 6, 20, 2, RED).r(4, 6, 3, 2, CREAM).r(10, 6, 3, 2, CREAM).r(16, 6, 3, 2, CREAM); });
P('picnic', 'Mantel de picnic', 'fuera', 74, 26, (g, [a]) => { g.f([[12, 1], [72, 1], [62, 25], [1, 25]], CREAM); const im = g.ctx.getImageData(0, 0, 74, 26); for (let y = 0; y < 26; y++) for (let x = 0; x < 74; x++) if (im.data[(y * 74 + x) * 4 + 3] && ((Math.floor((x + y / 2) / 5) % 2 === 0) || Math.floor(y / 4) % 2 === 0)) g.p(x, y, (Math.floor((x + y / 2) / 5) % 2 === 0) && Math.floor(y / 4) % 2 === 0 ? a : mix(a, CREAM, 0.5)); }, { c: [RED], layer: 'rug', seats: [{ dx: -20, dy: -5, view: 'side' }, { dx: 20, dy: -5, view: 'side', flip: 1 }] });
P('barbacoa', 'Barbacoa', 'fuera', 28, 30, (g, c, o) => g.e(2, 5, 23, 12, '#3B3346').r(2, 5, 24, 5, '#3B3346').r(3, 8, 22, 1, METAL).r(6, 6, 5, 2, '#8A4A32').r(14, 6, 5, 2, '#C9705A').f([[8, 16], [10, 16], [6, 29], [4, 29]], METAL).f([[18, 16], [20, 16], [24, 29], [22, 29]], METAL).p(9 + o.f, 2, '#D8D4E0').p(16 - o.f, 1, '#D8D4E0'), { anim: 2 });
P('noria', 'Noria', 'fuera', 76, 80, (g, c, o) => { g.f([[36, 36], [40, 36], [58, 79], [53, 79]], '#8E6CC8').f([[36, 36], [40, 36], [23, 79], [18, 79]], '#8E6CC8'); g.d(38, 37, 32, '#F4F0FA').d(38, 37, 29.5, '#00000000'); g.ctx.globalCompositeOperation = 'destination-out'; g.d(38, 37, 29.5, '#000'); g.ctx.globalCompositeOperation = 'destination-over'; g.f([[36, 36], [40, 36], [58, 79], [53, 79]], '#8E6CC8').f([[36, 36], [40, 36], [23, 79], [18, 79]], '#8E6CC8'); g.ctx.globalCompositeOperation = 'source-over'; for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4 + o.f * 0.2, X = 38 + Math.cos(a) * 31, Y = 37 + Math.sin(a) * 31; for (let k = 3; k < 31; k += 1) g.p(38 + Math.cos(a) * k, 37 + Math.sin(a) * k, '#D8CFE8'); g.b(X - 5, Y - 3, 10, 9, [RED, GOLD, '#4FB8E8', '#F27BA0'][i % 4]).r(X - 3, Y - 1, 6, 3, CREAM); } g.d(38, 37, 4, GOLD); }, { anim: 2, back: 1 });
P('carrusel', 'Tiovivo', 'fuera', 72, 58, (g, c, o) => { for (let i = 0; i < 8; i++) g.f([[36, 1], [3 + i * 8.3, 17], [11.3 + i * 8.3, 17]], i % 2 ? CREAM : RED); g.r(3, 17, 66, 4, GOLD).r(3, 46, 66, 9, '#8E6CC8').r(3, 46, 66, 2, lt('#8E6CC8')).r(33, 21, 6, 25, GOLD); for (const [x, k] of [[13, 0], [26, 1], [48, 0], [60, 1]]) { const y = 30 + ((k + o.f) % 2) * 3; g.r(x, 21, 1, 25, METAL).b(x - 6, y, 11, 6, CREAM).r(x + 3, y - 4, 4, 5, CREAM).r(x - 5, y + 6, 1, 4, CREAM).r(x + 2, y + 6, 1, 4, CREAM).r(x - 2, y - 1, 4, 2, RED); } }, { anim: 2, back: 1, light: { dy: -36, r: 40, c: '#F7CF4A' } });
P('patos', 'Patos', 'fuera', 34, 14, (g, c, o) => { for (const [x, y] of [[2, 3 + o.f], [19, 4 - o.f]]) g.e(x, y + 3, 9, 5, CREAM).d(x + 9, y + 2, 2.6, x > 9 ? GOLD : LEAF).r(x + 11, y + 2, 2, 1, '#F59A3C').p(x + 9, y + 1, INK); }, { anim: 2 });
P('gaviota', 'Gaviotas', 'fuera', 34, 14, (g, c, o) => { for (const [x, y] of [[2, 4], [19, 1]]) g.r(x + 4, y + 3, 4, 2, CREAM).f(o.f ? [[x, y], [x + 5, y + 3], [x + 5, y + 5]] : [[x, y + 6], [x + 5, y + 3], [x + 5, y + 5]], CREAM).f(o.f ? [[x + 12, y], [x + 7, y + 3], [x + 7, y + 5]] : [[x + 12, y + 6], [x + 7, y + 3], [x + 7, y + 5]], CREAM); }, { anim: 2, layer: 'hang' });

// ---------------------------------------------------------------- leisure & culture
P('piano', 'Piano', 'ocio', 54, 40, (g, [a]) => g.r(2, 1, 50, 22, a).r(4, 3, 46, 1, lt(a, 1.5)).r(1, 21, 52, 4, dk(a, 0.7)).r(3, 25, 48, 5, CREAM).r(1, 30, 52, 2, a).r(4, 32, 4, 7, a).r(46, 32, 4, 7, a).r(20, 8, 14, 9, CREAM).r(22, 10, 10, 1, INK).r(22, 13, 8, 1, INK), { c: ['#3B3346'] });
P('micro', 'Micro', 'ocio', 14, 38, (g) => g.d(7, 4, 3, '#B8B2C8').r(6, 7, 2, 27, INK).f([[7, 32], [12, 37], [2, 37]], INK));
P('altavoz', 'Altavoz', 'ocio', 24, 38, (g, c, o) => g.r(1, 1, 22, 36, '#3B3346').d(12, 10, 5 + o.f * 0.8, '#8E8AA0').d(12, 10, 2.4, INK).d(12, 26, 7.5 + o.f, '#8E8AA0').d(12, 26, 4, INK), { anim: 2 });
P('bateria', 'Batería', 'ocio', 56, 38, (g, [a]) => g.d(28, 25, 11, a).d(28, 25, 8, CREAM).e(6, 17, 14, 14, a).r(6, 17, 15, 3, CREAM).e(36, 17, 14, 14, a).r(36, 17, 15, 3, CREAM).r(9, 5, 1, 30, METAL).r(47, 5, 1, 30, METAL).e(2, 4, 15, 3, GOLD).e(39, 4, 15, 3, GOLD).e(18, 9, 9, 6, a).e(29, 9, 9, 6, a), { c: [RED] });
P('arcade', 'Arcade', 'ocio', 26, 46, (g, [a], o) => g.b(2, 1, 22, 44, a).r(4, 3, 18, 6, o.f ? GOLD : '#F59A3C').r(4, 11, 18, 14, '#1E1830').r(6, 13, 14, 10, '#27406A').p(9 + o.f * 2, 20, GOLD).r(8, 15, 3, 2, '#F27BA0').r(14, 15, 3, 2, '#8CE0A0').r(2, 27, 22, 5, dk(a)).r(6, 26, 2, 4, INK).d(7, 26, 1.5, RED).p(14, 29, GOLD).p(17, 29, '#4FB8E8').r(5, 35, 16, 8, dk(a)), { c: ['#8E6CC8'], anim: 2, light: { dy: -28, r: 18, c: '#4FB8E8' } });
P('billar', 'Billar', 'ocio', 72, 30, (g, [a]) => g.r(6, 18, 5, 11, WOODD).r(61, 18, 5, 11, WOODD).b(1, 1, 70, 21, WOODD).r(5, 4, 62, 12, a).d(20, 9, 1.6, CREAM).d(44, 8, 1.6, RED).d(48, 11, 1.6, GOLD).d(50, 7, 1.6, '#5B7FD0').r(22, 9, 18, 1, WOOD), { c: ['#3E8E57'] });
P('futbolin', 'Futbolín', 'ocio', 56, 30, (g) => { g.r(6, 18, 4, 11, WOODD).r(46, 18, 4, 11, WOODD).b(3, 3, 50, 17, WOODD).r(6, 5, 44, 11, LEAFL); for (const [x, c] of [[12, RED], [22, '#5B7FD0'], [32, RED], [42, '#5B7FD0']]) g.r(x, 1, 1, 20, METAL).r(x - 1, 6, 3, 3, c).r(x - 1, 12, 3, 3, c); });
P('bolos', 'Bolos', 'ocio', 40, 26, (g) => { for (const [x, y] of [[1, 1], [9, 1], [17, 1], [25, 1], [5, 6], [13, 6], [21, 6], [9, 11], [17, 11]]) g.r(x + 1, y, 5, 13, INK).r(x, y + 5, 7, 7, INK).r(x + 2, y + 1, 3, 4, CREAM).r(x + 2, y + 4, 3, 1, RED).r(x + 1, y + 6, 5, 5, CREAM).r(x + 2, y + 11, 3, 1, CREAM); g.d(33, 19, 5, '#5B7FD0').r(31, 16, 2, 2, '#9AB4EC').p(34, 18, INK).p(36, 19, INK); });
P('tocadiscos', 'Tocadiscos', 'ocio', 28, 18, (g, [a], o) => g.b(1, 5, 26, 12, a).e(4, 4, 15, 8, INK).e(9, 6, 5, 3, o.f ? RED : GOLD).r(21, 2, 2, 8, METAL).r(17, 8, 5, 1, METAL).p(23, 14, GOLD), { c: ['#C98C5A'], layer: 'top', anim: 2 });
P('escultura', 'Escultura', 'ocio', 24, 46, (g, [a]) => g.d(12, 7, 5, a).r(9, 12, 6, 3, a).f([[5, 15], [19, 15], [17, 29], [7, 29]], a).f([[5, 15], [1, 24], [4, 25], [8, 19]], a).r(8, 6, 2, 3, dk(a)).r(14, 17, 3, 11, dk(a)).r(2, 29, 20, 3, '#B8B2C4').r(4, 32, 16, 13, '#CFC8DA').r(4, 32, 3, 13, '#E8E4F0'), { c: ['#F2EEE8'] });
P('columna', 'Columna', 'ocio', 22, 56, (g, [a]) => { g.r(1, 1, 20, 4, a).r(3, 5, 16, 3, dk(a)).r(4, 8, 14, 41, a); for (let x = 6; x < 18; x += 4) g.r(x, 8, 1, 41, dk(a, 0.86)); g.r(3, 49, 16, 3, dk(a)).r(1, 52, 20, 3, a); }, { c: ['#EFE6D6'] });
P('cordon', 'Cordón', 'ocio', 58, 22, (g, [a]) => { for (const x of [4, 28, 52]) g.r(x, 4, 2, 15, GOLD).d(x + 1, 3, 2, GOLD).r(x - 2, 19, 6, 2, GOLD); for (let i = 0; i < 22; i++) { const y = 7 + Math.round(5 * Math.sin((Math.PI * i) / 21)); g.r(6 + i, y, 1, 2, a).r(30 + i, y, 1, 2, a); } }, { c: ['#B23F3B'] });
P('dino', 'Dinosaurio', 'ocio', 70, 54, (g, [a]) => { g.f([[44, 4], [58, 2], [66, 7], [66, 11], [55, 12], [50, 14]], a).p(56, 6, INK).f([[44, 6], [52, 10], [46, 26], [34, 26]], a).e(16, 20, 30, 16, a).f([[20, 24], [2, 34], [1, 37], [22, 34]], a).f([[22, 32], [30, 32], [28, 52], [21, 52]], a).f([[36, 32], [43, 32], [43, 52], [36, 52]], a).r(46, 24, 5, 2, a); for (let x = 22; x < 42; x += 4) g.r(x, 23, 1, 9, dk(a)); g.r(60, 10, 1, 2, INK).r(63, 10, 1, 2, INK); }, { c: ['#EFE6D0'] });
P('porteria', 'Portería', 'ocio', 58, 34, (g) => { for (let x = 6; x < 54; x += 5) g.r(x, 4, 1, 28, '#C9D8D0'); for (let y = 7; y < 32; y += 5) g.r(4, y, 50, 1, '#C9D8D0'); g.r(1, 1, 56, 3, CREAM).r(1, 1, 3, 32, CREAM).r(54, 1, 3, 32, CREAM); }, { back: 1 });
P('canasta', 'Canasta', 'ocio', 32, 58, (g) => g.r(14, 16, 4, 41, METAL).r(2, 1, 28, 18, CREAM).r(9, 6, 14, 10, RED).r(11, 8, 10, 6, CREAM).r(8, 17, 16, 2, '#F59A3C').f([[9, 19], [23, 19], [20, 27], [12, 27]], '#E8E4F0'), { back: 1 });
P('balon', 'Balón', 'ocio', 14, 14, (g) => g.d(7, 7, 5.6, '#FFFFFF').f([[5, 5], [9, 5], [10, 8], [7, 10], [4, 8]], INK).r(6, 1, 2, 1, INK).r(1, 6, 1, 3, INK).r(12, 6, 1, 3, INK).p(4, 11, INK).p(10, 11, INK));
P('pesas', 'Pesas', 'ocio', 40, 22, (g) => { g.r(3, 5, 34, 2, METAL).r(3, 14, 34, 2, METAL).r(4, 2, 2, 19, INK).r(34, 2, 2, 19, INK); for (const [x, y, c] of [[9, 2, RED], [21, 2, '#5B7FD0'], [9, 11, GOLD], [21, 11, '#4FA37A']]) g.r(x, y, 3, 5, c).r(x + 3, y + 2, 4, 1, METAL).r(x + 7, y, 3, 5, c); });
P('caballete', 'Caballete', 'ocio', 32, 42, (g, [a]) => g.f([[14, 1], [17, 1], [28, 41], [24, 41]], WOODD).f([[14, 1], [17, 1], [7, 41], [3, 41]], WOODD).r(4, 6, 24, 21, CREAM).d(12, 14, 4, a).r(15, 15, 9, 8, '#5B7FD0').r(7, 22, 10, 2, GOLD).r(3, 27, 26, 3, WOOD), { c: [RED] });

// ---------------------------------------------------------------- party
P('globos', 'Globos', 'fiesta', 28, 46, (g, [a, b]) => { for (const [x0, y0] of [[8, 14], [20, 15], [14, 24]]) for (let k = 0; k <= 20; k++) g.p(x0 + ((14 - x0) * k) / 20, y0 + ((44 - y0) * k) / 20, CREAM); for (const [x, y, c] of [[8, 8, a], [20, 9, b], [14, 18, GOLD]]) g.d(x, y, 7.5, INK).d(x, y, 6.5, c).r(x - 3, y - 4, 2, 3, '#FFFFFF').r(x - 1, y + 7, 3, 1, INK); g.r(12, 42, 5, 3, INK).r(13, 43, 3, 1, RED); }, { c: [RED, '#4FB8E8'], raw: 1 });
P('regalo', 'Regalo', 'fiesta', 20, 20, (g, [a, b]) => g.r(2, 7, 16, 12, a).r(1, 6, 18, 4, lt(a, 1.15)).r(9, 6, 3, 13, b).e(3, 1, 6, 5, b).e(11, 1, 6, 5, b), { c: ['#5B7FD0', GOLD] });
P('telon', 'Escenario', 'ocio', 128, 56, (g, [a]) => {
  g.r(1, 1, 126, 48, '#2A1F3A').r(14, 8, 100, 41, '#3E4A78'); g.d(92, 20, 7, '#FFF0B8').d(95, 18, 6, '#3E4A78'); for (const [x, y] of [[40, 14], [58, 20], [74, 12], [50, 28], [82, 30]]) g.p(x, y, '#FFFFFF');
  g.r(56, 24, 3, 24, '#6E4630').d(57, 20, 9, '#4E9A55').d(51, 24, 5, '#62B46C').r(1, 46, 126, 9, '#B57B4E').r(1, 46, 126, 2, '#D9A45E'); for (let x = 8; x < 126; x += 13) g.d(x, 52, 2, '#F7CF4A');
  for (const s of [0, 1]) { const f = (x, y, w, h, c) => g.r(s ? 128 - x - w : x, y, w, h, c); for (let i = 0; i < 6; i++) f(1 + i * 4, 1, 4, 46 - (i > 3 ? 0 : 0), i % 2 ? dk(a, 0.84) : a); f(1, 30, 24, 2, '#F7CF4A'); }
  for (let x = 1; x < 126; x += 14) g.f([[x, 1], [x + 14, 1], [x + 14, 8], [x + 7, 13], [x, 8]], (x / 14) % 2 < 1 ? a : dk(a, 0.86)).r(x + 5, 12, 4, 1, '#F7CF4A');
}, { c: ['#C9384A'], light: { dy: -26, r: 50, c: '#FFE6A0' } });
P('confeti', 'Confeti', 'fiesta', 120, 40, (g) => { const r = rng(5), cs = [RED, GOLD, '#4FB8E8', '#F27BA0', '#8CCB6E']; for (let i = 0; i < 50; i++) g.r(r() * 116, r() * 36, r() < 0.5 ? 2 : 1, r() < 0.5 ? 1 : 2, cs[Math.floor(r() * 5)]); }, { layer: 'rug', raw: 1 });
P('arco', 'Arco de flores', 'fiesta', 72, 64, (g, [a, b]) => { const pts = []; for (let i = 0; i <= 30; i++) { const t = (Math.PI * i) / 30; pts.push([36 - Math.cos(t) * 29, 34 - Math.sin(t) * 28]); } for (let y = 36; y < 62; y += 4) pts.push([7, y], [65, y]); const r = rng(4); for (const [x, y] of pts) g.d(x, y, 4, LEAF); for (const [x, y] of pts) if (r() < 0.75) { const c = r() < 0.5 ? a : b; g.d(x + (r() - 0.5) * 4, y + (r() - 0.5) * 4, 2.6, c); } }, { c: ['#F27BA0', '#FFFFFF'], back: 1 });
P('confitero', 'Nido', 'fiesta', 26, 14, (g, [a]) => g.e(1, 5, 23, 7, a).e(3, 4, 19, 5, lt(a)).r(6, 3, 12, 1, dk(a)), { c: ['#C98C5A'] });

// ---------------------------------------------------------------- people of the place (drawn with the character engine)
const L = (o) => ({ kind: 'persona', head: 'corto', hair: '#3A2620', skin: '#EBC0A0', shirt: '#F2EFEA', pants: '#3B3346', shoes: '#3B3346', outfit: 'normal', pattern: 'liso', ...o });
const G = (id, name, look, pose) => P(id, name, 'gente', 24, 32, null, { char: { look: L(look), pose } });
G('camarero', 'Camarero', { outfit: 'traje', shirt: '#3B3346', shirt2: RED, head: 'raya' }, { item: 'copa' });
G('camarera', 'Camarera', { outfit: 'peto', shirt: '#FFFFFF', pants: '#3B3346', head: 'moño', hair: '#6B4A3A', skin: '#D9A47C' }, { item: 'cafe' });
G('chef', 'Chef', { hat: 'gorro', capColor: '#FFFFFF', shirt: '#FFFFFF', beard: 'bigote', head: 'corto' }, { item: 'pizza' });
G('sushiman', 'Itamae', { hat: 'boina', capColor: '#5B7FD0', shirt: '#F2EFEA', skin: '#F6CFB4', hair: '#2B2233' }, { item: 'palillos' });
G('cantante', 'Cantante', { head: 'rizolargo', hair: '#2B2233', skin: '#8A5536', outfit: 'vestido', shirt: '#F2C14B' }, { item: 'micro', mouth: 'open' });
G('guitarrista', 'Guitarrista', { head: 'despeinado', hair: '#A0463C', shirt: '#3B3346', pattern: 'rayas', shirt2: RED }, { act: 'cheer' });
G('dj', 'DJ', { acc: 'cascos', accColor: '#F27BA0', head: 'corto', glasses: 'sol', shirt: '#8E6CC8', skin: '#B57B55' }, { act: 'cheer' });
G('publicoA', 'Público', { head: 'coleta', hair: '#E0A95E', shirt: '#4FB8E8' }, { view: 'back' });
G('publicoB', 'Público', { head: 'corto', hair: '#2B2233', shirt: '#F09A4A' }, { view: 'back', act: 'cheer' });
G('publicoC', 'Público', { head: 'afro', hair: '#2B2233', skin: '#8A5536', shirt: '#4FA37A' }, { view: 'back' });
G('publicoD', 'Público', { head: 'bob', hair: '#A0463C', shirt: '#F27BA0' }, { view: 'back', act: 'cheer' });
G('socorrista', 'Socorrista', { outfit: 'corto', shirt: RED, pants: RED, hat: 'gorra', capColor: '#FFFFFF', skin: '#B57B55', glasses: 'sol' }, {});
G('vendedor', 'Vendedora', { head: 'trenzas', hair: '#6B4A3A', outfit: 'peto', shirt: '#F2C14B', pants: '#4FA37A' }, { item: 'flor' });
G('oficinista', 'Azafata', { head: 'moño', outfit: 'traje', shirt: '#5B7FD0', shirt2: GOLD, pants: '#5B7FD0' }, {});
G('gatoLocal', 'Gato', { kind: 'gato', fur: '#4A3F48' }, {});
G('perroLocal', 'Perro', { kind: 'perro', fur: '#F6EBDD', fur2: '#8A5A3C' }, {});

// ---------------------------------------------------------------- lookups and rendering
// The couple's own creations: 'u:<id>' (drawings and pixelated pictures) and 'p:<id>' (memory photos).
let resolveCustom = () => null;
export const setCustomResolver = (fn) => { resolveCustom = fn; };

const npcs = new Map();
export function propDef(id) {
  if (PROPS[id]) return PROPS[id];
  if (id.startsWith('n:')) {   // a passer-by: n:<seed>:<pose>
    if (!npcs.has(id)) {
      const [, seed, pose] = id.split(':');
      npcs.set(id, { id, name: 'Gente', cat: 'gente', w: 24, h: 32, c: [], layer: 'floor', char: { look: randomLook('persona', rng(+seed || 1)), pose: { s: { view: 'side', act: 'sit' }, w: { view: 'side', act: 'walk', f: 0 }, b: { view: 'back' }, f: {} }[pose] || {} } });
    }
    return npcs.get(id);
  }
  const cu = resolveCustom(id);
  if (!cu) return null;
  const frame = cu.frame ? 3 : 1, w = cu.w + frame * 2, h = cu.h + frame * 2;
  return { id, name: cu.name || '', cat: 'mios', w, h, c: cu.frame ? [cu.frame] : [], layer: cu.layer || 'floor', custom: cu };
}

export function propCanvas(id, colors, o = {}) {
  const d = propDef(id);
  if (!d) return null;
  const c = d.c.map((x, i) => (colors && colors[i]) || x), f = d.anim ? (o.f || 0) % d.anim : 0;
  const ctxKey = d.sky ? `${o.moment}|${o.weather || ''}` : '';
  const key = `pr${id}|${c.join()}|${f}|${ctxKey}|${d.custom ? d.custom.rev || 0 : ''}`;
  const cv = cached(key, d.w, d.h, (g, ctx) => {
    if (d.char) { ctx.drawImage(charCanvas(d.char.look, d.char.pose), 0, 0); return; }
    if (d.custom) {
      const { w, h, pal, px } = d.custom, m = d.custom.frame ? 3 : 1;
      if (d.custom.frame) g.r(1, 1, w + 4, h + 4, c[0]).r(1, 1, w + 4, 1, lt(c[0])).r(2, 2, w + 2, h + 2, INK);
      drawPixels(ctx, m, m, w, h, pal, px);
      return;
    }
    d.draw(g, c, { moment: 'tarde', ...o, f });
  }, { ink: !d.char && !d.raw });
  return o.flip ? flipped(key, cv) : cv;
}

export const PX_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
export function drawPixels(ctx, x0, y0, w, h, pal, px) {
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const ch = px[y * w + x];
    if (!ch || ch === '.') continue;
    const c = pal[PX_CHARS.indexOf(ch)];
    if (c) { ctx.fillStyle = c; ctx.fillRect(x0 + x, y0 + y, 1, 1); }
  }
}
