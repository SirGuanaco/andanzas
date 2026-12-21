// Memory scenes, 130×96 native pixels. One per plan type, tinted by the moment of day.
import { INK, rect, px, stamp, ellipse, disc, fillPoly, rng, toURL } from './core.js';
import { drawLook, lookKey } from './sprites.js';
import { drawHeart } from './icons.js';

export const SW = 130, SH = 96;

const SKIES = {
  mañana: [[0, '#7EC4EC'], [14, '#93CEF0'], [26, '#AAD9F3'], [36, '#C3E5F6'], [44, '#DDF1FA']],
  tarde: [[0, '#3A3560'], [12, '#5E4A86'], [22, '#9A5C96'], [31, '#E0708A'], [39, '#F5A25C'], [45, '#F9D27A']],
  noche: [[0, '#141230'], [16, '#1E1B3A'], [30, '#272449'], [42, '#33305A']],
};

function sky(ctx, moment, h, x = 0, w = SW, y = 0) {
  const bands = SKIES[moment] || SKIES.tarde;
  const scale = h / 52;
  for (let i = 0; i < bands.length; i++) {
    const y0 = Math.round(bands[i][0] * scale), y1 = i + 1 < bands.length ? Math.round(bands[i + 1][0] * scale) : h;
    rect(ctx, x, y + y0, w, y1 - y0, bands[i][1]);
    if (i + 1 < bands.length) for (let xx = x; xx < x + w; xx += 2) px(ctx, xx + ((y1 - 1) % 2), y + y1 - 1, bands[i + 1][1]);
  }
  if (moment !== 'mañana') {
    const r = rng(h * 7 + w);
    for (let k = 0; k < (moment === 'noche' ? 14 : 6); k++) px(ctx, x + Math.floor(r() * w), y + Math.floor(r() * h * 0.45), '#FFF6E3');
  }
}

function celestial(ctx, moment, x, y) {
  if (moment === 'mañana') { disc(ctx, x, y - 26, 7, '#FFE6A0'); disc(ctx, x, y - 26, 5, '#FFF3C8'); }
  else if (moment === 'tarde') disc(ctx, x, y, 12, '#FFE6A0');
  else { disc(ctx, x, y - 30, 6, '#FFF6E3'); disc(ctx, x + 3, y - 32, 5, '#1E1B3A'); }
}

function castRow(ctx, cast, cx, top, spacing = 14) {
  const list = cast.slice(0, 7);
  const n = list.length, x0 = Math.round(cx - ((n - 1) * spacing) / 2 - 8);
  return list.map((look, i) => { const x = x0 + i * spacing; drawLook(ctx, look, x, top); return x; });
}

function shadows(ctx, xs, feet, col) { xs.forEach((x) => ellipse(ctx, x + 3, feet - 1, x + 13, feet + 2, col)); }

function coupleHeart(ctx, xs, top, idx) {
  if (idx == null || idx < 0 || idx + 1 >= xs.length) return;
  drawHeart(ctx, Math.round((xs[idx] + xs[idx + 1]) / 2 + 4), top - 11);
}

function windowSky(ctx, moment, x, y, w, h) {
  rect(ctx, x - 1, y - 1, w + 2, h + 2, INK);
  sky(ctx, moment, h, x, w, y);
  if (moment === 'mañana') disc(ctx, x + w - 7, y + 6, 3, '#FFF3C8');
  if (moment === 'noche') { disc(ctx, x + w - 7, y + 6, 3, '#FFF6E3'); disc(ctx, x + w - 6, y + 5, 3, SKIES.noche[1][1]); }
  rect(ctx, x + Math.floor(w / 2) - 1, y, 2, h, '#8A5A3C');
  rect(ctx, x, y + Math.floor(h / 2) - 1, w, 2, '#8A5A3C');
}

function plant(ctx, x, y) {
  stamp(ctx, x, y, ['..KK.KK...', '.KLTKTTK..', 'KTTTKTLTK.', 'KTtTTTTtK.', '.KTTtTTK..', '..KKKKK...', '..KbbbK...', '..KbbbK...', '..KKKKK...'],
    { K: INK, T: '#3E8E57', t: '#2C6B44', L: '#62B46C', b: '#D9584A' });
}

// ---------------------------------------------------------------- scenes
function copas(ctx, o) {
  sky(ctx, o.moment, 52);
  celestial(ctx, o.moment, 98, 50);
  fillPoly(ctx, [[0, 52], [0, 42], [9, 39], [19, 43], [29, 40], [40, 46], [48, 52]], o.moment === 'mañana' ? '#7FA0C8' : o.moment === 'noche' ? '#2A2650' : '#6B4E7E');
  rect(ctx, 0, 52, SW, 14, o.moment === 'noche' ? '#2A3A6A' : '#4A6FB0');
  const glint = o.moment === 'tarde' ? '#F9C97A' : o.moment === 'noche' ? '#C9C2D8' : '#D4EEFB';
  for (const [x, y, w] of [[88, 54, 20], [91, 56, 14], [94, 58, 8], [20, 57, 4], [52, 61, 4], [118, 59, 4]]) rect(ctx, x, y, w, 1, glint);
  rect(ctx, 0, 62, SW, 3, INK); rect(ctx, 0, 63, SW, 1, '#8A5A3C');
  for (let x = 3; x < SW; x += 11) { rect(ctx, x, 62, 3, 9, INK); rect(ctx, x + 1, 65, 1, 6, '#8A5A3C'); }
  rect(ctx, 0, 70, SW, SH - 70, '#C98C5A');
  for (let y = 70; y < SH; y += 5) {
    rect(ctx, 0, y, SW, 1, '#A86F45');
    for (let x = (Math.floor(y / 5) % 2) * 11; x < SW; x += 22) rect(ctx, x, y, 1, 5, '#A86F45');
  }
  rect(ctx, 0, 70, SW, 1, INK);
  for (let x = 0; x <= SW; x++) px(ctx, x, Math.round(5 + 9 * Math.sin((Math.PI * x) / SW)), INK);
  for (let x = 6; x < SW; x += 12) {
    const y = Math.round(5 + 9 * Math.sin((Math.PI * x) / SW));
    rect(ctx, x - 1, y + 1, 3, 4, INK); rect(ctx, x, y + 2, 1, 2, '#FFE08A');
  }
  const xs = castRow(ctx, o.cast, 65, 55);
  coupleHeart(ctx, xs, 55, o.coupleIdx);
  ellipse(ctx, 26, 67, 104, 79, INK); ellipse(ctx, 27, 68, 103, 77, '#F6E8CF');
  rect(ctx, 30, 73, 70, 1, '#DCC6A2');
  rect(ctx, 61, 78, 8, 14, INK); rect(ctx, 63, 78, 4, 13, '#8A5A3C'); rect(ctx, 54, 90, 22, 3, INK);
  [[36, '#F59A3C'], [50, '#F59A3C'], [76, '#F27BA0'], [90, '#F59A3C']].forEach(([gx, col]) => {
    rect(ctx, gx, 64, 5, 7, INK); rect(ctx, gx + 1, 65, 3, 5, col); px(ctx, gx + 1, 65, '#FFFFFF');
  });
  rect(ctx, 63, 66, 3, 5, INK); rect(ctx, 64, 67, 1, 3, '#FFF6E3'); px(ctx, 64, 64, '#F7CF4A'); px(ctx, 64, 65, '#F59A3C');
  plant(ctx, 3, 62);
  stamp(ctx, 115, 58, ['..KKK..', '.KKKKK.', '.KYWYK.', '.KYYYK.', '.KYYYK.', '.KKKKK.', '...K...', '...K...', '...K...', '...K...', '..KKK..'], { K: INK, Y: '#F7CF4A', W: '#FFF6E3' });
}

function cena(ctx, o) {
  rect(ctx, 0, 0, SW, 60, '#F2DDBA');
  for (let x = 2; x < SW; x += 9) rect(ctx, x, 0, 3, 48, '#EAD0A8');
  windowSky(ctx, o.moment, 10, 8, 30, 30);
  rect(ctx, 7, 38, 36, 3, INK); rect(ctx, 8, 38, 34, 2, '#A86F45');
  rect(ctx, 91, 11, 28, 22, INK); rect(ctx, 92, 12, 26, 20, '#C9A04E'); rect(ctx, 94, 14, 22, 16, '#AAD9F3');
  fillPoly(ctx, [[94, 30], [94, 24], [102, 20], [110, 25], [116, 22], [116, 30]], '#5FA05A'); disc(ctx, 110, 18, 2, '#FFE6A0');
  for (const lx of [54, 78]) {
    rect(ctx, lx, 0, 1, 10, INK);
    stamp(ctx, lx - 4, 10, ['...KKK...', '..KYYYK..', '.KYYYYYK.', 'KKKKKKKKK', '...WWW...'], { K: INK, Y: '#F7CF4A', W: '#FFF3C8' });
  }
  rect(ctx, 0, 47, SW, 13, '#A86F45'); rect(ctx, 0, 47, SW, 1, INK);
  for (let x = 8; x < SW; x += 16) rect(ctx, x, 49, 1, 10, '#8A5A3C');
  for (let y = 60; y < SH; y += 8) for (let x = 0; x < SW; x += 8) rect(ctx, x, y, 8, 8, ((x + y) / 8) % 2 ? '#CBB89A' : '#E9DCC4');
  rect(ctx, 0, 60, SW, 1, INK);
  const xs = castRow(ctx, o.cast, 65, 46);
  coupleHeart(ctx, xs, 46, o.coupleIdx);
  rect(ctx, 22, 60, 86, 22, INK);
  for (let y = 61; y < 81; y += 4) for (let x = 23; x < 107; x += 4) rect(ctx, x, y, 4, 4, ((x + y) / 4) % 2 ? '#FFFFFF' : '#E05A4F');
  rect(ctx, 23, 61, 84, 3, '#FFF6E3'); rect(ctx, 23, 64, 84, 1, '#DCC6A2');
  for (const x of [30, 46, 78, 94]) { ellipse(ctx, x - 1, 60, x + 8, 64, INK); ellipse(ctx, x, 61, x + 7, 63, '#FFFFFF'); px(ctx, x + 3, 61, '#E86A5C'); px(ctx, x + 4, 62, '#6BB05A'); }
  rect(ctx, 61, 50, 5, 12, INK); rect(ctx, 62, 54, 3, 7, '#3E8E57'); rect(ctx, 62, 51, 3, 3, '#2C6B44'); rect(ctx, 62, 56, 3, 2, '#F6E8CF');
  rect(ctx, 69, 56, 3, 6, INK); rect(ctx, 70, 57, 1, 4, '#FFF6E3'); px(ctx, 70, 54, '#F7CF4A'); px(ctx, 70, 55, '#F59A3C');
  plant(ctx, 116, 68);
}

function cine(ctx, o) {
  rect(ctx, 0, 0, SW, SH, '#2A2238');
  rect(ctx, 14, 5, 102, 42, INK); rect(ctx, 15, 6, 100, 40, '#DDEFF8');
  rect(ctx, 15, 6, 100, 20, '#AAD9F3'); disc(ctx, 40, 18, 5, '#FFE6A0');
  fillPoly(ctx, [[15, 46], [15, 32], [34, 24], [52, 33], [70, 26], [92, 34], [115, 28], [115, 46]], '#7BC66A');
  fillPoly(ctx, [[15, 46], [15, 40], [44, 35], [80, 41], [115, 37], [115, 46]], '#5FA05A');
  drawHeart(ctx, 86, 14);
  for (const [x0, x1] of [[0, 14], [116, 130]]) {
    rect(ctx, x0, 0, x1 - x0, 62, '#8E2F3C');
    for (let x = x0 + 1; x < x1; x += 3) rect(ctx, x, 0, 1, 62, '#6E2230');
  }
  rect(ctx, 0, 0, SW, 5, '#8E2F3C'); for (let x = 0; x < SW; x += 6) { rect(ctx, x, 5, 4, 1, '#8E2F3C'); px(ctx, x + 1, 6, '#8E2F3C'); }
  rect(ctx, 0, 4, SW, 1, '#6E2230');
  for (let x = -4; x < SW; x += 12) { rect(ctx, x, 50, 10, 8, '#3A2440'); rect(ctx, x, 50, 10, 1, '#4A3050'); }
  const xs = castRow(ctx, o.cast, 65, 54, 15);
  coupleHeart(ctx, xs, 54, o.coupleIdx);
  for (let x = -6; x < SW; x += 13) {
    rect(ctx, x, 64, 12, 16, INK); rect(ctx, x + 1, 65, 10, 14, '#B23F3B'); rect(ctx, x + 1, 65, 10, 2, '#D9584A');
  }
  rect(ctx, 0, 80, SW, 16, '#1E1830');
  for (let x = 8; x < SW; x += 22) px(ctx, x, 90, '#F7CF4A');
  rect(ctx, 104, 68, 12, 13, INK);
  for (let i = 0; i < 10; i++) rect(ctx, 105 + i, 69, 1, 11, i % 4 < 2 ? '#E05A4F' : '#FFFFFF');
  for (const [x, y] of [[105, 66], [108, 65], [111, 66], [113, 67], [107, 67], [110, 67]]) { rect(ctx, x, y, 3, 2, '#FFF3C8'); px(ctx, x, y, '#F7CF4A'); }
}

function pine(ctx, x, base, h) {
  for (let i = 0; i < h; i++) {
    const w = 1 + Math.floor(i * 0.7) * 2 + ((i % 4) === 0 ? 0 : 0);
    rect(ctx, x - Math.floor(w / 2) - 1, base - h + i, w + 2, 1, INK);
  }
  for (let i = 1; i < h; i++) {
    const w = 1 + Math.floor(i * 0.7) * 2 - 2;
    if (w > 0) rect(ctx, x - Math.floor(w / 2), base - h + i, w, 1, i % 5 === 0 ? '#2C6B44' : '#3E8E57');
  }
  rect(ctx, x - 1, base, 3, 4, INK); rect(ctx, x, base, 1, 3, '#8A5A3C');
}

function naturaleza(ctx, o) {
  sky(ctx, o.moment, 60);
  celestial(ctx, o.moment, 104, 46);
  const night = o.moment === 'noche';
  fillPoly(ctx, [[0, 60], [0, 40], [18, 24], [30, 34], [44, 18], [60, 36], [72, 28], [90, 44], [104, 26], [118, 38], [130, 30], [130, 60]], night ? '#3A4570' : '#7C8FB8');
  for (const [x, y] of [[18, 24], [44, 18], [104, 26]]) fillPoly(ctx, [[x - 5, y + 5], [x, y], [x + 5, y + 5], [x + 2, y + 4], [x, y + 6], [x - 2, y + 4]], '#F4F0FA');
  ellipse(ctx, -30, 46, 80, 90, night ? '#2F5A3E' : '#5FA05A');
  ellipse(ctx, 60, 50, 170, 92, night ? '#28503A' : '#4E9A55');
  for (const [x, h] of [[8, 22], [18, 16], [114, 20], [124, 26]]) pine(ctx, x, 66, h);
  rect(ctx, 0, 66, SW, SH - 66, night ? '#4E7A44' : '#8CCB6E');
  fillPoly(ctx, [[50, 96], [80, 96], [70, 66], [62, 66]], '#E9D7A8');
  const r = rng(11);
  for (let k = 0; k < 40; k++) { const x = Math.floor(r() * SW), y = 68 + Math.floor(r() * 26); px(ctx, x, y, '#6BB05A'); px(ctx, x + 2, y, '#6BB05A'); px(ctx, x + 1, y + 1, '#6BB05A'); }
  for (let k = 0; k < 14; k++) { const x = Math.floor(r() * SW), y = 70 + Math.floor(r() * 24); const c = ['#F27BA0', '#FFFFFF', '#F7CF4A'][k % 3]; px(ctx, x, y, c); px(ctx, x + 1, y + 1, c); px(ctx, x - 1, y + 1, c); px(ctx, x, y + 2, c); px(ctx, x, y + 1, '#F7CF4A'); }
  const xs = castRow(ctx, o.cast, 65, 58);
  shadows(ctx, xs, 74, night ? '#3E6A36' : '#6BB05A');
  castRow(ctx, o.cast, 65, 58);
  coupleHeart(ctx, xs, 58, o.coupleIdx);
}

function viaje(ctx, o) {
  sky(ctx, o.moment, 58);
  celestial(ctx, o.moment, 108, 48);
  const sil = o.moment === 'mañana' ? '#9A93BE' : o.moment === 'tarde' ? '#6B4E7E' : '#2A2650';
  const lit = o.moment === 'noche' ? '#F7CF4A' : null;
  const r = rng(5);
  for (let x = 0; x < SW; ) {
    const w = 8 + Math.floor(r() * 10), h = 10 + Math.floor(r() * 18);
    rect(ctx, x, 58 - h, w, h, sil);
    if (lit) for (let yy = 58 - h + 3; yy < 56; yy += 4) for (let xx = x + 2; xx < x + w - 1; xx += 3) if (r() < 0.5) px(ctx, xx, yy, lit);
    x += w + 1;
  }
  rect(ctx, 30, 14, 4, 44, sil); fillPoly(ctx, [[29, 14], [32, 4], [35, 14]], sil);
  ellipse(ctx, 84, 22, 104, 42, sil); rect(ctx, 84, 32, 20, 26, sil); rect(ctx, 93, 18, 2, 5, sil);
  if (o.moment !== 'noche') {
    stamp(ctx, 10, 8, ['.....KK.....', '....KWWK....', 'KKKKWWWKKKKK', 'KWWWWWWWWWWK', '.KKKKWWWKKK.', '....KWWK....', '.....KK.....'], { K: INK, W: '#FFFFFF' });
    for (let x = 24; x < 70; x += 3) px(ctx, x, 11, '#FFFFFF');
  }
  rect(ctx, 0, 58, SW, SH - 58, '#D8CDB8');
  for (let y = 62; y < SH; y += 8) rect(ctx, 0, y, SW, 1, '#C2B59C');
  for (let y = 62; y < SH; y += 8) for (let x = (y % 16 ? 0 : 8); x < SW; x += 16) rect(ctx, x, y, 1, 8, '#C2B59C');
  rect(ctx, 0, 58, SW, 1, INK); rect(ctx, 0, 60, SW, 2, '#F7CF4A');
  rect(ctx, 115, 48, 3, 26, INK); rect(ctx, 116, 48, 1, 25, '#8A5A3C');
  stamp(ctx, 104, 46, ['KKKKKKKKKK..', 'KRRRRRRRRRK.', 'KRRRRRRRRRRK', 'KRRRRRRRRRK.', 'KKKKKKKKKK..'], { K: INK, R: '#E05A4F' });
  stamp(ctx, 108, 53, ['..KKKKKKKKKK', '.KBBBBBBBBBK', 'KBBBBBBBBBBK', '.KBBBBBBBBBK', '..KKKKKKKKKK'], { K: INK, B: '#5B7FD0' });
  const xs = castRow(ctx, o.cast, 62, 56);
  shadows(ctx, xs, 72, '#C2B59C');
  castRow(ctx, o.cast, 62, 56);
  coupleHeart(ctx, xs, 56, o.coupleIdx);
  for (const [x, col] of [[xs[0] - 12, '#E05A4F'], [xs[xs.length - 1] + 16, '#3FA39A']]) {
    rect(ctx, x, 61, 10, 12, INK); rect(ctx, x + 1, 62, 8, 10, col); rect(ctx, x + 3, 59, 4, 2, INK); rect(ctx, x + 1, 66, 8, 1, '#F7CF4A');
  }
}

function musica(ctx, o) {
  const day = o.moment === 'mañana';
  if (day) sky(ctx, 'mañana', 60); else { rect(ctx, 0, 0, SW, 60, '#1E1B3A'); sky(ctx, 'noche', 30); }
  const lights = [[20, '#F27BA0'], [42, '#4FB8E8'], [65, '#F7CF4A'], [88, '#4FB8E8'], [110, '#F27BA0']];
  if (!day) for (const [lx, col] of lights) {
    for (let y = 9; y < 46; y++) { const w = Math.floor((y - 9) * 0.45); for (let x = lx - w; x <= lx + w; x++) if ((x + y) % 2 === 0) px(ctx, x, y, col); }
  }
  rect(ctx, 4, 4, 122, 3, '#5A5470'); rect(ctx, 4, 4, 2, 44, '#5A5470'); rect(ctx, 124, 4, 2, 44, '#5A5470');
  for (const [lx, col] of lights) { rect(ctx, lx - 2, 6, 5, 4, INK); rect(ctx, lx - 1, 7, 3, 2, col); }
  rect(ctx, 8, 36, 114, 10, '#3A3560'); rect(ctx, 8, 36, 114, 1, '#5E4A86'); rect(ctx, 8, 46, 114, 6, '#2A2238'); rect(ctx, 8, 45, 114, 1, INK);
  for (const sx of [10, 108]) { rect(ctx, sx, 20, 12, 16, INK); disc(ctx, sx + 6, 25, 3, '#5A5470'); disc(ctx, sx + 6, 32, 2, '#5A5470'); }
  for (const bx of [36, 62, 88]) stamp(ctx, bx, 24, ['..KK..', '.KKKK.', '..KK..', '.KKKKK', 'KKKKKG', '.KKKGG', '.KKKK.', '.K..K.', '.K..K.', '.K..K.', '.K..K.', 'KK.KK.'], { K: '#141230', G: '#C9A04E' });
  for (let x = 2; x < SW; x += 8) { disc(ctx, x + 3, 53, 3, '#141230'); rect(ctx, x - 1, 55, 9, 6, '#141230'); }
  rect(ctx, 0, 60, SW, SH - 60, day ? '#8CCB6E' : '#2A2238');
  const r = rng(9);
  for (let k = 0; k < 30; k++) px(ctx, Math.floor(r() * SW), 62 + Math.floor(r() * 32), ['#F27BA0', '#4FB8E8', '#F7CF4A', '#FFFFFF'][k % 4]);
  const xs = castRow(ctx, o.cast, 65, 58);
  coupleHeart(ctx, xs, 58, o.coupleIdx);
}

function casa(ctx, o) {
  rect(ctx, 0, 0, SW, 76, '#F3E6D2');
  for (let y = 4; y < 60; y += 8) for (let x = (y % 16 ? 4 : 0); x < SW; x += 8) px(ctx, x, y, '#E2CDAE');
  windowSky(ctx, o.moment, 16, 8, 28, 28);
  for (const [x0] of [[10], [42]]) { rect(ctx, x0, 6, 8, 36, '#E05A4F'); for (let x = x0 + 1; x < x0 + 8; x += 3) rect(ctx, x, 6, 1, 36, '#B8443D'); }
  rect(ctx, 8, 5, 44, 2, INK);
  rect(ctx, 60, 12, 16, 14, INK); rect(ctx, 61, 13, 14, 12, '#FFF6E3'); drawHeart(ctx, 64, 15);
  rect(ctx, 82, 10, 20, 18, INK); rect(ctx, 83, 11, 18, 16, '#C9A04E'); rect(ctx, 85, 13, 14, 12, '#AAD9F3'); fillPoly(ctx, [[85, 25], [85, 20], [91, 17], [99, 22], [99, 25]], '#5FA05A');
  rect(ctx, 115, 20, 1, 56, INK);
  stamp(ctx, 109, 12, ['...KKKKK...', '..KYYYYYK..', '.KYYYYYYYK.', 'KKKKKKKKKKK'], { K: INK, Y: '#F7CF4A' });
  rect(ctx, 111, 74, 9, 2, INK);
  plant(ctx, 120, 60);
  rect(ctx, 0, 76, SW, SH - 76, '#C98C5A');
  for (let y = 80; y < SH; y += 5) rect(ctx, 0, y, SW, 1, '#A86F45');
  rect(ctx, 0, 76, SW, 1, INK);
  ellipse(ctx, 28, 82, 102, 95, INK); ellipse(ctx, 29, 83, 101, 94, '#E05A4F'); ellipse(ctx, 36, 85, 94, 92, '#F7CF4A'); ellipse(ctx, 40, 86, 90, 91, '#E05A4F');
  rect(ctx, 18, 50, 94, 16, INK); rect(ctx, 19, 51, 92, 14, '#5B7FD0'); rect(ctx, 19, 51, 92, 2, '#86A3E3');
  for (let x = 41; x < 111; x += 23) rect(ctx, x, 53, 1, 12, '#3E5DA8');
  const xs = castRow(ctx, o.cast, 65, 47, 13);
  coupleHeart(ctx, xs, 47, o.coupleIdx);
  rect(ctx, 14, 63, 102, 11, INK); rect(ctx, 15, 64, 100, 9, '#5B7FD0'); rect(ctx, 15, 64, 100, 1, '#86A3E3');
  for (const ax of [9, 112]) { rect(ctx, ax, 56, 10, 18, INK); rect(ctx, ax + 1, 57, 8, 16, '#4A6BC0'); rect(ctx, ax + 1, 57, 8, 2, '#86A3E3'); }
  for (const lx of [16, 110]) rect(ctx, lx, 74, 3, 3, INK);
  ellipse(ctx, 59, 84, 71, 89, INK); ellipse(ctx, 60, 84, 70, 88, '#FFFFFF'); rect(ctx, 61, 83, 8, 2, '#FFF3C8'); px(ctx, 62, 82, '#F7CF4A'); px(ctx, 66, 82, '#FFF3C8');
}

function deporte(ctx, o) {
  sky(ctx, o.moment, 26);
  rect(ctx, 0, 20, SW, 20, '#B8B2C8'); rect(ctx, 0, 20, SW, 2, INK);
  const r = rng(3);
  for (let y = 24; y < 39; y += 3) { rect(ctx, 0, y + 2, SW, 1, '#9A93AE'); for (let x = 1; x < SW; x += 3) if (r() < 0.8) px(ctx, x, y, ['#E05A4F', '#F7CF4A', '#4FB8E8', '#FFFFFF', '#F27BA0', '#2A1F2D'][Math.floor(r() * 6)]); }
  for (let x = 0; x < SW; x += 16) { rect(ctx, x, 40, 16, 5, INK); rect(ctx, x + 1, 41, 14, 3, ['#E05A4F', '#5B7FD0', '#F7CF4A', '#3FA39A'][(x / 16) % 4]); }
  for (let y = 45; y < SH; y += 6) rect(ctx, 0, y, SW, 6, (y / 6) % 2 ? '#6BB05A' : '#7BC66A');
  rect(ctx, 0, 50, SW, 1, '#FFFFFF');
  rect(ctx, 96, 56, 34, 1, '#FFFFFF'); rect(ctx, 96, 56, 1, 30, '#FFFFFF'); rect(ctx, 96, 85, 34, 1, '#FFFFFF');
  rect(ctx, 110, 36, 18, 22, INK); rect(ctx, 111, 37, 16, 20, '#E8E4F0');
  for (let y = 39; y < 57; y += 3) rect(ctx, 112, y, 14, 1, '#B8B2C8');
  for (let x = 113; x < 127; x += 3) rect(ctx, x, 38, 1, 19, '#B8B2C8');
  rect(ctx, 110, 36, 2, 22, '#FFFFFF'); rect(ctx, 110, 36, 18, 2, '#FFFFFF');
  const xs = castRow(ctx, o.cast, 58, 58);
  shadows(ctx, xs, 74, '#5A9A4A');
  castRow(ctx, o.cast, 58, 58);
  coupleHeart(ctx, xs, 58, o.coupleIdx);
  stamp(ctx, xs[xs.length - 1] + 18, 70, ['.KKK.', 'KWKWK', 'KKWKK', 'KWKWK', '.KKK.'], { K: INK, W: '#FFFFFF' });
}

const SCENES = { copas, cena, cine, naturaleza, viaje, musica, casa, deporte };

export function drawScene(ctx, o) {
  ctx.clearRect(0, 0, SW, SH);
  (SCENES[o.type] || copas)(ctx, { moment: 'tarde', cast: [], ...o });
}

export function sceneURL(o, scale = 3) {
  const key = 'scene' + o.type + o.moment + (o.coupleIdx ?? '') + o.cast.map(lookKey).join('|');
  return toURL(key, SW, SH, (ctx) => drawScene(ctx, o), scale);
}
