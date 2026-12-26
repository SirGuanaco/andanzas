// The light of the hour, the same for the land and for everything that stands on it.
import { canvas } from '../pixel/core.js';

export const LIGHT = { tarde: '#FFE2C4', noche: '#9498DA' };
const SKIN = { tarde: '#FFEEDC', noche: '#BDBFEC' };          // people keep a little more light, to be seen
const LAMPS = ['#FCE08A', '#FFE08A', '#FFF3C4'], PANES = ['#A9DCF2', '#8CC7E8', '#BDE6FA'];
const rgb = (c) => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const num = (c) => parseInt(c.slice(1), 16);
const lamps = new Set(LAMPS.map(num)), panes = new Set(PANES.map(num)), done = new WeakMap();

export function tone(c, moment) {
  const l = LIGHT[moment]; if (!l) return c;
  const a = rgb(c), b = rgb(l); return '#' + a.map((v, i) => Math.round((v * b[i]) / 255).toString(16).padStart(2, '0')).join('');
}
// kind: 'casa' (its windows light up at night), 'cosa' or 'gente'.
export function lit(cv, moment, kind = 'cosa') {
  const l = (kind === 'gente' ? SKIN : LIGHT)[moment]; if (!l || !cv) return cv;
  let m = done.get(cv); if (!m) done.set(cv, (m = {}));
  const key = moment + kind; if (m[key]) return m[key];
  const [out, ctx] = canvas(cv.width, cv.height), b = rgb(l); ctx.drawImage(cv, 0, 0);
  const im = ctx.getImageData(0, 0, cv.width, cv.height), d = im.data, night = moment === 'noche';
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue; const c = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
    if (night && kind !== 'gente' && lamps.has(c)) continue;
    if (night && kind === 'casa' && panes.has(c)) { d[i] = 252; d[i + 1] = 224; d[i + 2] = 138; continue; }
    d[i] = (d[i] * b[0]) / 255; d[i + 1] = (d[i + 1] * b[1]) / 255; d[i + 2] = (d[i + 2] * b[2]) / 255;
  }
  ctx.putImageData(im, 0, 0); return (m[key] = out);
}
