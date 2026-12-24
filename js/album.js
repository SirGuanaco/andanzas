// Stamps: small milestones worked out from your memories, never stored. Each one brings an object
// for your house.
import * as store from './store.js';
import { VENUES } from './scene/venues.js';
import { makeFrame, toTile, inFrame } from './map/osm.js';
import { exploredMask, seasonOf } from './map/render.js';

const type = (k) => (c) => c.type[k] || 0;
// id, name, goal, how to count, object you get
const LIST = [
  ['uno', 'Primer recuerdo', 1, (c) => c.n, 'globos'],
  ['diez', 'Diez planes', 10, (c) => c.n, 'tocadiscos'],
  ['v25', 'Veinticinco', 25, (c) => c.n, 'arcade'],
  ['v50', 'Cincuenta', 50, (c) => c.n, 'piano'],
  ['v100', 'Cien planes', 100, (c) => c.n, 'noria'],
  ['cenas', 'Buen comer', 5, type('cena'), 'farolillo'],
  ['cocinas', 'Vuelta al plato', 5, (c) => c.kitchens, 'biombo'],
  ['cafes', 'Cafeteros', 5, type('cafe'), 'pizarra'],
  ['copas', '¡Chinchín!', 5, type('copas'), 'neon'],
  ['cine', 'Palomitas', 3, type('cine'), 'pantalla'],
  ['arte', 'Muy cultos', 3, type('cultura'), 'escultura'],
  ['verde', 'Aire puro', 5, type('naturaleza'), 'hoguera'],
  ['maleta', 'Maleta hecha', 3, type('viaje'), 'tienda'],
  ['musica', 'Banda sonora', 3, type('musica'), 'bateria'],
  ['sofa', 'Manta y sofá', 5, type('casa'), 'chimenea'],
  ['sudar', 'En forma', 3, type('deporte'), 'futbolin'],
  ['fiesta', '¡Fiesta!', 3, type('fiesta'), 'disco'],
  ['compras', 'De tiendas', 3, type('compras'), 'maniqui'],
  ['todo', 'De todo un poco', 12, (c) => Object.keys(c.type).length, 'carrusel'],
  ['sitios10', 'Diez sitios', 10, (c) => c.places, 'bici'],
  ['sitios25', 'Callejeros', 25, (c) => c.places, 'coche'],
  ['fijos', 'Lo de siempre', 5, (c) => c.top, 'billar'],
  ['niebla', 'Sin niebla', 25, (c) => c.pct, 'farola'],
  ['pueblos', 'Tres ciudades', 3, (c) => c.towns, 'maletas'],
  ['pueblos10', 'Diez ciudades', 10, (c) => c.towns, 'velero'],
  ['pais', 'Otro país', 2, (c) => c.countries, 'palmera'],
  ['noche', 'Búhos', 5, (c) => c.night, 'arana'],
  ['pronto', 'Gallos', 5, (c) => c.morning, 'girasol'],
  ['lluvia', 'Bajo la lluvia', 1, (c) => c.rain, 'sombrilla'],
  ['nieve', 'Copos', 1, (c) => c.snow, 'munecoNieve'],
  ['estaciones', 'Todo el año', 4, (c) => c.seasons, 'cerezo'],
  ['navidad', 'Navidades', 1, (c) => c.xmas, 'abeto'],
  ['pandilla', 'La pandilla', 5, (c) => c.gang, 'bolos'],
  ['mesa', 'Mesa grande', 4, (c) => c.table, 'banderines'],
  ['patas', 'Cuatro patas', 1, (c) => c.pets, 'pesera'],
  ['foto', 'Primera foto', 1, (c) => c.photos, 'caballete'],
  ['fotos', 'Veinte fotos', 20, (c) => c.photos, 'telon'],
  ['taller', 'Manitas', 1, (c) => c.made, 'balon'],
  ['taller10', 'Artistas', 10, (c) => c.made, 'castillo'],
  ['mision', 'Misión cumplida', 1, (c) => c.missions, 'diana'],
  ['misiones', 'Diez misiones', 10, (c) => c.missions, 'canasta'],
  ['acuerdo', 'De acuerdo', 5, (c) => c.both, 'arco'],
  ['dias100', 'Cien días', 100, (c) => c.days, 'confeti'],
  ['dias365', 'Un año', 365, (c) => c.days, 'guirnalda'],
  ['dias1000', 'Mil días', 1000, (c) => c.days, 'dino'],
  ['aniversario', 'Aniversario', 1, (c) => c.anniversary, 'regalo'],
];

function count() {
  const s = store.get(), m = store.memories(), lat = s.city?.lat ?? 40;
  const c = { n: m.length, type: {}, night: 0, morning: 0, rain: 0, snow: 0, xmas: 0, table: 0, missions: 0, both: 0, anniversary: 0 };
  const by = {}, seasons = new Set(), kitchens = new Set(), towns = new Set(), countries = new Set(), since = s.couple?.since || '';
  for (const p of m) {
    c.type[p.type] = (c.type[p.type] || 0) + 1; by[p.placeId] = (by[p.placeId] || 0) + 1;
    if (p.moment === 'noche') c.night++; if (p.moment === 'mañana') c.morning++; if (p.weather === 'lluvia') c.rain++; if (p.weather === 'nieve') c.snow++;
    const md = (p.date || '').slice(5); if (md >= '12-22' || (md && md <= '01-06')) c.xmas++;
    if (p.date) seasons.add(seasonOf(lat, +p.date.slice(5, 7) - 1));
    c.table = Math.max(c.table, p.people.length); if (p.mission) c.missions++;
    const r = Object.values(p.ratings || {}); if (r.length === (s.solo ? 1 : 2) && r.every((x) => x === 5)) c.both++;
    if (since && md === since.slice(5) && p.date.slice(0, 4) > since.slice(0, 4)) c.anniversary++;
    const pl = s.places[p.placeId], v = p.venue || pl?.venue; if (v && VENUES[v]?.type === 'cena') kitchens.add(v);
    if (pl?.town) towns.add(pl.town); if (pl?.country) countries.add(pl.country);
  }
  c.places = Object.keys(by).length; c.top = Math.max(0, ...Object.values(by)); c.seasons = seasons.size; c.kitchens = kitchens.size; c.towns = towns.size; c.countries = countries.size;
  c.gang = store.gang().length; c.pets = store.pets().length; c.photos = Object.keys(s.photos).length; c.made = Object.keys(s.stuff).length; c.days = store.daysTogether() || 0; c.pct = explored(s, by);
  return c;
}
function explored(s, by) {
  if (!s.city) return 0;
  const f = makeFrame(s.city.lat, s.city.lon), a = [];
  for (const id of Object.keys(by)) { const p = s.places[id]; if (p && inFrame(f, p.lat, p.lon)) { const [x, y] = toTile(f, p.lat, p.lon); a.push([x, y]); } }
  if (s.home && inFrame(f, s.home.lat, s.home.lon)) a.push(toTile(f, s.home.lat, s.home.lon));
  return exploredMask(s.city, a, 9).pct;
}

const nameOf = (id, name) => (id === 'acuerdo' ? store.us(name, 'Favoritos') : name);
export function stamps() {
  const c = count();
  return LIST.map(([id, name, goal, get, prize]) => { const n = Math.min(goal, get(c)); return { id, name: nameOf(id, name), goal, n, got: n >= goal, prize }; });
}
const PRIZES = new Map(LIST.map((x) => [x[4], x]));
// For the house: why an object can't be used yet, or null.
export function lockOf(propId, list = stamps()) { const x = PRIZES.get(propId); if (!x) return null; return list.find((q) => q.id === x[0]).got ? null : `Sello «${nameOf(x[0], x[1])}»`; }

const key = () => 'andanzas.sellos.' + store.get().aid;
// Stamps won since the last look. The first time on this phone nothing is announced beyond the first few.
export function newStamps() {
  const got = stamps().filter((x) => x.got), raw = localStorage.getItem(key());
  if (raw == null && got.length > 3) { markSeen(got); return []; }
  const seen = new Set((raw || '').split(','));
  return got.filter((x) => !seen.has(x.id));
}
export function markSeen(list) { const seen = new Set((localStorage.getItem(key()) || '').split(',').filter(Boolean)); list.forEach((x) => seen.add(x.id)); localStorage.setItem(key(), [...seen].join(',')); }
