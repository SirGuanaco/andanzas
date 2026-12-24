// The little building or thing that marks each of your places on the map.
import { INK } from '../pixel/core.js';
import { cached, lt, dk } from '../pixel/paint.js';
import { drawIcon } from '../pixel/icons.js';
import { propCanvas, propDef } from '../scene/props.js';

const THING = { parque: 'arbol', playa: 'sombrilla', montana: 'pino', bosque: 'pino', lago: 'barca', camping: 'tienda', nieve: 'munecoNieve', mirador: 'farola', campo: 'girasol', plaza: 'fuente', ciudad: 'senal', puerto: 'velero', boda: 'arco', picnic: 'picnic', estadio: 'porteria', piscina: 'sombrilla', bici: 'bici', mercado: 'puesto', terraza: 'sombrilla', festival: 'altavoz', carretera: 'coche', desierto: 'palmera', feria: 'carrusel', tenis: 'valla' };
const COL = { cena: '#E05A4F', cafe: '#A8744F', copas: '#8E6CC8', cine: '#5B7FD0', cultura: '#C9A04E', naturaleza: '#4FA37A', viaje: '#4FB8E8', musica: '#F27BA0', casa: '#5B7FD0', deporte: '#6BB05A', fiesta: '#F2B63C', compras: '#3FA39A' };

export function landmark(venue, type) {
  const id = THING[venue];
  if (id && propDef(id)) return propCanvas(id, null, { moment: 'mañana' });
  const c = COL[type] || '#E05A4F';
  return cached('lm' + type, 40, 40, (g, ctx) => {
    g.r(3, 14, 34, 25, '#F6E8CF').r(3, 14, 34, 2, '#DCC6A2').f([[2, 14], [7, 6], [33, 6], [38, 14]], c).r(7, 6, 26, 1, lt(c)).r(3, 12, 34, 2, dk(c));
    for (let x = 4; x < 36; x += 4) g.r(x, 21, 4, 4, ((x / 4) | 0) % 2 ? '#FFF6E3' : c).r(x, 25, 4, 1, dk(c, 0.7));
    g.k(6, 27, 10, 8, '#A9DCF2').r(8, 28, 2, 2, '#FFFFFF').k(23, 26, 9, 13, '#8A5A3C').p(30, 33, '#F7CF4A').r(3, 37, 34, 2, '#C9B08A');
    g.k(12, 1, 16, 16, '#FFF6E3'); drawIcon(ctx, type || 'cena', 14, 3); void INK;
  });
}
export function homeMark(lit) {
  return cached('lmcasa' + lit, 44, 42, (g) => {
    g.r(6, 18, 32, 22, '#FBEFD8').r(6, 18, 32, 2, '#DCC6A2').f([[1, 20], [22, 3], [43, 20]], '#E05A4F').f([[5, 18], [22, 5], [24, 5], [9, 18]], '#F0897E').r(30, 5, 5, 8, '#C98670').r(29, 4, 7, 2, '#7A4A30');
    g.k(10, 24, 9, 8, lit ? '#FCE08A' : '#A9DCF2').r(14, 25, 1, 6, INK).k(25, 24, 9, 16, '#5B7FD0').p(32, 32, '#F7CF4A').r(9, 33, 11, 3, '#6BB05A').p(11, 33, '#F27BA0').p(14, 33, '#F7CF4A').p(17, 33, '#F27BA0');
    g.s(18, 11, ['.R.R.', 'RRRRR', 'RRRRR', '.RRR.', '..R..'], { R: '#FFF6E3' });
  });
}
