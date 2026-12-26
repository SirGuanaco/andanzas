// The composer: builds a coherent place from its kind and a seed, with rules instead of AI.
// Same seed → same place, so "your" Italian restaurant always looks the same.
import { rng } from '../pixel/core.js';
import { propDef } from './props.js';
import './props-more.js';

const RED = '#E05A4F', BLUE = '#5B7FD0', GREEN = '#4FA37A', GOLD = '#F7CF4A', PINK = '#F27BA0', TEAL = '#3FA39A', PURPLE = '#8E6CC8', CREAM = '#FFF6E3', WOOD = '#B57B4E', WOODD = '#8A5A3C', INKY = '#3B3346';
const CX = 88;

function kit(venue, seed, n) {
  const r = rng((seed || 1) * 7919 + venue.length * 131);
  const S = { v: 1, venue, seed: seed || 1, wall: null, floor: null, out: null, props: [], spots: null, items: null };
  const k = {
    S, r, n, others: Math.max(0, n - 2),
    pick: (a) => a[Math.floor(r() * a.length)],
    chance: (p) => r() < p,
    add(id, x, y, o = {}) { S.props.push({ id, x: Math.round(x), y: Math.round(y), ...(o.f ? { f: 1 } : {}), ...(o.c ? { c: o.c } : {}) }); return k; },
    wall(p, c, z) { S.wall = { p, c, ...(z ? { z } : {}) }; return k; },
    floor(p, c) { S.floor = { p, c }; return k; },
    out(id) { S.out = id; return k; },
    items(...l) { S.items = l; return k; },
    // Hangs things along the wall, evenly spaced.
    hang(list, y = 45) {
      const ws = list.map((x) => propDef(Array.isArray(x) ? x[0] : x).w), gap = (176 - ws.reduce((a, b) => a + b, 0)) / (list.length + 1);
      let x = gap;
      list.forEach((it, i) => { const [id, c, dy] = Array.isArray(it) ? it : [it]; k.add(id, x + ws[i] / 2, y + (dy || 0), { c }); x += ws[i] + gap; });
      return k;
    },
    lamps(id, xs, c, y) { const h = propDef(id).h; xs.forEach((x) => k.add(id, x, y || h, { c })); return k; },
    npc(x, y, pose, f) { return k.add(`n:${1 + Math.floor(r() * 9000)}:${pose}`, x, y, { f }); },
    // Table for two facing each other, with room for the rest of the gang.
    dine({ table = 'mantel', tc, chair = 'silla', cc, foods = [], y = 114, bg = true, bgTable, bgFood, front = 'sillafrente' }) {
      const w = propDef(table).w, h = propDef(table).top, dx = w / 2 + (chair === 'cojin' ? 9 : 8), hcc = cc;
      k.add(chair, CX - dx, y, { c: cc }).add(chair, CX + dx, y, { c: cc, f: 1 });
      if (k.others === 1) k.add(front, CX, y - 11, { c: hcc });
      if (k.others >= 2) k.add(front, CX - 12, y - 11, { c: hcc }).add(front, CX + 12, y - 11, { c: hcc });
      if (k.others >= 3) k.add(chair, CX - dx - 34, y - 6, { c: cc });
      if (k.others >= 4) k.add(chair, CX + dx + 34, y - 6, { c: cc, f: 1 });
      k.add(table, CX, y, { c: tc });
      const tot = foods.map((f) => propDef(f).w).reduce((a, b) => a + b, 0), start = CX - tot / 2; let x = start;
      foods.forEach((f, i) => { const fw = propDef(f).w; k.add(f, x + fw / 2, y - h + 4 + (i % 2 ? 4 : 1)); x += fw; });
      if (bg) for (const [bx, s] of [[30, 1], [146, 2]]) {
        const t = bgTable || 'mesa', full = r() < 0.75;
        k.add(chair, bx - 21, 82, { c: cc }).add(chair, bx + 21, 82, { c: cc, f: 1 });
        if (full) { k.npc(bx - 21, 82, 's'); if (r() < 0.8) k.npc(bx + 21, 82, 's', 1); }
        k.add(t, bx, 82, { c: t === table ? tc : undefined }); k.add(bgFood || k.pick(['velas', 'vino', 'florero']), bx, 82 - propDef(t).top + 4); void s;
      }
      return k;
    },
    stand(y = 108, gap = 18, o = {}) {
      S.spots = [{ x: CX - gap / 2, y, ...o }, { x: CX + gap / 2, y, ...o }];
      return k;
    },
    gang(list) { (S.spots = S.spots || [null, null]); list.slice(0, k.others).forEach((s) => S.spots.push(s)); return k; },
    around(y = 104, o = {}) { return k.gang([{ x: 50, y, ...o }, { x: 126, y, ...o }, { x: 32, y: y + 10, ...o }, { x: 144, y: y + 10, ...o }, { x: 160, y: y - 4, ...o }]); },
  };
  return k;
}

const V = {};
const def = (id, name, type, make, kw) => { V[id] = { id, name, type, make, kw }; };

// ---------------------------------------------------------------- eating out
def('restaurante', 'Restaurante', 'cena', (k) => {
  const [w, z] = k.pick([[['#F2DDBA', '#EAD0A8'], WOOD], [['#D9E4DA', '#C8D8CA'], '#6E8C78'], [['#EBC8BE', '#E2B8AC'], '#8E4A44'], [['#C9D3E6', '#B8C5DD'], '#4A5A8A']]);
  k.wall(k.pick(['papel', 'rayas', 'liso']), w, z).floor(k.pick(['madera', 'espiga', 'ajedrez']), k.pick([['#C98C5A', '#B57B4E'], ['#E9DCC4', '#CBB89A']])).hang([k.pick(['ventana', 'cortinas']), 'espejo', k.pick(['cuadro', 'abstracto']), 'ventana']).lamps('lampara', [44, 132], [k.pick([GOLD, RED, TEAL])]);
  k.dine({ tc: ['#FFFFFF', k.pick(['#FFFFFF', '#F4E8D6'])], cc: [WOODD, k.pick([RED, GREEN, BLUE])], foods: ['carne', 'velas', 'vino'] }).add('planta', 14, 112).items('copa', 'tenedor');
}, /restaurant|mes[oó]n|bistr|gastro/i);
def('italiano', 'Italiano', 'cena', (k) => {
  k.wall(k.pick(['ladrillo', 'liso']), [k.pick(['#D98C6A', '#EBC29A']), '#B86E50'], k.chance(0.4) ? '#5E8C62' : null).floor(k.pick(['ajedrez', 'hidraulico']), [CREAM, k.pick(['#D9705A', '#7FA88A'])]).hang(['ventana', ['pizarra'], ['banderines', [GREEN, RED]], 'cuadro'], 44).lamps('bombilla', [28, 60, 116, 148]);
  k.dine({ tc: ['#FFFFFF', RED], cc: [WOODD, GREEN], foods: k.pick([['pizza', 'vino'], ['pasta', 'velas', 'pasta'], ['pizza', 'velas', 'pasta']]), bgTable: 'mantel' }).add('planta', 162, 118, { c: ['#C98C5A'] }).items('copa', 'pizza');
}, /pizz|ital|trattor|osteria|pasta|napol/i);
def('japones', 'Japonés', 'cena', (k) => {
  k.wall('shoji', [CREAM, '#7A4A30']).floor(k.pick(['tatami', 'madera']), ['#D5CD92', '#5E7A4A']).hang([['noren', [k.pick(['#3E5DA8', '#B8443D', '#3B3346'])]], 'abanico'], 30).lamps('farolillo', [20, 88, 156], [RED]);
  k.dine({ table: 'kotatsu', tc: [WOODD, k.pick([RED, '#3E5DA8'])], chair: 'cojin', cc: [k.pick([RED, PURPLE, TEAL])], foods: k.pick([['sushi', 'te'], ['ramen', 'te', 'ramen'], ['sushi', 'ramen']]), bg: false, front: 'puff' }).add('biombo', 28, 84).add('sushiman', 142, 66).add('mostrador', 140, 84, { c: [WOODD] }).add('cerezo', 172, 124).items('palillos', 'cafe');
}, /sushi|japon|ramen|izakaya|wok|asi[aá]t|poke/i);
def('chino', 'Chino', 'cena', (k) => {
  k.wall('papel', ['#B8443D', '#D9705A'], '#7A2A2A').floor('ajedrez', ['#E9DCC4', '#C9A878']).hang(['abanico', 'redonda', 'abanico'], 44).lamps('farolillo', [24, 60, 116, 152], [RED]).dine({ tc: ['#F7CF4A', '#F7CF4A'], cc: ['#7A2A2A', GOLD], foods: ['ramen', 'te', 'curry'], bgFood: 'te' }).add('planta', 14, 120).items('palillos', 'cafe');
}, /chin|dim sum|cant[oó]n|mandar/i);
def('mexicano', 'Mexicano', 'cena', (k) => {
  k.wall(k.pick(['liso', 'azulejo']), k.pick([['#F2B63C', '#E8A52E'], ['#F28A6E', '#F5C15A'], ['#4FC0B0', '#8CDCCB']]), '#D9584A').floor('baldosa', ['#D98C5A', '#C47848']).hang(['sombrero', 'ventana', 'guitarraP', 'sombrero']).add('papelpicado', 44, 16).add('papelpicado', 132, 16);
  k.dine({ table: 'mesa', tc: ['#4FB8E8'], cc: [GOLD, RED], foods: ['tacos', 'cocteles'], bgFood: 'cervezas' }).add('cactus', 14, 118).add('cactus', 164, 116, { c: [BLUE] }).items('coctel', 'cerveza');
}, /mexic|taco|burrit|cantina|tex/i);
def('indio', 'Indio', 'cena', (k) => {
  k.wall('papel', ['#8E5A9E', '#C98AC0'], '#D98B3F').floor('hidraulico', ['#E9C98A', '#B8443D']).hang(['cortinas', 'espejo', 'cortinas']).lamps('farolillo', [30, 88, 146], ['#F59A3C']).dine({ tc: ['#F59A3C', '#F7CF4A'], cc: [WOODD, PURPLE], foods: ['curry', 'velas', 'curry'], bgFood: 'curry' }).items('vaso', 'tenedor');
}, /indi[oa]|curry|tandoor|nepal|pakist|hind/i);
def('burger', 'Hamburguesería', 'cena', (k) => {
  k.wall('metro', ['#F4EFE6', '#E0D8CC'], RED).floor('ajedrez', ['#FFFFFF', INKY]).hang([['neon', [k.pick([PINK, GOLD, TEAL])]], 'poster', 'pizarra', ['reloj', [RED]]]).lamps('lampara', [44, 132], [RED]);
  k.dine({ table: 'cuadrada', tc: ['#F2EFEA'], cc: [INKY, RED], foods: ['hamburguesa', 'patatas', 'hamburguesa'], bgTable: 'cuadrada', bgFood: 'hamburguesa' }).items('hamburguesa', 'vaso');
}, /burger|hambur|diner|fast|goiko|kebab|bocat|sandwich|frank/i);
def('tapas', 'Bar de tapas', 'cena', (k) => {
  k.wall('azulejo', k.pick([['#FFFFFF', '#8FB4E0'], ['#FFF6E3', '#8CC4A0'], ['#FFF6E3', '#F2C56A']]), WOODD).floor('hidraulico', ['#E9DCC4', k.pick(['#B8443D', '#4A7A8A'])]).hang(['botellero', 'abanico', 'pizarra']).add('camarero', 44, 62).add('barra', 60, 84).add('jamon', 30, 61).add('cervezas', 80, 61).lamps('bombilla', [30, 60, 90, 146]);
  k.dine({ table: 'mesa', tc: [WOOD], cc: [WOODD, '#D9A45E'], foods: ['tapas', 'cervezas'], bg: false, y: 118 }).add('mesa', 146, 86).add('jamon', 146, 74).npc(168, 86, 's', 1).items('cerveza', 'copa');
}, /tapa|tasca|taberna|bodeg|cervecer|pintx|pincho/i);
def('arroceria', 'Arrocería', 'cena', (k) => {
  k.wall('liso', ['#EAF2F2', '#D5E6EA'], '#4F93C0').floor('madera', ['#E0C08E', '#CCA870']).hang([['ventanal', ['#FFFFFF']], 'redpesca'], 45).lamps('lampara', [44, 132], ['#E8D5B0']);
  k.dine({ table: 'mantel', tc: ['#FFFFFF', '#A9D4EE'], cc: ['#FFFFFF', '#4FB8E8'], foods: ['paella', 'vino'], bgTable: 'mantel', bgFood: 'marisco' }).items('blanco', 'tenedor');
}, /arroc|paella|marisc|mar\b|pesca|playa.*rest|chiringuito|pepica|puerto/i);
def('asador', 'Asador', 'cena', (k) => {
  k.wall('piedra', ['#B8A894', '#A89880']).floor('madera', ['#8A5A3C', '#7A4E34']).add('ventana', 28, 45).add('chimenea', 88, 60).add('ventana', 148, 45).lamps('bombilla', [28, 148]).dine({ table: 'mantel', tc: ['#FFFFFF', '#FFFFFF'], cc: [WOODD, '#8E2F3C'], foods: ['barbacoaPlato', 'vino'], bgFood: 'carne' }).items('copa', 'tenedor');
}, /asador|parrill|brasa|grill|churrasc|sidrer|steak|argentin/i);
def('picnic', 'Picnic', 'cena', (k) => { k.out(k.pick(['parque', 'campo', 'lago'])).add('arbol', 22, 82).add('arbusto', 156, 84).add('picnic', CX, 122).add('cesta', CX, 108).add('desayuno', CX - 10, 118).add('vino', CX + 12, 119).items('copa', 'pizza'); k.S.spots = [{ x: 62, y: 116, view: 'side', sit: 1 }, { x: 114, y: 116, view: 'side', sit: 1, flip: 1 }]; k.gang([{ x: 42, y: 106 }, { x: 134, y: 106 }, { x: 88, y: 98 }]); }, /picnic|merendero/i);

// ---------------------------------------------------------------- coffee & sweets
def('cafe', 'Cafetería', 'cafe', (k) => {
  k.wall(k.pick(['ladrillo', 'madera', 'liso']), k.pick([['#E0A58A', '#C98670'], ['#C9A27A', '#B08A64'], ['#D6E4DA', '#C2D6C8']]), k.chance(0.5) ? '#7A5A48' : null).floor(k.pick(['madera', 'espiga', 'terrazo']), ['#D2A878', '#C0946A']).hang(['ventanal', 'estante', 'pizarra'], 45).lamps('bombilla', [40, 70, 106, 136]);
  k.add('camarera', 148, 66).add('vitrina', 146, 86).add('estanteria', 20, 72).dine({ table: 'mesa', tc: [k.pick([WOOD, '#F2EFEA'])], cc: [WOODD, k.pick([TEAL, GOLD, PINK])], foods: ['cafe', k.pick(['tarta', 'desayuno'])], bg: false }).add('planta', 164, 122).items('cafe', 'cafe');
}, /caf[eé]|coffee|tosta|cafeter|bakery|panader/i);
def('brunch', 'Brunch', 'cafe', (k) => { k.wall('verde', ['#5FA85A', '#3E8E57']).floor('terrazo', ['#F2EDE4', '#C9BFB0']).add('neon', CX, 34).lamps('lampara', [40, 136], ['#E8D5B0']).dine({ table: 'cuadrada', tc: ['#FFFFFF'], cc: [WOOD, PINK], foods: ['tortitas', 'cafe'], bgTable: 'cuadrada', bgFood: 'desayuno' }).items('cafe', 'vaso'); }, /brunch|desayun/i);
def('pasteleria', 'Pastelería', 'cafe', (k) => { k.wall('rayas', ['#FCE0E8', '#F9C8D6'], '#FFFFFF').floor('ajedrez', ['#FFFFFF', '#F9C8D6']).hang([['espejo', ['#FFFFFF']], 'estante', ['cuadro', ['#FFFFFF']], ['espejo', ['#FFFFFF']]]).add('camarera', 40, 66).add('vitrina', 40, 86).add('vitrina', 136, 86, { c: ['#9AD4C4'] }).lamps('lampara', [40, 136], [PINK]).dine({ table: 'mesa', tc: ['#FFFFFF'], cc: ['#FFFFFF', PINK], foods: ['tarta', 'cafe'], bg: false }).items('cafe', 'tenedor'); }, /pastel|dulce|cake|cupcake|gofre|creper|churr/i);
def('heladeria', 'Heladería', 'cafe', (k) => { k.wall('rayas', ['#D4F0EA', '#BCE6DC'], '#F9A8C0').floor('ajedrez', ['#FFFFFF', '#BCE6DC']).hang(['pizarra', ['neon', [PINK]], ['ventana', ['#FFFFFF']]]).add('camarera', CX, 66).add('vitrina', 62, 86, { c: ['#F9A8C0'] }).add('vitrina', 112, 86, { c: ['#8CD4C4'] }).lamps('lampara', [28, 148], [PINK]).dine({ table: 'mesa', tc: ['#FFFFFF'], cc: ['#FFFFFF', '#8CD4C4'], foods: ['helados'], bg: false, y: 120 }).items('helado', 'helado'); }, /helad|gelat|horchat|yogur/i);
def('te', 'Tetería', 'cafe', (k) => { k.wall('papel', ['#B86A54', '#E0A070'], '#6A3A30').floor('moqueta', ['#8E3F4A', '#F7CF4A']).hang(['cortinas', 'espejo', 'cortinas']).lamps('farolillo', [24, 60, 116, 152], ['#F59A3C']).add('alfombraR', CX, 124, { c: ['#4A6AA8', GOLD] }).dine({ table: 'baja', tc: ['#C9A04E'], chair: 'cojin', cc: [PURPLE], foods: ['te', 'velas'], bg: false, front: 'puff' }).add('planta', 16, 100).add('puff', 150, 96, { c: [TEAL] }).items('cafe', 'cafe'); }, /teter|\bt[eé]\b|marroq|[aá]rabe|shisha|libanes/i);

// ---------------------------------------------------------------- drinks & music
const barStage = (k, o) => {
  k.add('botellero', 62, 44, { c: [o.w] }).add('botellero', 116, 44, { c: [o.w] }).add(o.who || 'camarero', CX, 64).add('barra', CX, 86, { c: o.bar });
  k.add('cocteles', 56, 62).add('cervezas', 122, 62);
  k.S.props.push({ id: 'tabureteL', x: 72, y: 112, c: [INKY, o.s] }, { id: 'tabureteL', x: 118, y: 112, f: 1, c: [INKY, o.s] }, { id: 'alta', x: 95, y: 114, c: [o.t || WOOD] });
  k.add(o.drink, 95, 92);
  if (k.others) [[36, 98], [150, 98], [20, 112], [162, 114]].slice(0, k.others).forEach(([x, y]) => k.add('taburete', x, y, { c: [INKY, o.s] }));
};
def('bar', 'Bar', 'copas', (k) => { k.wall('madera', ['#A06A48', '#8A5A3C']).floor('madera', ['#7E5238', '#6E4630']).add('diana', 18, 40).add('poster', 156, 44, { c: [GREEN] }); barStage(k, { w: WOODD, bar: ['#6E4630', '#D9B98A'], s: RED, drink: 'cervezas' }); k.lamps('lampara', [40, 88, 136], [GREEN]).items('cerveza', 'cerveza'); }, /\bbar\b|pub|irish|beer|birra|cerve/i);
def('cocteleria', 'Coctelería', 'copas', (k) => { k.wall('papel', k.pick([['#3E4A78', '#5A6AA0'], ['#4A2E58', '#7A4E8C'], ['#1F4A4A', '#3A7A74']]), INKY).floor('espiga', ['#6E4A3C', '#5E3E32']).add('neon', 26, 26, { c: [k.pick([PINK, '#4FB8E8', GOLD])] }).add('espejo', 154, 42); barStage(k, { w: '#C9A04E', bar: ['#2A3A5E', '#E8D5B0'], s: GOLD, t: '#E8D5B0', drink: 'cocteles' }); k.lamps('bombilla', [48, 88, 128]).items('coctel', 'coctel'); }, /c[oó]ctel|cocktail|copas|lounge|rooftop|speakeasy|ginto/i);
def('vinoteca', 'Vinoteca', 'copas', (k) => { k.wall('piedra', ['#A89884', '#98866E']).floor('madera', ['#8A5A3C', '#7A4E34']).hang(['botellero', 'botellero', 'botellero']).lamps('bombilla', [40, 70, 106, 136]).dine({ table: 'mesa', tc: ['#7A4A30'], cc: [WOODD, '#8E2F3C'], foods: ['vino', 'jamon'], bgFood: 'vino' }).items('copa', 'copa'); }, /vino|wine|bodega/i);
def('terraza', 'Terraza', 'copas', (k) => { k.out(k.pick(['terraza', 'terraza', 'puerto', 'playa'])).add('guirnalda', CX, 24).add('planta', 14, 82).add('arbusto', 160, 78).dine({ table: k.pick(['mantel', 'mesa']), tc: ['#FFFFFF', '#FFFFFF'], cc: [k.pick(['#FFFFFF', WOOD]), k.pick([TEAL, PINK, GOLD])], foods: ['cocteles', 'velas'], bg: false }).add('sombrilla', 28, 110, { c: [k.pick([RED, TEAL, GOLD]), '#FFFFFF'] }).items('coctel', 'blanco'); }, /terra|chiring|beach|[aá]tico/i);
def('discoteca', 'Discoteca', 'copas', (k) => { k.wall('hormigon', ['#2E2748', '#3E3560']).floor('ajedrez', ['#4A3A78', '#2E2748']).add('neon', 26, 36, { c: ['#4FB8E8'] }).add('neon', 150, 36, { c: [PINK] }).lamps('disco', [88]).add('altavoz', 24, 82).add('altavoz', 152, 82).add('dj', CX, 64).add('mostrador', CX, 82, { c: [PURPLE] }).add('tocadiscos', CX, 63).stand(116, 20, { act: 'cheer' }).around(106, { act: 'cheer' }).items('coctel', null); k.S.dim = 0.3; k.S.party = 1; }, /disco|club|night|sala\b|dance/i);
def('karaoke', 'Karaoke', 'musica', (k) => { k.wall('rayas', ['#5A3A78', '#6E4A90'], INKY).floor('moqueta', ['#3E3560', PINK]).add('tele', CX, 40).add('neon', 30, 34, { c: [GOLD] }).add('poster', 148, 44, { c: [PINK] }).lamps('disco', [140]).add('altavoz', 26, 84).add('altavoz', 150, 84).add('micro', 70, 112).add('micro', 108, 112).stand(108, 24, { mouth: 'open' }).around(100).items('micro', 'micro'); k.S.dim = 0.2; }, /karaok/i);
def('concierto', 'Concierto', 'musica', (k) => { k.wall('hormigon', ['#2A2440', '#3A3254']).floor('cemento', ['#4A4460', '#5A5470']).add('altavoz', 20, 60).add('altavoz', 156, 60).add('guitarrista', 56, 56).add('cantante', 88, 58).add('bateria', 128, 58).lamps('lampara', [30, 88, 146], [PINK]).stand(114, 18, { act: 'cheer' }).around(104, { act: 'cheer' }); [14, 34, 142, 162].forEach((x, i) => k.add(['publicoA', 'publicoB', 'publicoC', 'publicoD'][i], x, 126)); k.S.dim = 0.25; k.S.party = 1; }, /concier|live|music|auditor|sala/i);
def('festival', 'Festival', 'musica', (k) => { k.out('festival').add('altavoz', 28, 60).add('altavoz', 148, 60).add('guitarrista', 62, 48).add('cantante', 88, 50).add('bateria', 122, 50).stand(108, 18, { act: 'cheer' }).around(98, { act: 'cheer' }).items('vaso', null); [16, 38, 138, 160].forEach((x, i) => k.add(['publicoB', 'publicoA', 'publicoD', 'publicoC'][i], x, 126)); k.S.party = 1; }, /festival|fest\b/i);
def('jazz', 'Jazz', 'musica', (k) => { k.wall('ladrillo', ['#8E4A44', '#6E3630']).floor('madera', ['#6E4630', '#5E3A28']).add('neon', CX, 32, { c: ['#4FB8E8'] }).add('piano', 40, 78).add('cantante', 78, 74).lamps('bombilla', [30, 146]).add('poster', 150, 46, { c: [GOLD] }).dine({ table: 'mesa', tc: [INKY], cc: [INKY, RED], foods: ['velas', 'cocteles'], bg: false, y: 118 }).items('copa', 'coctel'); k.S.dim = 0.2; }, /jazz|blues|piano/i);

// ---------------------------------------------------------------- screens & culture
def('cine', 'Cine', 'cine', (k) => { k.wall('rayas', ['#4A2438', '#5A2E44'], '#2E1828').floor('moqueta', ['#5A2838', '#C9A04E']); k.S.beam = 1; k.add('poster', 20, 44, { c: [BLUE] }).add('poster', 156, 44, { c: [GOLD] }); for (const x of [22, 50, 126, 154]) k.add('butacaF', x, 84); k.npc(22, 84, 'f'); if (k.chance(0.7)) k.npc(154, 84, 'f'); for (const x of [18, 46, 130, 158]) k.add('butacaF', x, 118); k.add('butacaF', 74, 118).add('butacaF', 102, 118).add('palomitas', 88, 105).items('palomitas', 'vaso'); k.S.spots = [{ x: 74, y: 118, sit: 1 }, { x: 102, y: 118, sit: 1 }]; k.gang([46, 130, 18, 158].map((x) => ({ x, y: 118, sit: 1 }))); k.S.dim = 0.35; }, /cine|film|pel[ií]cul|movie/i);
def('teatro', 'Teatro', 'cultura', (k) => { k.wall('papel', ['#8E2F3C', '#B24A50'], '#5A1E2A').floor('moqueta', ['#6E2430', GOLD]).add('telon', CX, 58); for (const x of [24, 52, 124, 152]) k.add('butacaF', x, 86, { c: ['#C9A04E'] }); k.npc(52, 86, 'f').npc(124, 86, 'f'); k.add('butacaF', 74, 118).add('butacaF', 102, 118); [46, 130, 18, 158].forEach((x) => k.add('butacaF', x, 118)); k.S.spots = [{ x: 74, y: 118, sit: 1 }, { x: 102, y: 118, sit: 1 }]; k.gang([46, 130, 18, 158].map((x) => ({ x, y: 118, sit: 1 }))).items('entrada', null); }, /teatr|[oó]pera|theat|mon[oó]log|comedia/i);
def('museo', 'Museo', 'cultura', (k) => { k.wall('liso', [k.pick(['#E8DED0', '#C9D6DC', '#E0C8C0']), '#D8CCBC'], '#FFFFFF').floor('espiga', ['#C98C5A', '#B57B4E']).hang(['retrato', 'cuadro', 'abstracto', ['cuadro', [INKY]]], 38).add('cordon', 60, 74).add('cordon', 118, 74).add('escultura', 22, 104).add('columna', 162, 98).stand(100, 22); k.S.spots[0].view = 'back'; Object.assign(k.S.spots[1], { view: 'side', flip: 1 }); k.gang([{ x: 50, y: 106, view: 'back' }, { x: 136, y: 106, view: 'back' }, { x: 44, y: 122 }, { x: 140, y: 122 }]).items(null, 'camara'); }, /museo|galer|expo|\barte?\b|ivam|centre/i);
def('ciencias', 'Ciencias', 'cultura', (k) => { k.wall('liso', ['#C9DCE4', '#B4CCD8'], '#6E8C9E').floor('baldosa', ['#E4E0DA', '#D4CEC6']).add('ventanal', 40, 44).add('poster', 150, 46, { c: [TEAL] }).add('dino', 88, 88).add('cordon', 60, 96).add('cordon', 116, 96).stand(120).around(112).items('camara', null); }, /cienci|dinos|natural.*hist|planetar/i);
def('acuario', 'Acuario', 'cultura', (k) => { k.wall('liso', ['#2E5A8A', '#26507C'], '#1E3E64').floor('baldosa', ['#4A6E94', '#3E608A']).add('pesera', CX, 48).stand(104, 22, { view: 'back' }).around(110, { view: 'back' }); Object.assign(k.S.spots[1], { view: 'side', flip: 1 }); k.items(null, 'camara'); k.S.dim = 0.2; }, /acuari|ocean|aquar/i);
def('biblioteca', 'Biblioteca', 'cultura', (k) => { k.wall('papel', ['#D9C9A8', '#C9B790'], WOODD).floor('madera', ['#A06A48', '#8E5C3E']); [22, 60, 116, 154].forEach((x) => k.add('estanteria', x, 62)); k.add('reloj', 88, 26).lamps('lampara', [88], [GREEN]).add('alfombraR', CX, 124, { c: ['#6E8C78', CREAM] }).add('flexo', 88, 96).dine({ table: 'larga', tc: [WOOD], cc: [WOODD, GREEN], foods: ['flexo'], bg: false }).items('libro', 'libro'); }, /bibliot|librer|libro|book/i);
def('arcade', 'Recreativos', 'juego', (k) => { k.wall('lunares', ['#3E3560', '#5E4A8E'], '#2A2440').floor('moqueta', ['#2E2748', '#4FB8E8']).add('neon', CX, 30, { c: [GOLD] }); [18, 46, 130, 158].forEach((x, i) => k.add('arcade', x, 78, { c: [[PURPLE, RED, BLUE, TEAL][i]] })); k.add('futbolin', CX, 106).items('mando', null); k.S.spots = [{ x: 52, y: 108, view: 'side' }, { x: 124, y: 108, view: 'side', flip: 1 }]; k.gang([{ x: 88, y: 122, view: 'back' }, { x: 24, y: 112 }, { x: 152, y: 112 }]); k.S.dim = 0.15; }, /arcade|recreat|gaming|escape|laser|vr\b/i);

// ---------------------------------------------------------------- nature
def('parque', 'Parque', 'naturaleza', (k) => { k.out('parque').add('arbol', 24, 86, { c: [k.pick(['#5FA85A', '#7AB84E', '#E2A04A'])] }).add(k.pick(['arbol', 'cerezo']), 156, 82).add('flores', 48, 116).add('arbusto', 150, 122).add('patos', 134, 100); if (k.chance(0.5)) k.add('banco', CX, 104).around(116); else k.stand(108).around(100); }, /parque|jard[ií]|park|garden|alameda|turia|retiro/i);
def('playa', 'Playa', 'naturaleza', (k) => { k.out('playa').add('sombrilla', 136, 104, { c: [k.pick([RED, BLUE, GOLD]), '#FFFFFF'] }).add('toalla', 72, 112, { c: [k.pick([PINK, TEAL, GOLD]), '#FFFFFF'] }).add('toalla', 108, 112, { c: [k.pick([BLUE, RED]), '#FFFFFF'] }).add('castillo', 30, 120).add('gaviota', 40, 30).add('balon', 152, 120); k.gang([{ x: 44, y: 98 }, { x: 160, y: 98 }, { x: 88, y: 92 }]); k.S.spots[0] = k.S.spots[1] = null; }, /playa|beach|cala\b|costa|malvarrosa|platja/i);
def('montana', 'Montaña', 'naturaleza', (k) => { k.out('montana').add('pino', 20, 92).add('pino', 158, 86).add('roca', 138, 116).add('senal', 44, 100).add('flores', 26, 122).stand(108).around(100); k.S.wear = 'mochila'; }, /monta|pico|sierra|ruta|sender|trek|puig|pe[ñn]a|collado|cumbre/i);
def('bosque', 'Bosque', 'naturaleza', (k) => { k.out('bosque').add('arbol', 24, 96, { c: ['#4E9458'] }).add('pino', 154, 92).add('arbusto', 134, 120).add('roca', 36, 122).stand(108).around(100); }, /bosque|pinar|natural|reserva|cascada|r[ií]o\b/i);
def('lago', 'Lago', 'naturaleza', (k) => { k.out('lago').add('barca', 124, 78, { c: [k.pick([RED, '#4FB8E8', GOLD])] }).add('patos', 40, 72).add('pino', 18, 100).add('banco', CX, 110).add('flores', 146, 120).around(118); }, /lago|embalse|laguna|albufera|pantano|estany/i);
def('camping', 'Camping', 'naturaleza', (k) => { k.out(k.pick(['bosque', 'montana'])).add('tienda', 38, 88, { c: [k.pick(['#F09A4A', TEAL, RED])] }).add('pino', 156, 86).add('tronco', 62, 112).add('tronco', 114, 112, { f: 1 }).add('hoguera', CX, 116).items('cafe', 'cafe'); k.gang([{ x: 40, y: 104 }, { x: 138, y: 104 }, { x: 88, y: 98 }]); k.S.spots[0] = k.S.spots[1] = null; }, /camping|acampad|bungal|albergue|refugio/i);
def('nieve', 'Nieve', 'naturaleza', (k) => { k.out('nieve').add('munecoNieve', 140, 104).add('pino', 22, 96, { c: ['#5E9A84'] }).stand(110).around(102); k.S.wear = 'bufanda'; }, /nieve|esqu[ií]|ski|snow|nevad/i);
def('mirador', 'Mirador', 'naturaleza', (k) => { k.out('mirador').add('farola', 22, 86).add('farola', 154, 86).add('banco', CX, 108).around(118); }, /mirador|view|vistas|torre|azotea/i);
def('campo', 'Campo', 'naturaleza', (k) => { k.out('campo').add('girasol', 20, 104).add('girasol', 156, 104).add('valla', 28, 124).add('valla', 148, 124).stand(108).around(98); }, /campo|lavanda|pueblo|masia|granja|vi[ñn]ed/i);

// ---------------------------------------------------------------- travel
def('ciudad', 'Ciudad', 'viaje', (k) => { k.out('calle').add('farola', 20, 100).add('senal', 150, 100).npc(44, 92, 'w').npc(132, 94, 'w', 1).stand(100).around(100).items('camara', null); }, /calle|barrio|centro|ciudad|ruzafa|avenida/i);
def('plaza', 'Plaza', 'viaje', (k) => { k.out('plaza').add('fuente', 134, 92).add('farola', 20, 90).add('gaviota', 40, 40).npc(46, 84, 'w').stand(112).around(104).items('camara', null); }, /plaza|pla[çc]a|catedral|iglesia|bas[ií]lica|ayunt|square|monument/i);
def('castillo', 'Castillo', 'viaje', (k) => { k.out('castillo').add('arbol', 20, 90).add('arbusto', 152, 92).add('senal', 142, 118).stand(110).around(102).items('camara', null); }, /castill|castle|palac|alc[aá]zar|muralla|fortal|alhambra/i);
def('aeropuerto', 'Aeropuerto', 'viaje', (k) => { k.wall('liso', ['#DCE6EE', '#CAD8E4'], '#5B7FD0').floor('terrazo', ['#E8E6E2', '#B8B4C0']).add('ventanal', 46, 45, { c: ['#8E8AA0'] }).add('ventanal', 130, 45, { c: ['#8E8AA0'] }).add('oficinista', 146, 68).add('mostrador', 146, 88).add('maletas', 60, 112).add('maletas', 118, 112, { c: [GOLD, PURPLE] }).add('planta', 14, 84).stand(108, 20).around(100); }, /aerop|airport|vuelo|avi[oó]n/i);
def('estacion', 'Estación', 'viaje', (k) => { k.out('metro').add('banco', 40, 92).add('maletas', 60, 114).add('reloj', 24, 32).npc(146, 92, 'f').stand(112).around(102); }, /estaci|tren|metro|station|renfe|ave\b/i);
def('hotel', 'Hotel', 'viaje', (k) => { k.wall('papel', k.pick([['#CFDDE6', '#B8CCD8'], ['#E8D0C4', '#DCBBAA']]), '#8A6A5C').floor('moqueta', ['#6E5A7A', '#C9B4D6']).hang([['cortinas', [TEAL]], 'abstracto', 'cuadro']).add('cama', 44, 100).add('mesilla', 78, 88).add('flexo', 78, 74).add('sillon', 146, 92, { c: [TEAL] }).add('maletas', 150, 120).stand(114, 20).around(108); }, /hotel|hostal|airbnb|parador|resort|hostel|apart/i);
def('carretera', 'En coche', 'viaje', (k) => { k.out('campo').add('coche', 60, 112, { c: [k.pick([RED, TEAL, GOLD, '#4FB8E8'])] }).add('senal', 150, 96).add('maletas', 132, 120).items('camara', null); k.S.spots = [{ x: 96, y: 110 }, { x: 114, y: 110 }]; k.around(98); }, /carret|coche|road|gasolin|parking/i);
def('puerto', 'Puerto', 'viaje', (k) => { k.out('puerto').add('gaviota', 90, 26).add('farola', 18, 96).add('banco', CX, 106).add('barca', 146, 124, { c: [GOLD] }).around(116); }, /puerto|marina|n[aá]utic|barco|ferry|muelle|harbour/i);
def('desierto', 'Desierto', 'viaje', (k) => { k.out('desierto').add('cactus', 24, 96).add('palmera', 150, 98).add('roca', 40, 120).stand(108).around(100).items('camara', null); }, /desiert|duna|desert/i);

// ---------------------------------------------------------------- home & celebrations
def('salon', 'Salón', 'casa', (k) => {
  const [w, z] = k.pick([[['#F3E6D2', '#E8D5B8'], null], [['#CFE0D6', '#BCD2C6'], null], [['#F2D0C4', '#E8BEB0'], null], [['#C9D6E8', '#B6C8DF'], null]]);
  k.wall(k.pick(['liso', 'lunares', 'papel']), w, z).floor(k.pick(['madera', 'espiga']), ['#C98C5A', '#B57B4E']).hang([k.pick(['cortinas', 'ventana']), k.pick(['cuadro', 'abstracto']), 'estante']).add('estanteria', 158, 80).add('pie', 24, 88).add('alfombra', CX, 126, { c: [k.pick([RED, TEAL, PURPLE]), GOLD] }).add('sofa', CX, 100, { c: [k.pick([BLUE, GREEN, '#D98C6A', PURPLE])] }).add('baja', CX, 120).add('palomitas', 80, 113).add('cafe', 98, 113).add('planta', 16, 122);
  if (k.others) k.add('sillon', 140, 112, { c: [GOLD] }); if (k.others > 1) k.add('puff', 40, 116); k.items(null, 'mando');
}, /casa|sof[aá]|peli.*casa|hogar|piso/i);
def('cocinar', 'Cocinar', 'casa', (k) => { k.wall('azulejo', ['#FFFFFF', k.pick(['#A9D4C4', '#F2C9A0', '#A9C4E8'])]).floor('ajedrez', ['#FFF6E3', '#E0C8A0']).add('ventana', 64, 40).add('estante', 116, 36).add('nevera', 20, 82).add('encimera', 58, 82).add('cocina', 98, 82).add('encimera', 138, 82).lamps('lampara', [88], [RED]).add('mesa', CX, 118).add(k.pick(['pizza', 'pasta', 'tortitas']), 80, 106).add('ensalada', 98, 107).items('tenedor', 'copa'); k.S.spots = [{ x: 58, y: 116, view: 'side' }, { x: 118, y: 116, view: 'side', flip: 1 }]; k.gang([{ x: 34, y: 112 }, { x: 142, y: 112 }, { x: 158, y: 104 }]); }, /cocin|receta|horno/i);
def('juegos', 'Juegos de mesa', 'casa', (k) => { k.wall('ladrillo', ['#D9A58A', '#C48E74']).floor('madera', ['#A8744F', '#966544']).hang(['estante', 'poster', 'estante']).add('estanteria', 156, 80).add('estanteria', 20, 80).lamps('lampara', [88], [GREEN]).dine({ table: 'mesa', tc: [GREEN], cc: [WOODD, GOLD], foods: ['patatas', 'cervezas'], bg: false }).items('entrada', 'mando'); }, /juego|board|rol\b|partida/i);
def('navidad', 'Navidad', 'fiesta', (k) => { k.wall('rayas', ['#C9544A', '#B8443D'], '#FFFFFF').floor('madera', ['#A8744F', '#966544']).add('ventana', 36, 45).add('chimenea', CX, 62).add('banderines', 140, 24).add('abeto', 152, 92).add('regalo', 130, 100).add('regalo', 164, 104, { c: [RED, CREAM] }).add('regalo', 146, 108, { c: [GREEN, GOLD] }).add('alfombra', 78, 122, { c: [GREEN, CREAM] }).stand(112).around(104); k.S.spots[0].x -= 10; k.S.spots[1].x -= 10; k.S.wear = 'navidad'; }, /navidad|nochebuena|nochevieja|reyes|christmas/i);
def('cumple', 'Cumpleaños', 'fiesta', (k) => { k.wall('lunares', ['#FCE6B8', '#F9A8C0']).floor('madera', ['#D2A878', '#C0946A']).add('banderines', 46, 22).add('banderines', 130, 22).add('ventana', CX, 46).add('globos', 20, 92).add('globos', 156, 92, { c: [PINK, TEAL] }).add('regalo', 40, 118).add('regalo', 140, 120, { c: [PINK, CREAM] }).add('mantel', CX, 118, { c: ['#FFFFFF', '#A9D4EE'] }).add('tarta', CX, 104).items(null, null); k.S.spots = [{ x: 56, y: 114, act: 'cheer' }, { x: 120, y: 114, act: 'cheer' }]; k.gang([{ x: 74, y: 100 }, { x: 102, y: 100 }, { x: 40, y: 104, act: 'cheer' }, { x: 138, y: 104, act: 'cheer' }]); k.S.party = 1; }, /cumple|birthday|aniversar/i);
def('boda', 'Boda', 'fiesta', (k) => { k.out(k.pick(['campo', 'parque', 'playa', 'lago'])).add('arco', CX, 100).add('flores', 34, 118).add('flores', 142, 118, { c: ['#FFFFFF'] }).add('guirnalda', CX, 22).add('confeti', CX, 126).stand(104).around(112, { act: 'cheer' }).items('flor', null); }, /boda|wedding|bautiz|comuni/i);
def('feria', 'Feria', 'fiesta', (k) => { k.out('feria').add('noria', 84, 92).add('puesto', 30, 104).add('carrusel', 144, 98).add('globos', 60, 116).stand(120).around(116).items('helado', 'globo'); k.S.spots[0].x = 90; k.S.spots[1].x = 108; }, /feria|fall|atracc|parque.*tem|theme|disney|warner|terra m[ií]tica|noria/i);

// ---------------------------------------------------------------- shopping & sport
def('tienda', 'Tiendas', 'compras', (k) => { k.wall('liso', [k.pick(['#F4E4EC', '#E4ECF4', '#F2EADC']), '#E8D4DE'], CREAM).floor('baldosa', ['#EDE6DC', '#DCD2C4']).add('espejo', 24, 44).add('neon', CX, 32).add('espejo', 152, 44).add('perchero', 36, 84).add('perchero', 140, 84).add('maniqui', 66, 80).add('maniqui', 110, 80, { c: [TEAL] }).lamps('lampara', [40, 136], [CREAM]).add('regalo', 58, 114, { c: [PINK, CREAM] }).stand(112).around(104); }, /tienda|shop|zara|centro comercial|compras|mall|outlet|ikea/i);
def('mercado', 'Mercado', 'compras', (k) => { k.out('plaza').add('puesto', 34, 90).add('puesto', 142, 90, { c: [GREEN, '#FFFFFF'] }).add('vendedor', 34, 72).npc(86, 82, 'w').add('cesta', 118, 114).add('flores', 28, 112).stand(112).around(108).items('flor', null); }, /mercad|market|rastro|mercat|super/i);
def('estadio', 'Partido', 'deporte', (k) => { k.out('estadio').add('porteria', 148, 78).add('balon', 126, 106).stand(108, 18, { act: 'cheer' }).around(100, { act: 'cheer' }); k.S.wear = 'bufanda'; }, /estadi|f[uú]tbol|partido|stadium|mestalla|levante|bernab|camp nou|balonc|basket/i);
def('gimnasio', 'Gimnasio', 'deporte', (k) => { k.wall('hormigon', ['#C9C4CE', '#B8B2C0'], RED).floor('moqueta', ['#5A5470', '#7A7490']).hang([['ventanal', [INKY]], ['reloj', [RED]], ['poster', [TEAL]]]).add('pesas', 28, 84).add('pesas', 146, 84).add('balon', 120, 118).stand(110, 22, { act: 'cheer' }).around(104); }, /gimn|gym|fitness|crossfit|yoga|pilates|escalada|roc[oó]d/i);
def('piscina', 'Piscina', 'deporte', (k) => { k.out('piscina').add('sombrilla', 24, 118, { c: [TEAL, '#FFFFFF'] }).add('tumbona', 66, 120).add('tumbona', 116, 120, { c: [PINK, '#FFFFFF'], f: 1 }).add('socorrista', 152, 104).items('vaso', 'coctel'); k.S.spots = [{ x: 66, y: 115, view: 'side', sit: 1 }, { x: 116, y: 115, view: 'side', sit: 1, flip: 1 }]; k.gang([{ x: 90, y: 104 }, { x: 40, y: 104 }, { x: 140, y: 112 }]); }, /piscin|pool|aquapark|spa\b|balnear|termas/i);
def('bici', 'En bici', 'deporte', (k) => { k.out(k.pick(['parque', 'playa', 'campo'])).add('bici', 52, 116).add('bici', 126, 116, { c: [PINK], f: 1 }).add('arbol', 20, 84).stand(110).around(100); k.S.wear = 'gorra'; }, /bici|bike|cicl|patin/i);
def('bolera', 'Bolera', 'deporte', (k) => { k.wall('lunares', ['#2E3E6E', '#4FB8E8'], RED).floor('madera', ['#E2B67E', '#D2A46C']).add('neon', 34, 32, { c: [PINK] }).add('neon', 142, 32, { c: ['#4FB8E8'] }).add('bolos', 60, 66).add('bolos', 116, 66).add('balon', 44, 118).stand(112, 22).around(104).items(null, 'vaso'); }, /bol(er|os)|bowling/i);
def('tenis', 'Tenis o pádel', 'deporte', (k) => { k.out('estadio').add('valla', 46, 84).add('valla', 88, 84).add('valla', 130, 84).add('balon', 92, 104).items('raqueta', 'raqueta'); k.S.spots = [{ x: 52, y: 114, view: 'side' }, { x: 124, y: 114, view: 'side', flip: 1 }]; k.gang([{ x: 30, y: 104 }, { x: 148, y: 104 }]); }, /tenis|p[aá]del|raquet/i);
def('billar', 'Billar', 'deporte', (k) => { k.wall('madera', ['#8E5C3E', '#7A4E34']).floor('moqueta', ['#3E6E54', '#5E8E70']).add('diana', 24, 36).add('botellero', 90, 42).add('poster', 152, 44, { c: [RED] }).lamps('lampara', [88], [GREEN]).add('billar', CX, 110).items('cerveza', null); k.S.spots = [{ x: 40, y: 112, view: 'side' }, { x: 136, y: 112, view: 'side', flip: 1 }]; k.gang([{ x: 70, y: 92 }, { x: 106, y: 92 }, { x: 24, y: 104 }]); }, /billar|dardos|snooker/i);

// ---------------------------------------------------------------- making, playing and taking care
def('ceramica', 'Cerámica', 'crear', (k) => { k.wall('ladrillo', ['#E8D9C4', '#D2BFA6']).floor('losas', ['#C9B49A']).hang(['estante', 'ventana', 'estante']).add('jarron', 22, 72).add('jarron', 154, 72, { c: [TEAL, '#E9A050'] }).add('torno', 68, 116).add('torno', 112, 116, { c: ['#D9A47C'] }).stand(104, 44).gang([{ x: 30, y: 104 }, { x: 148, y: 104 }, { x: 88, y: 92 }, { x: 14, y: 116 }, { x: 164, y: 116 }]); }, /cer[aá]mic|alfarer|barro/i);
def('pintura', 'Pintura', 'crear', (k) => { k.wall('liso', ['#F2EEE4', '#E0D8C8']).floor('madera', ['#D2B48A', '#C09F74']).hang(['abstracto', 'ventana', 'cuadro']).add('caballete', 44, 104).add('caballete', 132, 104).add('paleta', CX, 120).stand(112, 40).gang([{ x: 88, y: 98 }, { x: 20, y: 114 }, { x: 156, y: 114 }]); }, /pintur|acuarel|pintar|dibuj/i);
def('manualidades', 'Manualidades', 'crear', (k) => { k.wall('lunares', ['#F6E2D0', '#EBC4B0']).floor('madera', ['#C98C5A', '#B57B4E']).hang(['estante', 'pizarra', 'estante']).dine({ table: 'larga', tc: [WOOD], cc: [WOODD, TEAL], foods: ['florero'], bg: false }).add('ovillo', 74, 98).add('tijeras', 104, 100).add('jarron', 20, 74); }, /manualid|costur|ganchillo|taller/i);
def('escape', 'Escape room', 'juego', (k) => { k.wall('piedra', ['#6E6478', '#5E5468']).floor('madera', ['#5E4636', '#50392C']).hang([['puerta', ['#4A3626']], 'retrato', ['reloj', [GOLD]]]).lamps('bombilla', [40, 136]).add('candado', 118, 62).add('caja', 150, 76).add('estanteria', 160, 82).add('mapaP', CX, 120).stand(110, 22).around(104); k.S.dim = 0.25; }, /escape/i);
def('karts', 'Karts', 'juego', (k) => { k.out('estadio').add('kart', 58, 112, { c: [k.pick([RED, TEAL])] }).add('kart', 120, 112, { c: [GOLD], f: 1 }).add('valla', 30, 84).add('valla', 146, 84).add('trofeo', CX, 80).stand(98, 30).around(96); }, /kart/i);
def('videojuegos', 'Videojuegos', 'casa', (k) => { k.wall('lunares', ['#5A6AA0', '#6E80B8']).floor('moqueta', ['#4A4270', '#6A60A0']).add('tele', CX, 40).add('poster', 24, 46, { c: [RED] }).add('estante', 148, 40).add('neon', 26, 18, { c: [TEAL] }).add('sofa', CX, 108, { c: [k.pick([RED, TEAL, GOLD])] }).add('mandoG', CX, 124).items('mando', 'mando'); if (k.others) k.add('puff', 36, 114); if (k.others > 1) k.add('puff', 142, 114, { c: [PINK] }); k.S.dim = 0.1; }, /videojueg|consola|play ?station|nintendo|xbox/i);
def('spa', 'Spa', 'relax', (k) => { k.wall('papel', ['#CFE6DE', '#B4D6CB'], '#8AB0A2').floor('terrazo', ['#EFEAE2', '#C9D8D0']).hang(['biombo', ['redonda', ['#FFFFFF']], 'biombo'], 52).lamps('farolillo', [44, 132], ['#FFE6B8']).add('camilla', 52, 116).add('camilla', 124, 116, { c: [PINK] }).add('velas', CX, 88).add('planta', 12, 88).add('planta', 164, 88).stand(98, 60).around(94); }, /\bspa\b|balneari|termas|masaje|hamm?am/i);
def('bano', 'Baño', 'relax', (k) => { k.wall('azulejo', ['#FFFFFF', '#BFE0EE']).floor('ajedrez', ['#FFFFFF', '#9CC4D8']).hang(['espejo', 'ventana', 'estante']).add('banera', CX, 122).add('velas', 26, 100).add('macetita', 150, 100).stand(106, 24).around(100); }, /ba[nñ]era|espuma/i);
def('peluqueria', 'Peluquería', 'relax', (k) => { k.wall('rayas', ['#F4E4EC', '#EBD0DE'], INKY).floor('ajedrez', ['#FFFFFF', '#C9C2D8']).hang([['espejo', ['#FFFFFF']], ['neon', [PINK]], ['espejo', ['#FFFFFF']]]).add('butacaF', 60, 114, { c: [INKY] }).add('butacaF', 116, 114, { c: [INKY] }).add('mostrador', 22, 82).add('tijeras', 154, 76).stand(96, 56).around(94); }, /peluquer|barber|est[eé]tica|manicur/i);
def('yoga', 'Yoga', 'relax', (k) => { k.wall('verde', ['#6BB05A', '#4E9458']).floor('madera', ['#E2C08E', '#D0AC78']).add('ventanal', CX, 45, { c: ['#FFFFFF'] }).add('esterilla', 62, 116).add('esterilla', 114, 116, { c: [TEAL] }).add('macetita', 12, 80).add('macetita', 164, 80); if (k.others) k.add('esterilla', 28, 104, { c: [PINK] }); if (k.others > 1) k.add('esterilla', 148, 104, { c: [GOLD] }); k.stand(112, 52).gang([{ x: 28, y: 100 }, { x: 148, y: 100 }, { x: 88, y: 98 }]); }, /yoga|pilates|medita/i);
def('dormitorio', 'Dormitorio', 'casa', (k) => { k.wall('papel', ['#D8D4EA', '#C6C0DE']).floor('madera', ['#C08A5E', '#AE7A50']).hang(['cuadro', 'cortinas', 'estante']).add('cama', CX, 98, { c: [k.pick([BLUE, PINK, TEAL])] }).add('mesilla', 52, 90).add('flexo', 52, 74).add('mesilla', 124, 90).add('alfombra', CX, 120).stand(120, 24).around(114); }, /dorm|siesta|cama\b/i);
def('estudio', 'Escritorio', 'casa', (k) => { k.wall('liso', ['#E4DCCB', '#D2C8B4']).floor('madera', ['#B98A66', '#A67A58']).hang(['estante', 'ventana', 'pizarra']).dine({ table: 'larga', tc: [WOOD], cc: [WOODD, BLUE], foods: ['portatil', 'cafe', 'portatil'], bg: false }).add('estanteria', 18, 84).add('pie', 160, 84); }, /estudi|deberes|trabaj/i);
def('mudanza', 'Mudanza', 'casa', (k) => { k.wall('liso', ['#EFE4D2', '#E0D2BC']).floor('madera', ['#D2A878', '#C0946A']).hang(['ventana', 'ventana']).lamps('bombilla', [CX]).add('cajas', 30, 88).add('cajas', 146, 88).add('cajas', 154, 120).add('planta', 20, 118).stand(112, 26).around(100); }, /mudanz|bricolaj|reform/i);
def('baile', 'Clase de baile', 'musica', (k) => { k.wall('liso', ['#F2D9C9', '#E6C6B4'], WOODD).floor('madera', ['#D9A878', '#C89666']).hang([['espejo', ['#C9A04E']], 'ventanal', ['espejo', ['#C9A04E']]]).add('altavoz', 14, 82).add('altavoz', 162, 82).stand(110, 22, { act: 'cheer' }).around(102, { act: 'cheer' }); }, /baile|bailar|salsa|bachata/i);
def('huerto', 'Huerto', 'naturaleza', (k) => { k.out('jardin').add('huerta', 44, 112).add('huerta', 132, 112).add('girasol', 14, 94).add('calabaza', CX, 122).add('cesta', 160, 96).stand(100, 22).around(94); }, /huert|jardin/i);
def('zoo', 'Zoo', 'naturaleza', (k) => { k.out('parque').add('jirafa', 38, 98).add('valla', 40, 108).add('valla', 88, 104).add('arbol', 154, 88).add('patos', 132, 98).add('senal', 158, 118).stand(116).around(108); }, /\bzoo|safari|granja|animales/i);
def('caballos', 'A caballo', 'naturaleza', (k) => { k.out('campo').add('caballo', 44, 112).add('caballo', 134, 112, { c: ['#5E3A2A'], f: 1 }).add('valla', 88, 84).add('arbol', 16, 86).stand(112, 20).around(98); }, /caball|h[ií]pic/i);
def('estrellas', 'Ver estrellas', 'naturaleza', (k) => { k.out(k.pick(['campo', 'mirador', 'montana'])).add('telescopio', 126, 112).add('picnic', 78, 122).add('pino', 18, 92).stand(112, 20).around(100); k.S.dim = 0.35; }, /estrella|astron|perseid|eclipse/i);
def('perros', 'Con perros', 'naturaleza', (k) => { k.out('parque').add('perroLocal', 126, 116).add('perroLocal', 44, 118).add('arbol', 22, 86).add('banco', 140, 94).add('balon', CX, 122).stand(108).around(100); }, /perr|protectora|mascota/i);
def('surf', 'Surf', 'deporte', (k) => { k.out('playa').add('surf', 30, 104).add('surf', 148, 104, { c: [PINK, GOLD] }).add('toalla', CX, 122).stand(110).around(102); k.S.wear = ''; }, /surf|kayak|buce|snorkel/i);
def('esqui', 'Esquí', 'deporte', (k) => { k.out('nieve').add('esquis', 36, 108).add('esquis', 142, 108, { c: [BLUE] }).add('pino', 16, 88, { c: ['#5E9A84'] }).add('pino', 162, 86, { c: ['#5E9A84'] }).stand(112).around(104); k.S.wear = 'bufanda'; }, /esqu[ií]|snow/i);
def('hielo', 'Patinaje', 'deporte', (k) => { k.out('nieve').add('valla', 30, 88).add('valla', 78, 86).add('valla', 126, 88).add('patin', 26, 116).add('patin', 152, 118, { c: [PINK] }).add('guirnalda', CX, 24).stand(110, 22, { act: 'cheer' }).around(104); k.S.wear = 'bufanda'; }, /patina|hielo/i);
def('escalada', 'Escalada', 'deporte', (k) => { k.wall('hormigon', ['#8E8AA0', '#7E7A92']).floor('moqueta', ['#5B7FD0', '#7A98E0']).add('rocodromo', CX, 52).add('pesas', 22, 82).stand(108, 26).around(102); }, /escalad|roc[oó]dromo|b[uú]lder/i);
def('golf', 'Golf', 'deporte', (k) => { k.out('campo').add('hoyo', 124, 106).add('arbol', 18, 88).add('arbusto', 156, 90).stand(112).around(102); }, /golf/i);
def('iglesia', 'Iglesia', 'cultura', (k) => { k.wall('piedra', ['#D9CDB8', '#C9BCA4']).floor('losas', ['#C9BEAE']).add('columna', 20, 66).add('columna', 156, 66).add('redonda', CX, 34, { c: [GOLD] }).add('velas', 60, 66).add('velas', 116, 66).add('banco', 44, 118).add('banco', 132, 118).add('alfombraR', CX, 122).stand(110).around(100); }, /iglesia|catedral|misa|bautiz|comuni/i);
def('globo', 'En globo', 'viaje', (k) => { k.out(k.pick(['campo', 'montana'])).add('globoA', 128, 96).add('globoA', 34, 72, { c: [TEAL, CREAM] }).add('flores', 26, 120).stand(112, 20).around(104).items('camara', null); }, /globo|paraca|parapente|avioneta/i);
def('barco', 'En barco', 'viaje', (k) => { k.out('puerto').add('velero', 132, 104).add('barca', 36, 118, { c: [RED] }).add('gaviota', 80, 26).stand(110, 20).around(106).items('camara', null); }, /barco|velero|crucero|ferry|catamar/i);
def('super', 'Supermercado', 'compras', (k) => { k.wall('metro', ['#EAF2EA', '#D6E4D8'], GREEN).floor('baldosa', ['#F2EFEA', '#E0DCD4']).add('estanteria', 24, 76).add('nevera', 60, 72).add('nevera', 86, 72).add('estanteria', 124, 76).add('caja', 160, 72).add('carrito', 128, 118).lamps('lampara', [44, 132], ['#FFFFFF']).stand(110, 20).around(102); }, /super|compra semanal|mercadona|ikea/i);
def('floristeria', 'Floristería', 'compras', (k) => { k.wall('verde', ['#7ABF6A', '#5FA85A']).floor('hidraulico', ['#F2EDE4', '#C9B8A0']).add('flores', 24, 84).add('girasol', 52, 84).add('flores', 82, 80, { c: ['#FFFFFF'] }).add('planta', 112, 84).add('vendedor', 146, 82).add('mostrador', 146, 98).add('cerezo', 14, 110).stand(112).around(106).items('flor', 'flor'); }, /flor|vivero|planta/i);
def('libreria', 'Librería', 'compras', (k) => { k.wall('madera', ['#8E5C3E', '#7A4E34']).floor('espiga', ['#C98C5A', '#B57B4E']); [22, 60, 116, 154].forEach((x) => k.add('estanteria', x, 74)); k.lamps('lampara', [40, 136], [GOLD]).add('alfombraR', CX, 122, { c: [TEAL, GOLD] }).add('libros', 36, 110).add('gatoLocal', 146, 116).stand(110).around(102).items('libro', 'libro'); }, /librer|comic/i);

export const VENUES = V;
export const DEFAULT_VENUE = { cena: 'restaurante', cafe: 'cafe', copas: 'cocteleria', cine: 'cine', cultura: 'museo', naturaleza: 'parque', viaje: 'ciudad', musica: 'concierto', casa: 'salon', deporte: 'estadio', fiesta: 'cumple', compras: 'tienda', juego: 'arcade', crear: 'ceramica', relax: 'spa' };
export const venuesOf = (type) => Object.values(V).filter((v) => v.type === type);
export const venueOr = (id, type) => (V[id] ? id : DEFAULT_VENUE[type] || 'restaurante');

export function composeStage(id, { seed = 1, n = 2 } = {}) {
  const v = V[id] || V.restaurante, k = kit(v.id, seed, Math.max(2, Math.min(7, n)));
  v.make(k);
  return k.S;
}

// Seed from a text, so a place keeps its looks.
export function seedOf(s) { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return (Math.abs(h) % 9973) + 1; }
