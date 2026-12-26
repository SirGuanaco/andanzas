// Made-up couple and memories for trying the app on localhost (?demo, ?demo=vacio, ?demo=solo).
import { KINDS, kindForVenue } from '../js/plans/catalog.js';
import { randomLook, DEFAULT_LOOKS } from '../js/pixel/sprites.js';
import { VENUES } from '../js/scene/venues.js';
import { rng } from '../js/pixel/core.js';

export function fill(store, empty = false, solo = false) {
  const r = rng(11), now = new Date();
  store.attach('demoA', 'demo', null);
  store.hydrateMeta({ members: ['demoA', solo ? 'demoA' : 'demoB'], since: `${now.getFullYear() - 2}-03-14`, house: null, profiles: { demoA: { name: 'Nora', look: DEFAULT_LOOKS.a }, demoB: { name: 'Leo', look: DEFAULT_LOOKS.b } } });
  if (!/nuevo/.test(location.search)) store.createWorld({ name: 'Villapíxel', base: new URLSearchParams(location.search).get('base') || 'isla', seed: 7 });
  if (empty) return;
  const people = [['Vera', 'amigos', 'persona'], ['Hugo', 'amigos', 'persona'], ['Abuela Pilar', 'familia', 'persona'], ['Iris', 'amigos', 'persona'], ['Toto', 'mascotas', 'perro'], ['Miso', 'mascotas', 'gato']].map(([name, rel, kind], i) => ({ id: 'per' + i, name, rel, look: randomLook(kind, r), createdAt: i }));
  const L = [['Casa Lola', 'tapas', -14, -8], ['Trattoria Nonna', 'italiano', 9, -20], ['Parque del Lago', 'parque', 10, 4], ['Cala Bonita', 'playa', -8, 50], ['Cine Luna', 'cine', -18, 16], ['Bar Farola', 'cocteleria', 20, 18], ['Museo Azul', 'museo', -22, -26], ['Café Nube', 'cafe', 2, 10], ['La Arrocería', 'arroceria', -20, 36], ['Sala Volt', 'concierto', 26, -10], ['Sushi Kumo', 'japones', 14, 34]];
  const places = L.map(([name, venue, dx, dy], i) => ({ id: 'pla' + i, name, venue, kind: kindForVenue(venue)?.id }));
  places.push({ id: 'casa1', name: 'Casa', home: true, venue: 'salon' });
  for (const [id, name, town, country, lat, lon, venue] of [['lis', 'Mirador da Graça', 'Lisboa', 'Portugal', 38.716, -9.13, 'mirador'], ['rom', 'Trastevere', 'Roma', 'Italia', 41.889, 12.469, 'ciudad'], ['pir', 'Refugio', 'Benasque', 'España', 42.6, 0.52, 'nieve'], ['tok', 'Shinjuku', 'Tokio', 'Japón', 35.69, 139.7, 'japones']]) places.push({ id, name: `${name}, ${town}`, venue });
  const plans = [], moments = ['mañana', 'tarde', 'noche'];
  for (let i = 0; i < 34; i++) {
    const p = places[i < places.length ? i : Math.floor(r() * places.length)], v = VENUES[p.venue], d = new Date(now); d.setDate(d.getDate() - Math.floor(i * 17 + r() * 9) - 1);
    plans.push({ id: 'pl' + i, title: kindForVenue(p.venue)?.name || v.name, kind: kindForVenue(p.venue)?.id, placeId: p.id, date: store.isoDate(d), moment: moments[Math.floor(r() * 3)], weather: p.venue === 'nieve' ? 'nieve' : r() < 0.1 ? 'lluvia' : '', people: people.filter(() => r() < 0.28).map((x) => x.id), type: v.type, venue: p.venue, note: i % 3 ? '' : 'Nos reímos muchísimo y volvimos andando.', ratings: { demoA: 3 + Math.floor(r() * 3), demoB: 3 + Math.floor(r() * 3) }, says: i % 2 ? {} : { demoB: 'Repetimos fijo' }, status: 'hecho', createdAt: 1e12 + i });
  }
  const soon = new Date(now); soon.setDate(soon.getDate() + 3);
  plans.push({ id: 'mi1', title: 'Cena de aniversario', placeId: 'pla1', date: store.isoDate(soon), moment: 'noche', people: [], type: 'cena', venue: 'italiano', ratings: {}, says: {}, note: '', status: 'pendiente', createdAt: 2e12 }, { id: 'mi2', title: 'Ver amanecer en la playa', placeId: 'pla3', date: null, moment: 'mañana', people: ['per0'], type: 'naturaleza', venue: 'playa', ratings: {}, says: {}, note: '', status: 'pendiente', createdAt: 2e12 + 1 });
  // ?muchos: a world full of plans.
  if (/muchos/.test(location.search)) Object.values(KINDS).slice(0, 200).forEach((k, i) => { const d = new Date(now); d.setDate(d.getDate() - i * 3); if (!k.home) places.push({ id: 'mu' + i, name: '', kind: k.id, venue: k.venue }); plans.push({ id: 'mu' + i, title: k.name, kind: k.id, placeId: k.home ? 'casa1' : 'mu' + i, date: store.isoDate(d), moment: moments[i % 3], weather: '', people: i % 3 ? [] : [people[i % 5].id], type: k.type, venue: k.venue, ratings: {}, says: {}, note: '', status: 'hecho', createdAt: 1e12 + i }); });
  store.hydrateCol('people', people); store.hydrateCol('places', places); store.hydrateCol('plans', plans);
}
