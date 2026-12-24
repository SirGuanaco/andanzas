// Text inside a drawing, letter by letter in whole pixels (no soft edges). Sizes at 1 drawn pixel:
// Etiqueta 8, Andanza 11, Cartel 22.
import { canvas } from './core.js';

// The browser blurs tiny letters, so they are written K times bigger and read back one point per pixel.
const K = 6, FONTS = { mini: `${8 * K}px Etiqueta, monospace`, texto: `${11 * K}px Andanza, monospace`, fuerte: `700 ${11 * K}px Andanza, monospace`, cartel: `${22 * K}px Cartel, monospace` };
let ready = false;
export const loadFonts = async () => { try { await Promise.all(Object.values(FONTS).map((f) => document.fonts.load(f, 'aA0ñ'))); } catch { /* falls back */ } ready = true; };
loadFonts();
let probe = null;
export function textWidth(s, font) { probe = probe || canvas(1, 1)[1]; probe.font = FONTS[font]; return Math.round(probe.measureText(s).width / K); }

const made = new Map();
function letters(s, font, color) {
  const key = font + color + s; if (made.has(key)) return made.get(key);
  const w = textWidth(s, font) + 4, [big, b] = canvas(w * K, 34 * K); b.font = FONTS[font]; b.fillStyle = '#000000'; b.fillText(s, K, 24 * K);
  const [cv, c] = canvas(w, 34), im = c.createImageData(w, 34), a = im.data, from = b.getImageData(0, 0, w * K, 34 * K).data, n = parseInt(color.slice(1), 16);
  for (let y = 0; y < 34; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, on = from[((y * K + K / 2) * w * K + x * K + K / 2) * 4 + 3] > 127; a[i] = n >> 16; a[i + 1] = (n >> 8) & 255; a[i + 2] = n & 255; a[i + 3] = on ? 255 : 0; }
  c.putImageData(im, 0, 0);
  if (ready) { if (made.size > 400) made.clear(); made.set(key, cv); }
  return cv;
}
// y is the baseline. align: 'left' | 'center' | 'right'
export function pixelText(ctx, s, x, y, font, color, align = 'left') {
  s = String(s); const cv = letters(s, font, color), w = cv.width - 4;
  ctx.drawImage(cv, Math.round(align === 'center' ? x - w / 2 : align === 'right' ? x - w : x) - 1, Math.round(y) - 24);
}
// Breaks a text in lines that fit.
export function wrap(s, font, max) { const out = ['']; for (const w of s.split(' ')) { const t = (out[out.length - 1] + ' ' + w).trim(); if (textWidth(t, font) > max && out[out.length - 1]) out.push(w); else out[out.length - 1] = t; } return out; }
