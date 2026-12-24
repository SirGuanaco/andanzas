// Made-up couple and memories for trying the app on localhost (?demo, ?demo=vacio, ?demo=solo).
import { demoCity } from '../js/map/demo.js';
import { randomLook, DEFAULT_LOOKS } from '../js/pixel/sprites.js';
import { VENUES } from '../js/scene/venues.js';
import { rng } from '../js/pixel/core.js';
import { TILE_M } from '../js/map/osm.js';

export function fill(store, empty = false, solo = false) {
  const r = rng(11), LAT = 39.47, LON = -0.376, city = demoCity('Villapíxel', LAT, LON), now = new Date();
  store.attach('demoA', 'demo', null);
  store.hydrateMeta({ members: ['demoA', solo ? 'demoA' : 'demoB'], since: `${now.getFullYear() - 2}-03-14`, city, home: { lat: LAT, lon: LON }, house: null, profiles: { demoA: { name: 'Nora', look: DEFAULT_LOOKS.a }, demoB: { name: 'Leo', look: DEFAULT_LOOKS.b } } });
  if (empty) return;
  const people = [['Vera', 'amigos', 'persona'], ['Hugo', 'amigos', 'persona'], ['Abuela Pilar', 'familia', 'persona'], ['Iris', 'amigos', 'persona'], ['Toto', 'mascotas', 'perro'], ['Miso', 'mascotas', 'gato']].map(([name, rel, kind], i) => ({ id: 'per' + i, name, rel, look: randomLook(kind, r), createdAt: i }));
  const at = (dx, dy) => ({ lat: LAT - (dy * TILE_M) / 110574, lon: LON + (dx * TILE_M) / (111320 * Math.cos((LAT * Math.PI) / 180)) });
  const L = [['Casa Lola', 'tapas', -14, -8], ['Trattoria Nonna', 'italiano', 9, -20], ['Parque del Lago', 'parque', 10, 4], ['Cala Bonita', 'playa', -8, 50], ['Cine Luna', 'cine', -18, 16], ['Bar Farola', 'cocteleria', 20, 18], ['Museo Azul', 'museo', -22, -26], ['Café Nube', 'cafe', 2, 10], ['La Arrocería', 'arroceria', -20, 36], ['Sala Volt', 'concierto', 26, -10], ['Sushi Kumo', 'japones', 14, 34]];
  const places = L.map(([name, venue, dx, dy], i) => ({ id: 'pla' + i, name, address: 'Calle Mayor', ...at(dx, dy), town: 'Villapíxel', country: 'España', venue }));
  places.push({ id: 'casa1', name: 'Casa', address: '', lat: LAT, lon: LON, town: 'Villapíxel', country: 'España', venue: 'salon' });
  for (const [id, name, town, country, lat, lon, venue] of [['lis', 'Mirador da Graça', 'Lisboa', 'Portugal', 38.716, -9.13, 'mirador'], ['rom', 'Trastevere', 'Roma', 'Italia', 41.889, 12.469, 'ciudad'], ['pir', 'Refugio', 'Benasque', 'España', 42.6, 0.52, 'nieve'], ['tok', 'Shinjuku', 'Tokio', 'Japón', 35.69, 139.7, 'japones']]) places.push({ id, name, address: town, lat, lon, town, country, venue });
  const plans = [], moments = ['mañana', 'tarde', 'noche'];
  for (let i = 0; i < 34; i++) {
    const p = places[i < places.length ? i : Math.floor(r() * places.length)], v = VENUES[p.venue], d = new Date(now); d.setDate(d.getDate() - Math.floor(i * 17 + r() * 9) - 1);
    plans.push({ id: 'pl' + i, title: store.autoTitle(v.name, p.name), placeId: p.id, date: store.isoDate(d), moment: moments[Math.floor(r() * 3)], weather: p.venue === 'nieve' ? 'nieve' : r() < 0.1 ? 'lluvia' : '', people: people.filter(() => r() < 0.28).map((x) => x.id), type: v.type, venue: p.venue, note: i % 3 ? '' : 'Nos reímos muchísimo y volvimos andando.', ratings: { demoA: 3 + Math.floor(r() * 3), demoB: 3 + Math.floor(r() * 3) }, says: i % 2 ? {} : { demoB: 'Repetimos fijo' }, status: 'hecho', createdAt: 1e12 + i });
  }
  const soon = new Date(now); soon.setDate(soon.getDate() + 3);
  plans.push({ id: 'mi1', title: 'Cena de aniversario', placeId: 'pla1', date: store.isoDate(soon), moment: 'noche', people: [], type: 'cena', venue: 'italiano', ratings: {}, says: {}, note: '', status: 'pendiente', createdAt: 2e12 }, { id: 'mi2', title: 'Ver amanecer en la playa', placeId: 'pla3', date: null, moment: 'mañana', people: ['per0'], type: 'naturaleza', venue: 'playa', ratings: {}, says: {}, note: '', status: 'pendiente', createdAt: 2e12 + 1 });
  store.hydrateCol('people', people); store.hydrateCol('places', places); store.hydrateCol('plans', plans);
}
