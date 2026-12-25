// State of the open Andanza. Filled live from Firestore (cloud.js); every change is applied here at
// once and written through the sink, so screens stay synchronous and work offline.
import { DEFAULT_LOOKS, isPet } from './pixel/sprites.js';
import { setCustomResolver } from './scene/props.js';
import { seedOf, composeStage } from './scene/venues.js';

const subs = new Set();

export const uid = () => Math.random().toString(36).slice(2, 10);
export const isoDate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const today = () => isoDate(new Date());

function fresh() {
  return {
    me: null,              // my account id
    aid: null,             // open Andanza id
    couple: null,          // { a, b, since } — a and b are the two members' account ids
    people: {},            // id → { id, name, rel, look, createdAt } (couple included, rel 'pareja')
    places: {},            // id → { id, name, address, lat, lon, town?, country?, venue?, stage? }
    plans: {},             // id → { id, title, placeId, date|null, moment, weather, people[], type, venue, note, ratings{}, says{}, status, createdAt }
    stuff: {},             // id → your own objects { kind:'object', w, h, pal, px, layer } and places { kind:'room', stage }
    photos: {},            // id → { id, planId, w, h, pal, px } (pixel version only; the original never leaves the phone)
    cities: {},            // id → maps of places you travelled to, same shape as city
    city: null,            // { name, lat, lon, w, h, grid, bcol, source }
    home: null,            // { lat, lon }
    house: null,           // stage of your own house
  };
}

let state = fresh();
let sink = null;
let gangMap = {}, coupleMap = {};
const compose = () => { state.people = { ...gangMap, ...coupleMap }; };

export const get = () => state;
export function subscribe(fn) { subs.add(fn); return () => subs.delete(fn); }
let queued = false;
function emit() {
  if (queued) return;
  queued = true;
  queueMicrotask(() => { queued = false; subs.forEach((f) => f(state)); });
}

// ---------------------------------------------------------------- from the cloud
export function attach(me, aid, s) { state = { ...fresh(), me, aid }; gangMap = {}; coupleMap = {}; sink = s; emit(); }
export function hydrateMeta(d) {
  coupleMap = {};
  for (const id of d.members) {
    const p = d.profiles?.[id] || {};
    coupleMap[id] = { id, name: p.name || '…', look: p.look || DEFAULT_LOOKS.a, rel: 'pareja' };
  }
  // Your own world has you in both seats.
  state.solo = d.members[0] === d.members[1];
  state.couple = { a: d.members[0], b: state.solo ? null : d.members[1], since: d.since || '' };
  const c = d.city || null;
  if (!c || !state.city || c.createdAt !== state.city.createdAt || c.name !== state.city.name) state.city = c;
  state.home = d.home || null;
  state.house = d.house || null;
  compose(); emit();
}
export function hydrateCol(col, items) {
  const m = Object.fromEntries(items.map((x) => [x.id, x]));
  if (col === 'people') { gangMap = m; compose(); } else state[col] = m;
  emit();
}

// ---------------------------------------------------------------- andanza settings
export const solo = () => !!state.solo;
export const us = (two, one) => (state.solo ? one : two);        // the same phrase for a couple and for one
export function setSince(since) { state.couple.since = since; sink?.meta({ since }); emit(); }
export function setCity(city, home = null) {
  state.city = city; state.home = home || { lat: city.lat, lon: city.lon };
  sink?.meta({ city, home: state.home }); emit();
}
// Same place, better drawing: the house stays where it is.
export function redrawCity(city) { state.city = city; sink?.meta({ city }); emit(); }
export function setHome(lat, lon) { state.home = { lat, lon }; sink?.meta({ home: state.home }); emit(); }
// The house is one record: the room, and inside it (yard) what is outside. Each is changed on its own.
function putHouse(house) { state.house = house; sink?.meta({ house }); emit(); }
export const setHouse = (stage) => putHouse({ ...stage, yard: yardStage() });
export const setYard = (stage) => putHouse({ ...houseStage(), yard: stage });

// ---------------------------------------------------------------- copies
export const exportData = () => JSON.stringify({ app: 'andanzas', v: 2, couple: couplePeople().map((p) => ({ id: p.id, name: p.name })), since: state.couple?.since || '', people: Object.values(gangMap), places: Object.values(state.places), plans: Object.values(state.plans), stuff: Object.values(state.stuff), photos: Object.values(state.photos), house: state.house, home: state.home });
// Adds what a copy holds without touching what is already here. `d` has gone through clean.js.
export function importData(d) {
  let n = 0;
  // Who is who: people already here keep their id, and the others take the seats left (a lost account, say).
  const here = [state.couple.a, state.couple.b].filter(Boolean), then = d.couple.filter(Boolean), ids = {};
  const left = here.filter((x) => !then.includes(x)).sort((x) => (then.length < 2 && x === state.me ? -1 : 0));
  for (const x of then) if (!here.includes(x) && left.length) ids[x] = left.shift();
  const swap = (o) => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [ids[k] || k, v]));
  for (const x of d.people) if (!gangMap[x.id]) { gangMap[x.id] = x; sink?.put('people', x.id, x); n++; }
  for (const col of ['places', 'stuff', 'photos']) for (const x of d[col]) if (!state[col][x.id]) { state[col][x.id] = x; sink?.put(col, x.id, x); n++; }
  for (const x of d.plans) if (!state.plans[x.id]) { const y = { ...x, ratings: swap(x.ratings), says: swap(x.says) }; state.plans[x.id] = y; sink?.put('plans', x.id, y); n++; }
  if (d.house && !state.house) { state.house = d.house; sink?.meta({ house: d.house }); }
  compose(); emit();
  return n;
}

// ---------------------------------------------------------------- people
export const RELS = [['amigos', 'Amistad'], ['familia', 'Familia'], ['mascotas', 'Mascota'], ['otros', 'Otros']];
export function savePerson(p) {
  const id = p.id || uid();
  if (coupleMap[id]) {
    coupleMap[id] = { ...coupleMap[id], name: p.name, look: p.look };
    sink?.meta({ [`profiles.${id}`]: { name: p.name, look: p.look } });
    if (id === state.me) sink?.profile({ name: p.name, look: p.look });
  } else {
    gangMap[id] = { createdAt: Date.now(), ...gangMap[id], ...p, id };
    sink?.put('people', id, gangMap[id]);
  }
  compose(); emit();
  return id;
}
export function deletePerson(id) {
  delete gangMap[id];
  sink?.del('people', id);
  for (const pl of Object.values(state.plans)) {
    if (pl.people.includes(id)) { pl.people = pl.people.filter((x) => x !== id); sink?.put('plans', pl.id, pl); }
  }
  compose(); emit();
}
export const couplePeople = () => (state.couple ? [state.people[state.couple.a], state.people[state.couple.b]].filter(Boolean) : []);
export const gang = () => Object.values(state.people).filter((p) => p.rel !== 'pareja').sort((a, b) => a.name.localeCompare(b.name, 'es'));

// ---------------------------------------------------------------- places & plans
export function savePlace(pl) {
  const existing = Object.values(state.places).find((p) => (pl.id && p.id === pl.id) || (Math.abs(p.lat - pl.lat) < 0.00015 && Math.abs(p.lon - pl.lon) < 0.00015));
  const id = existing ? existing.id : pl.id || uid();
  state.places[id] = { ...state.places[id], ...pl, id };
  sink?.put('places', id, state.places[id]); emit();
  return id;
}

export function isFuture(date) { return !date || date > today(); }

export function savePlan(p) {
  const id = p.id || uid();
  const prev = state.plans[id] || {};
  const status = p.status || (isFuture(p.date) ? 'pendiente' : 'hecho');
  state.plans[id] = { createdAt: Date.now(), rating: 0, note: '', people: [], ...prev, ...p, id, status, by: prev.by || state.me };
  sink?.put('plans', id, state.plans[id]); emit();
  return id;
}
export function deletePlan(id) {
  delete state.plans[id]; sink?.del('plans', id);
  for (const p of photosOf(id)) { delete state.photos[p.id]; sink?.del('photos', p.id); }
  emit();
}
// Each of you rates and says your own thing about a memory.
export function rate(id, n) { const p = state.plans[id]; if (!p) return; p.ratings = { ...p.ratings, [state.me]: n }; sink?.patch('plans', id, { [`ratings.${state.me}`]: n }); emit(); }
export function say(id, t) { const p = state.plans[id]; if (!p) return; p.says = { ...p.says, [state.me]: t }; sink?.patch('plans', id, { [`says.${state.me}`]: t }); emit(); }
export function ratingOf(p) { const l = Object.values(p.ratings || {}).filter(Boolean); return l.length ? Math.round(l.reduce((a, b) => a + b, 0) / l.length) : p.rating || 0; }

// ---------------------------------------------------------------- your own things: objects, places, photos, maps
export const uidShort = uid;
export function saveStuff(o) {
  const id = o.id || uid();
  state.stuff[id] = { createdAt: Date.now(), by: state.me, ...state.stuff[id], ...o, id, rev: Date.now() };
  sink?.put('stuff', id, state.stuff[id]); emit();
  return id;
}
export function deleteStuff(id) { delete state.stuff[id]; sink?.del('stuff', id); emit(); }
export const objects = () => Object.values(state.stuff).filter((x) => x.kind === 'object').sort((a, b) => b.createdAt - a.createdAt);
export const rooms = () => Object.values(state.stuff).filter((x) => x.kind === 'room').sort((a, b) => b.createdAt - a.createdAt);
export function savePhoto(o) { const id = o.id || uid(); state.photos[id] = { createdAt: Date.now(), by: state.me, ...o, id }; sink?.put('photos', id, state.photos[id]); emit(); return id; }
export function deletePhoto(id) { delete state.photos[id]; sink?.del('photos', id); emit(); }
export const photosOf = (planId) => Object.values(state.photos).filter((p) => p.planId === planId).sort((a, b) => a.createdAt - b.createdAt);
export function saveCityMap(c) { const id = c.id || uid(); state.cities[id] = { ...c, id }; sink?.put('cities', id, state.cities[id]); emit(); return id; }
export function deleteCityMap(id) { delete state.cities[id]; sink?.del('cities', id); emit(); }
export function patchPlace(id, fields) { const p = state.places[id]; if (!p) return; Object.assign(p, fields); sink?.put('places', id, p); emit(); }

// "Italiano en Trattoria Nonna", but not "Cine en Cine Luna".
export function autoTitle(venueName, placeName) {
  const plain = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), v = plain(venueName), n = plain(placeName);
  if (n === 'casa') return `${venueName} en casa`;
  return v.split(' ').some((w) => w.length > 3 && n.includes(w)) || n.includes(v) ? placeName : `${venueName} en ${placeName}`;
}

// Lets the scene engine draw your creations: 'u:<id>' objects, 'p:<id>' framed photos.
setCustomResolver((id) => {
  if (id.startsWith('u:')) { const o = state.stuff[id.slice(2)]; return o && o.px ? o : null; }
  if (id.startsWith('p:')) { const o = state.photos[id.slice(2)]; return o ? { ...o, name: 'Foto', layer: 'wall', frame: '#8A5A3C', ...halfPhoto(o) } : null; }
  return null;
});
const halves = new Map();
function halfPhoto(o) {   // photos hang at a third of their size
  if (!halves.has(o.id)) { const w = Math.floor(o.w / 3), h = Math.floor(o.h / 3); let px = ''; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px += o.px[(y * 3 + 1) * o.w + x * 3 + 1]; halves.set(o.id, { w, h, px }); }
  return halves.get(o.id);
}
export function completeMission(id) {
  const p = state.plans[id]; if (!p) return;
  p.status = 'hecho'; p.mission = true; if (!p.date || p.date > today()) p.date = today();
  sink?.put('plans', id, p); emit();
}

const byDateDesc = (a, b) => (b.date || '').localeCompare(a.date || '') || b.createdAt - a.createdAt;
export const placeOf = (p) => state.places[p.placeId];
export const memories = () => Object.values(state.plans).filter((p) => p.status === 'hecho').sort(byDateDesc);
export const missions = () => Object.values(state.plans).filter((p) => p.status !== 'hecho').sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'));

export function placeStats() {
  const out = {};
  for (const p of memories()) {
    const o = out[p.placeId] || (out[p.placeId] = { count: 0, last: null, people: {} });
    o.count++;
    if (!o.last) o.last = p;
    p.people.forEach((id) => { o.people[id] = (o.people[id] || 0) + 1; });
  }
  return out;
}

export function personStats(id) {
  const list = memories().filter((p) => p.people.includes(id));
  const n = list.length;
  return { count: n, first: list[list.length - 1] || null, hearts: n >= 12 ? 5 : n >= 8 ? 4 : n >= 5 ? 3 : n >= 2 ? 2 : n >= 1 ? 1 : 0 };
}

export function daysTogether() {
  const since = state.couple?.since;
  if (!since) return null;
  return Math.max(0, Math.floor((Date.parse(today()) - Date.parse(since)) / 86400000));
}

// Everything the scene engine needs to draw a plan. The couple goes first.
export function castOf(people = []) {
  return [...couplePeople(), ...people.map((id) => state.people[id]).filter((p) => p && p.rel !== 'pareja')].map((p) => ({ id: p.id, look: p.look, name: p.name, ...(state.solo ? { solo: true } : {}) }));
}
export function sceneOf(p) {
  const pl = state.places[p.placeId], room = p.room && state.stuff[p.room];
  const atHome = p.type === 'casa' && (!p.venue || p.venue === 'salon') && state.house && pl && state.home && Math.abs(pl.lat - state.home.lat) < 0.001 && Math.abs(pl.lon - state.home.lon) < 0.001;
  const own = room?.stage || (pl?.stage && (!p.venue || !pl.venue || p.venue === pl.venue) ? pl.stage : null) || (atHome ? houseStage() : null);
  return { stage: own || undefined, venue: p.venue || pl?.venue, type: p.type, seed: pl?.seed || seedOf(pl ? pl.name : p.title || 'x'), moment: p.moment, weather: p.weather || '', cast: castOf(p.people) };
}
// The house as it is now: your own, or a cosy default.
export function houseStage() {
  const base = composeStage('salon', { seed: 3, n: 2 }); if (!state.house) return base;
  const { yard, ...s } = state.house;
  // Older versions put the landscape over the room and lost its walls: the furniture goes back indoors.
  return s.out || !s.wall || !s.floor ? { ...s, out: null, wall: s.wall || base.wall, floor: s.floor || base.floor } : s;
}
export const yardStage = () => state.house?.yard || { v: 1, venue: 'salon', seed: 3, out: state.house?.out || 'jardin', wall: null, floor: null, props: [] };
export const pets = () => gang().filter((p) => isPet(p.look));

// One year ago today (± same day), for the "hace un año" surprise.
export function onThisDay() {
  const t = today().slice(5);
  return memories().find((p) => p.date && p.date.slice(5) === t && p.date.slice(0, 4) < today().slice(0, 4)) || null;
}
