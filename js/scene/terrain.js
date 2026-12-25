// The ground kit: land seen from above and a little from the front, as in the old handheld RPGs. The
// city map and the scenes share its way of drawing: flat fills, three tones, light from the top left
// and an ink line round everything that stands up. There is no sky: beyond the ground there are trees,
// rocks, water or houses.
import { INK, rng, hash } from '../pixel/core.js';
import { cached, pen, lt, dk, mix } from '../pixel/paint.js';

export const C = {
  grass: '#8CCB6E', meadow: '#98D277', forest: '#74B862', leaf: '#4E9A55', pine: '#3A8054', path: '#EFDDB2', pathd: '#CDB581',
  water: '#5FB2E6', deep: '#4A9AD6', foam: '#D8F0FC', bank: '#C9AE78', sand: '#F3E1A6', sandd: '#DFC582',
  rock: '#C9A077', stone: '#E4D8C6', stoned: '#C6B69F', snow: '#EEF4FB', snowd: '#C6D6E8', wood: '#C98C5A', woodd: '#9A6A42', gold: '#F7CF4A',
};
export const put = (g, cv, x, y) => { g.ctx.drawImage(cv, Math.round(x), Math.round(y)); return g; };
export function within(g, x, y, w, h, fn) { const c = g.ctx; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); fn(); c.restore(); }
export const shadow = (g, x, y, w, h = 3) => { g.ctx.fillStyle = 'rgba(42,31,45,.2)'; g.ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), h); };
// Rounded block, row by row.
export function round(g, x, y, w, h, r, c) { for (let j = 0; j < h; j++) { const k = Math.min(j, h - 1 - j), i = k < r ? Math.round(r - Math.sqrt(r * r - (r - k - 0.5) ** 2)) : 0; g.r(x + i, y + j, w - i * 2, 1, c); } }

// ---------------------------------------------------------------- ground
export function grass(g, x, y, w, h, c = C.grass) {
  const d = dk(c, 0.86), l = lt(c, 1.25); g.r(x, y, w, h, c);
  within(g, x, y, w, h, () => {
    for (let ty = Math.floor(y / 16); ty * 16 < y + h; ty++) for (let tx = Math.floor(x / 16); tx * 16 < x + w; tx++) {
      for (let k = 0; k < 2; k++) { const a = tx * 16 + Math.floor(hash(tx, ty, k) * 13), b = ty * 16 + Math.floor(hash(ty, tx, k + 7) * 14); g.p(a, b, d).p(a + 2, b, d).p(a + 1, b + 1, d); }
      if (hash(tx, ty, 9) < 0.5) g.p(tx * 16 + Math.floor(hash(tx, ty, 3) * 16), ty * 16 + Math.floor(hash(tx, ty, 4) * 16), l);
    }
  });
}
export function sand(g, x, y, w, h, c = C.sand, d = C.sandd) {
  g.r(x, y, w, h, c); const l = lt(c, 1.4), r = rng(w * 3 + h);
  for (let k = 0; k < (w * h) / 150; k++) { const a = x + Math.floor(r() * (w - 3)), b = y + Math.floor(r() * (h - 1)); if (k % 3) g.p(a, b, d); else g.r(a, b, 2, 1, l); }
}
export function ripples(g, x, y, w, h, d) { for (let b = y + 5, j = 0; b < y + h - 3; b += 11, j++) for (let a = x + (j % 2 ? 6 : 20); a < x + w - 16; a += 38) g.r(a, b + 1, 4, 1, d).r(a + 4, b, 7, 1, d).r(a + 11, b + 1, 4, 1, d); }
// Paths: blocks [x, y, w, h] that join, with a darker edge.
export function path(g, blocks, c = C.path, d = C.pathd, r = 4) {
  for (const [x, y, w, h] of blocks) round(g, x - 1, y - 1, w + 2, h + 2, r + 1, d);
  for (const [x, y, w, h] of blocks) round(g, x, y, w, h, r, c);
  const q = rng(blocks.length * 31 + 7), l = lt(c, 1.5);
  for (const [x, y, w, h] of blocks) for (let k = 0; k < (w * h) / 130; k++) { const a = x + 3 + Math.floor(q() * (w - 8)), b = y + 3 + Math.floor(q() * (h - 6)); if (k % 3) g.r(a, b, 2, 1, d); else g.p(a, b, l); }
}
export function flowers(g, list) { for (const [x, y, c] of list) g.p(x + 1, y, c).p(x, y + 1, c).p(x + 2, y + 1, c).p(x + 1, y + 2, c).p(x + 1, y + 1, c === C.gold ? '#FFF6E3' : C.gold).p(x + 1, y + 3, '#4E9A55').p(x + 2, y + 4, '#4E9A55'); }
// Long grass, the kind where things hide.
export function tall(g, x, y, cols, rows, c = '#5FA85A') {
  const d = dk(c, 0.74), l = lt(c, 1.25);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = x + i * 8 + (j % 2) * 2, b = y + j * 7; g.r(a + 1, b + 3, 6, 4, c).r(a, b + 1, 1, 5, c).r(a + 1, b + 2, 1, 3, l).r(a + 3, b, 1, 6, l).r(a + 4, b + 1, 1, 5, c).r(a + 6, b + 1, 1, 4, c).r(a + 7, b + 2, 1, 4, d).r(a + 1, b + 6, 6, 1, d); }
}
export function tiles(g, x, y, w, h, tw, th, a, b, line) {
  within(g, x, y, w, h, () => { for (let j = 0; j * th < h; j++) for (let i = -1; i * tw < w; i++) { const X = x + i * tw + (j % 2 && !b ? tw / 2 : 0), Y = y + j * th, c = b && (i + j) % 2 ? b : a; g.r(X, Y, tw, th, c).r(X, Y, tw, 1, line).r(X, Y, 1, th, line); if (hash(i, j, 5) < 0.3) g.r(X + 3, Y + 3, 4, 1, lt(c, 1.35)); } });
}
export function planks(g, x, y, w, h, c = C.wood, d = C.woodd, ph = 8) {
  const l = lt(c, 1.16); g.r(x, y, w, h, c);
  within(g, x, y, w, h, () => { for (let b = y, k = 0; b < y + h; b += ph, k++) { g.r(x, b, w, 1, l).r(x, b + ph - 1, w, 1, d); for (let a = x + ((k * 37) % 46); a < x + w; a += 46) g.r(a, b, 1, ph, d).p(a - 2, b + 2, d).p(a + 2, b + 2, d); g.r(x + ((k * 53) % w), b + 3, 10, 1, dk(c, 0.92)); } });
}

// ---------------------------------------------------------------- water
export function waves(g, x, y, w, h, c) { for (let b = y + 3, j = 0; b < y + h - 2; b += 8, j++) for (let a = x + (j % 2 ? 4 : 15); a < x + w - 8; a += 23) if (hash(a, b, 2) < 0.7) g.r(a, b, 2, 1, c).r(a + 2, b + 1, 3, 1, c).r(a + 5, b, 2, 1, c); }
export function sea(g, x, y, w, h, deepTo = 0.5) {
  g.r(x, y, w, h, C.water); const n = Math.round(h * deepTo); g.r(x, y, w, n, C.deep); for (let a = 0; a < w; a += 4) g.r(x + a, y + n, 2, 1, C.deep);
  waves(g, x, y, w, n, lt(C.deep, 1.3)); waves(g, x, y + n, w, h - n, lt(C.water, 1.45));
}
export function pond(g, x, y, w, h, r = 8) {
  round(g, x - 4, y - 4, w + 8, h + 8, r + 3, dk(C.bank, 0.8)); round(g, x - 3, y - 3, w + 6, h + 6, r + 2, C.bank); round(g, x - 1, y - 1, w + 2, h + 1, r, '#3E6E96'); round(g, x, y, w, h, r, C.foam); round(g, x + 1, y + 2, w - 2, h - 3, r, C.water);
  within(g, x + 3, y + 3, w - 6, h - 6, () => waves(g, x + 2, y + 2, w - 4, h - 4, lt(C.water, 1.45)));
}
export const lily = (g, x, y, f) => { g.e(x, y, 8, 4, '#3E8E57').e(x, y, 7, 3, '#62B46C').p(x + 5, y + 1, '#3E8E57'); if (f) g.r(x + 2, y - 1, 3, 2, '#F9A8C0').p(x + 3, y - 1, '#FFFFFF'); };

// ---------------------------------------------------------------- things that stand up (outlined)
export const tree = (c = C.leaf) => cached('tt' + c, 34, 42, (g) => {
  const d = dk(c, 0.78), l = lt(c, 1.2), ll = lt(c, 1.5), B = [[9, 22, 7.2], [25, 22, 7.2], [17, 25, 7.6], [17, 11, 9.2], [10, 15, 7.4], [24, 15, 7.4]];
  g.r(14, 30, 6, 11, '#9A6A46').r(18, 30, 2, 11, '#6E4630').r(14, 31, 6, 2, '#6E4630').r(12, 39, 2, 2, '#6E4630').r(20, 39, 2, 2, '#6E4630');
  for (const [x, y, r] of B) g.d(x, y, r, d); for (const [x, y, r] of B) g.d(x - 1, y - 2, r - 1.4, c);
  g.d(13, 8, 4.6, l).d(6.5, 14, 2.8, l).d(22, 13, 2.6, l).d(12, 21, 2.4, l);
  for (const [x, y] of [[4, 20], [12, 15], [19, 18], [26, 12], [9, 26], [17, 24], [24, 26], [18, 7]]) g.p(x, y, d).r(x + 1, y + 1, 2, 1, d).p(x + 3, y, d);
  g.r(10, 4, 4, 1, ll).r(9, 5, 1, 2, ll);
});
export const pine = (c = C.pine, snow = 0) => cached(`tp${c}${snow}`, 28, 45, (g) => {
  const d = dk(c, 0.74), l = lt(c, 1.22); g.r(12, 36, 4, 8, '#8A5A3C').r(14, 36, 2, 8, '#6E4630');
  for (const [y, w, h] of [[23, 12.5, 14], [12, 10.5, 14], [1, 7.5, 14]]) {
    for (let j = 0; j < h; j++) { const k = Math.max(1, Math.round((w * (j + 1)) / h)); g.r(14 - k, y + j, k * 2, 1, j > h - 4 ? d : c); if (j > 1 && j < h - 3) g.r(14 - k + 1, y + j, Math.ceil(k * 0.45), 1, l); if (snow && j < h * 0.55) g.r(14 - k, y + j, k * 2, 1, j > h * 0.4 ? C.snowd : '#F8FBFF'); }
    for (let x = Math.ceil(-w); x < w - 1; x += 4) g.r(14 + x, y + h, 2, 1, d);
  }
});
export const bush = (c = C.leaf) => cached('tb' + c, 20, 16, (g) => { const d = dk(c, 0.78), l = lt(c, 1.25); g.d(6, 9, 5, d).d(14, 9, 5, d).r(4, 10, 12, 4, d).d(6, 8, 4.2, c).d(13, 8, 4.4, c).d(9.5, 6, 4.6, c).d(8, 4, 2, l).p(13, 6, l).r(5, 11, 3, 1, d).r(12, 10, 3, 1, d); });
export const hedge = (w, c = '#4E9A55', h = 15) => cached(`th${w}|${c}|${h}`, w, h, (g) => { const d = dk(c, 0.76), l = lt(c, 1.22); g.b(1, 1, w - 2, h - 2, d).b(1, 1, w - 2, h - 6, c); for (let x = 3; x < w - 4; x += 6) g.r(x, 2, 3, 1, l).p(x + 3, 6, d).r(x + 1, 7, 2, 1, d).p(x, 6, d); });
export const fence = (w, c = '#D9A66E') => cached(`tf${w}|${c}`, w, 16, (g) => { const d = dk(c, 0.76), l = lt(c, 1.25); g.r(1, 5, w - 2, 3, c).r(1, 7, w - 2, 1, d).r(1, 10, w - 2, 3, c).r(1, 12, w - 2, 1, d); for (let x = 2; x < w - 4; x += 12) g.r(x, 2, 4, 13, c).r(x, 2, 4, 1, l).r(x, 3, 1, 11, l).r(x + 3, 3, 1, 12, d); });
export const boulder = (c = '#B4AEC0', s = 1) => cached(`tr${c}${s}`, s ? 24 : 15, s ? 18 : 12, (g) => { const d = dk(c, 0.78), l = lt(c, 1.3); if (s) g.f([[2, 16], [3, 8], [8, 2], [15, 1], [21, 6], [22, 16]], c).f([[14, 16], [18, 6], [21, 6], [22, 16]], d).f([[4, 8], [8, 3], [14, 2], [10, 7]], l).r(2, 14, 20, 2, d).r(9, 10, 4, 1, d); else g.f([[1, 11], [2, 5], [6, 1], [10, 2], [13, 7], [13, 11]], c).r(9, 4, 4, 7, d).r(4, 3, 4, 2, l); });

// Rows of trees, back to front. base: where the front row stands.
export function woods(g, x0, x1, base, { kind = 'tree', c, rows = 2, step = 14, gap, back } = {}) {
  const make = kind === 'pine' ? pine : tree, colors = [c || (kind === 'pine' ? C.pine : C.leaf)].flat(), sample = make(colors[0]), dx = gap || (kind === 'pine' ? 22 : 27);
  const top = base - (rows - 1) * step - sample.height + 14; if (back !== null) g.r(x0, 0, x1 - x0, Math.max(0, base - 3), back || dk(colors[0], 0.6)); void top;
  for (let r = rows - 1; r >= 0; r--) { const y = base - r * step, off = r % 2 ? dx / 2 : 0; let i = r; for (let x = x0 + off + dx / 2 - (off ? dx : 0); x < x1 + dx / 2; x += dx) { const cv = make(colors[i++ % colors.length]); shadow(g, x - 11, y - 2, 22); put(g, cv, x - cv.width / 2, y - cv.height); } }
}
// A wall of rock with grass (or sand, or snow) growing over its edge.
export function cliff(g, x, y, w, h, { c = C.rock, top = C.grass, seed = 1, foot = true } = {}) {
  const d = dk(c, 0.8), dd = dk(c, 0.62), l = lt(c, 1.35), r = rng(seed * 97 + w); g.r(x, y, w, h, c);
  within(g, x, y, w, h, () => {
    for (let b = y - 2, j = 0; b < y + h; b += 9, j++) for (let a = x - Math.floor(r() * 9); a < x + w;) { const n = 10 + Math.floor(r() * 9); g.b(a, b, n - 1, 8, r() < 0.35 ? lt(c, 1.12) : c).r(a + 1, b + 7, n - 2, 1, d).r(a + n - 1, b, 1, 8, dd).r(a, b + 8, n, 1, dd).r(a + 2, b + 1, n - 6, 1, l).r(a + n - 2, b + 2, 1, 5, d); a += n; }
    g.ctx.fillStyle = 'rgba(42,31,45,.14)'; g.ctx.fillRect(x, y + Math.floor(h * 0.6), w, h);
  });
  const e = dk(top, 0.78), m = lt(top, 1.2); g.r(x, y - 1, w, 3, top).r(x, y - 2, w, 1, m);
  for (let a = x, i = 0; a < x + w; a += 5, i++) { const n = 2 + Math.floor(hash(i, seed, 1) * 4); g.r(a, y + 2, 5, n - 1, top).r(a + 1, y + 1 + n, 3, 1, e).p(a, y + n, e).p(a + 4, y + n, e); }
  if (foot) { g.r(x, y + h, w, 1, INK); shadow(g, x, y + h + 1, w); }
}
// Steps cut in the rock.
export function stairs(g, x, y, w, h, c = '#E0CDAA') { g.k(x - 1, y - 1, w + 2, h + 2, c); for (let b = y; b < y + h; b += 5) g.r(x, b, w, 2, lt(c, 1.4)).r(x, b + 4, w, 1, dk(c, 0.66)); }

// A house front. Everything on it has its line.
export const house = (o) => cached('thouse' + JSON.stringify(o), o.w, o.h, (g) => {
  const { w, h, wall, roof, lit, k = 0, rh = 17, low } = o, d = dk(wall, 0.82), dr = dk(roof, 0.76), lr = lt(roof, 1.22), gl = lit ? '#FCE08A' : '#9AD3F0', win = (x, y, a, b) => { g.k(x, y, a, b, gl).r(x + 1, y + 1, a - 2, 1, lit ? '#FFF6D8' : '#D8F0FC').r(x + (a >> 1), y + 1, 1, b - 2, INK).r(x - 1, y + b, a + 2, 2, INK).r(x, y + b, a, 1, '#FFF6E3'); };
  g.r(3, rh - 2, w - 6, h - rh + 1, wall).r(3, rh, w - 6, 3, d).r(w - 5, rh, 2, h - rh - 1, d);
  g.f([[1, rh], [5, 1], [w - 5, 1], [w - 1, rh]], roof).r(5, 1, w - 10, 2, lr); for (let y = 5, j = 0; y < rh; y += 4, j++) for (let x = 3 + (j % 2) * 3; x < w - 5; x += 6) g.r(x, y, 4, 1, dr).p(x - 1, y - 1, dr).p(x + 4, y - 1, dr);
  g.r(1, rh - 1, w - 2, 1, dr).r(1, rh, w - 2, 1, INK);
  const y1 = rh + 5; if (!low) for (let x = 6, i = 0; x < w - 14; x += 14, i++) { win(x, y1, 9, 9); if ((i + k) % 3 === 0) g.r(x - 1, y1 + 8, 11, 3, INK).r(x, y1 + 8, 9, 2, '#4E9A55').p(x + 1, y1 + 8, '#F27BA0').p(x + 4, y1 + 8, '#F7CF4A').p(x + 7, y1 + 8, '#F27BA0'); }
  const gy = h - 22, dx = k % 2 ? w - 18 : 5; g.k(dx, h - 19, 13, 19, '#9A6A46').r(dx + 1, h - 18, 11, 1, '#C08E60').r(dx + 3, h - 15, 7, 5, gl).r(dx + 3, h - 7, 7, 4, '#7A4A30').r(dx + 9, h - 9, 2, 1, C.gold);
  const sx = k % 2 ? 5 : 20, sw = w - 26; if (o.home) for (let x = sx + 6; x < sx + sw - 9; x += 20) win(x, gy + 3, 12, 11); else if (sw > 10) { g.k(sx, gy + 6, sw, 12, gl).r(sx + 2, gy + 8, 4, 1, '#FFFFFF').r(sx + 2, gy + 14, sw - 4, 3, lt(roof, 1.1)); if (o.aw) { g.r(sx - 2, gy, sw + 4, 8, INK); for (let x = 0; x < sw + 2; x += 4) g.r(sx - 1 + x, gy + 1, Math.min(4, sw + 2 - x), 6, (x / 4) % 2 ? '#FFF6E3' : o.aw).r(sx + x, gy + 6, 2, 1, INK); } }
});
// Roofs of a town seen from above.
export function roofs(g, x0, x1, y0, y1, seed, lit, far = 0, snow = false) {
  const r = rng(seed), RC = ['#E07A5F', '#C9604F', '#5B7FD0', '#4FA38C', '#E9A050', '#8E6CC8', '#B98A66'], WC = ['#F6E8CF', '#F3D3B4', '#E3EBD8', '#F2C9C0', '#DDE4F0'], fade = (c) => (far ? mix(c, '#7FB0C8', far) : c);
  for (let y = y0; y < y1; y += 18) for (let x = x0 - Math.floor(r() * 14); x < x1;) {
    const w = 18 + Math.floor(r() * 14), a = fade(snow ? (r(), '#E6EEF8') : RC[Math.floor(r() * RC.length)]), b = fade(WC[Math.floor(r() * WC.length)]), q = r();
    if (q < 0.16) { const t = tree(fade(snow ? mix(C.leaf, '#F4F8FF', 0.5) : C.leaf)); within(g, x, y - 6, w, 26, () => { g.r(x, y - 6, w, 26, fade(snow ? '#EEF3FB' : C.grass)); put(g, t, x + w / 2 - 17, y - 20); }); x += w; continue; }
    g.r(x, y, w, 21, INK).r(x + 1, y + 1, w - 2, 9, a).r(x + 1, y + 1, w - 2, 2, lt(a, 1.2)).r(x + 1, y + 11, w - 2, 9, b).r(x + 1, y + 11, w - 2, 1, dk(b, 0.8)); for (let i = x + 3; i < x + w - 4; i += 5) g.r(i, y + 5, 3, 1, dk(a, 0.78)).r(i + 2, y + 8, 3, 1, dk(a, 0.78));
    for (let i = x + 4; i < x + w - 5; i += 7) g.r(i, y + 12, 4, 5, fade('#5A4A5C')).r(i + 1, y + 13, 2, 3, lit && r() < 0.7 ? '#FCE08A' : fade('#9AD3F0')); x += w - 1;
  }
}
// Little boats, tents and a wheel: scenery, not to be touched.
export const boat = (c, sail = 1) => cached(`tboat${c}${sail}`, 34, 38, (g) => { if (sail) g.r(16, 1, 2, 27, '#8A5A3C').f([[19, 3], [19, 25], [31, 25]], '#FFF6E3').f([[22, 13], [19, 25], [31, 25]], '#E0D3C2').f([[15, 7], [15, 25], [5, 25]], c); g.f([[1, 27], [33, 27], [28, 35], [6, 35]], '#C98C5A').r(3, 28, 29, 2, '#FFF6E3').f([[4, 32], [30, 32], [28, 35], [6, 35]], '#8A5A3C'); });
export const tent = (c, w = 48, h = 44) => cached(`ttent${c}${w}${h}`, w, h, (g) => { const m = w / 2, n = 6, y = Math.round(h * 0.5); for (let i = 0; i < n; i++) g.f([[m, 7], [1 + (i * (w - 2)) / n, y], [1 + ((i + 1) * (w - 2)) / n, y]], i % 2 ? '#FFF6E3' : c); for (let i = 0; i < n; i++) g.r(1 + (i * (w - 2)) / n, y, Math.ceil((w - 2) / n), 4, i % 2 ? dk('#FFF6E3', 0.86) : dk(c, 0.8)).r(3 + (i * (w - 2)) / n, y + 4, 4, 1, i % 2 ? dk('#FFF6E3', 0.86) : dk(c, 0.8)); g.r(4, y + 5, w - 8, h - y - 6, c); for (let x = 4; x < w - 6; x += 12) g.r(x, y + 5, 6, h - y - 6, '#FFF6E3'); g.r(4, y + 5, w - 8, 2, dk(c, 0.7)).f([[m - 7, h - 1], [m - 5, y + 7], [m + 5, y + 7], [m + 7, h - 1]], INK).r(m - 1, 1, 2, 7, '#8A5A3C').r(m + 1, 1, 7, 4, C.gold); });
export const barn = (lit) => cached('tbarn' + lit, 50, 52, (g) => { const c = '#C9544A'; g.r(5, 20, 40, 31, c); for (let x = 9; x < 45; x += 6) g.r(x, 20, 1, 31, dk(c, 0.82)); g.f([[1, 23], [10, 6], [25, 1], [40, 6], [49, 23], [44, 23], [37, 10], [25, 6], [13, 10], [6, 23]], '#8E8AA0').f([[9, 22], [14, 11], [25, 7], [36, 11], [41, 22]], c).k(20, 11, 10, 9, lit ? '#FCE08A' : '#5A3A34').k(15, 30, 20, 21, '#FFF6E3').r(17, 32, 16, 18, dk(c, 0.86)).f([[17, 32], [19, 32], [33, 50], [31, 50]], '#FFF6E3').f([[31, 32], [33, 32], [19, 50], [17, 50]], '#FFF6E3'); });
export const cabin = (lit) => cached('tcabin' + lit, 56, 50, (g) => { const c = '#B57B4E'; g.r(6, 24, 44, 25, c); for (let y = 27; y < 49; y += 5) g.r(6, y, 44, 1, dk(c, 0.74)).r(6, y + 1, 44, 1, lt(c, 1.15)); g.r(40, 2, 8, 14, '#A8A2B4').f([[1, 27], [13, 6], [43, 6], [55, 27]], '#F8FBFF').f([[1, 27], [4, 22], [52, 22], [55, 27]], C.snowd).r(39, 1, 10, 3, '#F8FBFF'); for (let x = 5; x < 52; x += 8) g.r(x, 27, 3, 2, '#F8FBFF'); g.k(12, 32, 12, 10, lit ? '#FCE08A' : '#9AD3F0').r(17, 33, 1, 8, INK).r(12, 42, 12, 1, '#F8FBFF').k(32, 31, 12, 18, '#8A5A3C').p(41, 41, C.gold); });
export const pyramid = () => cached('tpyr', 76, 50, (g) => { const c = '#E2B96E'; for (let y = 1; y < 49; y++) { const k = Math.round((36 * y) / 48); g.r(38 - k, y, k * 2, 1, c).r(38 + Math.round(k * 0.2), y, Math.round(k * 0.8), 1, dk(c, 0.78)); } for (let y = 7; y < 49; y += 6) { const k = Math.round((36 * y) / 48); g.r(38 - k, y, k * 2, 1, dk(c, 0.62)); for (let x = 38 - k + ((y % 12) ? 5 : 10); x < 38 + k - 2; x += 11) g.r(x, y - 5, 1, 5, dk(c, 0.62)); } g.k(33, 37, 11, 12, INK); });
export const lighthouse = () => cached('tlight', 30, 62, (g) => { g.f([[8, 16], [22, 16], [25, 58], [5, 58]], '#FFF6E3'); for (const [y, h] of [[22, 8], [38, 8], [53, 5]]) for (let j = 0; j < h; j++) { const k = 7 + ((y + j - 16) * 3) / 42; g.r(15 - k, y + j, k * 2, 1, '#E05A4F'); } g.r(6, 13, 18, 4, '#8E8AA0').k(9, 5, 12, 9, C.gold).f([[7, 6], [15, 0], [23, 6]], '#E05A4F').r(12, 50, 6, 9, '#5A4A5C'); });
export const hay = () => cached('thay', 24, 20, (g) => { const c = '#E9C55E'; g.d(11.5, 10, 8.6, c).r(12, 2, 8, 17, dk(c, 0.86)).d(8.5, 10.5, 7, c).d(8.5, 10.5, 5, dk(c, 0.84)).d(8.5, 10.5, 3.6, c).d(8.5, 10.5, 1.4, dk(c, 0.7)); });
export { pen };
