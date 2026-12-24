// Tiny pixel-art helpers shared by sprites, icons, scenes and the map.
export const INK = '#2A1F2D';

export function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

export function rect(ctx, x, y, w, h, col) {
  if (w <= 0 || h <= 0) return;
  ctx.fillStyle = col; ctx.fillRect(x, y, w, h);
}

export function px(ctx, x, y, col) { ctx.fillStyle = col; ctx.fillRect(x, y, 1, 1); }

// Draws rows of characters; '.' is transparent, other chars map through pal.
export function stamp(ctx, x, y, rows, pal) {
  for (let j = 0; j < rows.length; j++) {
    const row = rows[j];
    for (let i = 0; i < row.length; i++) {
      const c = pal[row[i]];
      if (!c) continue;
      ctx.fillStyle = c; ctx.fillRect(x + i, y + j, 1, 1);
    }
  }
}

// Filled pixel ellipse (no anti-aliasing).
export function ellipse(ctx, x0, y0, x1, y1, col) {
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = (x1 - x0) / 2, ry = (y1 - y0) / 2;
  ctx.fillStyle = col;
  for (let y = Math.floor(y0); y <= y1; y++) {
    const dy = (y + 0.5 - cy) / ry;
    if (Math.abs(dy) > 1) continue;
    const dx = rx * Math.sqrt(1 - dy * dy);
    const xa = Math.round(cx - dx), xb = Math.round(cx + dx);
    ctx.fillRect(xa, y, xb - xa, 1);
  }
}

// Scanline polygon fill, crisp pixels. pts: [[x,y],...]
export function fillPoly(ctx, pts, col) {
  ctx.fillStyle = col;
  const ys = pts.map((p) => p[1]);
  const y0 = Math.floor(Math.min(...ys)), y1 = Math.ceil(Math.max(...ys));
  for (let y = y0; y < y1; y++) {
    const sy = y + 0.5, xs = [];
    for (let i = 0; i < pts.length; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length];
      if ((ay <= sy && by > sy) || (by <= sy && ay > sy)) xs.push(ax + ((sy - ay) / (by - ay)) * (bx - ax));
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const xa = Math.round(xs[k]), xb = Math.round(xs[k + 1]);
      if (xb > xa) ctx.fillRect(xa, y, xb - xa, 1);
    }
  }
}

export function disc(ctx, cx, cy, r, col) { ellipse(ctx, cx - r, cy - r, cx + r, cy + r, col); }

export function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const out = f >= 1 ? v + (255 - v) * (f - 1) : v * f;
    return Math.max(0, Math.min(255, Math.round(out)));
  });
  return '#' + ch.map((v) => v.toString(16).padStart(2, '0')).join('');
}

// Deterministic hash → [0,1)
export function hash(a, b = 0, c = 0) {
  let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return ((h >>> 0) % 100000) / 100000;
}

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const urlCache = new Map();
export const hasURL = (key, scale = 1) => urlCache.has(key + '@' + scale);
export function toURL(key, w, h, draw, scale = 1) {
  const k = key + '@' + scale;
  if (urlCache.has(k)) return urlCache.get(k);
  const [c, ctx] = canvas(w, h);
  draw(ctx);
  let out = c;
  if (scale !== 1) {
    const [c2, ctx2] = canvas(w * scale, h * scale);
    ctx2.drawImage(c, 0, 0, w * scale, h * scale);
    out = c2;
  }
  const url = out.toDataURL('image/png');
  urlCache.set(k, url);
  return url;
}
