// 12×12 pixel icons (plan types, tabs, UI).
import { INK, stamp, toURL } from './core.js';

const P = { K: INK, W: '#E8E4F0', L: '#FFFFFF', m: '#C9C2D8', Y: '#F7CF4A', R: '#E05A4F', O: '#F59A3C', P: '#8E6CC8', M: '#7C8FB8', G: '#6BB05A', B: '#E86A5C', N: '#F27BA0' };

const ICONS = {
  cena: [['............', '.....KK.....', '....KKKK....', '...KWWWWK...', '..KWLWWWWK..', '.KWLWWWWWWK.', '.KWWWWWWWWK.', '.KWWWWWWWmK.', 'KKKKKKKKKKKK', '.KYYYYYYYYK.', '..KKKKKKKK..', '............'], {}],
  copas: [['........RR..', '.KKKKKKKRRK.', '.KOOOOOOOOK.', '..KOLOOOOK..', '...KOOOOK...', '....KOOK....', '.....KK.....', '.....KK.....', '.....KK.....', '...KKKKKK...', '............', '............'], {}],
  cine: [['............', 'KKKKKKKKKKKK', 'KWWKKWWKKWWK', 'KKKKKKKKKKKK', 'KPPPPPPPPPPK', 'KPLLLLLLLLPK', 'KPPPPPPPPPPK', 'KPLLLLLPPPPK', 'KPPPPPPPPPPK', 'KKKKKKKKKKKK', '............', '............'], {}],
  naturaleza: [['............', '.....KK.....', '....KWWK....', '...KWWWWK...', '..KMMWWMMK..', '..KMMMMMMK..', '.KMMMMMMMMK.', '.KMMMmMMMMK.', 'KMMMmmMMMMMK', 'KGGGGGGGGGGK', 'KKKKKKKKKKKK', '............'], {}],
  viaje: [['....KKKK....', '....K..K....', '.KKKKKKKKKK.', '.KBYBBBBYBK.', '.KBYBBBBYBK.', '.KBYBBBBYBK.', '.KYYYYYYYYK.', '.KBYBBBBYBK.', '.KBYBBBBYBK.', '.KKKKKKKKKK.', '..K......K..', '............'], {}],
  sonido: [['............', '.....KK..K..', '....KNK...K.', '...KNNK.K..K', 'KKKKNNK..K.K', 'KNNNNNK..K.K', 'KNNNNNK..K.K', 'KKKKNNK..K.K', '...KNNK.K..K', '....KNK...K.', '.....KK..K..', '............'], {}],
  mudo: [['............', '.....KK.....', '....KNK.....', '...KNNK.....', 'KKKKNNK.R..R', 'KNNNNNK..RR.', 'KNNNNNK..RR.', 'KKKKNNK.R..R', '...KNNK.....', '....KNK.....', '.....KK.....', '............'], { N: '#B4AEC0' }],
  musica: [['............', '....KKKKKKKK', '....KNNNNNNK', '....KNKKKKNK', '....KK....KK', '....KK....KK', '....KK....KK', '..KKKK..KKKK', '.KNNNK.KNNNK', '.KNNNK.KNNNK', '..KKK...KKK.', '............'], {}],
  casa: [['............', '.....KK.....', '....KRRK....', '...KRRRRK...', '..KRRRRRRK..', '.KRRRRRRRRK.', 'KKKKKKKKKKKK', '.KWWWWWWWWK.', '.KWKKWWBBWK.', '.KWKKWWBBWK.', '.KWWWWWBBWK.', '.KKKKKKKKKK.'], { W: '#F6E8CF', B: '#8A5A3C', R: '#5B7FD0' }],
  deporte: [['............', '....KKKK....', '..KKWWWWKK..', '.KWWWKKWWWK.', '.KWWKKKKWWK.', 'KWWWWKKWWWWK', 'KKWWWWWWWWKK', 'KKKWWWWWWKKK', '.KKWWWWWWKK.', '.KWWWKKWWWK.', '..KKWWWWKK..', '....KKKK....'], { W: '#FFFFFF' }],
  mapa: [['....KKKK....', '..KKRRRRKK..', '.KRRRRRRRRK.', '.KRRKWWKRRK.', '.KRRKWWKRRK.', '.KRRRKKRRRK.', '..KRRRRRRK..', '...KRRRRK...', '....KRRK....', '.....KK.....', '..GGGGGGGG..', '............'], { W: '#FFF6E3', G: '#C9BCA4' }],
  diario: [['............', '.KKKKKKKKKK.', '.KBYYYYYYYK.', '.KBYKKKKYYK.', '.KBYYYYYYYK.', '.KBYYYYYYYK.', '.KBYYYYYYYK.', '.KBYYYYYYYK.', '.KBWWWWWWWK.', '.KKKKKKKKKK.', '............', '............'], { B: '#B8443D', Y: '#F27BA0', W: '#FFF6E3' }],
  pandilla: [['............', '..KKK...KKK.', '.KAAAK.KBBBK', '.KAAAK.KBBBK', '..KKK...KKK.', '.KKKKK.KKKKK', 'KAAAAAKBBBBK', 'KAAAAAKBBBBK', 'KKKKKKKKKKKK', '............', '............', '............'], { A: '#F2B84B', B: '#3FA39A' }],
  mision: [['..KKKKKKKK..', '.KWWWWWWWWK.', 'KWWWWKKWWWWK', 'KWWWWKKWWWWK', 'KWWWWKKWWWWK', 'KWWWWKKWWWWK', 'KWWWWWWWWWWK', 'KWWWWKKWWWWK', '.KWWWWWWWWK.', '..KKKWWKKK..', '....KWK.....', '.....K......'], { W: '#F7CF4A' }],
  cafe: [['............', '...M..M.....', '....M..M....', '...M..M.....', '.KKKKKKKK...', '.KLLLLLLKKK.', '.KLLLLLLK.K.', '.KLLLLLLKKK.', '.KLLLLLLK...', '..KLLLLK....', 'KKKKKKKKKK..', '............'], { M: '#A8744F' }],
  cultura: [['............', '.....KK.....', '...KKWWKK...', '.KKWWWWWWKK.', 'KKKKKKKKKKKK', '.KWKWKKWKWK.', '.KWKWKKWKWK.', '.KWKWKKWKWK.', '.KWKWKKWKWK.', 'KKKKKKKKKKKK', 'KWWWWWWWWWWK', 'KKKKKKKKKKKK'], { W: '#F6E8CF' }],
  fiesta: [['.....R..Y...', '..Y......N..', '....KK..R...', '....KYK.....', '...KYYNK..Y.', '...KNYYYK...', '..KYYNYYYK..', '..KYYYYNK...', '.KNYYYKK....', '.KYYKK......', 'KYKK........', 'KK..........'], {}],
  compras: [['............', '....KKKK....', '...K....K...', '...K....K...', '.KKKKKKKKKK.', '.KNNNNNNNNK.', '.KNLNNNNNNK.', '.KNLNNNNNNK.', '.KNNNNNNNNK.', '.KNNNNNNNNK.', '.KKKKKKKKKK.', '............'], {}],
  juego: [['............', '............', '..KKKKKKKK..', '.KMMMMMMMMK.', 'KMMKMMMMRMMK', 'KMKKKMMYMMMK', 'KMMKMMMMMMMK', 'KMMMMKKMMMMK', 'KMMMK..KMMMK', '.KKK....KKK.', '............', '............'], {}],
  crear: [['............', '..KKKKKK....', '.KTTTTTTK.KK', 'KTRRTTYYTKBK', 'KTRRTTYYTTK.', 'KTTTTTTTTTTK', 'KTGGTTTKKTTK', 'KTGGTTK..KTK', '.KTTTTTKKTTK', '..KKTTTTTTK.', '....KKKKKK..', '............'], { T: '#D9A45E', B: '#8A5A3C' }],
  relax: [['............', '.....KK.....', '....KNNK....', '.KK.KNNK.KK.', 'KNNKNLLNKNNK', 'KNLNNLLNNLNK', '.KNLNLLNLNK.', '..KNNNNNNK..', '.KKKKKKKKKK.', 'KBBBBBBBBBBK', '.KKKKKKKKKK.', '............'], { B: '#4FB8E8' }],
  pincel: [['.........KKK', '........KYYK', '.......KYYK.', '......KYYK..', '.....KYYK...', '....KMMK....', '...KMMK.....', '..KRRK......', '.KRRRK......', 'KRRRK.......', 'KRKK........', 'KK..........'], { Y: '#D9A45E' }],
  taller: [['.........KK.', '........KRRK', '.......KRRRK', '......KYYRK.', '.....KYYYK..', '....KYYYK...', '...KYYYK....', '..KYYYK.....', '.KWYYK......', '.KWWK.......', 'KKKK........', 'KK..........'], { W: '#F6E8CF' }],
  sellos: [['.K.KK.KK.K..', 'KLKLLKLLKLK.', '.KRRRRRRRK..', 'KLRRNRNRRLK.', 'KLRNNNNNRLK.', '.KRNNNNNRK..', 'KLRRNNNRRLK.', 'KLRRRNRRRLK.', '.KRRRRRRRK..', 'KLKLLKLLKLK.', '.K.KK.KK.K..', '............'], { R: '#5B7FD0', N: '#FFF6E3' }],
  mundo: [['....KKKK....', '..KKBGGBKK..', '.KBBGGGBBBK.', '.KBGGGGBGBK.', 'KBBGGGBBGGBK', 'KBBBGBBBGGGK', 'KBBBGGBBBGBK', 'KBBGGGGBBBBK', '.KBGGGBBBBK.', '.KBBGGBBBBK.', '..KKGBBBKK..', '....KKKK....'], { B: '#4FB8E8' }],
  dado: [['............', '.KKKKKKKKKK.', '.KLLLLLLLLK.', '.KLKKLLKKLK.', '.KLKKLLKKLK.', '.KLLLLLLLLK.', '.KLLLLLLLLK.', '.KLKKLLKKLK.', '.KLKKLLKKLK.', '.KLLLLLLLLK.', '.KKKKKKKKKK.', '............'], {}],
  camara: [['............', '...KKKK.....', '..KMMMMK....', 'KKKKKKKKKKKK', 'KWWWKKKWWRWK', 'KWWKBBBKWWWK', 'KWKBLBBBKWWK', 'KWKBBBBBKWWK', 'KWWKBBBKWWWK', 'KWWWKKKWWWWK', 'KKKKKKKKKKKK', '............'], { B: '#4FB8E8' }],
  sol: [['.....KK.....', '.K...YY...K.', '..Y.KKKK.Y..', '...KYYYYK...', '..KYYLYYYK..', 'KYKYLYYYYKYK', 'KYKYYYYYYKYK', '..KYYYYYYK..', '...KYYYYK...', '..Y.KKKK.Y..', '.K...YY...K.', '.....KK.....'], {}],
  lluvia: [['............', '....KKKK....', '..KKLLLLKK..', '.KLLLLLLLLK.', 'KLLLLLLLLLLK', 'KWWWWWWWWWWK', '.KKKKKKKKKK.', '..B...B...B.', '..B.B.B.B.B.', '....B...B...', '..B...B...B.', '............'], { B: '#4FB8E8' }],
  nieve: [['.....KK.....', '..K.KLLK.K..', '.KLKKLLKKLK.', '..KLKLLKLK..', '.KKKLLLLKKK.', 'KLLLLLLLLLLK', 'KLLLLLLLLLLK', '.KKKLLLLKKK.', '..KLKLLKLK..', '.KLKKLLKKLK.', '..K.KLLK.K..', '.....KK.....'], { L: '#BDE6FA' }],
  postal: [['............', 'KKKKKKKKKKKK', 'KLLLLKLLLLLK', 'KLKKLKLLKKLK', 'KLLLLKLLRRLK', 'KLKKLKLLKKLK', 'KLLLLKLLLLLK', 'KLKKLKLKKKLK', 'KLLLLKLLLLLK', 'KKKKKKKKKKKK', '............', '............'], { L: '#FFF6E3' }],
  goma: [['............', '......KKKK..', '.....KNNNNK.', '....KNLNNNNK', '...KNLNNNNNK', '..KKNNNNNNK.', '.KWWKNNNNK..', 'KWLWWKNNK...', 'KWWWWWKK....', '.KWWWWK.....', '..KKKK.KKKK.', '............'], { N: '#F27BA0', W: '#FFF6E3' }],
  cubo: [['....KK......', '...K..K.....', '...KKK......', '..KKWWK.....', '.KRKWWWK....', 'KRRRKKWWK...', 'KRRRWWWWWK..', 'KRKWWWWWK.K.', 'KR.KWWWK..R.', 'KR..KWK..KRK', '.K...K...KRK', '..........K.'], { W: '#C9C2D8' }],
  gota: [['........KKK.', '.......KKKKK', '......KKKKKK', '....KKKKKKK.', '.....KKKKK..', '....KLBKK...', '...KLBBKK...', '..KLBBK.....', '.KLBBK......', '.KBBK.......', 'KBKK........', '.K..........'], { B: '#4FB8E8', L: '#BDE6FA' }],
  mover: [['.....KK.....', '....KKKK....', '...KKKKKK...', '..K..KK..K..', '.KK..KK..KK.', 'KKKKKKKKKKKK', 'KKKKKKKKKKKK', '.KK..KK..KK.', '..K..KK..K..', '...KKKKKK...', '....KKKK....', '.....KK.....'], {}],
  girar: [['............', '.....KK.....', '..K..KK..K..', '.KK..KK..KK.', 'KRK......KBK', 'KRK..KK..KBK', 'KRK..KK..KBK', 'KRK......KBK', '.KK..KK..KK.', '..K..KK..K..', '.....KK.....', '............'], {}],
  deshacer: [['............', '...KK.......', '..KKK.......', '.KKKKKKKK...', 'KKKKKKKKKK..', '.KKKKKKKKKK.', '..KKK...KKK.', '...KK....KK.', '.........KK.', '........KKK.', '....KKKKKK..', '....KKKKK...'], {}],
  duplicar: [['............', 'KKKKKKKK....', 'KLLLLLLK....', 'KLWWWWWK....', 'KLWWKKKKKKKK', 'KLWWKYYYYYYK', 'KLWWKYWWWWWK', 'KLWWKYWWWWWK', 'KKKKKYWWWWWK', '....KYWWWWWK', '....KYWWWWWK', '....KKKKKKKK'], { W: '#F7CF4A', L: '#FFFFFF', Y: '#FFF6E3' }],
  papelera: [['....KKKK....', '.KKKKKKKKKK.', 'KWWWWWWWWWWK', 'KKKKKKKKKKKK', '.KLWWWWWWWK.', '.KLKWKKWKWK.', '.KLKWKKWKWK.', '.KLKWKKWKWK.', '.KLKWKKWKWK.', '.KLWWWWWWWK.', '.KKKKKKKKKK.', '............'], { W: '#E5574B', L: '#F59A8C' }],
  tarde: [['............', '.....KK.....', '.K...YY...K.', '..Y......Y..', '....KKKK....', '...KOOOOK...', '..KOLOOOOK..', '.KOLOOOOOOK.', 'KKKKKKKKKKKK', '.BBBBBBBBBB.', '...BBBBBB...', '.....BB.....'], { O: '#F29B45', L: '#F7CF4A', B: '#5B7FD0' }],
  noche: [['....KKKK....', '...KYYK.....', '..KYYK....K.', '.KYYK....KLK', '.KYYK.....K.', '.KYYK.......', '.KYYYK....K.', '.KYYYYKKKKYK', '..KYYYYYYYK.', '...KYYYYYK..', '....KKKKK...', '............'], {}],
  compartir: [['.....KK.....', '....KKKK....', '...KKKKKK...', '.....KK.....', '.....KK.....', '.KKK.KK.KKK.', '.KLK.KK.KLK.', '.KLK.KK.KLK.', '.KLLKKKKLLK.', '.KLLLLLLLLK.', '.KKKKKKKKKK.', '............'], { L: '#FFF6E3' }],
  menu: [['............', '....KKKK....', '....KKKK....', '............', '............', '....KKKK....', '....KKKK....', '............', '............', '....KKKK....', '....KKKK....', '............'], {}],
  rehacer: [['............', '.......KK...', '.......KKK..', '...KKKKKKKK.', '..KKKKKKKKKK', '.KKKKKKKKKK.', '.KKK...KKK..', '.KK....KK...', '.KK.........', '.KKK........', '..KKKKKK....', '...KKKKK....'], {}],
  engranaje: [['.....KK.....', '..KK.KK.KK..', '..KKKWWKKK..', '...KWWWWK...', 'KKKWWKKWWKKK', 'KKWWK..KWWKK', 'KKWWK..KWWKK', 'KKKWWKKWWKKK', '...KWWWWK...', '..KKKWWKKK..', '..KK.KK.KK..', '.....KK.....'], { W: '#C9C2D8' }],
};

const HEART = ['.KK...KK.', 'KRRK.KRRK', 'KRLRKRRRK', 'KRRRRRRRK', '.KRRRRRK.', '..KRRRK..', '...KRK...', '....K....'];

export const TYPES = [
  ['cena', 'Comer'], ['cafe', 'Café'], ['copas', 'Copas'], ['cine', 'Cine'],
  ['cultura', 'Cultura'], ['naturaleza', 'Aire libre'], ['viaje', 'Viaje'], ['musica', 'Música'],
  ['fiesta', 'Fiesta'], ['casa', 'En casa'], ['deporte', 'Deporte'], ['compras', 'Compras'],
  ['juego', 'Juegos'], ['crear', 'Crear'], ['relax', 'Relax'],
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
