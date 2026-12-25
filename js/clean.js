// Checks everything that comes from a file before it enters the app: only known fields, sizes and
// characters get through, so a creation shared by another person can't carry anything else.
import { PX_CHARS, PROPS } from './scene/props.js';
import { WALLS, FLOORS, OUTS, SW, SH } from './scene/backdrops.js';
import { VENUES } from './scene/venues.js';

const HEX = /^#[0-9a-f]{6}$/i, ID = /^[a-z0-9]{3,24}$/i;
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const arr = (v, max) => (Array.isArray(v) ? v.slice(0, max) : []);
const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
const num = (v, a, b, d = a) => (Number.isFinite(+v) && v !== null ? Math.max(a, Math.min(b, +v)) : d);
const cols = (v, max) => arr(v, max).filter((c) => HEX.test(c));
const pick = (v, list, d) => (list.includes(v) ? v : d);
export const okId = (v) => typeof v === 'string' && ID.test(v);
const date = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);

export const LAYERS = ['floor', 'wall', 'top', 'rug', 'hang'];
export function cleanPixels(o, maxSide) {
  const w = Math.round(num(o.w, 1, maxSide, 0)), h = Math.round(num(o.h, 1, maxSide, 0)), pal = cols(o.pal, 64);
  if (!w || !h || typeof o.px !== 'string' || o.px.length !== w * h || !pal.length) return null;
  const ok = PX_CHARS.slice(0, pal.length);
  for (const c of o.px) if (c !== '.' && !ok.includes(c)) return null;
  return { w, h, pal, px: o.px };
}
export function cleanStage(s0) {
  const s = obj(s0), props = [];
  for (const p0 of arr(s.props, 120)) {
    const p = obj(p0), id = str(p.id, 40);
    if (!(id in PROPS) && !/^n:\d{1,5}:[swbf]$/.test(id) && !/^[up]:[a-z0-9]{3,24}$/i.test(id)) continue;
    const c = cols(p.c, 4);
    props.push({ id, x: Math.round(num(p.x, -20, SW + 20, 88)), y: Math.round(num(p.y, 0, SH + 30, 100)), ...(p.f ? { f: 1 } : {}), ...(c.length ? { c } : {}) });
  }
  const pat = (o, list, d) => { const x = obj(o); return { p: pick(x.p, Object.keys(list), d), c: cols(x.c, 3).length ? cols(x.c, 3) : ['#E8D5B8', '#D9C2A0'], ...(HEX.test(x.z) ? { z: x.z } : {}) }; };
  const out = pick(s.out, Object.keys(OUTS), null);
  const spots = arr(s.spots, 8).map((q) => (q && typeof q === 'object' ? { x: num(q.x, 0, SW, 88), y: num(q.y, 20, SH + 10, 108), ...(Number.isFinite(q.z) ? { z: num(q.z, 0, 200, 108) } : {}), ...(q.view ? { view: pick(q.view, ['front', 'side', 'back'], 'front') } : {}), ...(q.flip ? { flip: 1 } : {}), ...(q.sit ? { sit: 1 } : {}), ...(q.act ? { act: pick(q.act, ['stand', 'cheer', 'sit'], 'stand') } : {}) } : null));
  const pets = arr(s.pets, 3).map((q) => (q && typeof q === 'object' ? { x: num(q.x, 0, SW, 44), y: num(q.y, 40, SH, 122) } : null));
  return {
    v: 1, venue: pick(s.venue, Object.keys(VENUES), 'restaurante'), seed: Math.round(num(s.seed, 1, 99999, 1)), out, wall: out ? null : pat(s.wall, WALLS, 'liso'), floor: out ? null : pat(s.floor, FLOORS, 'madera'), props,
    ...(spots.length ? { spots } : {}), ...(pets.length ? { pets } : {}), ...(Array.isArray(s.items) ? { items: arr(s.items, 7).map((x) => (typeof x === 'string' ? x.slice(0, 16) : null)) } : {}),
    ...(s.dim ? { dim: num(s.dim, 0, 0.5, 0) } : {}), ...(s.party ? { party: 1 } : {}), ...(s.beam ? { beam: 1 } : {}), ...(s.wear ? { wear: pick(s.wear, ['bufanda', 'mochila', 'gorra', 'navidad'], '') } : {}),
  };
}
function cleanStuff(x0) {
  const x = obj(x0), base = { id: x.id, name: str(x.name, 40), createdAt: num(x.createdAt, 0, 9e12, Date.now()), rev: Date.now() };
  if (!okId(x.id)) return null;
  if (x.kind === 'object') { const p = cleanPixels(x, 64); return p && { ...base, kind: 'object', layer: pick(x.layer, LAYERS, 'floor'), ...p }; }
  if (x.kind === 'room') return { ...base, kind: 'room', stage: cleanStage(x.stage) };
  return null;
}
function cleanLook(l0) {
  const out = {};
  for (const [k, v] of Object.entries(obj(l0)).slice(0, 24)) if (typeof v === 'string' && /^[a-z0-9]{2,14}$/i.test(k)) { if (HEX.test(v) || /^[a-zñ]{0,14}$/i.test(v)) out[k] = v; } else if (v === true && k === 'beard') out[k] = 'corta';
  return out.kind ? out : { kind: 'persona' };
}
const perPerson = (o, f) => Object.fromEntries(Object.entries(obj(o)).filter(([k]) => /^[\w-]{3,40}$/.test(k)).slice(0, 2).map(([k, v]) => [k, f(v)]));

// A pack of creations made with "Compartir" in the workshop.
export function cleanPack(d0) {
  const d = obj(d0);
  if (d.app !== 'andanzas' || !d.pack) return null;
  const list = arr(d.stuff, 60).map(cleanStuff).filter(Boolean);
  return list.length ? list : null;
}
// A full copy of an Andanza (this version, or the first one).
export function cleanCopy(d0) {
  const d = obj(d0);
  const vals = (v, max) => (Array.isArray(v) ? v : Object.values(obj(v))).slice(0, max).filter((x) => x && okId(x.id));
  if (!d.plans || !d.places) return null;
  const pair = Array.isArray(d.couple) ? d.couple.map((x) => str(obj(x).id, 40)) : [str(obj(d.couple).a, 40), str(obj(d.couple).b, 40)];
  const places = vals(d.places, 4000).map((p) => ({ id: p.id, name: str(p.name, 60), address: str(p.address, 160), lat: num(p.lat, -90, 90, 0), lon: num(p.lon, -180, 180, 0), town: str(p.town, 60), country: str(p.country, 60), ...(p.venue in VENUES ? { venue: p.venue } : {}), ...(p.stage ? { stage: cleanStage(p.stage) } : {}), ...(p.seed ? { seed: Math.round(num(p.seed, 1, 99999, 1)) } : {}) }));
  const ids = new Set(places.map((p) => p.id));
  const plans = vals(d.plans, 8000).filter((p) => ids.has(p.placeId)).map((p) => ({
    id: p.id, title: str(p.title, 80), placeId: p.placeId, date: date(p.date), moment: pick(p.moment, ['mañana', 'tarde', 'noche'], 'tarde'), weather: pick(p.weather, ['', 'lluvia', 'nieve'], ''), people: arr(p.people, 40).filter(okId), type: str(p.type, 16), ...(p.venue in VENUES ? { venue: p.venue } : {}), ...(okId(p.room) ? { room: p.room } : {}),
    note: str(p.note, 2000), rating: Math.round(num(p.rating, 0, 5, 0)), ratings: perPerson(p.ratings, (v) => Math.round(num(v, 0, 5, 0))), says: perPerson(p.says, (v) => str(v, 200)), status: p.status === 'hecho' ? 'hecho' : 'pendiente', ...(p.mission ? { mission: true } : {}), createdAt: num(p.createdAt, 0, 9e12, Date.now()),
  }));
  return {
    couple: pair, places, plans,
    people: vals(d.people, 400).filter((p) => p.rel !== 'pareja').map((p) => ({ id: p.id, name: str(p.name, 24), rel: pick(p.rel, ['amigos', 'familia', 'mascotas', 'otros'], 'otros'), look: cleanLook(p.look), createdAt: num(p.createdAt, 0, 9e12, Date.now()) })),
    stuff: vals(d.stuff, 400).map(cleanStuff).filter(Boolean),
    photos: vals(d.photos, 4000).map((x) => { const p = cleanPixels(x, 160); return p && okId(x.planId) ? { id: x.id, planId: x.planId, createdAt: num(x.createdAt, 0, 9e12, Date.now()), ...p } : null; }).filter(Boolean),
    house: d.house ? { ...cleanStage(d.house), ...(d.house.yard ? { yard: cleanStage(d.house.yard) } : {}) } : null,
  };
}
