// A memory as a postcard (PNG) to send outside the app. Drawn small, then enlarged whole: one pixel size.
import * as store from '../store.js';
import { fmtDate } from '../ui.js';
import { sceneCanvas } from '../scene/stage.js';
import { canvas, rect, INK } from '../pixel/core.js';
import { drawIcon, drawHeart } from '../pixel/icons.js';
import { loadFonts, pixelText, textWidth, wrap } from '../pixel/text.js';
import { shareFile } from '../share.js';

export const PAPER = '#FFF6E3', SOFT = '#6E5F78';
// A box with the game's outline: corners one pixel in, and a hard shadow.
export function frame(c, x, y, w, h, fill) {
  rect(c, x - 1, y, w + 2, h + 2, INK); rect(c, x, y - 1, w, h + 4, INK); rect(c, x, y, w, h, fill);
}
export function sendBig(cv, k, name) {
  const [big, b] = canvas(cv.width * k, cv.height * k); b.imageSmoothingEnabled = false; b.drawImage(cv, 0, 0, big.width, big.height);
  big.toBlob((f) => shareFile(f, name), 'image/png');
}
// Cuts a text that does not fit.
export function fit(s, font, max) { if (textWidth(s, font) <= max) return s; while (s && textWidth(s + '…', font) > max) s = s.slice(0, -1); return s.trimEnd() + '…'; }

export async function postcard(p) {
  await loadFonts();
  const place = store.get().places[p.placeId], [cv, c] = canvas(200, 200);
  rect(c, 0, 0, 200, 200, PAPER);
  // Air-mail border.
  const mail = ['#E5574B', PAPER, '#5B7FD0', PAPER];
  for (let i = 0; i < 25; i++) { const col = mail[i % 4]; rect(c, i * 8, 0, 8, 4, col); rect(c, i * 8, 196, 8, 4, col); rect(c, 0, i * 8, 4, 8, col); rect(c, 196, i * 8, 4, 8, col); }
  frame(c, 12, 10, 176, 128, INK); c.drawImage(sceneCanvas(store.sceneOf(p)), 12, 10);
  if (textWidth(p.title, 'cartel') <= 140) pixelText(c, p.title, 12, 163, 'cartel', INK);
  else { const l = wrap(p.title, 'fuerte', 140); if (l.length > 2) l[1] = fit(l.slice(1).join(' '), 'fuerte', 140); (l.length > 1 ? l.slice(0, 2) : l).forEach((t, i) => pixelText(c, fit(t, 'fuerte', 140), 12, (l.length > 1 ? 154 : 159) + i * 12, 'fuerte', INK)); }
  const when = fmtDate(p.date), where = place?.name && !p.title.includes(place.name) ? fit(place.name, 'mini', 142 - textWidth(` · ${when}`, 'mini')) + ' · ' : '';
  pixelText(c, where + when, 12, 178, 'mini', SOFT);
  pixelText(c, fit(store.couplePeople().map((q) => q.name).join(' y '), 'fuerte', 142), 12, 190, 'fuerte', INK);
  // Stamp.
  const x = 160, y = 147; rect(c, x, y, 28, 34, INK); rect(c, x + 1, y + 1, 26, 32, '#FFFFFF');
  for (let k = 3; k < 28; k += 4) { rect(c, x + k, y, 2, 1, PAPER); rect(c, x + k, y + 33, 2, 1, PAPER); } for (let k = 3; k < 33; k += 4) { rect(c, x, y + k, 1, 2, PAPER); rect(c, x + 27, y + k, 1, 2, PAPER); }
  rect(c, x + 4, y + 4, 20, 26, '#F8C6D4'); drawIcon(c, p.type, x + 8, y + 7); drawHeart(c, x + 9, y + 20);
  return cv;
}
export const sharePostcard = async (p) => sendBig(await postcard(p), 6, 'postal-andanzas.png');
