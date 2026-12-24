// Painting kit for everything drawn by code: fills are painted flat and the ink outline is added
// automatically around the silhouette, so every sprite, prop and user drawing shares one look.
import { INK, canvas, ellipse, fillPoly, shade, stamp } from './core.js';

export const lt = (c, k = 1.28) => shade(c, k);
export const dk = (c, k = 0.78) => shade(c, k);

export function mix(a, b, k = 0.5) {
  const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16);
  const ch = [16, 8, 0].map((s) => Math.round(((x >> s) & 255) * (1 - k) + ((y >> s) & 255) * k));
  return '#' + ch.map((v) => v.toString(16).padStart(2, '0')).join('');
}

// Small drawing API around a 2D context.
export function pen(ctx) {
  const g = {
    ctx,
    r(x, y, w, h, c) { if (w > 0 && h > 0 && c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); } return g; },
    p(x, y, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); return g; },
    e(x, y, w, h, c) { ellipse(ctx, x, y, x + w, y + h, c); return g; },
    d(cx, cy, r, c) { ellipse(ctx, cx - r, cy - r, cx + r, cy + r, c); return g; },
    f(pts, c) { fillPoly(ctx, pts, c); return g; },
    s(x, y, rows, pal) { stamp(ctx, x, y, rows, { K: INK, W: '#FFFFFF', ...pal }); return g; },
    // Rounded box: corners cut by one pixel.
    b(x, y, w, h, c) { g.r(x + 1, y, w - 2, h, c); g.r(x, y + 1, w, h - 2, c); return g; },
    // Outlined box (for inner parts that need their own line).
    k(x, y, w, h, c) { g.r(x, y, w, h, INK); g.r(x + 1, y + 1, w - 2, h - 2, c); return g; },
    clear(x, y, w = 1, h = 1) { ctx.clearRect(x, y, w, h); return g; },
  };
  return g;
}

export function outline(cv, col = INK) {
  const w = cv.width, h = cv.height, ctx = cv.getContext('2d');
  const im = ctx.getImageData(0, 0, w, h), a = im.data, src = new Uint8Array(w * h);
  for (let i = 0; i < src.length; i++) src[i] = a[i * 4 + 3] > 127 ? 1 : 0;
  const n = parseInt(col.slice(1), 16);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (src[i]) continue;
    if ((x > 0 && src[i - 1]) || (x < w - 1 && src[i + 1]) || (y > 0 && src[i - w]) || (y < h - 1 && src[i + w])) {
      a[i * 4] = n >> 16; a[i * 4 + 1] = (n >> 8) & 255; a[i * 4 + 2] = n & 255; a[i * 4 + 3] = 255;
    }
  }
  ctx.putImageData(im, 0, 0);
  return cv;
}

// Cached offscreen drawings.
const cache = new Map();
export function cached(key, w, h, draw, { ink = true } = {}) {
  let c = cache.get(key);
  if (c) return c;
  const [cv, ctx] = canvas(w, h);
  draw(pen(ctx), ctx);
  if (ink) outline(cv);
  if (cache.size > 1500) cache.clear();
  cache.set(key, cv);
  return cv;
}

export function flipped(key, cv) {
  return cached(key + '|x', cv.width, cv.height, (g, ctx) => { ctx.translate(cv.width, 0); ctx.scale(-1, 1); ctx.drawImage(cv, 0, 0); ctx.setTransform(1, 0, 0, 1, 0, 0); }, { ink: false });
}

export function upscale(cv, k) {
  const [c, ctx] = canvas(cv.width * k, cv.height * k);
  ctx.drawImage(cv, 0, 0, c.width, c.height);
  return c;
}
