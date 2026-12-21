// 16×16 front-facing character sprites built from a "look" description.
import { INK, stamp, shade, toURL, px } from './core.js';

const HEADS = {
  corto: [
    '................',
    '.....KKKKKK.....',
    '...KKHHHHHHKK...',
    '..KHHLLHHHHHHK..',
    '..KHHHHHHHHHHK..',
    '..KHSHHSSHHSHK..',
    '..KSSESSSSESSK..',
    '..KSSESSSSESSK..',
    '..KSpSSSSSSpSK..',
    '...KKSSSSSSKK...',
  ],
  largo: [
    '................',
    '.....KKKKKK.....',
    '...KKHHHHHHKK...',
    '..KHHLLHHHHHHK..',
    '..KHHHHHHHHHHK..',
    '..KHHHSSSSHHHK..',
    '..KHSESSSSESHK..',
    '..KhSESSSSEShK..',
    '..KHpSSSSSSpHK..',
    '..KHKKSSSSKKHK..',
  ],
  ondulado: [
    '................',
    '.....KKKKKK.....',
    '...KKHHHHHHKK...',
    '..KHHLLHHHhHHK..',
    '..KHhHHHHHHHHK..',
    '..KHHHSSSSHhHK..',
    '..KHSESSSSESHK..',
    '.KHhSESSSSEShHK.',
    '.KHHpSSSSSSpHHK.',
    '.KHhKKSSSSKKhHK.',
  ],
  moño: [
    '......KKKK......',
    '.....KHHLHK.....',
    '...KKKHHHHKKK...',
    '..KHHLLHHHHHHK..',
    '..KHHHHHHHHHHK..',
    '..KHSHHSSHHSHK..',
    '..KSSESSSSESSK..',
    '..KSSESSSSESSK..',
    '..KSpSSSSSSpSK..',
    '...KKSSSSSSKK...',
  ],
  rizado: [
    '....KKKKKKKK....',
    '...KHHLHHHLHK...',
    '..KHLHHHLHHHHK..',
    '..KHHHHHHHHLHK..',
    '..KHHHhHHHhHHK..',
    '..KHHSHHSHHSHK..',
    '..KSSESSSSESSK..',
    '..KSSESSSSESSK..',
    '..KSpSSSSSSpSK..',
    '...KKSSSSSSKK...',
  ],
  despeinado: [
    '....KK.KK.KK....',
    '...KHHKHHKHHK...',
    '..KHHHHHHHHHHK..',
    '..KHHLLHHHHHHK..',
    '..KHHHHHHHHHHK..',
    '..KHSHHSSHHSHK..',
    '..KSSESSSSESSK..',
    '..KSSESSSSESSK..',
    '..KSpSSSSSSpSK..',
    '...KKSSSSSSKK...',
  ],
  gorra: [
    '................',
    '.....KKKKKK.....',
    '...KKAAAAAAKK...',
    '..KAAAAAWWAAAK..',
    '..KAAAAAAAAAAK..',
    '..KKKKKKKKKKKKKK',
    '..KHSSSSSSSSHK..',
    '..KSSESSSSESSK..',
    '..KSpESSSSEpSK..',
    '...KKSSSSSSKK...',
  ],
};

const BODIES = {
  normal: [
    '...KCCCSSCCCK...',
    '..KCCCCCCCCCCK..',
    '..KcCCCCCCCCcK..',
    '..KSKPPPPPPKSK..',
    '...KPPPKKPPPK...',
    '...KKKK..KKKK...',
  ],
  pelo: [
    '..KhCCCSSCCChK..',
    '..KHCCCCCCCCHK..',
    '..KcCCCCCCCCcK..',
    '..KSKPPPPPPKSK..',
    '...KPPPKKPPPK...',
    '...KKKK..KKKK...',
  ],
  ondas: [
    '.KhHCCCSSCCCHhK.',
    '.KHhCCCCCCCChHK.',
    '..KHCCCCCCCCHK..',
    '..KSKPPPPPPKSK..',
    '...KPPPKKPPPK...',
    '...KKKK..KKKK...',
  ],
  vestido: [
    '...KCCCSSCCCK...',
    '..KCCCCCCCCCCK..',
    '..KcCCCCCCCCcK..',
    '..KSKCCCCCCKSK..',
    '...KccccccccK...',
    '....KSK..KSK....',
  ],
};

const DOG = [
  '................', '................', '...KKK....KKK...', '..KdDDKKKKDDdK..',
  '..KdDDDDDDDDdK..', '..KdDEDDDDEDdK..', '..KdDDDDDDDDdK..', '...KDDWWWWDDK...',
  '...KDWWKKWWDK...', '....KWWWWWWK....', '....KRRRRRRK....', '...KDDDWWDDDK...',
  '...KDDDWWDDDK...', '...KDDWWWWDDK...', '...KWWKKKKWWK...', '....KK....KK....',
];
const CAT = [
  '................', '...KK......KK...', '...KDK....KDK...', '...KDDKKKKDDK...',
  '..KDDDDDDDDDDK..', '..KDDEDDDDEDDK..', '..KDDEDDDDEDDK..', '..KDDDDPPDDDDK..',
  '...KDWWWWWWDK...', '....KKDDDDKK....', '....KRRRRRRK....', '...KDDDWWDDDK...',
  '...KDDDWWDDDKK..', '...KDDWWWWDDKDK.', '...KWWKKKKWWKK..', '....KK....KK....',
];

const GLASSES = {
  redondas: ['SFSSSSFS', 'FEFFFFEF', 'SFSSSSFS'],
  cuadradas: ['FFFSSFFF', 'GEGFFGEG', 'FFFSSFFF'],
};

export const OPTIONS = {
  heads: [['corto', 'Corto'], ['largo', 'Largo'], ['ondulado', 'Ondas'], ['moño', 'Moño'], ['rizado', 'Rizos'], ['despeinado', 'Pelo loco'], ['gorra', 'Gorra']],
  skin: ['#FBE0CB', '#F6CFB4', '#EBC0A0', '#D9A47C', '#B57B55', '#8A5536'],
  hair: ['#2B2233', '#3A2620', '#6B4A3A', '#A0463C', '#C47A45', '#E0A95E', '#F2D27E', '#CFCBD6', '#5B7FD0', '#F27BA0'],
  shirt: ['#E4E1E3', '#2A1F2D', '#E05A4F', '#F2B84B', '#6BB05A', '#3FA39A', '#4FB8E8', '#5B7FD0', '#8E6CC8', '#F27BA0'],
  pants: ['#4A5A8A', '#2A1F2D', '#4A3B5C', '#5E6B3A', '#8A5A3C', '#C9B48A', '#E4E1E3'],
  pattern: [['liso', 'Liso'], ['rayas', 'Rayas'], ['manchas', 'Manchas']],
  glasses: [['', 'Sin gafas'], ['redondas', 'Redondas'], ['cuadradas', 'Cuadradas']],
  glassesColor: ['#2A1F2D', '#7A3B1E', '#C9A04E', '#B8443D'],
  outfit: [['normal', 'Pantalón'], ['vestido', 'Vestido']],
  fur: ['#E2A65E', '#F6EBDD', '#8A5A3C', '#3A2E2E', '#C9C2B8', '#E58A3A'],
};

export const DEFAULT_LOOKS = {
  a: { kind: 'persona', head: 'ondulado', hair: '#C47A45', skin: '#F6CFB4', shirt: '#E4E1E3', shirt2: '#2A1F2D', pattern: 'liso', pants: '#4A5A8A', glasses: 'redondas', glassesColor: '#7A3B1E', beard: false, outfit: 'normal' },
  b: { kind: 'persona', head: 'rizado', hair: '#3A2620', skin: '#EBC0A0', shirt: '#4FB8E8', shirt2: '#1F3A7A', pattern: 'manchas', pants: '#5E6B3A', glasses: 'cuadradas', glassesColor: '#2A1F2D', beard: true, outfit: 'normal' },
};

export function randomLook(kind = 'persona') {
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  if (kind !== 'persona') return { kind, fur: pick(OPTIONS.fur) };
  return {
    kind, head: pick(OPTIONS.heads)[0], hair: pick(OPTIONS.hair), skin: pick(OPTIONS.skin), shirt: pick(OPTIONS.shirt),
    shirt2: pick(OPTIONS.shirt), pattern: Math.random() < 0.7 ? 'liso' : pick(OPTIONS.pattern)[0], pants: pick(OPTIONS.pants),
    glasses: Math.random() < 0.3 ? pick(OPTIONS.glasses.slice(1))[0] : '', glassesColor: pick(OPTIONS.glassesColor),
    beard: Math.random() < 0.2, outfit: Math.random() < 0.15 ? 'vestido' : 'normal', capColor: pick(OPTIONS.shirt),
  };
}

function rowsFor(look) {
  const head = HEADS[look.head] || HEADS.corto;
  let body = BODIES.normal;
  if (look.outfit === 'vestido') body = BODIES.vestido;
  else if (look.head === 'largo') body = BODIES.pelo;
  else if (look.head === 'ondulado') body = BODIES.ondas;
  const rows = head.concat(body).map((r) => r.split(''));
  if (look.glasses && GLASSES[look.glasses]) {
    GLASSES[look.glasses].forEach((g, k) => {
      for (let i = 0; i < 8; i++) {
        const o = rows[6 + k][4 + i];
        rows[6 + k][4 + i] = g[i] === 'S' ? (o === 'E' ? 'S' : o) : g[i];
      }
    });
  }
  if (look.beard) {
    rows[8][3] = rows[8][3] === 'S' ? 'B' : rows[8][3];
    rows[8][12] = rows[8][12] === 'S' ? 'B' : rows[8][12];
    for (let i = 4; i < 12; i++) if (rows[8][i] === 'p') rows[8][i] = 'S';
    for (let i = 5; i < 11; i++) if (rows[9][i] === 'S') rows[9][i] = (i === 7 || i === 8) ? 'm' : 'B';
  }
  return rows.map((r) => r.join(''));
}

export function drawLook(ctx, look, x = 0, y = 0) {
  if (!look) return;
  if (look.kind === 'perro' || look.kind === 'gato') {
    const fur = look.fur || '#E2A65E';
    const dark = shade(fur, 0.72);
    stamp(ctx, x, y, look.kind === 'perro' ? DOG : CAT, {
      K: INK, D: fur, d: dark, E: INK, W: '#FFF6E3', R: '#E05A4F', P: '#F27BA0',
    });
    return;
  }
  const H = look.hair, C = look.shirt;
  const pal = {
    K: INK, H, L: shade(H, 1.35), h: shade(H, 0.78), S: look.skin, p: '#F2A0A8', E: INK,
    C, c: shade(C, 0.82), P: look.pants, A: look.capColor || '#E05A4F', W: '#FFFFFF',
    F: look.glassesColor || INK, B: shade(H, 1.25), m: shade(look.skin, 0.8), G: '#DDEFF8',
  };
  const rows = rowsFor(look);
  stamp(ctx, x, y, rows, pal);
  if (look.pattern && look.pattern !== 'liso' && look.outfit !== 'vestido') {
    const c2 = look.shirt2 || INK;
    const spots = look.pattern === 'rayas'
      ? [[4, 11], [5, 11], [6, 11], [7, 11], [8, 11], [9, 11], [10, 11], [11, 11], [4, 12], [11, 12]].filter(([, r]) => r === 11)
      : [[4, 11], [6, 12], [9, 11], [10, 12], [5, 10], [11, 11], [7, 12]];
    for (const [cx, cy] of spots) {
      const ch = rows[cy][cx];
      if (ch === 'C' || ch === 'c') px(ctx, x + cx, y + cy, c2);
    }
  }
}

export const lookKey = (look) => JSON.stringify(look || {});

export function spriteURL(look, scale = 4) {
  return toURL('spr' + lookKey(look), 16, 16, (ctx) => drawLook(ctx, look), scale);
}
