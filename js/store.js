// App state, saved in this browser (localStorage). One object, small helpers, change notifications.
import { DEFAULT_LOOKS } from './pixel/sprites.js';

const KEY = 'andanzas.v1';
const subs = new Set();

export const uid = () => Math.random().toString(36).slice(2, 10);
export const isoDate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const today = () => isoDate(new Date());

function fresh() {
  return {
    version: 1,
    couple: null,          // { a, b, since }
    people: {},            // id → { id, name, rel, look, createdAt }
    places: {},            // id → { id, name, address, lat, lon }
    plans: {},             // id → { id, title, placeId, date|null, moment, people[], type, note, rating, status, createdAt }
    city: null,            // { name, lat, lon, w, h, grid, bcol, source }
    home: null,            // { lat, lon }
  };
}

function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.version === 1) return { ...fresh(), ...s }; } catch {}
  return fresh();
}

let state = load();
export const get = () => state;
export function subscribe(fn) { subs.add(fn); return () => subs.delete(fn); }

let saveErr = null;
export function update(fn) {
  fn(state);
  try { localStorage.setItem(KEY, JSON.stringify(state)); saveErr = null; } catch (e) { saveErr = e; }
  subs.forEach((f) => f(state));
}
export const lastSaveError = () => saveErr;

export function reset() { localStorage.removeItem(KEY); state = fresh(); subs.forEach((f) => f(state)); }

export function importData(json) {
  const s = typeof json === 'string' ? JSON.parse(json) : json;
  if (!s || s.version !== 1 || !s.people || !s.plans) throw new Error('No es una copia de Andanzas');
  state = { ...fresh(), ...s };
  localStorage.setItem(KEY, JSON.stringify(state));
  subs.forEach((f) => f(state));
}
export const exportData = () => JSON.stringify(state);

// ---------------------------------------------------------------- setup
export function setupCouple({ nameA, nameB, lookA, lookB, since }) {
  update((s) => {
    const a = s.couple?.a || uid(), b = s.couple?.b || uid();
    s.people[a] = { id: a, name: nameA, rel: 'pareja', look: lookA, createdAt: s.people[a]?.createdAt || Date.now() };
    s.people[b] = { id: b, name: nameB, rel: 'pareja', look: lookB, createdAt: s.people[b]?.createdAt || Date.now() };
    s.couple = { a, b, since };
  });
}
export const defaultCouple = () => ({ nameA: '', nameB: '', lookA: DEFAULT_LOOKS.a, lookB: DEFAULT_LOOKS.b, since: '' });

// ---------------------------------------------------------------- people
export const RELS = [['amigos', 'Amistad'], ['familia', 'Familia'], ['mascotas', 'Mascota'], ['otros', 'Otros']];
export function savePerson(p) {
  const id = p.id || uid();
  update((s) => { s.people[id] = { createdAt: Date.now(), ...s.people[id], ...p, id }; });
  return id;
}
export function deletePerson(id) {
  update((s) => {
    delete s.people[id];
    for (const pl of Object.values(s.plans)) pl.people = pl.people.filter((x) => x !== id);
  });
}
export const couplePeople = () => (state.couple ? [state.people[state.couple.a], state.people[state.couple.b]].filter(Boolean) : []);
export const gang = () => Object.values(state.people).filter((p) => p.rel !== 'pareja').sort((a, b) => a.name.localeCompare(b.name, 'es'));

// ---------------------------------------------------------------- places & plans
export function savePlace(pl) {
  const existing = Object.values(state.places).find((p) => (pl.id && p.id === pl.id) || (Math.abs(p.lat - pl.lat) < 0.00015 && Math.abs(p.lon - pl.lon) < 0.00015));
  const id = existing ? existing.id : pl.id || uid();
  update((s) => { s.places[id] = { ...s.places[id], ...pl, id }; });
  return id;
}

export function isFuture(date) { return !date || date > today(); }

export function savePlan(p) {
  const id = p.id || uid();
  update((s) => {
    const prev = s.plans[id] || {};
    const status = p.status || (isFuture(p.date) ? 'pendiente' : 'hecho');
    s.plans[id] = { createdAt: Date.now(), rating: 0, note: '', people: [], ...prev, ...p, id, status };
  });
  return id;
}
export function deletePlan(id) { update((s) => { delete s.plans[id]; }); }
export function completeMission(id) {
  update((s) => { const p = s.plans[id]; if (!p) return; p.status = 'hecho'; if (!p.date || p.date > today()) p.date = today(); });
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
