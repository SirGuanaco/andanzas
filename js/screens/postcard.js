// A memory as a postcard (PNG) to send outside the app.
import * as store from '../store.js';
import { fmtDate } from '../ui.js';
import { sceneCanvas } from '../scene/stage.js';
import { drawIcon, drawHeart } from '../pixel/icons.js';
import { shareFile } from '../share.js';

export async function sharePostcard(p) {
  try { await Promise.all([document.fonts.load('700 40px Cifras, "Pixelify Sans"', 'a0'), document.fonts.load('16px Silkscreen')]); } catch { /* falls back */ }
  const place = store.get().places[p.placeId], cv = document.createElement('canvas'), c = cv.getContext('2d'); cv.width = 1200; cv.height = 1200; c.imageSmoothingEnabled = false;
  const ink = '#2A1F2D';
  c.fillStyle = '#FFF6E3'; c.fillRect(0, 0, 1200, 1200);
  // Air-mail border.
  for (let i = 0, x = 0; x < 1200; i++, x += 48) { c.fillStyle = ['#E05A4F', '#FFF6E3', '#5B7FD0', '#FFF6E3'][i % 4]; for (const y of [0, 1176]) c.fillRect(x, y, 48, 24); for (const y of [0, 1176]) c.fillRect(y, x, 24, 48); }
  c.fillStyle = ink; c.fillRect(63, 63, 1074, 786); c.drawImage(sceneCanvas(store.sceneOf(p)), 72, 72, 1056, 768);
  // Title over one or two lines.
  c.fillStyle = ink; let size = 76; const words = p.title.split(' '); let lines;
  for (;;) { c.font = `700 ${size}px Cifras, "Pixelify Sans", sans-serif`; lines = ['']; for (const w of words) { const t = (lines[lines.length - 1] + ' ' + w).trim(); if (c.measureText(t).width > 860 && lines[lines.length - 1]) lines.push(w); else lines[lines.length - 1] = t; } if (lines.length <= 2 || size < 40) break; size -= 6; }
  lines.slice(0, 2).forEach((t, i) => c.fillText(t, 72, 930 + i * size * 1.02));
  c.font = '30px Silkscreen, monospace'; c.fillStyle = '#6E5F78'; c.fillText([place?.name, fmtDate(p.date)].filter(Boolean).join(' · ').slice(0, 46), 72, 1066);
  c.fillStyle = ink; c.font = '700 44px Cifras, "Pixelify Sans", sans-serif'; c.fillText(store.couplePeople().map((q) => q.name).join(' y '), 72, 1130);
  // Stamp.
  const s = document.createElement('canvas'), g = s.getContext('2d'); s.width = 28; s.height = 34; g.fillStyle = ink; g.fillRect(0, 0, 28, 34); g.fillStyle = '#FFFFFF'; g.fillRect(1, 1, 26, 32); g.fillStyle = ink; for (let k = 3; k < 34; k += 4) { g.clearRect(0, k, 1, 2); g.clearRect(27, k, 1, 2); } g.fillStyle = '#F7CF4A'; g.fillRect(3, 3, 22, 28); drawIcon(g, p.type, 8, 6); drawHeart(g, 10, 21);
  c.drawImage(s, 972, 884, 28 * 6, 34 * 6);
  cv.toBlob((b) => shareFile(b, 'postal-andanzas.png'), 'image/png');
}
