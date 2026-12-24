// Skies by time of day and weather, in flat bands with a dithered seam.
import { rng } from '../pixel/core.js';

export const SKIES = {
  mañana: ['#6FBCEB', '#86C8F0', '#A0D6F4', '#BCE3F7', '#DAF0FA'],
  tarde: ['#4A4580', '#7A5596', '#B8649C', '#EA7F86', '#F8AE66', '#FBD686'],
  noche: ['#12102C', '#1A1838', '#242148', '#302D5C', '#40406F'],
  gris: ['#7F8CA6', '#909CB4', '#A2ADC2', '#B6BFD0', '#CAD1DD'],
};
export function skyBands(o) {
  const m = o.moment || 'tarde';
  if ((o.weather === 'lluvia' || o.weather === 'nieve') && m !== 'noche') return SKIES.gris;
  return SKIES[m] || SKIES.tarde;
}

export function paintSky(g, o, x, y, w, h) {
  const b = skyBands(o), n = b.length, m = o.moment || 'tarde', wet = o.weather === 'lluvia' || o.weather === 'nieve';
  for (let i = 0; i < n; i++) {
    const y0 = Math.round((h * i) / n), y1 = Math.round((h * (i + 1)) / n);
    g.r(x, y + y0, w, y1 - y0, b[i]);
    if (i + 1 < n) for (let k = 0; k < w; k += 2) { g.p(x + k, y + y1 - 1, b[i + 1]); if (y1 - y0 > 5) g.p(x + k + (k % 4 ? 0 : 1), y + y1 - 3, b[i + 1]); }
  }
  const r = rng(w * 31 + h);
  if (m === 'noche' && !wet) for (let k = 0; k < (w * h) / 130; k++) { const X = x + Math.floor(r() * w), Y = y + Math.floor(r() * h * 0.8); g.p(X, Y, r() < 0.25 ? '#FFFFFF' : '#A9A4D0'); }
  const small = h < 40;
  if (!wet) {
    if (m === 'mañana') g.d(x + w * 0.8, y + h * 0.26, small ? 3 : 8, '#FFF0B8').d(x + w * 0.8, y + h * 0.26, small ? 2 : 6, '#FFF9DC');
    if (m === 'tarde') g.d(x + w * 0.76, y + h * 0.82, small ? 4 : 11, '#FFE6A0').d(x + w * 0.76, y + h * 0.82, small ? 3 : 8, '#FFF3CC');
    if (m === 'noche') { g.d(x + w * 0.8, y + h * 0.28, small ? 3 : 7, '#FFF6E3').d(x + w * 0.8 + (small ? 1.6 : 3.4), y + h * 0.28 - 1.5, small ? 2.6 : 6, b[1]); }
  }
  if (small && o.weather === 'lluvia') for (let k = 0; k < (w * h) / 40; k++) { const X = x + Math.floor(r() * w), Y = y + Math.floor(r() * (h - 3)); g.r(X, Y, 1, 3, '#DDE8F4'); }
  if (small && o.weather === 'nieve') for (let k = 0; k < (w * h) / 30; k++) g.p(x + Math.floor(r() * w), y + Math.floor(r() * h), '#FFFFFF');
}

export function cloud(g, x, y, s, c, d) {
  g.r(x, y + 3 * s, 16 * s, 3 * s, d).r(x + 1, y + 2 * s, 15 * s, 3 * s, c).d(x + 5 * s, y + 2 * s, 3 * s, c).d(x + 10 * s, y + 1.4 * s, 3.4 * s, c);
}
