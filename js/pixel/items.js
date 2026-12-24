// Things a character can hold. (x, y) is the hand.
import { INK } from './core.js';

export const ITEMS = {
  copa: (g, x, y) => g.r(x - 1, y - 6, 4, 3, '#B8304A').r(x - 1, y - 6, 4, 1, '#F4EAF0').r(x, y - 3, 2, 1, '#F4EAF0').r(x, y - 2, 1, 2, '#D8CFE0'),
  blanco: (g, x, y) => g.r(x - 1, y - 6, 4, 3, '#F5E08A').r(x - 1, y - 6, 4, 1, '#FFFFFF').r(x, y - 3, 2, 1, '#F4EAF0').r(x, y - 2, 1, 2, '#D8CFE0'),
  cerveza: (g, x, y) => g.r(x - 1, y - 6, 4, 6, '#F2A93B').r(x - 1, y - 7, 4, 2, '#FFFFFF').r(x + 3, y - 4, 1, 3, '#E9E2D6').p(x, y - 3, '#F9CF7A'),
  coctel: (g, x, y) => g.r(x - 2, y - 6, 6, 1, '#FF8FB0').r(x - 1, y - 5, 4, 1, '#F0587A').r(x, y - 4, 2, 2, '#F0587A').r(x, y - 2, 1, 2, '#D8CFE0').p(x + 3, y - 8, '#6BB05A').p(x + 2, y - 7, '#6BB05A'),
  cafe: (g, x, y) => g.r(x - 1, y - 4, 4, 4, '#FFFFFF').r(x - 1, y - 4, 4, 1, '#6B4A3A').r(x + 3, y - 3, 1, 2, '#E9E2D6'),
  vaso: (g, x, y) => g.r(x - 1, y - 6, 4, 6, '#E05A4F').r(x - 1, y - 6, 4, 1, '#FFFFFF').r(x + 1, y - 9, 1, 3, '#FFFFFF'),
  helado: (g, x, y) => g.r(x, y - 3, 2, 3, '#E2A65E').r(x - 1, y - 6, 4, 3, '#F9A8C0').r(x, y - 8, 2, 2, '#FFF6E3').p(x + 1, y - 9, '#E05A4F'),
  palomitas: (g, x, y) => g.r(x - 2, y - 5, 6, 5, '#E05A4F').r(x - 1, y - 5, 1, 5, '#FFFFFF').r(x + 2, y - 5, 1, 5, '#FFFFFF').r(x - 2, y - 7, 6, 2, '#FFE9A8').p(x, y - 8, '#FFF6E3'),
  tenedor: (g, x, y) => g.r(x + 1, y - 5, 1, 5, '#D8D4E0').r(x, y - 7, 3, 2, '#D8D4E0').p(x + 1, y - 7, '#E86A5C'),
  palillos: (g, x, y) => g.r(x + 1, y - 7, 1, 7, '#8A5A3C').r(x + 3, y - 7, 1, 5, '#8A5A3C').r(x + 1, y - 9, 3, 2, '#FFFFFF').r(x + 1, y - 9, 3, 1, '#F28A6E'),
  pizza: (g, x, y) => g.r(x - 2, y - 5, 6, 2, '#E2A65E').r(x - 1, y - 3, 4, 2, '#F7CF4A').r(x, y - 1, 2, 1, '#F7CF4A').p(x, y - 3, '#E05A4F').p(x + 2, y - 2, '#E05A4F'),
  hamburguesa: (g, x, y) => g.r(x - 2, y - 6, 6, 2, '#D98B3F').r(x - 2, y - 4, 6, 1, '#6BB05A').r(x - 2, y - 3, 6, 1, '#7A3B1E').r(x - 2, y - 2, 6, 1, '#E2A65E'),
  micro: (g, x, y) => g.r(x, y - 3, 2, 4, INK).d(x + 1, y - 5, 2, '#B8B2C8'),
  camara: (g, x, y) => g.r(x - 3, y - 3, 7, 5, '#5A5470').r(x - 1, y - 4, 3, 1, '#5A5470').d(x + 0.5, y - 0.5, 1.5, '#AAD9F3'),
  libro: (g, x, y) => g.r(x - 3, y - 4, 7, 5, '#5B7FD0').r(x - 2, y - 3, 5, 3, '#FFFFFF').r(x, y - 4, 1, 5, '#3E5DA8'),
  flor: (g, x, y) => g.r(x, y - 5, 1, 6, '#3E8E57').d(x + 0.5, y - 7, 2, '#F0587A').p(x, y - 7, '#F7CF4A'),
  globo: (g, x, y) => g.r(x + 1, y - 9, 1, 9, '#FFFFFF').d(x + 1.5, y - 13, 4, '#F0587A').p(x, y - 15, '#FFFFFF'),
  farolillo: (g, x, y) => g.r(x, y - 1, 5, 1, '#8A5A3C').r(x + 3, y, 4, 5, '#F7CF4A').r(x + 3, y + 1, 4, 1, '#F59A3C'),
  mando: (g, x, y) => g.r(x - 3, y - 2, 7, 3, '#E8E4F0').p(x - 2, y - 1, INK).p(x + 2, y - 1, '#E05A4F'),
  raqueta: (g, x, y) => g.r(x, y - 3, 1, 4, '#8A5A3C').d(x + 0.5, y - 7, 3.4, '#E05A4F').d(x + 0.5, y - 7, 2.2, '#F4EAF0'),
  entrada: (g, x, y) => g.r(x - 2, y - 4, 7, 4, '#F7CF4A').r(x, y - 3, 1, 2, '#D9A62E'),
};
export function drawItem(g, id, x, y) { (ITEMS[id] || ITEMS.vaso)(g, x, y); }
