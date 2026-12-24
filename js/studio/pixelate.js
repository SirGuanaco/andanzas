// From a photo to pixel art, all inside the phone: crop, shrink averaging, find the best small
// palette (median cut + a few k-means steps), optional dithering and background removal. No AI, no
// server: the original picture is never sent anywhere or stored.
import { canvas, toURL } from '../pixel/core.js';
import { drawPixels, PX_CHARS } from '../scene/props.js';

export const pixURL = (o, scale = 1) => toURL(`px${o.id || ''}${o.rev || ''}${o.w}x${o.h}${o.id ? '' : o.px + o.pal}`, o.w, o.h, (ctx) => drawPixels(ctx, 0, 0, o.w, o.h, o.pal, o.px), scale);
const hex = (r, g, b) => '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const rgb = (c) => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const d2 = (a, b) => { const r = a[0] - b[0], g = a[1] - b[1], l = a[2] - b[2]; return 2 * r * r + 4 * g * g + 3 * l * l; };

export async function loadImage(file) {
  if (!file || !/^image\//.test(file.type)) throw new Error('No es una imagen');
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => null);
  if (bmp) return shrink(bmp, bmp.width, bmp.height);
  const url = URL.createObjectURL(file);
  try { const im = new Image(); im.src = url; await im.decode(); return shrink(im, im.naturalWidth, im.naturalHeight); } finally { URL.revokeObjectURL(url); }
}
function shrink(im, w, h) {   // working copy, at most 1200 px a side
  const k = Math.min(1, 1200 / Math.max(w, h)), [cv, ctx] = canvas(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)));
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(im, 0, 0, cv.width, cv.height);
  im.close && im.close();
  return cv;
}

// Average colour of each big pixel. r = {x, y, w, h} inside the source canvas.
function average(src, r, W, H) {
  const [cv, ctx] = canvas(W * 4, H * 4);
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, r.x, r.y, r.w, r.h, 0, 0, W * 4, H * 4);
  const a = ctx.getImageData(0, 0, cv.width, cv.height).data, out = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let R = 0, G = 0, B = 0, A = 0;
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const k = ((y * 4 + j) * W * 4 + x * 4 + i) * 4, al = a[k + 3]; R += a[k] * al; G += a[k + 1] * al; B += a[k + 2] * al; A += al; }
    out.push(A > 2040 ? [R / A, G / A, B / A] : null);
  }
  return out;
}
function vivid(p, sat = 1.18, con = 1.1) {
  const l = 0.3 * p[0] + 0.59 * p[1] + 0.11 * p[2];
  return p.map((v) => Math.max(0, Math.min(255, (l + (v - l) * sat - 128) * con + 128)));
}

export function bestPalette(pts, n) {
  if (!pts.length) return [];
  let boxes = [pts.slice()];
  while (boxes.length < n) {
    let bi = -1, bs = 0, ch = 0;
    boxes.forEach((b, i) => { if (b.length < 2) return; for (let c = 0; c < 3; c++) { let lo = 255, hi = 0; for (const p of b) { if (p[c] < lo) lo = p[c]; if (p[c] > hi) hi = p[c]; } const s = (hi - lo) * Math.sqrt(b.length) * [1, 1.4, 1.1][c]; if (s > bs) { bs = s; bi = i; ch = c; } } });
    if (bi < 0) break;
    const b = boxes[bi].sort((p, q) => p[ch] - q[ch]), m = b.length >> 1;
    boxes.splice(bi, 1, b.slice(0, m), b.slice(m));
  }
  let pal = boxes.map((b) => [0, 1, 2].map((c) => b.reduce((s, p) => s + p[c], 0) / b.length));
  for (let it = 0; it < 4; it++) {
    const acc = pal.map(() => [0, 0, 0, 0]);
    for (const p of pts) { const i = nearest(pal, p); acc[i][0] += p[0]; acc[i][1] += p[1]; acc[i][2] += p[2]; acc[i][3]++; }
    pal = pal.map((c, i) => (acc[i][3] ? [acc[i][0] / acc[i][3], acc[i][1] / acc[i][3], acc[i][2] / acc[i][3]] : c));
  }
  return pal;
}
function nearest(pal, p) { let b = 0, bd = Infinity; for (let i = 0; i < pal.length; i++) { const d = d2(pal[i], p); if (d < bd) { bd = d; b = i; } } return b; }

// Empties what looks like the corners and edges, growing inwards.
function cutBackground(cells, W, H, tol) {
  const seeds = [], out = cells.slice(), seen = new Uint8Array(W * H);
  for (let x = 0; x < W; x++) seeds.push(x, (H - 1) * W + x);
  for (let y = 0; y < H; y++) seeds.push(y * W, y * W + W - 1);
  const edge = bestPalette(seeds.map((i) => cells[i]).filter(Boolean), 4), limit = (tol * tol) * 9;
  const isBg = (p) => p && edge.some((e) => d2(e, p) < limit);
  const st = seeds.filter((i) => !cells[i] || isBg(cells[i]));
  while (st.length) {
    const i = st.pop(); if (seen[i]) continue; seen[i] = 1; out[i] = null;
    const x = i % W, y = (i / W) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = Y * W + X; if (!seen[j] && (!cells[j] || isBg(cells[j]))) st.push(j); }
  }
  return out;
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export function pixelate(src, r, { w, h, colors = 32, dither = 0, cut = 0 }) {
  let cells = average(src, r, w, h).map((p) => p && vivid(p));
  if (cut) cells = cutBackground(cells, w, h, cut);
  const pal = bestPalette(cells.filter(Boolean), Math.min(64, colors));
  let px = '';
  for (let i = 0; i < cells.length; i++) {
    const p = cells[i];
    if (!p) { px += '.'; continue; }
    const b = dither ? (BAYER[((i / w) | 0) % 4 * 4 + (i % w) % 4] / 16 - 0.47) * dither : 0;
    px += PX_CHARS[nearest(pal, [p[0] + b, p[1] + b, p[2] + b])];
  }
  return { w, h, pal: pal.map((c) => hex(...c)), px };
}
// Trims empty rows and columns.
export function trim(o) {
  let x0 = o.w, x1 = -1, y0 = o.h, y1 = -1;
  for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) if (o.px[y * o.w + x] !== '.') { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (x1 < 0) return null;
  const w = x1 - x0 + 1, h = y1 - y0 + 1; let px = '';
  for (let y = y0; y <= y1; y++) px += o.px.slice(y * o.w + x0, y * o.w + x1 + 1);
  return { ...o, w, h, px };
}
// Any drawing of the engine → editable pixels.
export function fromCanvas(cv) {
  const { width: w, height: h } = cv, a = cv.getContext('2d').getImageData(0, 0, w, h).data, pal = [], idx = new Map(); let px = '';
  for (let i = 0; i < w * h; i++) {
    if (a[i * 4 + 3] < 128) { px += '.'; continue; }
    const c = hex(a[i * 4], a[i * 4 + 1], a[i * 4 + 2]);
    if (!idx.has(c)) { if (pal.length < 64) { idx.set(c, pal.length); pal.push(c); } else idx.set(c, nearest(pal.map(rgb), rgb(c))); }
    px += PX_CHARS[idx.get(c)];
  }
  return { w, h, pal, px };
}

// The colours of a real place: what is up becomes the wall, what is down the floor, and the liveliest
// colours the furniture.
export function placeColors(src) {
  const full = { x: 0, y: 0, w: src.width, h: src.height }, W = 24, H = 24, cells = average(src, full, W, H).map((p) => p && vivid(p, 1.15, 1.02));
  const top = cells.slice(0, W * 11).filter(Boolean), bottom = cells.slice(W * 15).filter(Boolean), all = cells.filter(Boolean);
  const main = (pts) => { const pal = bestPalette(pts, 5), n = pal.map(() => 0); pts.forEach((p) => n[nearest(pal, p)]++); return pal.map((c, i) => [c, n[i]]).sort((a, b) => b[1] - a[1]).map((x) => x[0]); };
  const clampL = (c, lo, hi) => { const l = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]; const t = Math.max(lo, Math.min(hi, l)); return c.map((v) => v + (t - l)); };
  const [w1, w2 = w1] = main(top), [f1, f2 = f1] = main(bottom);
  const sat = (c) => Math.max(...c) - Math.min(...c);
  const accents = bestPalette(all, 10).sort((a, b) => sat(b) - sat(a)).slice(0, 4).map((c) => hex(...clampL(c, 70, 200)));
  return { wall: [hex(...clampL(w1, 90, 235)), hex(...clampL(w2, 80, 225))], floor: [hex(...clampL(f1, 70, 215)), hex(...clampL(f2, 60, 200))], accents };
}
