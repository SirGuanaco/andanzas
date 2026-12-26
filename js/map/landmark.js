// What marks each of your places on the map: a building that suits the plan with its sign on the roof,
// or, out in the open, the thing itself. Plus the patch of ground it stands on.
import { INK, hash } from '../pixel/core.js';
import { cached, lt, dk } from '../pixel/paint.js';
import { drawIcon } from '../pixel/icons.js';
import { propCanvas, propDef } from '../scene/props.js';
import { COLORS as C, ROCKY, SNOW, DUNE, SLAB } from './render.js';

const COL = { cena: '#E05A4F', cafe: '#A8744F', copas: '#8E6CC8', cine: '#5B7FD0', cultura: '#C9A04E', naturaleza: '#4FA37A', viaje: '#4FB8E8', musica: '#F27BA0', casa: '#5B7FD0', deporte: '#6BB05A', fiesta: '#F2B63C', compras: '#3FA39A', juego: '#7C8FB8', crear: '#D9884E', relax: '#6CC0AE' };
const WALL = ['#F6E8CF', '#F3D3B4', '#E3EBD8', '#F2C9C0', '#DDE4F0', '#EFE0A8'];
// Venues in the open air: the sign stands on the ground, with nothing behind it.
const OPEN = { parque: 'arbol', playa: 'sombrilla', montana: 'pino', bosque: 'pino', lago: 'barca', camping: 'tienda', nieve: 'munecoNieve', mirador: 'telescopio', campo: 'girasol', plaza: 'fuente', ciudad: 'senal', puerto: 'velero', boda: 'arco', picnic: 'picnic', estadio: 'porteria', piscina: 'tumbona', bici: 'bici', mercado: 'puesto', terraza: 'sombrilla', festival: 'altavoz', carretera: 'coche', desierto: 'palmera', feria: 'carrusel', tenis: 'valla', huerto: 'huerta', zoo: 'jirafa', caballos: 'caballo', estrellas: 'telescopio', perros: 'perroLocal', surf: 'surf', esqui: 'esquis', hielo: 'patin', golf: 'hoyo', globo: 'globoA', barco: 'velero', karts: 'kart' };
// The shape of the building. Anything else is a shop with an awning.
const SHAPE = { japones: 'pagoda', chino: 'pagoda', te: 'pagoda', asador: 'cabana', camping: 'cabana', ceramica: 'cabana', manualidades: 'cabana', bar: 'cabana', vinoteca: 'cabana', hotel: 'bloque', estudio: 'bloque', aeropuerto: 'nave', estacion: 'nave', gimnasio: 'nave', escalada: 'nave', bolera: 'nave', super: 'nave', concierto: 'nave', arcade: 'nave', discoteca: 'nave', museo: 'templo', teatro: 'templo', biblioteca: 'templo', ciencias: 'cupula', acuario: 'cupula', spa: 'cupula', yoga: 'cupula', castillo: 'castillo', iglesia: 'iglesia', cine: 'cine', escape: 'castillo', navidad: 'cabana', cumple: 'casa', salon: 'casa', cocinar: 'casa', juegos: 'casa', videojuegos: 'casa', dormitorio: 'casa', mudanza: 'casa', bano: 'casa' };

const B = {
  tienda(g, c, w) {
    g.r(3, 30, 42, 33, w).r(3, 30, 42, 2, dk(w, 0.84)).f([[2, 30], [7, 22], [41, 22], [46, 30]], c).r(7, 22, 34, 1, lt(c)).r(3, 28, 42, 2, dk(c));
    for (let x = 4; x < 44; x += 4) g.r(x, 40, 4, 4, ((x / 4) | 0) % 2 ? '#FFF6E3' : c).r(x, 44, 4, 1, dk(c, 0.7));
    g.k(7, 47, 14, 11, '#A9DCF2').r(9, 49, 3, 2, '#FFFFFF').k(28, 46, 11, 17, '#8A5A3C').p(36, 55, '#F7CF4A').r(3, 61, 25, 2, dk(w, 0.78)).r(39, 61, 6, 2, dk(w, 0.78));
  },
  pagoda(g, c, w) {
    g.r(7, 34, 34, 29, w).f([[0, 44], [6, 35], [42, 35], [48, 44], [44, 45], [4, 45]], c).r(6, 36, 36, 1, lt(c)).r(2, 43, 44, 2, dk(c)).f([[8, 32], [14, 23], [34, 23], [40, 32]], c).r(9, 31, 30, 2, dk(c)).r(13, 24, 22, 1, lt(c)).r(12, 33, 24, 3, w);
    for (const x of [7, 17, 30, 40]) g.r(x, 46, 1, 17, '#7A4A30'); g.k(19, 48, 10, 15, '#7A4A30').r(20, 49, 8, 6, '#B8443D').r(9, 49, 7, 7, '#FFF0C8').r(32, 49, 7, 7, '#FFF0C8').d(4, 49, 2.4, '#E05A4F').d(44, 49, 2.4, '#E05A4F');
  },
  cabana(g, c) {
    const w = '#B57B4E'; g.r(4, 38, 40, 25, w); for (let y = 41; y < 62; y += 4) g.r(4, y, 40, 1, dk(w)); g.f([[0, 40], [24, 21], [48, 40], [44, 41], [4, 41]], c).f([[4, 39], [24, 23], [27, 23], [8, 39]], lt(c)).r(35, 21, 6, 10, '#B9A79A').r(34, 20, 8, 2, dk('#B9A79A'));
    g.k(9, 45, 10, 9, '#FCE08A').r(13, 46, 1, 7, INK).k(26, 44, 11, 19, '#7A4A30').p(34, 54, '#F7CF4A').r(2, 61, 44, 2, dk(w, 0.6));
  },
  casa(g, c, w) {
    g.r(6, 40, 36, 23, w).r(6, 40, 36, 2, dk(w, 0.86)).f([[1, 42], [24, 23], [47, 42]], c).f([[5, 40], [24, 25], [26, 25], [9, 40]], lt(c)).k(11, 46, 10, 9, '#A9DCF2').r(15, 47, 1, 7, INK).k(27, 45, 10, 18, '#5B7FD0').p(34, 54, '#F7CF4A').r(10, 56, 12, 3, '#6BB05A').p(12, 56, '#F27BA0').p(16, 56, '#F7CF4A').p(19, 56, '#F27BA0');
  },
  bloque(g, c, w) {
    g.r(7, 14, 34, 49, w).r(7, 14, 34, 3, c).r(5, 12, 38, 3, dk(c)).r(38, 17, 3, 46, dk(w, 0.88)); for (let y = 20; y < 48; y += 8) for (let x = 11; x < 36; x += 9) g.r(x, y, 6, 5, dk(w, 0.6)).r(x + 1, y, 4, 4, (x + y) % 3 ? '#8CC7E8' : '#FCE08A');
    g.r(14, 50, 20, 3, c).k(18, 53, 12, 10, '#A9DCF2').r(23, 54, 1, 9, INK);
  },
  nave(g, c, w) {
    g.r(2, 34, 44, 29, w).f([[2, 35], [6, 27], [15, 22], [33, 22], [42, 27], [46, 35]], c).f([[6, 28], [15, 23], [24, 23], [10, 30]], lt(c)).r(2, 34, 44, 2, dk(c)); for (let x = 5; x < 44; x += 8) g.r(x, 39, 5, 5, dk(w, 0.6)).r(x + 1, 40, 3, 3, '#8CC7E8');
    g.k(15, 48, 18, 15, '#8CC7E8').r(23, 49, 2, 14, INK).r(16, 49, 7, 2, '#FFFFFF').r(3, 60, 12, 3, dk(w, 0.78)).r(33, 60, 12, 3, dk(w, 0.78));
  },
  templo(g, c) {
    const w = '#F1E6D2'; g.f([[1, 35], [24, 21], [47, 35]], w).f([[8, 34], [24, 25], [40, 34]], c).r(1, 35, 46, 3, w).r(1, 37, 46, 1, dk(w)).r(5, 38, 38, 20, dk(w, 0.7)); for (const x of [5, 14, 29, 38]) g.r(x, 38, 5, 20, w).r(x + 3, 38, 2, 20, dk(w, 0.86));
    g.r(20, 44, 8, 14, '#6E4630').r(3, 58, 42, 2, w).r(1, 60, 46, 3, dk(w, 0.9));
  },
  cupula(g, c, w) { g.d(24, 36, 15, c).d(20, 31, 6, lt(c)).r(4, 38, 40, 25, w).r(2, 37, 44, 3, dk(c)).r(23, 17, 2, 5, INK); for (let x = 7; x < 42; x += 7) g.r(x, 43, 4, 9, dk(w, 0.6)).r(x + 1, 44, 2, 7, '#8CC7E8'); g.k(18, 50, 12, 13, '#8A5A3C').r(4, 60, 14, 3, dk(w, 0.8)).r(30, 60, 14, 3, dk(w, 0.8)); },
  castillo(g, c) {
    const s = '#B9B2C4'; g.r(8, 36, 32, 27, s); for (const x of [1, 35]) { g.r(x, 26, 12, 37, s).r(x + 9, 26, 3, 37, dk(s, 0.86)); for (let k = 0; k < 12; k += 5) g.r(x + k, 23, 3, 4, s); g.r(x + 5, 33, 2, 6, INK).r(x + 5, 13, 1, 10, INK).f([[x + 6, 13], [x + 12, 16], [x + 6, 19]], c); } for (let x = 14; x < 34; x += 6) g.r(x, 33, 3, 4, s);
    g.k(18, 46, 12, 17, '#6E4630').r(20, 48, 1, 15, '#8A5A3C').r(24, 48, 1, 15, '#8A5A3C'); for (const [x, y] of [[14, 42], [31, 43], [5, 47], [39, 52], [14, 56]]) g.r(x, y, 4, 1, dk(s, 0.8));
  },
  iglesia(g, c, w) { g.r(14, 40, 31, 23, w).f([[12, 42], [18, 32], [41, 32], [47, 42]], c).r(4, 26, 14, 37, w).r(15, 26, 3, 37, dk(w, 0.88)).f([[2, 27], [11, 11], [20, 27]], c).r(10, 4, 2, 8, INK).r(8, 6, 6, 2, INK).k(8, 30, 6, 8, '#5A5470').d(11, 34, 2, '#F7CF4A').k(7, 49, 8, 14, '#6E4630'); for (const x of [22, 30, 38]) g.r(x, 47, 4, 9, '#5B7FD0').r(x, 47, 4, 2, '#F7CF4A'); },
  cine(g, c, w) {
    g.r(3, 26, 42, 37, dk(c, 0.8)).r(3, 26, 42, 2, c).k(1, 33, 46, 12, '#FFF6E3').r(4, 36, 26, 1, INK).r(4, 39, 34, 1, INK).r(4, 42, 18, 1, INK); for (let x = 3; x < 46; x += 4) g.p(x, 33, '#F7CF4A').p(x, 44, '#F7CF4A');
    g.k(16, 48, 16, 15, '#A9DCF2').r(23, 49, 2, 14, INK).k(5, 48, 8, 11, '#E05A4F').k(35, 48, 8, 11, '#F7CF4A'); void w;
  },
};

const signOf = (kind, type) => { const s = kind?.sign; return s && !s.startsWith('i:') && propDef(s) ? { prop: s } : { icon: s?.slice(2) || type || 'cena' }; };
// kind: a plan of the catalogue, or null for older plans; seed: something of the place, so each one has its colours.
export function landmark(kind, venue, type, seed = '') {
  const v = kind?.venue === venue || !venue ? kind?.venue || venue : venue, s = signOf(kind?.venue === v ? kind : null, type);
  if (OPEN[v]) {
    const own = s.prop && kind?.venue === v && propCanvas(s.prop, null, { moment: 'mañana' }), tiny = own && (own.width < 20 || own.height < 16) && s.prop !== 'perroLocal';
    return (own && !tiny && s.prop !== 'corazon' ? own : null) || propCanvas(OPEN[v], null, { moment: 'mañana' });
  }
  const n = [...String(seed)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7), t = kind?.type || type, own = COL[t] || '#E05A4F', alt = ['#E05A4F', '#5B7FD0', '#4FA38C', '#E9A050', '#8E6CC8', '#C9604F'];
  const c = hash(n, 3) < 0.6 ? own : alt[n % alt.length], w = WALL[(n >>> 3) % WALL.length], shape = SHAPE[v] || 'tienda';
  return cached(`lm${shape}|${c}|${w}|${s.prop || 'i' + s.icon}`, 50, 84, (g, ctx) => {
    // The sign first, so its feet go behind the roof.
    ctx.translate(1, 20); const top = { tienda: 22, pagoda: 23, cabana: 22, casa: 24, bloque: 13, nave: 22, templo: 22, cupula: 19, castillo: 33, iglesia: 32, cine: 26 }[shape], cx = shape === 'iglesia' ? 32 : 24;
    const p = s.prop && propCanvas(s.prop, null, { moment: 'mañana' });
    if (p && p.height < 18 && p.width <= 40) {   // small things go on a board, to be read from the street
      const bw = Math.max(20, p.width + 5), bh = p.height + 4, x = Math.round(cx - bw / 2), y = top - bh - 2; g.r(cx - 6, top - 3, 2, 5, INK).r(cx + 4, top - 3, 2, 5, INK).k(x, y, bw, bh, '#FFF6E3'); ctx.drawImage(p, Math.round(cx - p.width / 2), y + 2);
    } else if (p && p.width <= 46 && p.height <= top + 19) ctx.drawImage(p, Math.round(cx - p.width / 2), top - p.height + 2);
    else { g.r(cx - 5, top - 2, 2, 4, INK).r(cx + 3, top - 2, 2, 4, INK).k(cx - 9, top - 18, 18, 17, '#FFF6E3'); drawIcon(ctx, p || !s.icon ? t || 'cena' : s.icon, cx - 6, top - 16); }
    B[shape](g, c, w);
  });
}
export const isOpen = (venue) => !!OPEN[venue];
export function homeMark(lit) {
  return cached('lmcasa' + lit, 44, 42, (g) => {
    g.r(6, 18, 32, 22, '#FBEFD8').r(6, 18, 32, 2, '#DCC6A2').f([[1, 20], [22, 3], [43, 20]], '#E05A4F').f([[5, 18], [22, 5], [24, 5], [9, 18]], '#F0897E').r(30, 5, 5, 8, '#C98670').r(29, 4, 7, 2, '#7A4A30');
    g.k(10, 24, 9, 8, lit ? '#FCE08A' : '#A9DCF2').r(14, 25, 1, 6, INK).k(25, 24, 9, 16, '#5B7FD0').p(32, 32, '#F7CF4A').r(9, 33, 11, 3, '#6BB05A').p(11, 33, '#F27BA0').p(14, 33, '#F7CF4A').p(17, 33, '#F27BA0');
    g.s(18, 11, ['.R.R.', 'RRRRR', 'RRRRR', '.RRR.', '..R..'], { R: '#FFF6E3' });
  });
}

// ---------------------------------------------------------------- the ground under each place
const PAD = { playa: 'arena', surf: 'arena', arroceria: 'arena', nieve: 'nieve', esqui: 'nieve', hielo: 'hielo', lago: 'agua', barco: 'agua', puerto: 'agua', piscina: 'agua', desierto: 'duna', montana: 'roca', mirador: 'roca', escalada: 'roca', parque: '', bosque: '', camping: '', picnic: '', campo: '', huerto: '', caballos: '', zoo: '', perros: '', estrellas: '', globo: '', golf: '', boda: '', bici: '', estadio: 'cesped', tenis: 'cesped' };
const TINT = { arena: [C.sand, C.sandd], nieve: [SNOW, '#CFD9EA'], hielo: ['#BDE6FA', '#8CCBE8'], agua: [C.water, '#3E6E96'], duna: [DUNE, dk(DUNE, 0.86)], roca: [ROCKY, dk(ROCKY, 0.82)], cesped: [C.pitch, '#FFFFFF'], losa: [SLAB, '#C9BFCC'] };
export function pad(venue) {
  const k = PAD[venue] ?? 'losa'; if (!k) return null;
  return cached('pad' + k, 62, 34, (g) => {
    const [a, b] = TINT[k], edge = k === 'losa' ? b : dk(b, 0.94);
    for (const [c, m] of [[edge, 0], [a, 1]]) for (let y = m; y < 34 - m; y++) { const t = Math.min(y, 33 - y), inset = (t < 7 ? [10, 6, 4, 3, 2, 1, 1][t] : 0) + (k === 'losa' ? 0 : Math.floor(hash(y >> 1, k.length) * 3)) + m; g.r(inset, y, 62 - inset * 2, 1, c); }
    if (k === 'losa') { for (let y = 8; y < 33; y += 8) g.r(3, y, 56, 1, b); for (let y = 1; y < 32; y += 8) for (let x = (y % 16 === 1 ? 10 : 18); x < 56; x += 16) g.r(x, y, 1, 7, b); } else if (k === 'agua') { for (const [x, y] of [[12, 8], [40, 6], [8, 20], [46, 22], [28, 28]]) g.r(x, y, 7, 1, '#D8F0FC'); } else for (let i = 0; i < 18; i++) g.r(6 + Math.floor(hash(i, 1) * 50), 4 + Math.floor(hash(i, 2) * 26), 2, 1, k === 'cesped' ? '#6BB05A' : b);
  }, { ink: false });
}
