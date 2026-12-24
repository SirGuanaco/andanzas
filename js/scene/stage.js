// Scene engine: puts the cast in the place (chairs, towels, dance floor…), sorts by depth, animates
// and lights everything. A stage is plain data, so the same code draws composed and home-made places.
import { INK, canvas, rng, toURL } from '../pixel/core.js';
import { pen, mix } from '../pixel/paint.js';
import { charCanvas, isPet, lookKey, normLook } from '../pixel/sprites.js';
import { drawHeart } from '../pixel/icons.js';
import { SW, SH, HZ, backdropCanvas } from './backdrops.js';
import { animateOut, glowOut, litGlass } from './outdoors.js';
import { propDef, propCanvas } from './props.js';
import { composeStage, venueOr } from './venues.js';

export { SW, SH };

// ---------------------------------------------------------------- where everybody goes
export function seats(stage) {
  const out = [];
  stage.props.forEach((p, i) => {
    const d = propDef(p.id);
    (d?.seats || []).forEach((s) => { const flip = !!p.f !== !!s.flip; out.push({ x: p.x + (p.f ? -s.dx : s.dx), y: p.y + s.dy, z: p.y + (s.behind ? -0.5 : 0.3), view: s.view, flip: s.view === 'side' && flip, sit: 1, prop: i }); });
  });
  return out;
}

export function castSpots(stage, n) {
  const res = new Array(n).fill(null), ex = stage.spots || [];
  for (let i = 0; i < n; i++) if (ex[i]) res[i] = { z: ex[i].y + 0.3, view: 'front', ...ex[i] };
  let free = seats(stage).filter((s) => !res.some((q) => q && Math.hypot(q.x - s.x, q.y - s.y) < 10));
  // Nobody sits where a passer-by of the place already is.
  free = free.filter((s) => !stage.props.some((p) => { const d = propDef(p.id); return d?.char && Math.hypot(p.x - s.x, p.y - s.y) < 10; }));
  if (n >= 2 && !res[0] && !res[1] && free.length >= 2) {
    let best = null;
    for (const a of free) for (const b of free) {
      if (a === b || a.x > b.x) continue;
      const facing = a.view === 'side' && b.view === 'side' && !a.flip && b.flip, dist = Math.hypot(a.x - b.x, (a.y - b.y) * 2);
      const score = dist + (facing ? 0 : a.view === b.view && a.view !== 'side' ? 4 : 90) + (SH - Math.max(a.y, b.y)) * 0.4 + Math.abs((a.x + b.x) / 2 - SW / 2) * 0.3;
      if (!best || score < best[0]) best = [score, a, b];
    }
    if (best) { res[0] = best[1]; res[1] = best[2]; free = free.filter((s) => s !== best[1] && s !== best[2]); }
  }
  const c = res[0] ? [res[0].x, res[0].y] : [SW / 2, 108];
  free.sort((a, b) => Math.hypot(a.x - c[0], a.y - c[1]) - Math.hypot(b.x - c[0], b.y - c[1]));
  const cand = [[79, 110], [97, 110], [52, 116], [124, 116], [30, 108], [146, 108], [66, 98], [110, 98], [18, 122], [158, 122], [88, 122]];
  for (let i = 0; i < n; i++) if (!res[i]) {
    if (free.length) { res[i] = free.shift(); continue; }
    const ok = cand.map(([x, y]) => [x, y, Math.min(...res.filter(Boolean).map((q) => Math.hypot(q.x - x, q.y - y)), 99)]).filter((q) => q[2] > 13);
    const [x, y] = ok[0] || [20 + ((i * 29) % 136), 122];
    res[i] = { x, y, z: y + 0.3, view: 'front' };
  }
  return res;
}

// ---------------------------------------------------------------- normalise a request
// o: { stage | venue, type, seed, moment, weather, cast: [{id, look}] (couple first; `solo` on them: no heart between the first two) }
export function resolveStage(o) {
  return o.stage || composeStage(venueOr(o.venue, o.type), { seed: o.seed || 1, n: (o.cast || []).filter((c) => !isPet(c.look)).length || 2 });
}

function dress(look, wear) {
  const L = normLook(look);
  if (!wear || isPet(L)) return L;
  if (wear === 'navidad') return L.hat ? L : { ...L, hat: 'navidad', capColor: '#E05A4F' };
  if (wear === 'gorra') return L.hat ? L : { ...L, hat: 'gorra' };
  return L.acc ? L : { ...L, acc: wear, accColor: L.accColor || (wear === 'bufanda' ? '#E05A4F' : '#4FA37A') };
}

export function makeActors(stage, cast = []) {
  const people = cast.filter((c) => !isPet(c.look)).slice(0, 7), pets = cast.filter((c) => isPet(c.look)).slice(0, 3);
  const spots = castSpots(stage, people.length), items = stage.items || [];
  const actors = people.map((c, i) => ({ ...c, look: dress(c.look, stage.wear), ...spots[i], i, item: items.length ? items[i % items.length] : null, couple: i < 2 && !c.solo }));
  const petSpots = [[44, 122], [134, 122], [88, 125]];
  pets.forEach((c, i) => { const e = stage.pets?.[i], [x, y] = e || petSpots[i]; actors.push({ ...c, x, y, z: y + 0.2, view: 'front', i: 7 + i, pet: true }); });
  return actors;
}

// ---------------------------------------------------------------- drawing
const NIGHT = { in: '#A8A0D0', out: '#989EE0' };
let mask = null;

function lighting(ctx, stage, o, list, t) {
  const out = !!stage.out && stage.out !== 'metro', night = o.moment === 'noche', dusk = o.moment === 'tarde';
  let col = night ? (out ? NIGHT.out : NIGHT.in) : dusk ? (out ? '#FFDCC0' : '#FFF0E0') : null;
  if (o.weather === 'lluvia' && !night && out) col = '#B8C4DC';
  if (stage.dim) col = mix(col || '#FFFFFF', '#4A4690', stage.dim * 1.3);
  if (!col) return;
  if (!mask) mask = canvas(SW, SH);
  const [mc, mx] = mask, g = pen(mx);
  g.r(0, 0, SW, SH, col);
  if (night || stage.dim) {
    const L = [];
    for (const it of list) { const l = it.def?.light; if (!l) continue; if (l.many) for (let x = 20; x < SW; x += 34) L.push([x, 14, l.r, l.c]); else L.push([it.x, it.y + l.dy, l.r, l.c]); }
    if (night && stage.out) { const lit = litGlass(backdropCanvas(stage, o)); if (lit) mx.drawImage(lit, 0, 0); }
    if (!out) for (const it of list) if (it.def?.sky && !night) L.push([it.x, it.y - 14, 26, '#FFFFFF']);
    if (stage.beam) { const f = [0.35, 0.5, 0.42, 0.6][Math.floor(t / 3) % 4]; L.push([88, 96, 60, mix('#FFFFFF', '#BFD4FF', f)]); }
    const steps = [[1, 0.35], [0.7, 0.62], [0.42, 0.88]];
    for (const [k, a] of steps) for (const [x, y, r, c] of L) g.d(x, y, r * k, mix(col, mix('#FFFFFF', c, 0.18), a));
  }
  ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(mc, 0, 0); ctx.globalCompositeOperation = 'source-over';
}

function weather(g, o, t) {
  const r = rng(77);
  if (o.weather === 'lluvia') for (let i = 0; i < 60; i++) { const x = (r() * (SW + 30) - t * 2 + 4000) % (SW + 10), y = (r() * SH + t * (11 + (i % 3))) % SH; g.r(x, y, 1, 4, '#DCE8F6'); if (i % 4 === 0) { const yy = HZ + 14 + r() * (SH - HZ - 16); if ((t + i) % 6 < 2) g.r(r() * SW, yy, 3, 1, '#C9D8EA'); } }
  if (o.weather === 'nieve') for (let i = 0; i < 60; i++) { const y = (r() * SH + t * (1 + (i % 3) * 0.5)) % SH, x = (r() * SW + Math.sin(t / 9 + i) * 4 + SW) % SW; g.r(x, y, i % 4 ? 1 : 2, i % 4 ? 1 : 2, '#FFFFFF'); }
}

// Someone still to come: their outline, with a question mark.
function shadowOf(look, pose) {
  const [cv, x] = canvas(24, 32), g = pen(x);
  x.drawImage(charCanvas(look, pose), 0, 0);
  x.globalCompositeOperation = 'source-in'; g.r(0, 0, 24, 32, '#4A3F63'); x.globalCompositeOperation = 'source-over';
  [[10, 9, 4, 2], [14, 10, 2, 4], [8, 10, 2, 2], [11, 14, 4, 1], [11, 15, 2, 2], [11, 18, 2, 2]].forEach(([a, b, w, h]) => g.r(a, b, w, h, '#FFFFFF'));
  return cv;
}

// Draws one frame. fx: { hop: {actorIndex: 0..1}, sel, ghost }
export function drawStage(ctx, stage, actors, o, t = 0, fx = {}) {
  const g = pen(ctx), base = { moment: o.moment || 'tarde', weather: o.weather || '' };
  ctx.clearRect(0, 0, SW, SH);
  ctx.drawImage(backdropCanvas(stage, base), 0, 0);
  if (stage.out) animateOut(g, stage.out, base, t);
  const layers = { rug: 0, wall: 1 }, list = [];
  stage.props.forEach((p, i) => {
    const d = propDef(p.id); if (!d) return;
    const f = d.anim ? Math.floor((t + i * 3) / (d.slow ? 12 : 4)) : 0;
    let z = p.y + (d.flat ? -0.2 : 0), lay = layers[d.layer] ?? 2;
    if (d.layer === 'hang') lay = 3;
    if (d.layer === 'top') { z = p.y; for (const q of stage.props) { const e = propDef(q.id); if (e?.top && Math.abs(q.x - p.x) <= e.tw / 2 + 4 && p.y >= q.y - e.top - 14 && p.y <= q.y - 2) z = Math.max(z, q.y + 0.4 + p.y / 1000); } }
    list.push({ lay, z, x: p.x, y: p.y, def: d, i, draw: () => { const cv = propCanvas(p.id, p.c, { ...base, f, flip: !!p.f }); const hop = fx.prop === i ? Math.round(Math.abs(Math.sin(fx.k * Math.PI * 2)) * 4) : 0; ctx.drawImage(cv, Math.round(p.x - cv.width / 2), Math.round(p.y - cv.height + 1) - hop); if (d.steam) for (let s = 0; s < 3; s++) { const k = (t / 2 + s * 5) % 14; if (k < 9) g.p(p.x - 2 + s * 2 + Math.round(Math.sin(k / 2 + s)), p.y - d.h - k + 2, '#FFFFFF'); } if (fx.sel === i) selBox(g, p.x - cv.width / 2, p.y - cv.height + 1, cv.width, cv.height, t); } });
  });
  for (const a of actors) {
    const hop = fx.hop && fx.hop[a.i] != null ? fx.hop[a.i] : null, k = t + a.i * 13;
    const act = a.act || (a.sit ? 'sit' : 'stand'), happy = hop != null || act === 'cheer';
    const sip = !!a.item && k % 46 > 36, blink = k % 37 < 2;
    const pose = a.pet ? { view: k % 90 > 60 ? 'side' : 'front', f: Math.floor(k / 4) % 2, flip: a.x > SW / 2, eyes: blink ? 'closed' : 'open', act: happy ? 'cheer' : 'stand' }
      : { view: a.view || 'front', act, sit: a.sit, flip: !!a.flip, item: a.item || undefined, sip: sip || undefined, bob: Math.floor(k / 7) % 2 || undefined, f: act === 'cheer' ? Math.floor(k / 3) % 2 : 0, eyes: happy ? 'happy' : blink || (sip && a.item !== 'tenedor') ? 'closed' : 'open', mouth: a.mouth };
    if (act === 'cheer' && a.item) { delete pose.item; }
    list.push({ lay: 2, z: a.z ?? a.y, x: a.x, y: a.y, draw: () => {
      const up = hop != null ? Math.round(Math.abs(Math.sin(hop * Math.PI * 3)) * 7) : stage.party && act === 'cheer' ? (Math.floor(k / 3) % 2) * 2 : 0;
      if (!a.sit) { ctx.fillStyle = 'rgba(42,31,45,.22)'; ctx.fillRect(Math.round(a.x) - 6, Math.round(a.y) - 1, 12, 2); ctx.fillRect(Math.round(a.x) - 4, Math.round(a.y) + 1, 8, 1); }
      const cv = a.ghost ? shadowOf(a.look, pose) : charCanvas(a.look, pose); ctx.drawImage(cv, Math.round(a.x) - 12, Math.round(a.y) - 31 - up);
      if (fx.selActor === a.i) selBox(g, a.x - 10, a.y - 28, 20, 29, t);
    } });
  }
  list.sort((p, q) => p.lay - q.lay || p.z - q.z).forEach((it) => it.draw());
  if (stage.beam) { ctx.globalAlpha = 0.16 + 0.05 * (Math.floor(t / 3) % 3); g.f([[84, 14], [92, 14], [176, 128], [0, 128]], '#DCE8FF'); ctx.globalAlpha = 1; g.k(78, 6, 20, 9, '#2A2238').r(84, 9, 8, 3, '#FFFFFF'); }
  lighting(ctx, stage, base, list, t);
  if (stage.out) glowOut(g, stage.out, base, t);
  if (stage.out && stage.out !== 'metro') weather(g, base, t);
  if (stage.party) { const cs = ['#F27BA0', '#F7CF4A', '#4FB8E8', '#8CE0A0', '#FFFFFF'], r = rng(9); for (let i = 0; i < 26; i++) { const y = (r() * SH + t * (0.8 + r())) % SH; g.r((r() * SW + Math.sin(t / 8 + i) * 3 + SW) % SW, y, (t + i) % 6 < 3 ? 2 : 1, 1, cs[i % 5]); } }
  // The couple's heart.
  const [a, b] = actors;
  if (o.heart !== false && a && b && a.couple && b.couple) { const cx = (a.x + b.x) / 2; let y = Math.min(a.y, b.y) - (a.sit ? 38 : 40); for (const c of actors.slice(2)) if (Math.abs(c.x - cx) < 14 && y + 9 > c.y - 30 && y < c.y) y = c.y - 40; y -= Math.round(Math.sin(t / 6) * 1.4); drawHeart(ctx, Math.round(cx) - 4, Math.max(2, Math.round(y))); }
  for (const h of fx.hearts || []) drawHeart(ctx, Math.round(h.x), Math.round(h.y));
}
function selBox(g, x, y, w, h, t) { const c = Math.floor(t / 3) % 2 ? '#FFFFFF' : '#F7CF4A'; for (const [a, b, sx, sy] of [[x - 2, y - 2, 1, 1], [x + w + 1, y - 2, -1, 1], [x - 2, y + h + 1, 1, -1], [x + w + 1, y + h + 1, -1, -1]]) { g.r(sx > 0 ? a : a - 4, b, 5, 1, INK).r(a, sy > 0 ? b : b - 4, 1, 5, INK); g.r(sx > 0 ? a + 1 : a - 5, b + sy, 5, 1, c).r(a + sx, sy > 0 ? b + 1 : b - 5, 1, 5, c); } }

export function sceneCanvas(o, t = 0) {
  const stage = resolveStage(o), [cv, ctx] = canvas(SW, SH);
  drawStage(ctx, stage, makeActors(stage, o.cast), o, t);
  return cv;
}
const stageKey = (o) => (o.stage ? JSON.stringify(o.stage) : `${venueOr(o.venue, o.type)}|${o.seed || 1}`);
export const sceneKey = (o) => `sc${stageKey(o)}|${o.moment}|${o.weather || ''}|${(o.cast || []).map((c) => lookKey(c.look) + (c.ghost ? '?' : '')).join('|')}${o.cast?.[0]?.solo ? '|1' : ''}`;
export function sceneURL(o, scale = 3) {
  const key = sceneKey(o);
  return toURL(key, SW, SH, (ctx) => { const stage = resolveStage(o); drawStage(ctx, stage, makeActors(stage, o.cast), o, 0); }, scale);
}
