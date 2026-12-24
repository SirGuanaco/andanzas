// Characters: 24×32 cells painted in layers (body, head, arms) from a "look" description, in three
// views (front, side, back) and several poses. Nothing here is a stored picture: every haircut,
// garment and pose is drawn by code, so any combination works.
import { INK, canvas, shade, toURL } from './core.js';
import { pen, outline, cached, flipped, lt, dk, mix } from './paint.js';
import { drawItem } from './items.js';

export const CW = 24, CH = 32, FEET = 30;

// ---------------------------------------------------------------- options
export const OPTIONS = {
  heads: [['corto', 'Corto'], ['raya', 'Raya'], ['tupe', 'Tupé'], ['despeinado', 'Pelo loco'], ['rizado', 'Rizos'], ['afro', 'Afro'], ['bob', 'Media melena'], ['flequillo', 'Flequillo'], ['largo', 'Largo'], ['ondulado', 'Ondas'], ['rizolargo', 'Rizo largo'], ['coleta', 'Coleta'], ['moño', 'Moño'], ['trenzas', 'Trenzas'], ['rapado', 'Rapado'], ['calvo', 'Calvo'], ['panuelo', 'Pañuelo']],
  hats: [['', 'Nada'], ['gorra', 'Gorra'], ['gorro', 'Gorro'], ['paja', 'Paja'], ['boina', 'Boina'], ['corona', 'Corona'], ['navidad', 'Navidad']],
  skin: ['#FFE3D0', '#F6CFB4', '#EBC0A0', '#D9A47C', '#B57B55', '#8A5536', '#633A26'],
  hair: ['#2B2233', '#3A2620', '#6B4A3A', '#A0463C', '#C47A45', '#E0A95E', '#F2D27E', '#CFCBD6', '#5B7FD0', '#3FA39A', '#8E6CC8', '#F27BA0'],
  shirt: ['#F2EFEA', '#3B3346', '#E05A4F', '#F09A4A', '#F2C14B', '#6BB05A', '#3FA39A', '#4FB8E8', '#5B7FD0', '#8E6CC8', '#F27BA0', '#A8744F'],
  pants: ['#4A5A8A', '#3B3346', '#4A3B5C', '#5E6B3A', '#8A5A3C', '#C9B48A', '#E4E1E3', '#B8443D'],
  shoes: ['#6B4A3A', '#F2EFEA', '#3B3346', '#E05A4F', '#5B7FD0'],
  pattern: [['liso', 'Liso'], ['rayas', 'Rayas'], ['cuadros', 'Cuadros'], ['lunares', 'Lunares'], ['manchas', 'Manchas'], ['corazon', 'Corazón']],
  glasses: [['', 'Sin gafas'], ['redondas', 'Redondas'], ['cuadradas', 'Cuadradas'], ['sol', 'De sol']],
  glassesColor: ['#2A1F2D', '#7A3B1E', '#C9A04E', '#B8443D', '#5B7FD0'],
  beard: [['', 'Sin barba'], ['corta', 'Barba'], ['larga', 'Barba larga'], ['bigote', 'Bigote']],
  outfit: [['normal', 'Camiseta'], ['sudadera', 'Sudadera'], ['corto', 'Pantalón corto'], ['falda', 'Falda'], ['vestido', 'Vestido'], ['peto', 'Peto'], ['traje', 'Traje'], ['abrigo', 'Abrigo']],
  acc: [['', 'Nada'], ['bufanda', 'Bufanda'], ['mochila', 'Mochila'], ['collar', 'Collar'], ['lazo', 'Lazo'], ['flor', 'Flor'], ['cascos', 'Cascos']],
  size: [['', 'Adulto'], ['peque', 'Peque']],
  pets: [['perro', 'Perro'], ['gato', 'Gato'], ['conejo', 'Conejo'], ['pajaro', 'Pájaro']],
  fur: ['#E2A65E', '#F6EBDD', '#8A5A3C', '#4A3F48', '#C9C2B8', '#E58A3A', '#6CB7E8', '#8CCB6E'],
};

export const DEFAULT_LOOKS = {
  a: { kind: 'persona', head: 'ondulado', hair: '#C47A45', skin: '#F6CFB4', shirt: '#F2EFEA', shirt2: '#3B3346', pattern: 'liso', pants: '#4A5A8A', glasses: 'redondas', glassesColor: '#7A3B1E', beard: '', outfit: 'normal' },
  b: { kind: 'persona', head: 'rizado', hair: '#3A2620', skin: '#EBC0A0', shirt: '#4FB8E8', shirt2: '#1F3A7A', pattern: 'manchas', pants: '#5E6B3A', glasses: 'cuadradas', glassesColor: '#2A1F2D', beard: 'corta', outfit: 'normal' },
};

export const isPet = (l) => !!l && l.kind && l.kind !== 'persona';

export function randomLook(kind = 'persona', rnd = Math.random) {
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  if (kind !== 'persona') return { kind, fur: pick(OPTIONS.fur.slice(0, 6)), fur2: pick(OPTIONS.fur.slice(0, 6)) };
  return {
    kind, head: pick(OPTIONS.heads.slice(0, 14))[0], hair: pick(OPTIONS.hair.slice(0, 8)), skin: pick(OPTIONS.skin), shirt: pick(OPTIONS.shirt),
    shirt2: pick(OPTIONS.shirt), pattern: rnd() < 0.6 ? 'liso' : pick(OPTIONS.pattern)[0], pants: pick(OPTIONS.pants), shoes: pick(OPTIONS.shoes),
    glasses: rnd() < 0.3 ? pick(OPTIONS.glasses.slice(1, 3))[0] : '', glassesColor: pick(OPTIONS.glassesColor),
    beard: '', outfit: pick(OPTIONS.outfit)[0], hat: '', acc: rnd() < 0.25 ? pick(OPTIONS.acc)[0] : '', capColor: pick(OPTIONS.shirt.slice(2)),
  };
}

// Looks saved by the first version keep working.
export function normLook(l) {
  if (!l || isPet(l)) return l || {};
  const o = { ...l };
  if (o.head === 'gorra') { o.head = 'corto'; o.hat = o.hat || 'gorra'; }
  if (o.beard === true) o.beard = 'corta';
  if (!o.beard) o.beard = '';
  return o;
}

// ---------------------------------------------------------------- hair
// d: rows of fringe hanging below the hairline for each of the 12 face columns.
const FR = {
  picos: [3, 2, 1, 1, 0, 1, 1, 0, 1, 1, 2, 3], raya: [3, 2, 2, 1, 1, 1, 0, 0, 0, 0, 1, 3], cortina: [4, 3, 1, 1, 0, 0, 0, 0, 1, 1, 3, 4],
  recto: [3, 2, 1, 1, 1, 1, 1, 1, 1, 1, 2, 3], nada: [2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2], rizo: [3, 1, 1, 0, 1, 0, 1, 0, 1, 0, 1, 3],
};
const HAIR = {
  corto: { top: 5, fr: 'picos', len: 12 }, raya: { top: 5, fr: 'raya', len: 12 }, tupe: { top: 5, fr: 'nada', len: 12, quiff: 1 },
  despeinado: { top: 5, fr: 'picos', len: 12, spikes: 1 }, rizado: { top: 5, fr: 'rizo', len: 13, curly: 1 }, afro: { top: 4, fr: 'rizo', len: 14, afro: 1, curly: 1 },
  bob: { top: 5, fr: 'raya', len: 18, vol: 1 }, flequillo: { top: 5, fr: 'recto', len: 18, vol: 1 }, largo: { top: 5, fr: 'cortina', len: 24, vol: 0 },
  ondulado: { top: 5, fr: 'cortina', len: 23, vol: 1, wavy: 1 }, rizolargo: { top: 4, fr: 'rizo', len: 22, vol: 2, wavy: 1, curly: 1 },
  coleta: { top: 5, fr: 'raya', len: 12, pony: 1 }, moño: { top: 5, fr: 'cortina', len: 12, bun: 1 }, trenzas: { top: 5, fr: 'cortina', len: 13, braids: 1 },
  rapado: { top: 7, fr: 'nada', len: 11, buzz: 1 }, calvo: null, panuelo: { scarf: 1 },
};

function curls(g, pts, c) { for (const [x, y, r] of pts) g.d(x + 0.5, y + 0.5, r, c); }
function texture(g, st, H, x0, x1, y0, y1) {
  const D = dk(H), L = lt(H);
  if (st.curly) for (let y = y0, k = 0; y <= y1; y += 3, k++) for (let x = x0 + (k % 2 ? 0 : 2); x < x1; x += 4) { g.p(x, y, D).p(x + 1, y + 1, D).p(x + 2, y, D); if (k < 2) g.p(x + 1, y - 1, L); }
}

// Hair mass behind the shoulders (front view) or over the back (back view).
function longHair(g, st, H, y0, x0, x1) {
  const D = dk(H);
  for (let y = y0; y <= st.len; y++) {
    const w = st.wavy ? [0, 1, 1, 0][y % 4] : 0;
    const end = y > st.len - 2 ? y - st.len + 2 : 0;
    g.r(x0 - w + end, y, x1 - x0 + 1 + w * 2 - end * 2, 1, H);
  }
  for (let x = x0 + 2; x <= x1 - 1; x += 3) for (let y = y0 + 2; y < st.len - 1; y++) if (!st.wavy || (y + x) % 4 < 2) g.p(x, y, D);
}

function cap(g, st, H, view) {
  const D = dk(H), L = lt(H), t = st.top;
  if (st.buzz) {
    const [a, b] = view === 'side' ? [7, 16] : [6, 17];
    g.r(a + 2, t, b - a - 3, 1, H).r(a + 1, t + 1, b - a - 1, 1, H).r(a, t + 2, b - a + 1, 2, H);
    return;
  }
  const s = view === 'side' ? -1 : 0;
  g.r(8 + s, t, 8, 1, H).r(6 + s, t + 1, 12, 1, H).r(5, t + 2, 14 + s, 8 - t, H);
  g.r(8, t + 1, 4, 1, L).r(7, t + 2, 2, 2, L).p(6, t + 4, L);
  if (st.quiff) { if (view === 'side') g.r(12, 3, 6, 4, H).r(11, 4, 8, 3, H).r(13, 4, 4, 1, L); else g.r(8, 3, 9, 3, H).r(7, 4, 11, 3, H).r(9, 4, 5, 1, L); }
  if (st.spikes) { for (const [x, h] of [[5, 2], [8, 3], [11, 2], [14, 3], [17, 2]]) g.r(x, t + 1 - h, 1, h + 1, H).r(x + 1, t + 2 - h, 1, h, H); g.p(9, t, L).p(12, t + 1, L); }
  if (st.curly && !st.afro) { curls(g, [[6, 7, 2.4], [8, 5, 2.4], [12, 4, 2.6], [15, 5, 2.4], [view === 'side' ? 15 : 17, 7, 2.4], [5, 10, 1.8], [view === 'side' ? 16 : 18, 10, 1.6]], H); texture(g, st, H, 5, view === 'side' ? 15 : 17, 5, 10); }
  if (st.bun) { g.d(view === 'side' ? 8 : 12, 3, 3, H).r(view === 'side' ? 7 : 10, 2, 2, 1, L); g.r(view === 'side' ? 6 : 10, 5, 4, 1, D); }
}

function hairFront(g, st, H) {
  const D = dk(H);
  cap(g, st, H, 'front');
  const fr = FR[st.fr];
  for (let i = 0; i < 12; i++) { g.r(6 + i, 10, 1, fr[i], H); if (fr[i] && fr[i] > (fr[i + 1] || 0)) g.p(6 + i, 9 + fr[i], D); }
  g.r(5, 10, 1, Math.min(st.len, 13) - 9, H).r(18, 10, 1, Math.min(st.len, 13) - 9, H);
  if (st.len > 14) for (let y = 11; y <= Math.min(st.len, 21); y++) {
    const w = st.wavy ? [0, 1, 1, 0][y % 4] : 0, v = st.vol ? 1 : 0, e = y > st.len - 1 ? 1 : 0;
    g.r(5 - v - w + e, y, 2 + v + w - (y < 15 ? 0 : 0), 1, H).r(17, y, 2 + v + w - e, 1, H);
    if (y % 3 === 0) { g.p(5, y, D); g.p(18, y, D); }
  }
  if (st.braids) for (const x of [4, 18]) for (let y = 13; y < 24; y++) g.r(x, y, 2, 1, y % 3 === 2 ? D : H);
  if (st.braids) g.r(4, 23, 2, 1, '#E05A4F').r(18, 23, 2, 1, '#E05A4F');
}
function hairSide(g, st, H) {
  const D = dk(H);
  if (st.afro) { g.d(9, 9, 7.5, H); texture(g, st, H, 4, 13, 3, 14); }
  cap(g, st, H, 'side');
  if (st.buzz) { g.r(7, 11, 5, 3, H); return; }
  const fr = FR[st.fr];
  g.r(15, 10, 2, 1 + (fr[2] ? 1 : 0), H).r(13, 10, 2, fr[5] ? 2 : 1, H);
  g.r(5, 10, 6, 5, H).r(6, 15, 4, 2, H).r(11, 10, 1, 3, H).p(7, 16, D).p(9, 15, D).p(6, 13, D);
  if (st.len > 14) { for (let y = 11; y <= st.len; y++) { const w = st.wavy ? [0, 1, 1, 0][y % 4] : 0; g.r(4 - w, y, (y < 18 ? 7 : 5) + w, 1, H); if (y % 3) g.p(6, y, D); } if (st.vol) g.r(10, 12, 2, Math.min(6, st.len - 12), H); }
  if (st.pony) { g.r(2, 7, 3, 9, H).r(1, 9, 3, 6, H).r(3, 16, 1, 1, H).r(4, 8, 1, 2, '#E05A4F').p(2, 11, D).p(2, 13, D); }
  if (st.braids) { for (let y = 14; y < 24; y++) g.r(7, y, 3, 1, y % 3 === 2 ? D : H); g.r(7, 23, 3, 1, '#E05A4F'); }
}
function hairBack(g, st, H) {
  const D = dk(H);
  if (st.afro) { g.d(12, 9.5, 9, H); texture(g, st, H, 4, 19, 3, 15); }
  cap(g, st, H, 'back');
  if (st.buzz) { g.r(6, 10, 12, 6, H); return; }
  g.r(5, 10, 14, 5, H).r(6, 15, 12, 2, H).r(7, 17, 10, 1, D);
  for (const x of [8, 12, 15]) g.p(x, 13, D).p(x, 15, D);
  if (st.len > 14) longHair(g, st, H, 12, st.vol ? 4 : 5, st.vol ? 19 : 18);
  if (st.curly) texture(g, st, H, 5, 17, 7, Math.min(st.len, 20));
  if (st.pony) { g.r(10, 8, 4, 13, H).r(11, 21, 2, 1, H).r(10, 8, 4, 1, '#E05A4F').r(12, 11, 1, 9, D); }
  if (st.braids) for (const x of [6, 16]) { for (let y = 14; y < 24; y++) g.r(x, y, 2, 1, y % 3 === 2 ? D : H); g.r(x, 23, 2, 1, '#E05A4F'); }
}

function scarfHead(g, view, c) {
  const D = dk(c), L = lt(c);
  if (view === 'back') { g.r(8, 5, 8, 1, c).r(6, 6, 12, 1, c).r(5, 7, 14, 12, c).r(6, 19, 12, 2, c).r(8, 6, 4, 1, L).r(8, 12, 1, 7, D).r(15, 12, 1, 7, D); return; }
  if (view === 'side') { g.r(8, 5, 7, 1, c).r(6, 6, 10, 1, c).r(5, 7, 12, 3, c).r(5, 10, 8, 8, c).r(6, 18, 10, 3, c).r(13, 16, 3, 3, c).r(7, 7, 3, 1, L).r(8, 12, 1, 7, D).r(12, 10, 1, 7, D); return; }
  g.r(8, 5, 8, 1, c).r(6, 6, 12, 1, c).r(5, 7, 14, 3, c).r(5, 10, 3, 8, c).r(16, 10, 3, 8, c).r(6, 18, 12, 3, c).r(8, 17, 8, 1, c).r(8, 6, 4, 1, L).r(8, 10, 1, 7, D).r(15, 10, 1, 7, D).r(9, 19, 6, 1, D);
}

function hat(g, kind, view, c) {
  const D = dk(c), L = lt(c), side = view === 'side';
  switch (kind) {
    case 'gorra':
      g.r(8, 3, 8, 1, c).r(6, 4, 12, 1, c).r(5, 5, side ? 13 : 14, 4, c).r(8, 4, 3, 1, L).p(12, 2, D);
      if (side) g.r(13, 8, 8, 1, D).r(14, 9, 7, 1, D); else if (view === 'front') g.r(5, 8, 14, 1, D).r(4, 9, 16, 1, D).r(10, 5, 4, 2, '#FFFFFF'); else g.r(5, 8, 14, 1, D).r(10, 7, 4, 1, D);
      break;
    case 'gorro': g.d(12, 1.5, 1.6, '#FFFFFF').r(8, 3, 8, 1, c).r(6, 4, 12, 1, c).r(5, 5, 14, 3, c).r(5, 8, 14, 2, L).r(8, 4, 2, 3, L); for (let x = 6; x < 19; x += 2) g.r(x, 8, 1, 2, c); break;
    case 'paja': g.r(8, 2, 8, 1, '#F2D27E').r(7, 3, 10, 3, '#F2D27E').r(7, 6, 10, 1, c).r(3, 7, 18, 1, '#F2D27E').r(2, 8, 20, 1, '#DDB65C').r(9, 3, 3, 1, '#FBE7A8'); break;
    case 'boina': g.r(7, 3, 11, 1, c).r(5, 4, 15, 2, c).r(5, 6, 14, 2, c).r(6, 8, 12, 1, D).p(12, 2, c).r(8, 4, 4, 1, L); break;
    case 'corona': g.r(7, 5, 10, 3, '#F7CF4A').r(7, 7, 10, 1, '#D9A62E').p(7, 3, '#F7CF4A').p(7, 4, '#F7CF4A').r(11, 2, 2, 3, '#F7CF4A').p(16, 3, '#F7CF4A').p(16, 4, '#F7CF4A').r(11, 6, 2, 1, '#E05A4F').p(8, 6, '#4FB8E8').p(15, 6, '#4FB8E8'); break;
    case 'navidad': g.r(9, 2, 7, 1, '#E05A4F').r(7, 3, 11, 2, '#E05A4F').r(6, 5, 12, 3, '#E05A4F').r(16, 4, 4, 3, '#E05A4F').r(9, 3, 3, 1, '#F28A7E').r(5, 7, 14, 2, '#FFFFFF').d(20, 8, 1.8, '#FFFFFF'); break;
    default:
  }
}

// ---------------------------------------------------------------- face
function faceFront(g, L, o) {
  const S = L.skin, eyes = o.eyes || 'open';
  g.r(8, 8, 8, 1, S).r(7, 9, 10, 1, S).r(6, 10, 12, 7, S).r(7, 17, 10, 1, S).r(9, 18, 6, 1, dk(S, 0.86));
  g.r(5, 13, 1, 2, S).r(18, 13, 1, 2, S);
  if (L.head === 'calvo') g.r(7, 7, 10, 2, S).r(8, 6, 8, 1, S).r(9, 7, 3, 1, lt(S, 1.5));
  if (!L.beard) g.r(7, 15, 1, 1, '#F2A0A8').r(16, 15, 1, 1, '#F2A0A8');
  const lens = L.glasses && L.glasses !== 'sol';
  if (lens) for (const x of [8, 14]) g.r(x, 12, 2, 3, '#EAF6FB');
  if (eyes === 'open' && lens) g.r(9, 12, 1, 3, INK).r(14, 12, 1, 3, INK);
  else if (eyes === 'open') for (const x of [8, 14]) { g.r(x, 12, 2, 3, INK).p(x, 12, '#FFFFFF'); }
  else if (eyes === 'happy' && lens) for (const x of [8, 14]) g.r(x, 13, 2, 1, INK);
  else if (eyes === 'happy') for (const x of [8, 14]) { g.p(x - 1, 14, INK).r(x, 13, 2, 1, INK).p(x + 2, 14, INK); }
  else for (const x of [8, 14]) g.r(x, 14, 2, 1, INK);
  const m = dk(S, 0.62);
  if (o.mouth === 'open') g.r(11, 16, 2, 2, '#8E2F3C'); else if (eyes === 'happy') g.r(10, 16, 4, 1, m).r(11, 17, 2, 1, m); else g.r(11, 16, 2, 1, m);
  if (L.beard) {
    const B = mix(L.hair, S, 0.3);
    if (L.beard !== 'bigote') { g.r(6, 14, 1, 3, B).r(17, 14, 1, 3, B).r(7, 16, 1, 1, B).r(16, 16, 1, 1, B).r(9, 16, 6, 1, B).r(7, 17, 10, 1, B).r(8, 18, 8, 1, B).r(11, 17, 2, 1, dk(S, 0.8)); if (L.beard === 'larga') g.r(8, 18, 8, 3, B).r(9, 21, 6, 1, B); }
    else g.r(9, 16, 6, 1, B).p(8, 15, B).p(15, 15, B);
  }
  if (L.glasses) {
    const F = L.glassesColor || INK;
    for (const x of [7, 13]) {
      if (L.glasses === 'sol') g.r(x, 12, 4, 3, F).r(x, 11, 4, 1, F).p(x + 1, 12, lt(F, 1.6));
      else { const c = L.glasses === 'cuadradas' ? 0 : 1; g.r(x + c, 11, 4 - c * 2, 1, F).r(x + c, 15, 4 - c * 2, 1, F).r(x, 11 + c, 1, 5 - c * 2, F).r(x + 3, 11 + c, 1, 5 - c * 2, F); }
    }
    g.r(11, 13, 2, 1, F);
  }
}
function faceSide(g, L, o) {
  const S = L.skin, eyes = o.eyes || 'open';
  g.r(8, 8, 8, 1, S).r(7, 9, 10, 1, S).r(7, 10, 11, 7, S).r(8, 17, 9, 1, S).r(9, 18, 6, 1, dk(S, 0.86)).p(18, 14, S);
  if (L.head === 'calvo') g.r(7, 7, 10, 2, S).r(8, 6, 7, 1, S).r(9, 7, 3, 1, lt(S, 1.5));
  if (L.glasses && L.glasses !== 'sol') g.r(14, 12, 3, 3, '#EAF6FB');
  if (eyes === 'open') { if (L.glasses) g.r(15, 12, 1, 3, INK); else g.r(15, 12, 2, 3, INK).p(15, 12, '#FFFFFF'); } else if (eyes === 'happy') g.p(14, 14, INK).r(15, 13, 2, 1, INK).p(17, 14, INK); else g.r(15, 14, 2, 1, INK);
  if (!L.beard) g.p(14, 15, '#F2A0A8');
  g.r(16, 16, o.mouth === 'open' ? 1 : 2, o.mouth === 'open' ? 2 : 1, o.mouth === 'open' ? '#8E2F3C' : dk(S, 0.62));
  if (L.beard) { const B = mix(L.hair, S, 0.3); if (L.beard !== 'bigote') { g.r(11, 15, 1, 2, B).r(12, 17, 5, 1, B).r(15, 16, 1, 1, B).r(11, 17, 1, 1, B).r(11, 18, 6, 1, B).r(16, 16, 1, 1, dk(S, 0.75)); if (L.beard === 'larga') g.r(12, 18, 5, 3, B); } else g.r(14, 16, 4, 1, B); }
  if (L.glasses) { const F = L.glassesColor || INK; if (L.glasses === 'sol') g.r(14, 11, 4, 4, F).p(15, 12, lt(F, 1.6)); else g.r(14, 11, 4, 1, F).r(14, 15, 4, 1, F).r(13, 12, 1, 3, F).r(17, 12, 1, 3, F); g.r(11, 12, 3, 1, F); }
}

function headLayer(g, L, view, o) {
  const st = HAIR[L.head] === undefined ? HAIR.corto : HAIR[L.head], H = L.hair || '#3A2620';
  if (view === 'front' && st && st.afro) { g.d(12, 9.5, 9, H); texture(g, st, H, 4, 18, 3, 15); }
  if (view === 'front') faceFront(g, L, o); else if (view === 'side') faceSide(g, L, o);
  else { g.r(8, 8, 8, 1, L.skin).r(6, 9, 12, 8, L.skin).r(8, 17, 8, 2, dk(L.skin, 0.9)).r(5, 13, 1, 2, L.skin).r(18, 13, 1, 2, L.skin); if (L.head === 'calvo') g.r(7, 7, 10, 2, L.skin).r(8, 6, 8, 1, L.skin); }
  if (st && st.scarf) scarfHead(g, view, L.capColor || '#3FA39A');
  else if (st) {
    (view === 'front' ? hairFront : view === 'side' ? hairSide : hairBack)(g, st, H);
    if (view === 'side') g.r(11, 13, 2, 2, L.skin).p(11, 14, dk(L.skin));
  }
  // Glasses go over the fringe.
  if (L.hat && !(st && st.scarf)) { g.ctx.clearRect(0, 0, CW, 6); hat(g, L.hat, view, L.capColor || '#E05A4F'); }
  const A = L.accColor || L.capColor || '#E05A4F';
  if (L.acc === 'lazo' && view !== 'back') g.r(15, 4, 2, 3, A).r(18, 4, 2, 3, A).r(17, 5, 1, 1, dk(A));
  if (L.acc === 'flor' && view !== 'back') g.p(17, 7, A).p(16, 8, A).p(18, 8, A).p(17, 9, A).p(17, 8, '#F7CF4A');
  if (L.acc === 'cascos') { if (view === 'side') g.r(10, 3, 2, 9, INK).r(9, 11, 4, 5, A); else g.r(7, 3, 10, 1, INK).r(5, 4, 2, 2, INK).r(17, 4, 2, 2, INK).r(4, 6, 1, 6, INK).r(19, 6, 1, 6, INK).r(3, 11, 2, 4, A).r(19, 11, 2, 4, A); }
}

// ---------------------------------------------------------------- body
function geometry(L, o) {
  const kid = L.size === 'peque';
  const leg = kid ? 3 : 5, tor = kid ? 5 : 6, sit = o.act === 'sit' || o.sit;
  const legTop = FEET - leg, torTop = legTop - tor + (sit ? 1 : 0);
  return { kid, leg, tor, legTop, torTop, sit, dy: torTop - 19 };
}

function pattern(g, L, x, y, w, h, back) {
  const c = L.shirt2 || INK, p = L.pattern;
  if (!p || p === 'liso') return;
  if (p === 'rayas') for (let j = 1; j < h; j += 2) g.r(x, y + j, w, 1, c);
  if (p === 'cuadros') { for (let i = 1; i < w; i += 3) g.r(x + i, y, 1, h, c); for (let j = 1; j < h; j += 3) g.r(x, y + j, w, 1, c); }
  if (p === 'lunares') for (let j = 0; j < h; j += 2) for (let i = (j % 4 ? 2 : 0); i < w; i += 4) g.p(x + i, y + j, c);
  if (p === 'manchas') for (const [i, j] of [[1, 1], [2, 1], [5, 0], [7, 2], [8, 2], [3, 3], [4, 4], [9, 4], [0, 4], [6, 4]]) if (i < w && j < h) g.p(x + i, y + j, c);
  if (p === 'corazon' && !back) { const m = x + Math.floor(w / 2) - 2; g.p(m, y + 1, c).p(m + 1, y + 1, c).p(m + 3, y + 1, c).p(m + 4, y + 1, c).r(m, y + 2, 5, 1, c).r(m + 1, y + 3, 3, 1, c).p(m + 2, y + 4, c); }
}

const LONG = new Set(['sudadera', 'traje', 'abrigo']);

function bodyFB(g, L, o, G, view) {
  const C = L.shirt, D = dk(C), P = L.pants || '#4A5A8A', S = L.skin, Sd = dk(S, 0.86), shoe = L.shoes || '#6B4A3A';
  const t = G.torTop, back = view === 'back', of = L.outfit || 'normal';
  const bare = of === 'vestido' || of === 'falda';
  // legs
  if (G.sit) {
    const k = G.legTop + 1;
    g.r(8, k, 8, 2, bare ? S : P).r(8, k + 2, 3, G.leg - 3, bare || of === 'corto' ? S : dk(P)).r(13, k + 2, 3, G.leg - 3, bare || of === 'corto' ? S : dk(P)).r(8, FEET - 2, 3, 2, shoe).r(13, FEET - 2, 3, 2, shoe).r(8, k, 8, 1, bare ? S : lt(P, 1.15));
  } else for (const [x, up] of [[8, o.act === 'walk' && o.f === 0 ? 1 : 0], [13, o.act === 'walk' && o.f === 1 ? 1 : 0]]) {
    const h = G.leg - 1 - up;
    g.r(x, G.legTop, 3, h, bare ? S : P);
    if (!bare) g.r(x === 8 ? x + 2 : x, G.legTop, 1, h, dk(P));
    if (of === 'corto') g.r(x, G.legTop + 2, 3, h - 2, S);
    g.r(x, G.legTop + h - 1, 3, 2, shoe).r(x, G.legTop + h - 1, 3, 1, lt(shoe));
  }
  // torso
  g.r(8, t, 8, 1, C).r(7, t + 1, 10, G.tor - 1, C);
  if (!bare && of !== 'abrigo') g.r(8, G.legTop + (G.sit ? 1 : 0) - 0, 8, 1, P);
  if (of !== 'traje' && of !== 'peto' && of !== 'abrigo') pattern(g, L, 7, t + 1, 10, G.tor - 1, back);
  g.r(7, t + G.tor - 1, 10, 1, D);
  if (!back) g.r(11, t, 2, 1, Sd);
  if (of === 'sudadera') { if (back) g.r(8, t, 8, 3, D).r(9, t + 2, 6, 1, dk(C, 0.65)); else g.r(8, t, 8, 1, D).r(10, t + 1, 1, 2, '#FFFFFF').r(13, t + 1, 1, 2, '#FFFFFF').r(9, t + 4, 6, 1, D); }
  if (of === 'traje' && !back) g.r(10, t, 4, 1, '#FFFFFF').r(11, t + 1, 2, 2, '#FFFFFF').r(11, t + 1, 1, 4, L.shirt2 || '#E05A4F').r(12, t + 1, 1, 3, L.shirt2 || '#E05A4F').p(9, t + 1, D).p(14, t + 1, D);
  if (of === 'peto') { g.r(8, t + 2, 8, G.tor - 2, P); g.p(8, t + 1, P).p(15, t + 1, P).p(8, t, P).p(15, t, P); if (!back) g.r(10, t + 3, 4, 2, dk(P)).p(8, t + 2, '#F7CF4A').p(15, t + 2, '#F7CF4A'); }
  if (of === 'falda') { const y = t + G.tor - 1; g.r(7, y, 10, 1, P).r(6, y + 1, 12, 2, P).r(6, y + 2, 12, 1, dk(P)); }
  if (of === 'vestido') { const y = t + 4; g.r(7, y, 10, 1, dk(C)).r(6, y + 1, 12, 2, C).r(5, y + 3, 14, 2, C).r(5, y + 4, 14, 1, D); if (L.pattern && L.pattern !== 'liso') for (let i = 6; i < 18; i += 3) g.p(i, y + 2 + (i % 2), L.shirt2 || INK); }
  if (of === 'abrigo') { const y = t + G.tor - 1; g.r(6, y, 12, G.sit ? 2 : 4, C).r(6, y + (G.sit ? 1 : 3), 12, 1, D); if (!back) { g.r(12, t + 1, 1, G.tor + (G.sit ? 0 : 2), D).p(10, t + 2, '#F7CF4A').p(10, t + 4, '#F7CF4A').r(8, t, 3, 1, D).r(13, t, 3, 1, D); } }
  // arms
  if (o.arms !== 'none') {
    const swing = o.act === 'walk' ? (o.f === 0 ? 1 : -1) : 0;
    for (const [x, s] of [[5, swing], [17, -swing]]) {
      if (o.act === 'cheer' || (o.arm === 'up' && x === 17)) continue;
      const y = t + 1 + (s < 0 ? 0 : 0), h = 5 - (s < 0 ? 1 : 0);
      g.r(x, y, 2, h, C).r(x === 5 ? 6 : 17, y + 1, 1, h - 1, D);
      if (!LONG.has(of)) g.r(x, y + 2, 2, h - 2, S).r(x === 5 ? 6 : 17, y + 3, 1, h - 3, Sd); else g.r(x, y + h - 1, 2, 1, S);
    }
  }
  if (L.acc === 'mochila') { const A = L.accColor || L.capColor || '#E05A4F'; if (back) g.b(7, t + 1, 10, 6, A).r(8, t + 3, 8, 1, dk(A)).r(10, t + 4, 4, 2, lt(A)); else g.r(8, t, 1, 5, A).r(15, t, 1, 5, A); }
  if (L.acc === 'collar' && !back) g.p(10, t + 1, '#F7CF4A').p(13, t + 1, '#F7CF4A').r(11, t + 2, 2, 1, '#F7CF4A');
}

function bodySide(g, L, o, G) {
  const C = L.shirt, D = dk(C), P = L.pants || '#4A5A8A', S = L.skin, shoe = L.shoes || '#6B4A3A', of = L.outfit || 'normal';
  const bare = of === 'vestido' || of === 'falda', t = G.torTop, leg = bare ? S : P, low = bare || of === 'corto' ? S : P;
  if (G.sit) {
    const k = G.legTop + 1;
    g.r(9, k, 8, G.kid ? 2 : 3, leg).r(14, k + 2, 3, FEET - k - 3, low).r(14, FEET - 2, 4, 2, shoe).r(9, k + (G.kid ? 1 : 2), 5, 1, dk(leg));
    if (bare) g.r(8, k - 1, 8, 2, of === 'falda' ? P : C);
  } else if (o.act === 'walk' && o.f === 0) {
    g.r(8, G.legTop, 3, G.leg - 2, dk(leg)).r(7, FEET - 3, 3, 2, dk(shoe)).r(12, G.legTop, 3, G.leg - 1, leg).r(13, FEET - 2, 4, 2, shoe);
  } else {
    g.r(10, G.legTop, 4, G.leg - 1, leg).r(10, FEET - 2, 5, 2, shoe).r(10, G.legTop, 1, G.leg - 2, dk(leg));
    if (of === 'corto') g.r(10, G.legTop + 2, 4, 1, S);
  }
  g.r(9, t, 5, 1, C).r(8, t + 1, 7, G.tor - 1, C).r(8, t + 1, 1, G.tor - 1, D);
  if (!['traje', 'peto', 'abrigo'].includes(of)) pattern(g, L, 8, t + 1, 7, G.tor - 1, true);
  if (of === 'peto') g.r(9, t + 2, 6, G.tor - 2, P);
  if (of === 'sudadera') g.r(7, t, 3, 3, D);
  if (of === 'traje') g.r(14, t + 1, 1, 3, '#FFFFFF');
  if (!G.sit) {
    if (of === 'vestido') g.r(8, t + 4, 7, 2, C).r(7, t + 6, 9, 3, C).r(7, t + 8, 9, 1, D);
    if (of === 'falda') g.r(8, t + G.tor - 1, 7, 1, P).r(7, t + G.tor, 9, 2, P);
    if (of === 'abrigo') g.r(8, t + G.tor - 1, 7, 4, C).r(8, t + G.tor + 2, 7, 1, D);
  }
  if (L.acc === 'mochila') { const A = L.accColor || L.capColor || '#E05A4F'; g.b(4, t + 1, 5, 6, A).r(5, t + 3, 3, 1, dk(A)); }
}

// Arms that go over the head or hold something.
function armsLayer(g, L, o, G, view) {
  const C = L.shirt, D = dk(C), S = L.skin, long = LONG.has(L.outfit), t = G.torTop, sl = long ? C : S;
  if (o.act === 'cheer' && view !== 'side') {
    const k = o.f ? 1 : 0;
    for (const x of [3, 19]) g.r(x, t - 4 - k, 2, 6 + k, sl).r(x === 3 ? 4 : 18, t + 1, 2, 2, C).r(x, t - 6 - k, 2, 2, S);
    return;
  }
  if (view === 'side') {
    if (o.item || o.act === 'reach') {
      const up = o.sip ? -3 : 0;
      g.r(11, t + 1, 3, 2, C).r(12, t + 2, 4, 2, sl).r(15, t + 2 + up, 2, 2 - up, sl).r(16, t + 1 + up, 2, 2, S);
      if (o.item) drawItem(g, o.item, 17, t + 1 + up, 'side');
    } else {
      const s = o.act === 'walk' ? (o.f === 0 ? 2 : -1) : 0;
      if (o.act === 'cheer') g.r(12, t - 5, 2, 7, sl).r(12, t - 7, 2, 2, S);
      else g.r(10, t + 1, 3, 2, D).r(11, t + 1, 1, 2, lt(C, 1.1)).r(11, t + 1, 2, 2, dk(C, 0.9)).r(11 + s, t + 3, 2, 2, long ? dk(C, 0.9) : S).r(11 + s, t + 5, 2, 1, S).r(10 + s, t + 3, 1, 2, D);
    }
    return;
  }
  if (o.item && view === 'front') {
    const up = o.sip ? -2 : 0;
    g.r(17, t + 1, 2, 3, C).r(16, t + 3 + up, 2, 2 - up, sl).r(15, t + 2 + up, 2, 2, S);
    drawItem(g, o.item, 15, t + 2 + up, 'front');
  }
}

// ---------------------------------------------------------------- pets (fills only, outline is automatic)
const PETS = {
  perro: {
    front: [['.dd........dd.', 'dddDDDDDDDDddd', 'dddDDDDDDDDddd', 'dddDEDDDDEDddd', '.ddDEDWWDEDdd.', '...DDWNNWDD...', '...DDWWWWDD...', '....DWTTWD....', '....RRRRRR....', '...DDDWWDDD...', '...DDWWWWDD...', '..DDDWWWWDDD..', '..DDDDWWDDDD..', '..WWD.DD.DWW..']],
    side: [['...........dd....', '..........dDDDD..', 'D.........dDDEDD.', 'DD........dDDDDNN', '.DDDDDDDDDRDDWWW.', '..DDDdddDDRDDWW..', '..DDDdddDDRDD....', '..DDDDDDDDDD.....', '..DDWWWWDDDD.....', '..DD.....DDD.....', '..DD......DD.....', '..WW......WW.....'],
      ['...........dd....', 'DD........dDDDD..', '.D........dDDEDD.', '.DD.......dDDDDNN', '..DDDDDDDDRDDWWW.', '..DDDdddDDRDDWW..', '..DDDdddDDRDD....', '..DDDDDDDDDD.....', '..DDWWWWDDDD.....', '...DD...DDDD.....', '....DD..D.DD.....', '....WW.WW..WW....']],
  },
  gato: {
    front: [['D..........D', 'DD........DD', 'DPDDddddDDPD', 'DDDDDddDDDDD', 'DDEDDDDDDEDD', 'DDEDDPPDDEDD', 'WDDDWWWWDDDW', '.DDDWWWWDDD.', '...RRRRRR...', '..DDDWWDDD..', '..DDWWWWDD.D', '.DDDWWWWDDDD', '.DDDDWWDDDD.', '.WWD.DD.DWW.']],
    side: [['D................', 'D..........D..D..', 'DD.........DDDD..', '.D.........DDDDD.', '.D.........DDDED.', '.DDDDdDdDDRDDDDP.', '..DDDdDdDDRDDWW..', '..DDDDDDDDDDD....', '..DDDDDDDDDD.....', '..DD.....DD......', '..DD.....DD......', '..WW.....WW......'],
      ['.DD..............', 'DD.........D..D..', 'D..........DDDD..', 'D..........DDDDD.', 'DD.........DDDED.', '.DDDDdDdDDRDDDDP.', '..DDDdDdDDRDDWW..', '..DDDDDDDDDDD....', '..DDDDDDDDDD.....', '...DD...DDDD.....', '....DD.DD..DD....', '....WW.WW..WW....']],
  },
  conejo: {
    front: [['..DD....DD..', '.DPD....DPD.', '.DPD....DPD.', '.DPD....DPD.', '..DDDDDDDD..', '.DDDDDDDDDD.', '.DEDDDDDDED.', '.DEDDPPDDED.', '.DDDWWWWDDD.', '..DDDWWDDD..', '.DDDWWWWDDD.', '.DDWWWWWWDD.', '.DDDWWWWDDD.', '.WWWD..DWWW.']],
    side: [['......DD.DD....', '......DPDDP....', '......DPDDP....', '......DDDDD....', '......DDDDDD...', '..DDDDDDDDED...', '.DDDDDDDDDDDP..', '.DDDDDDDDDDD...', 'WWDDDDDDDDD....', 'WWDDDDDWWD.....', '.DDDDDDWW......', '..WWWW.WW......'],
      ['..DDDDDD.......', '..DPPPDDDDD....', '...DDDDDDDDD...', '..DDDDDDDDEDP..', '.DDDDDDDDDDD...', 'WWDDDDDDDDD....', 'WWDDDDDWWD.....', '..DDD...WWW....', '.WW............']],
  },
  pajaro: {
    front: [['...dd...', '..DDDD..', '.DDDDDD.', '.DEDDED.', '.DDYYDD.', '.dWWWWd.', '.dWWWWd.', '.dWWWWd.', '..DWWD..', '..Y..Y..']],
    side: [['.....dd..', '....DDDD.', '....DDEDY', '.d.DDDDD.', '.dddDDWW.', '..dddDWW.', 'd.DDDDW..', '.DDDDW...', '...Y.Y...'], ['.dd..dd..', '.ddd.DDD.', '..dddDEDY', '..DdddDD.', '.DDDDDWW.', 'DDDDDWW..', 'D.DDWW...', '.........']],
  },
};
function petCanvas(L, o) {
  const set = PETS[L.kind] || PETS.perro, fur = L.fur || '#E2A65E';
  const fr = o.view === 'side' ? set.side : set.front, rows = fr[(o.f || 0) % fr.length];
  const pal = { D: fur, d: L.fur2 && L.fur2 !== fur ? L.fur2 : dk(fur, 0.72), E: INK, N: INK, W: lt(fur, 1.7), R: L.capColor || '#E05A4F', P: '#F2A0A8', T: '#F27BA0', Y: '#F59A3C' };
  const w = rows[0].length, sleepy = o.eyes === 'closed' || o.eyes === 'happy';
  return cached('pet' + JSON.stringify([L, o]), CW, CH, (g) => {
    const x = Math.floor((CW - w) / 2), y = FEET - rows.length - (o.act === 'cheer' && o.f ? 2 : 0) - (o.lift || 0);
    g.s(x, y, sleepy ? rows.map((r, i) => (r.includes('E') && rows[i - 1]?.includes('E') === false && rows[i + 1]?.includes('E') ? r.replace(/E/g, 'D') : r)) : rows, pal);
  });
}

// ---------------------------------------------------------------- public API
export const lookKey = (look) => JSON.stringify(look || {});

// o: { view, act: stand|walk|sit|cheer, f: 0|1, item, sip, eyes: open|closed|happy, mouth, bob, flip }
export function charCanvas(look, o = {}) {
  const L = normLook(look), view = o.view || 'front';
  if (isPet(L)) { const c = petCanvas(L, { view: view === 'back' ? 'front' : view, act: o.act, f: o.f, eyes: o.eyes }); return o.flip ? flipped('pet' + JSON.stringify([L, view, o]), c) : c; }
  const { flip, ...rest } = o, key = 'ch' + JSON.stringify([L, rest]);
  const c = cached(key, CW, CH, (_, ctx) => {
    const G = geometry(L, o), st = HAIR[L.head];
    const layer = (fn) => { const [cv, cx] = canvas(CW, CH); fn(pen(cx), cx); outline(cv); ctx.drawImage(cv, 0, 0); };
    const hy = G.dy + (o.bob ? 1 : 0);
    if (view === 'front' && st && st.len > 14) layer((g, cx) => { cx.translate(0, hy); longHair(g, { ...st, len: Math.min(st.len, 23) }, dk(L.hair, 0.88), 9, st.vol ? 4 : 5, st.vol ? 19 : 18); });
    if (view === 'front' && st && st.pony) layer((g, cx) => { cx.translate(0, hy); g.r(18, 8, 3, 9, dk(L.hair, 0.9)).r(20, 10, 1, 6, dk(L.hair, 0.9)); });
    layer((g) => { (view === 'side' ? bodySide : bodyFB)(g, L, o, G, view); if (view === 'side' && !o.item && o.act !== 'cheer') armsLayer(g, L, o, G, view); });
    if (L.acc === 'bufanda') layer((g) => { const A = L.accColor || L.capColor || '#E05A4F', t = G.torTop; g.r(7, t - 1, view === 'side' ? 8 : 10, 3, A).r(view === 'side' ? 8 : 8, t + 2, 2, 3, A).r(8, t, 6, 1, dk(A)); });
    layer((g, cx) => { cx.translate(0, hy); headLayer(g, L, view, o); });
    if (o.item || o.act === 'cheer') layer((g) => armsLayer(g, L, o, G, view));
  }, { ink: false });
  return flip ? flipped(key, c) : c;
}

export function drawLook(ctx, look, x = 0, y = 0, o = {}) { if (look) ctx.drawImage(charCanvas(look, o), x, y); }

// mode 'bust' → 24×24 portrait, 'full' → the whole 24×32 cell.
export function spriteURL(look, scale = 4, mode = 'bust', o = {}) {
  const full = mode === 'full', oy = full ? 0 : isPet(look) ? 8 : look?.size === 'peque' ? 6 : 3;
  return toURL('spr' + mode + lookKey(look) + JSON.stringify(o), CW, full ? CH : 24, (ctx) => ctx.drawImage(charCanvas(look, o), 0, -oy), scale);
}
