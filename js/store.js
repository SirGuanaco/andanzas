// State of the open Andanza. Filled live from Firestore (cloud.js); every change is applied here at
// once and written through the sink, so screens stay synchronous and work offline.
import { DEFAULT_LOOKS, isPet } from './pixel/sprites.js';
import { setCustomResolver } from './scene/props.js';
import { seedOf, composeStage, VENUES } from './scene/venues.js';
import { decode, GW, GH } from './map/tiles.js';
import { buildWorld } from './map/build.js';
import { findSpot } from './map/spots.js';
import { KINDS } from './plans/catalog.js';
import { plain, learn } from './plans/match.js';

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
    places: {},            // id → { id, name ('' = only the plan), kind?, label?, venue?, stage?, seed?, home?, wx, wy } — wx, wy: its tile in your world
    plans: {},             // id → { id, title, kind (see plans/catalog.js), placeId, date|null, moment, weather, people[], type, venue, note, ratings{}, says{}, status, createdAt }
    stuff: {},             // id → your own objects { kind:'object', w, h, pal, px, layer } and places { kind:'room', stage }
    photos: {},            // id → { id, planId, w, h, pal, px } (pixel version only; the original never leaves the phone)
    world: null,           // your invented world: { name, w, h, grid, things: {'x_y': object}, home: {x, y}, trails, createdAt }
    paint: {},             // id → { id, t: {'x_y': 256 characters} }: pixels painted by hand, in blocks of 8×8 tiles
    city: null, home: null,        // the real map of the first versions, only to recognise old places at home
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
  state.city = d.city ? { lat: d.city.lat } : null; state.home = d.home || null;
  const w = readWorld(d.world);        // the same object while nothing changes: drawing it takes a while
  if (keyOf(w) !== keyOf(state.world)) state.world = w;
  state.house = d.house || null;
  compose(); emit();
}
export function hydrateCol(col, items) {
  const m = Object.fromEntries(items.map((x) => [x.id, x]));
  if (col === 'people') { gangMap = m; compose(); } else state[col] = m;
  if (col === 'paint') flat = null;
  emit();
}

// ---------------------------------------------------------------- andanza settings
export const solo = () => !!state.solo;
export const us = (two, one) => (state.solo ? one : two);        // the same phrase for a couple and for one
export function setSince(since) { state.couple.since = since; sink?.meta({ since }); emit(); }

// ---------------------------------------------------------------- your world
// Kept by rows, so two people painting different corners do not undo each other.
const rowsOf = (w) => Object.fromEntries(Array.from({ length: w.h }, (_, y) => [y, w.grid.slice(y * w.w, (y + 1) * w.w)]));
const rawWorld = (w) => ({ name: w.name, w: w.w, h: w.h, r: rowsOf(w), d: w.things, home: w.home, trails: w.trails, createdAt: w.createdAt });
function readWorld(r) {
  if (!r) return null;
  const w = r.w || GW, h = r.h || GH; let grid = '';
  for (let y = 0; y < h; y++) { const l = r.r?.[y]; grid += l?.length === w ? l : '0'.repeat(w); }
  return { name: r.name || '', w, h, grid, things: Object.fromEntries(Object.entries(r.d || {}).filter(([, v]) => v)), home: r.home || { x: w >> 1, y: h >> 1 }, trails: r.trails !== false, createdAt: r.createdAt || 1 };
}
const keyOf = (w) => (w ? [w.name, w.grid, Object.entries(w.things).sort((a, b) => (a[0] < b[0] ? -1 : 1)).join(';'), w.home.x, w.home.y, w.trails, w.createdAt].join('|') : '');
let flat = null;
// Every hand-painted tile: { 'x_y': 256 characters }.
export function painted() { if (!flat) { flat = {}; for (const c of Object.values(state.paint)) for (const k in c.t || {}) if (c.t[k]) flat[k] = c.t[k]; } return flat; }
const chunkOf = (k) => k.split('_').map((n) => n >> 3).join('_');

const inside = (b) => ({ w: b.w, h: b.h, grid: b.grid, things: {}, home: { x: b.home[0], y: b.home[1] }, createdAt: Date.now() });
export function createWorld({ name, base, seed }) {
  state.world = { ...inside(buildWorld(base, seed)), name, trails: true };
  sink?.meta({ world: rawWorld(state.world) }); settle(); emit();
}
// Another terrain under the same memories: whatever was painted goes, and every place finds its spot again.
export function changeTerrain({ base, seed }) {
  state.world = { ...state.world, ...inside(buildWorld(base, seed)) };
  sink?.meta({ world: rawWorld(state.world) });
  for (const id of Object.keys(state.paint)) sink?.del('paint', id); state.paint = {}; flat = null;
  for (const p of Object.values(state.places)) { delete p.wx; delete p.wy; }
  settle(); emit();
}
const patchWorld = (f) => { state.world = { ...state.world, ...f }; sink?.meta(Object.fromEntries(Object.entries(f).map(([k, v]) => ['world.' + k, v]))); emit(); };
export const renameWorld = (name) => patchWorld({ name });
export const setTrails = (trails) => patchWorld({ trails });
export const moveHome = (x, y) => patchWorld({ home: { x, y } });
// From the editor: only what changed is sent.
// `from`: the world as it was when the painting began. What the other person painted meanwhile stays.
export function saveWorld({ grid, things, paint, from = null }) {
  if (from) {
    const now = painted(), keep = (mine, was, cur) => { const o = { ...cur }; for (const k of new Set([...Object.keys(mine), ...Object.keys(was)])) if (mine[k] !== was[k]) { if (mine[k]) o[k] = mine[k]; else delete o[k]; } return o; };
    grid = [...grid].map((c, i) => (c === from.grid[i] ? state.world.grid[i] : c)).join(''); things = keep(things, from.things, state.world.things); paint = keep(paint, from.paint, now);
  }
  const w = state.world, f = {}, was = rowsOf(w), n = w.w;
  for (let y = 0; y < w.h; y++) { const l = grid.slice(y * n, (y + 1) * n); if (l !== was[y]) f['world.r.' + y] = l; }
  const th = { ...w.things };
  for (const k of new Set([...Object.keys(w.things), ...Object.keys(things)])) if ((things[k] || '') !== (w.things[k] || '')) { f['world.d.' + k] = things[k] || ''; if (things[k]) th[k] = things[k]; else delete th[k]; }
  if (Object.keys(f).length) { state.world = { ...w, grid, things: th }; sink?.meta(f); }
  const old = painted(), blocks = {};
  for (const k of new Set([...Object.keys(old), ...Object.keys(paint)])) if ((paint[k] || '') !== (old[k] || '')) (blocks[chunkOf(k)] = blocks[chunkOf(k)] || {})[k] = paint[k] || '';
  for (const [id, t] of Object.entries(blocks)) { state.paint[id] = { id, t: { ...state.paint[id]?.t, ...t } }; sink?.merge('paint', id, { t }); }
  flat = null; emit();
}

export const isHome = (p) => !!p && (!!p.home || plain(p.name) === 'casa' || (!!state.home && p.lat != null && Math.abs(p.lat - state.home.lat) < 0.00015 && Math.abs(p.lon - state.home.lon) < 0.00015));
// Its tile, or null if it is not on the map yet.
export const spotOf = (p) => (isHome(p) && state.world ? [state.world.home.x, state.world.home.y] : Number.isFinite(p?.wx) ? [p.wx, p.wy] : null);
// Gives a spot to every place with plans that still has none (new ones, and those from the real map).
export function settle() {
  const w = state.world; if (!w) return false;
  const first = {}; for (const p of Object.values(state.plans)) { const t = p.date || '9'; if (!first[p.placeId] || t < first[p.placeId]) first[p.placeId] = t; }
  const list = Object.values(state.places).filter((p) => first[p.id] && !isHome(p)), todo = list.filter((p) => !Number.isFinite(p.wx));
  if (!todo.length) return false;
  const g = decode(w.grid), things = new Set(Object.keys(w.things)), taken = list.filter((p) => Number.isFinite(p.wx)).map((p) => [p.wx, p.wy]);
  todo.sort((a, b) => (first[a.id] + a.id < first[b.id] + b.id ? -1 : 1));
  for (const p of todo) {
    const [x, y] = findSpot(g, w.w, w.h, KINDS[p.kind]?.venue || p.venue, p.id, [w.home.x, w.home.y], taken, things);
    taken.push([x, y]); p.wx = x; p.wy = y; sink?.patch('places', p.id, { wx: x, wy: y });
  }
  emit(); return true;
}
export const movePlace = (id, x, y) => { const p = state.places[id]; if (!p) return; p.wx = x; p.wy = y; sink?.patch('places', id, { wx: x, wy: y }); emit(); };
// What a place is called: its name, or the plan it is for.
export const placeName = (p) => (!p ? '' : p.name || (isHome(p) ? 'Casa' : KINDS[p.kind]?.name || p.label || VENUES[p.venue]?.name || ''));
// The house is one record: the room, and inside it (yard) what is outside. Each is changed on its own.
function putHouse(house) { state.house = house; sink?.meta({ house }); emit(); }
export const setHouse = (stage) => putHouse({ ...stage, yard: yardStage() });
export const setYard = (stage) => putHouse({ ...houseStage(), yard: stage });

// ---------------------------------------------------------------- copies
export const exportData = () => JSON.stringify({ app: 'andanzas', v: 2, couple: couplePeople().map((p) => ({ id: p.id, name: p.name })), since: state.couple?.since || '', people: Object.values(gangMap), places: Object.values(state.places), plans: Object.values(state.plans), stuff: Object.values(state.stuff), photos: Object.values(state.photos), house: state.house, home: state.home, world: state.world && rawWorld(state.world), paint: Object.values(state.paint) });
// Adds what a copy holds without touching what is already here. `d` has gone through clean.js.
export function importData(d) {
  let n = 0;
  // An empty world becomes the one in the copy. In one with memories the new places look for a gap.
  const blank = !Object.keys(state.plans).length;
  if (blank && d.world) { state.world = readWorld(d.world); sink?.meta({ world: d.world }); for (const x of d.paint) { state.paint[x.id] = x; sink?.put('paint', x.id, x); } flat = null; }
  else for (const x of d.places) { delete x.wx; delete x.wy; }
  // Who is who: people already here keep their id, and the others take the seats left (a lost account, say).
  const here = [state.couple.a, state.couple.b].filter(Boolean), then = d.couple.filter(Boolean), ids = {};
  const left = here.filter((x) => !then.includes(x)).sort((x) => (then.length < 2 && x === state.me ? -1 : 0));
  for (const x of then) if (!here.includes(x) && left.length) ids[x] = left.shift();
  const swap = (o) => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [ids[k] || k, v]));
  for (const x of d.people) if (!gangMap[x.id]) { gangMap[x.id] = x; sink?.put('people', x.id, x); n++; }
  for (const col of ['places', 'stuff', 'photos']) for (const x of d[col]) if (!state[col][x.id]) { state[col][x.id] = x; sink?.put(col, x.id, x); n++; }
  for (const x of d.plans) if (!state.plans[x.id]) { const y = { ...x, ratings: swap(x.ratings), says: swap(x.says) }; state.plans[x.id] = y; sink?.put('plans', x.id, y); n++; }
  if (d.house && !state.house) { state.house = d.house; sink?.meta({ house: d.house }); }
  compose(); settle(); emit();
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
  const id = pl.id || uid(), was = state.places[id];
  state.places[id] = { ...was, ...pl, id };
  if (was && !Object.values(state.plans).some((p) => p.placeId === id)) { delete state.places[id].wx; delete state.places[id].wy; }   // empty until now: its old spot may be taken
  sink?.put('places', id, state.places[id]); emit();
  return id;
}

// The place where a plan goes, if it already exists: the one with that name; without a name, the one for
// that kind of plan; at home, home.
export function placeFor({ kind = null, where = '', label = '' }) {
  const w = plain(where), all = Object.values(state.places), k = KINDS[kind];
  if (w ? w === 'casa' || w === 'en casa' : k?.home) return all.find(isHome) || null;
  if (w) return all.find((p) => p.name && plain(p.name) === w) || null;
  return all.find((p) => !p.name && !isHome(p) && (k ? p.kind === kind : !p.kind && plain(p.label) === plain(label))) || null;
}
// A place without a name exists only for its plans.
function tidy(id) { const p = state.places[id]; if (p && !p.name && !p.stage && !Object.values(state.plans).some((q) => q.placeId === id)) { delete state.places[id]; sink?.del('places', id); } }
export const pastWords = () => learn(Object.values(state.plans), (p) => state.places[p.placeId]?.name);

export function isFuture(date) { return !date || date > today(); }

export function savePlan(p) {
  const id = p.id || uid();
  const prev = state.plans[id] || {};
  const status = p.status || (isFuture(p.date) ? 'pendiente' : 'hecho');
  state.plans[id] = { createdAt: Date.now(), rating: 0, note: '', people: [], ...prev, ...p, id, status, by: prev.by || state.me };
  sink?.put('plans', id, state.plans[id]);
  if (prev.placeId && prev.placeId !== p.placeId) tidy(prev.placeId);
  settle(); emit();
  return id;
}
export function deletePlan(id) {
  const pid = state.plans[id]?.placeId;
  delete state.plans[id]; sink?.del('plans', id); tidy(pid);
  for (const p of photosOf(id)) { delete state.photos[p.id]; sink?.del('photos', p.id); }
  emit();
}
// Each of you rates and says your own thing about a memory.
export function rate(id, n) { const p = state.plans[id]; if (!p) return; p.ratings = { ...p.ratings, [state.me]: n }; sink?.patch('plans', id, { [`ratings.${state.me}`]: n }); emit(); }
export function say(id, t) { const p = state.plans[id]; if (!p) return; p.says = { ...p.says, [state.me]: t }; sink?.patch('plans', id, { [`says.${state.me}`]: t }); emit(); }
export function ratingOf(p) { const l = Object.values(p.ratings || {}).filter(Boolean); return l.length ? Math.round(l.reduce((a, b) => a + b, 0) / l.length) : p.rating || 0; }

// ---------------------------------------------------------------- your own things: objects, places, photos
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
export function patchPlace(id, fields) { const p = state.places[id]; if (!p) return; Object.assign(p, fields); sink?.put('places', id, p); emit(); }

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
  const atHome = (!p.venue || p.venue === 'salon') && state.house && isHome(pl);
  const own = room?.stage || (pl?.stage && (!p.venue || !pl.venue || p.venue === pl.venue) ? pl.stage : null) || (atHome ? houseStage() : null);
  return { stage: own || undefined, venue: p.venue || pl?.venue, type: p.type, seed: pl?.seed || seedOf(pl ? pl.name || pl.id : p.title || 'x'), moment: p.moment, weather: p.weather || '', cast: castOf(p.people) };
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
