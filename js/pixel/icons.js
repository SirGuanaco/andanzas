// 12×12 pixel icons (plan types, tabs, UI).
import { INK, stamp, toURL } from './core.js';

const P = { K: INK, W: '#E8E4F0', L: '#FFFFFF', m: '#C9C2D8', Y: '#F7CF4A', R: '#E05A4F', O: '#F59A3C', P: '#8E6CC8', M: '#7C8FB8', G: '#6BB05A', B: '#E86A5C', N: '#F27BA0' };

const ICONS = {
  cena: [['............', '.....KK.....', '....KKKK....', '...KWWWWK...', '..KWLWWWWK..', '.KWLWWWWWWK.', '.KWWWWWWWWK.', '.KWWWWWWWmK.', 'KKKKKKKKKKKK', '.KYYYYYYYYK.', '..KKKKKKKK..', '............'], {}],
  copas: [['........RR..', '.KKKKKKKRRK.', '.KOOOOOOOOK.', '..KOLOOOOK..', '...KOOOOK...', '....KOOK....', '.....KK.....', '.....KK.....', '.....KK.....', '...KKKKKK...', '............', '............'], {}],
  cine: [['............', 'KKKKKKKKKKKK', 'KWWKKWWKKWWK', 'KKKKKKKKKKKK', 'KPPPPPPPPPPK', 'KPLLLLLLLLPK', 'KPPPPPPPPPPK', 'KPLLLLLPPPPK', 'KPPPPPPPPPPK', 'KKKKKKKKKKKK', '............', '............'], {}],
  naturaleza: [['............', '.....KK.....', '....KWWK....', '...KWWWWK...', '..KMMWWMMK..', '..KMMMMMMK..', '.KMMMMMMMMK.', '.KMMMmMMMMK.', 'KMMMmmMMMMMK', 'KGGGGGGGGGGK', 'KKKKKKKKKKKK', '............'], {}],
  viaje: [['....KKKK....', '....K..K....', '.KKKKKKKKKK.', '.KBYBBBBYBK.', '.KBYBBBBYBK.', '.KBYBBBBYBK.', '.KYYYYYYYYK.', '.KBYBBBBYBK.', '.KBYBBBBYBK.', '.KKKKKKKKKK.', '..K......K..', '............'], {}],
  musica: [['............', '....KKKKKKKK', '....KNNNNNNK', '....KNKKKKNK', '....KK....KK', '....KK....KK', '....KK....KK', '..KKKK..KKKK', '.KNNNK.KNNNK', '.KNNNK.KNNNK', '..KKK...KKK.', '............'], {}],
  casa: [['............', '.....KK.....', '....KRRK....', '...KRRRRK...', '..KRRRRRRK..', '.KRRRRRRRRK.', 'KKKKKKKKKKKK', '.KWWWWWWWWK.', '.KWKKWWBBWK.', '.KWKKWWBBWK.', '.KWWWWWBBWK.', '.KKKKKKKKKK.'], { W: '#F6E8CF', B: '#8A5A3C', R: '#5B7FD0' }],
  deporte: [['............', '....KKKK....', '..KKWWWWKK..', '.KWWWKKWWWK.', '.KWWKKKKWWK.', 'KWWWWKKWWWWK', 'KKWWWWWWWWKK', 'KKKWWWWWWKKK', '.KKWWWWWWKK.', '.KWWWKKWWWK.', '..KKWWWWKK..', '....KKKK....'], { W: '#FFFFFF' }],
  mapa: [['....KKKK....', '..KKRRRRKK..', '.KRRRRRRRRK.', '.KRRKWWKRRK.', '.KRRKWWKRRK.', '.KRRRKKRRRK.', '..KRRRRRRK..', '...KRRRRK...', '....KRRK....', '.....KK.....', '..GGGGGGGG..', '............'], { W: '#FFF6E3', G: '#C9BCA4' }],
  diario: [['............', '.KKKKKKKKKK.', '.KBYYYYYYYK.', '.KBYKKKKYYK.', '.KBYYYYYYYK.', '.KBYYYYYYYK.', '.KBYYYYYYYK.', '.KBYYYYYYYK.', '.KBWWWWWWWK.', '.KKKKKKKKKK.', '............', '............'], { B: '#B8443D', Y: '#F27BA0', W: '#FFF6E3' }],
  pandilla: [['............', '..KKK...KKK.', '.KAAAK.KBBBK', '.KAAAK.KBBBK', '..KKK...KKK.', '.KKKKK.KKKKK', 'KAAAAAKBBBBK', 'KAAAAAKBBBBK', 'KKKKKKKKKKKK', '............', '............', '............'], { A: '#F2B84B', B: '#3FA39A' }],
  mision: [['..KKKKKKKK..', '.KWWWWWWWWK.', 'KWWWWKKWWWWK', 'KWWWWKKWWWWK', 'KWWWWKKWWWWK', 'KWWWWKKWWWWK', 'KWWWWWWWWWWK', 'KWWWWKKWWWWK', '.KWWWWWWWWK.', '..KKKWWKKK..', '....KWK.....', '.....K......'], { W: '#F7CF4A' }],
  engranaje: [['.....KK.....', '..KK.KK.KK..', '..KKKWWKKK..', '...KWWWWK...', 'KKKWWKKWWKKK', 'KKWWK..KWWKK', 'KKWWK..KWWKK', 'KKKWWKKWWKKK', '...KWWWWK...', '..KKKWWKKK..', '..KK.KK.KK..', '.....KK.....'], { W: '#C9C2D8' }],
};

const HEART = ['.KK...KK.', 'KRRK.KRRK', 'KRLRKRRRK', 'KRRRRRRRK', '.KRRRRRK.', '..KRRRK..', '...KRK...', '....K....'];

export const TYPES = [
  ['cena', 'Cena'], ['copas', 'Copas'], ['cine', 'Cine'], ['naturaleza', 'Naturaleza'],
  ['viaje', 'Viaje'], ['musica', 'Música'], ['casa', 'En casa'], ['deporte', 'Deporte'],
];
export const typeName = (k) => (TYPES.find((t) => t[0] === k) || [k, k])[1];

export function iconURL(name, scale = 4) {
  const [rows, over] = ICONS[name] || ICONS.mision;
  return toURL('ico' + name, 12, 12, (ctx) => stamp(ctx, 0, 0, rows, { ...P, ...over }), scale);
}

export function drawIcon(ctx, name, x, y) {
  const [rows, over] = ICONS[name] || ICONS.mision;
  stamp(ctx, x, y, rows, { ...P, ...over });
}

export function heartURL(on = true, scale = 3) {
  return toURL('heart' + on, 9, 8, (ctx) => stamp(ctx, 0, 0, HEART, { K: INK, R: on ? '#F0587A' : '#D8D0E4', L: on ? '#FFFFFF' : '#D8D0E4' }), scale);
}

export function drawHeart(ctx, x, y) { stamp(ctx, x, y, HEART, { K: INK, R: '#F0587A', L: '#FFFFFF' }); }
