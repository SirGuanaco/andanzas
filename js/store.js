// State of the open Andanza. Filled live from Firestore (cloud.js); every change is applied here at
// once and written through the sink, so screens stay synchronous and work offline.
import { DEFAULT_LOOKS } from './pixel/sprites.js';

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
    places: {},            // id → { id, name, address, lat, lon }
    plans: {},             // id → { id, title, placeId, date|null, moment, people[], type, note, rating, status, createdAt }
    city: null,            // { name, lat, lon, w, h, grid, bcol, source }
    home: null,            // { lat, lon }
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
  state.couple = { a: d.members[0], b: d.members[1], since: d.since || '' };
  const c = d.city || null;
  if (!c || !state.city || c.createdAt !== state.city.createdAt || c.name !== state.city.name) state.city = c;
  state.home = d.home || null;
  compose(); emit();
}
export function hydrateCol(col, items) {
  const m = Object.fromEntries(items.map((x) => [x.id, x]));
  if (col === 'people') { gangMap = m; compose(); } else state[col] = m;
  emit();
}

// ---------------------------------------------------------------- andanza settings
export function setSince(since) { state.couple.since = since; sink?.meta({ since }); emit(); }
export function setCity(city) {
  state.city = city; state.home = { lat: city.lat, lon: city.lon };
  sink?.meta({ city, home: state.home }); emit();
}
export function setHome(lat, lon) { state.home = { lat, lon }; sink?.meta({ home: state.home }); emit(); }
export const exportData = () => JSON.stringify({ ...state, city: state.city && { ...state.city, grid: undefined, bcol: undefined } }, null, 1);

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
export function deletePlan(id) { delete state.plans[id]; sink?.del('plans', id); emit(); }
export function completeMission(id) {
  const p = state.plans[id]; if (!p) return;
  p.status = 'hecho'; if (!p.date || p.date > today()) p.date = today();
  sink?.put('plans', id, p); emit();
}

const byDateDesc = (a, b) => (b.date || '').localeCompare(a.date || '') || b.createdAt - a.createdAt;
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

// Cast for a scene: others around the couple, couple in the middle.
export function sceneCast(plan) {
  const couple = couplePeople().map((p) => p.look);
  const others = plan.people.map((id) => state.people[id]).filter(Boolean).map((p) => p.look);
  const left = others.slice(0, Math.ceil(Math.min(others.length, 5) / 2)), right = others.slice(left.length, 5);
  return { cast: [...left, ...couple, ...right], coupleIdx: couple.length === 2 ? left.length : null };
}

// One year ago today (± same day), for the "hace un año" surprise.
export function onThisDay() {
  const t = today().slice(5);
  return memories().find((p) => p.date && p.date.slice(5) === t && p.date.slice(0, 4) < today().slice(0, 4)) || null;
}
