// Interactive map: pan, zoom, places with their characters, things, missions, celebrations. The editor
// (screens/paint.js) plugs in through `painter` and looks closer with `lens`.
// The canvas has one pixel per drawn pixel (2 CSS px). Zooming out never shrinks the drawing: each
// level is a map of its own, with tiles of 16, 8, 4 or 2 pixels.
import { rect, INK } from '../pixel/core.js';
import { pixelText } from '../pixel/text.js';
import { charCanvas, isPet } from '../pixel/sprites.js';
import { drawHeart, drawIcon } from '../pixel/icons.js';
import { renderTerrain, withTrails, grown, drawGrown, clearings, TS } from './render.js';
import { renderFar } from './far.js';
import { landmark, homeMark, pad } from './landmark.js';
import { propCanvas, propDef } from '../scene/props.js';
import { findPath, nearestFree } from './path.js';
import { solidMask } from './solid.js';
import { drawSea, MARGIN } from './edge.js';
import { lit } from './light.js';
import { sfx } from '../sound.js';

const TILES = [2, 4, 8, 16], NEAR = 3, PX = 2;

export class MapView {
  constructor({ onSelect, onPick } = {}) {
    this.el = document.createElement('div');
    this.el.className = 'mapview';
    this.cv = document.createElement('canvas');
    this.cv.setAttribute('aria-label', 'Mapa de tu mundo');
    this.cv.setAttribute('role', 'img');
    this.el.append(this.cv);
    this.ctx = this.cv.getContext('2d');
    this.onSelect = onSelect; this.onPick = onPick;
    this.zi = NEAR; this.cam = [0, 0]; this.places = []; this.missions = []; this.home = null;
    this.selected = null; this.frame = 0; this.fx = []; this.picking = false;
    this.pointers = new Map();
    this._bind();
    this._tick = setInterval(() => { if (document.hidden || !this.el.offsetParent) return; this.frame++; this.draw(); }, 170);
    this.player = null; this.lens = 1; this.painter = null; this.things = [];
    new ResizeObserver(() => this.resize()).observe(this.el);
  }

  // Drawn pixels per pixel of the near map, and whether we are in it.
  get k() { return this.lens > 1 ? this.lens : TILES[this.zi] / TS; }
  get near() { return this.zi === NEAR; }

  // env: { moment, season, xmas }
  setCity(city, env = {}) {
    const key = JSON.stringify(env);
    if (this.city === city && this.envKey === key) return;
    const other = !this.city || this.city.createdAt !== city.createdAt || this.city.w !== city.w;
    if (other) { this.player = null; if (city.home) this.cam = [city.home.x * TS + 8, city.home.y * TS + 8]; }
    this.city = city; this.env = env; this.envKey = key; this.grid = withTrails(city);
    const t = renderTerrain(city, env);
    this.land = { 3: t.cv }; this.water = t.water;
    this.setThings(city.things); this._solid = null;
    this.draw();
  }
  // The editor changed some tiles (x0, y0, x1, y1).
  repaint(area) { renderTerrain(this.city, this.env, this.land[3], area); this.land = { 3: this.land[3] }; this.grid = withTrails(this.city); this._solid = null; this.draw(); }
  // Tiles nobody can step on. Worked out again when something changes.
  get solid() { if (!this._solid) { this.clear = clearings(this.city); this._solid = solidMask(this.city, this.grid, { places: this.places, things: this.things, home: this.home, season: this.env.season }); } return this._solid; }
  // Each level is drawn the first time it is needed.
  terrainAt(i) { return this.land[i] || (this.land[i] = renderFar(this.city, this.env, TILES[i])); }

  setData({ places = [], missions = [], home = null, walkers = [], pair = true }) {
    this.pair = pair;
    this.places = places; this.missions = missions; this.home = home; this.walkers = walkers; this._solid = null;
    if (!this.player && this.city && !this.painter) this.placePlayer(home ? [home.tx, home.ty] : places[0] ? [places[0].tx, places[0].ty] : [this.city.w / 2 | 0, this.city.h / 2 | 0]);
    // Something was put where they stood: they step aside.
    else if (this.player && !this.player.moving && this.city && !this.painter) { const [x, y] = this.tileOf(this.player); if (this.solid[y * this.city.w + x]) this.placePlayer([x, y - 1]); }
    if (this.selected && !places.find((p) => p.id === this.selected)) this.selected = null;
    this.draw();
  }

  resize() {
    const w = Math.ceil(this.el.clientWidth / PX), h = Math.ceil(this.el.clientHeight / PX); if (!w || !h) return;
    this.w = w; this.h = h;
    if (this.cv.width !== w) this.cv.width = w; if (this.cv.height !== h) this.cv.height = h;
    this.cv.style.width = w * PX + 'px'; this.cv.style.height = h * PX + 'px';
    this.clamp(); this.draw();
  }

  centerOnTile(tx, ty, animate = false) {
    const target = [tx * TS + TS / 2, ty * TS + TS / 2];
    if (!animate) { this.cam = target; this.clamp(); this.draw(); return Promise.resolve(); }
    const from = this.cam.slice(), t0 = performance.now(), dur = 650;
    return new Promise((res) => {
      const step = (t) => {
        const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        this.cam = [from[0] + (target[0] - from[0]) * e, from[1] + (target[1] - from[1]) * e];
        this.clamp(); this.draw();
        if (k < 1) requestAnimationFrame(step); else res();
      };
      requestAnimationFrame(step);
    });
  }

  setZoom(i, anchor) {
    const zi = Math.max(0, Math.min(NEAR, i));
    if (zi === this.zi) return;
    if (anchor) {
      const before = this.toWorld(anchor[0], anchor[1]);
      this.zi = zi;
      const after = this.toWorld(anchor[0], anchor[1]);
      this.cam[0] += before[0] - after[0]; this.cam[1] += before[1] - after[1];
    } else this.zi = zi;
    this.clamp(); this.draw();
    this.onZoom && this.onZoom(this.zi);
  }
  zoomIn() { this.setZoom(this.zi + 1); }
  zoomOut() { this.setZoom(this.zi - 1); }

  clamp() {
    if (!this.city) return;
    const s = this.k, W = this.city.w * TS, H = this.city.h * TS, hw = this.w / 2 / s - MARGIN, hh = this.h / 2 / s - MARGIN;       // a strip of sea is seen, and no more
    this.cam[0] = W < this.w / s ? W / 2 : Math.max(hw, Math.min(W - hw, this.cam[0]));
    this.cam[1] = H < this.h / s ? H / 2 : Math.max(hh, Math.min(H - hh, this.cam[1]));
  }

  // Positions on the canvas are in drawn pixels.
  toWorld(sx, sy) { const s = this.k; return [(sx - this.w / 2) / s + this.cam[0], (sy - this.h / 2) / s + this.cam[1]]; }
  centerTile() { return [this.cam[0] / TS, this.cam[1] / TS]; }

  // ---------------------------------------------------------------- drawing
  draw() {
    const ctx = this.ctx;
    if (!ctx || !this.w) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.cv.width, this.cv.height);
    if (!this.city) return;
    const s = this.k, z = this.lens;
    const ox = Math.round(this.w / 2 - this.cam[0] * s), oy = Math.round(this.h / 2 - this.cam[1] * s);
    ctx.setTransform(z, 0, 0, z, ox, oy);
    ctx.imageSmoothingEnabled = false;
    drawSea(ctx, this.grid, this.city.w, this.city.h, TILES[this.zi], this.env.moment, [Math.floor(-ox / z), Math.floor(-oy / z), Math.ceil((this.w - ox) / z), Math.ceil((this.h - oy) / z)]);
    ctx.drawImage(this.terrainAt(this.zi), 0, 0);
    const f = this.frame, bob = Math.floor(f / 3) % 2;
    if (!this.near) { if (!this.painter) this.drawFar(ctx, bob); this.painter?.overlay?.(ctx, s); ctx.setTransform(1, 0, 0, 1, 0, 0); if (this.picking) this.drawCrosshair(ctx); return; }
    if (!this.painter) this.drawWater(ctx, f);
    const items = [], hw = this.w / 2 / s + 48, hh = this.h / 2 / s + 70, seen = (o) => Math.abs(o.tx * TS - this.cam[0]) < hw && Math.abs(o.ty * TS - this.cam[1]) < hh, shown = this.places.filter((p) => p.id !== this.moving && !(p.home && this.moving === 'casa') && seen(p));
    if (this.painter?.faint) ctx.globalAlpha = 0.3;     // painting the ground: what stands on it lets it show
    for (const p of shown) { const q = !this.atHome(p) && pad(p.venue); if (q) ctx.drawImage(lit(q, this.env.moment), p.tx * TS + 8 - (q.width >> 1), p.ty * TS - 8); }
    for (const o of this.things) if (seen(o)) items.push({ y: o.ty * TS + 13, draw: () => this.drawThing(ctx, o) });
    if (this.home && this.moving !== 'casa' && !this.places.some((p) => this.atHome(p))) items.push({ y: this.home.ty * TS + 6, draw: () => this.drawHome(ctx, bob) });
    for (const p of shown) items.push({ y: p.ty * TS + 14, draw: () => this.drawPlace(ctx, p) });
    if (!this.painter && !this.picking) { const ws = this.walkersAt(); for (const w of ws) items.push({ y: w.y, draw: () => this.drawWalker(ctx, w) }); this.cover(ctx, ws, items); }
    items.sort((a, b) => a.y - b.y).forEach((it) => it.draw()); ctx.globalAlpha = 1;
    if (!this.painter) for (const m of this.missions) if (seen(m)) this.drawMission(ctx, m, bob);
    this.painter?.overlay?.(ctx, 1);
    this.drawFx(ctx);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (this.picking) this.drawCrosshair(ctx);
  }

  // From afar: a flag per place, your house, and the two of you as big as the houses, like in the
  // old adventures.
  drawFar(ctx, bob) {
    const s = this.k, at = (o) => [Math.round((o.tx * TS + TS / 2) * s), Math.round((o.ty * TS + TS / 2) * s)], items = [];
    for (const p of this.places) { const [x, y] = at(p), sel = this.selected === p.id; items.push([y, () => { const u = sel ? bob : 0; rect(ctx, x - 1, y - 4, 2, 5, INK); rect(ctx, x - 7, y - 19 - u, 14, 16, INK); rect(ctx, x - 8, y - 18 - u, 16, 14, INK); rect(ctx, x - 7, y - 18 - u, 14, 14, sel ? '#F7CF4A' : '#FFF6E3'); drawIcon(ctx, p.type || 'cena', x - 6, y - 17 - u); }]); }
    if (this.home) { const [x, y] = at(this.home); items.push([y, () => { rect(ctx, x - 7, y - 13, 14, 16, INK); rect(ctx, x - 8, y - 12, 16, 14, INK); rect(ctx, x - 7, y - 12, 14, 14, '#F9A8C0'); drawIcon(ctx, 'casa', x - 6, y - 11); }]); }
    items.sort((a, b) => a[0] - b[0]).forEach((q) => q[1]());
    for (const m of this.missions) { const [x, y] = at(m); drawIcon(ctx, 'mision', x - 6, y - 12 - bob); }
    const p = this.player; if (!p || this.picking || this.zi === 0) return;
    const X = Math.round(p.x * s), Y = Math.round(p.y * s), two = this.walkers.slice(0, this.pair ? 2 : 1);
    two.forEach((look, i) => { const x = X + (two.length > 1 ? i * 13 - 6 : 0); ctx.fillStyle = 'rgba(42,31,45,.25)'; ctx.fillRect(x - 6, Y, 12, 2); ctx.drawImage(charCanvas(look, { bob: Math.floor((this.frame + i * 9) / 5) % 2 || undefined }), x - 12, Y - 30); });
  }

  drawWater(ctx, f) {
    const x0 = this.cam[0] - this.w / 2 - TS, x1 = this.cam[0] + this.w / 2, y0 = this.cam[1] - this.h / 2 - TS, y1 = this.cam[1] + this.h / 2;
    ctx.fillStyle = this.env?.moment === 'noche' ? 'rgba(190,200,255,.5)' : 'rgba(255,255,255,.75)';
    for (const [tx, ty] of this.water) {
      const x = tx * TS, y = ty * TS; if (x < x0 || x > x1 || y < y0 || y > y1) continue;
      const k = (tx * 7 + ty * 13) % 11, p = (f + k * 5) % 44; if (k < 5 && p < 12) ctx.fillRect(x + 2 + (k % 4) + (p >> 2), y + 4 + (k * 3) % 8, 5, 1);
    }
  }

  // The trees in front of whoever walks behind them are drawn again, over them.
  cover(ctx, ws, items) {
    const W = this.city.w, H = this.city.h, done = new Set(), paint = this.city.paint || {}; void this.solid;
    for (const w of ws) { const [tx, ty] = this.tileOf(w); for (let y = ty; y <= ty + 1; y++) for (let x = tx - 1; x <= tx + 1; x++) {
      const k = y * W + x; if (x < 0 || y >= H || x >= W || done.has(k)) continue; done.add(k);
      const o = grown(this.grid, W, H, x, y, this.env.season, this.clear); if (!o || paint[`${x}_${y}`] || paint[`${x}_${y - 1}`]) continue;
      items.push({ y: o.y + 15, draw: () => drawGrown(ctx, o, this.env) });
    } }
  }
  tileOf(o) { return [Math.max(0, Math.min(this.city.w - 1, Math.floor(o.x / TS))), Math.max(0, Math.min(this.city.h - 1, Math.floor((o.y - 6) / TS)))]; }

  atHome(p) { return !!p.home; }
  setThings(things) { this.things = Object.entries(things || {}).filter(([, id]) => id && propDef(id)).map(([k, id]) => { const [tx, ty] = k.split('_').map(Number); return { tx, ty, id }; }); }
  drawThing(ctx, o) {
    const cv = propCanvas(o.id, null, { moment: this.env?.moment || 'mañana', f: Math.floor(this.frame / 3) }); if (!cv) return;
    const x = o.tx * TS + 8 - (cv.width >> 1), y = o.ty * TS + 14 - cv.height; ctx.fillStyle = 'rgba(42,31,45,.18)'; ctx.fillRect(x + 3, y + cv.height - 2, cv.width - 6, 3); ctx.drawImage(lit(cv, this.env?.moment), x, y);
  }
  drawPlace(ctx, p) {
    const cx = p.tx * TS + TS / 2, cy = p.ty * TS + TS / 2;
    const sel = this.selected === p.id, lm = this.atHome(p) ? homeMark(this.env?.moment !== 'mañana') : landmark(p.kind, p.venue, p.type, p.id), base = cy - 2, here = this.playerNear(cx, cy + 12);
    if (sel) { ctx.fillStyle = 'rgba(247,207,74,.55)'; ctx.fillRect(cx - 26, cy - 6, 52, 22); ctx.fillRect(cx - 24, cy + 16, 48, 2); ctx.fillRect(cx - 24, cy - 8, 48, 2); }
    ctx.fillStyle = 'rgba(42,31,45,.2)'; ctx.fillRect(cx - lm.width / 2 + 3, base - 1, lm.width - 6, 3);
    ctx.drawImage(lit(lm, this.env?.moment, 'casa'), Math.round(cx - lm.width / 2), base - lm.height + 1);
    const looks = here ? p.looks.slice(p.nc) : p.looks, n = looks.length, hop = p.hop ? Math.round(Math.abs(Math.sin(p.hop)) * 7) : 0, f = this.frame;
    looks.forEach((look, i) => {
      const x = Math.round(cx + (i - (n - 1) / 2) * 13) + (here ? 26 : 0), y = cy + 13, up = hop || (sel && (Math.floor(f / 2) + i) % 4 === 0 ? 2 : 0), k = f + i * 9;
      ctx.fillStyle = 'rgba(42,31,45,.25)'; ctx.fillRect(x - 6, y, 12, 2);
      ctx.drawImage(lit(charCanvas(look, { bob: Math.floor(k / 5) % 2 || undefined, eyes: hop ? 'happy' : k % 31 < 1 ? 'closed' : 'open', ...(hop ? { act: 'cheer' } : {}) }), this.env?.moment, 'gente'), x - 12, y - 30 - up);
    });
    if (this.painter || p.count < 2) return;        // the counter only when there is something to count
    const bx = Math.round(cx - 11), by = base - lm.height - 11;
    rect(ctx, bx + 1, by, 21, 12, '#2A1F2D'); rect(ctx, bx, by + 1, 23, 10, '#2A1F2D'); rect(ctx, bx + 1, by + 1, 21, 10, '#FFF6E3');
    drawHeart(ctx, bx + 2, by + 2);
    pixelText(ctx, Math.min(p.count, 99), bx + 17, by + 9, 'mini', INK, 'center');
  }

  drawHome(ctx, bob) {
    const hm = this.home, cx = hm.tx * TS + TS / 2, cy = hm.ty * TS + TS / 2, cv = homeMark(this.env?.moment !== 'mañana');
    ctx.fillStyle = 'rgba(42,31,45,.2)'; ctx.fillRect(cx - 19, cy + 3, 38, 3); ctx.drawImage(lit(cv, this.env?.moment, 'casa'), Math.round(cx - 22), cy - 36);
    if (bob) { ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillRect(cx + 9, cy - 38, 3, 2); ctx.fillRect(cx + 11, cy - 41, 3, 2); }
  }

  // ---------------------------------------------------------------- the two of you, walking
  placePlayer(t) { const [x, y] = nearestFree(this.solid, this.city.w, this.city.h, t[0], t[1] + 1); this.player = { x: x * TS + 8, y: y * TS + 14, path: [], trail: [], view: 'front', flip: false, moving: false }; }
  // Walks in from just round the corner, so the camera can stay on the place.
  arrive(tx, ty) { const p = this.player; if (!p) return; if (Math.hypot(p.x / TS - tx, p.y / TS - ty) > 7) { this.walkId = (this.walkId || 0) + 1; this.placePlayer([Math.max(0, tx - 5), ty]); } this.walkTo(tx, ty); }
  playerNear(x, y) { const p = this.player; return !!p && !p.moving && Math.abs(p.x - x) < 26 && Math.abs(p.y - y) < 20; }
  walkersAt() {
    const p = this.player; if (!p || !this.walkers) return [];
    let left = 0; return this.walkers.slice(0, 5).map((look, i) => {
      if (!i) return { look, x: p.x, y: p.y, view: p.view, flip: p.flip, i };
      left += isPet(look) ? 13 : 14;
      const q = p.trail[p.trail.length - left]; if (p.moving && q) return { look, x: q[0], y: q[1], view: q[2], flip: q[3], i };
      const goal = this.beside(i), st = (p.rest = p.rest || {})[i];
      if (p.moving || !st) return { look, ...goal, view: 'front', i };
      st.x += Math.sign(Math.round(goal.x - st.x)) * Math.min(2, Math.abs(goal.x - st.x)); st.y += Math.sign(Math.round(goal.y - st.y)) * Math.min(2, Math.abs(goal.y - st.y));
      return { look, x: Math.round(st.x), y: Math.round(st.y), view: 'front', i };
    });
  }
  // Where each companion waits: at either side, or wherever nothing is in the way.
  beside(i) {
    const p = this.player, W = this.city.w, at = `${p.x}|${p.y}`; void this.solid;
    if (p.around?.at !== at || p.around.solid !== this._solid) {
      const free = [[14, 0], [-14, 0], [27, 0], [-27, 0], [7, 13], [-7, 13], [14, 15], [-14, 15], [7, -13], [-7, -13], [14, -15], [-14, -15]].filter(([dx, dy]) => { const x = p.x + dx, y = p.y + dy, [a, b] = this.tileOf({ x, y }); return x > 6 && y > 8 && x < W * TS - 6 && y < this.city.h * TS && !this._solid[b * W + a]; });
      p.around = { at, solid: this._solid, free };
    }
    const f = p.around.free[i - 1] || [i % 2 ? 5 : -5, i > 2 ? 1 : 0]; return { x: p.x + f[0], y: p.y + f[1] };
  }
  drawWalker(ctx, w) {
    const p = this.player, f = this.frame, k = f + w.i * 7, step = p.moving ? Math.floor(performance.now() / 130 + w.i) % 2 : 0;
    ctx.fillStyle = 'rgba(42,31,45,.25)'; ctx.fillRect(Math.round(w.x) - 6, Math.round(w.y), 12, 2);
    const o = p.moving ? { view: w.view, act: 'walk', f: step } : { view: 'front', bob: Math.floor(k / 5) % 2 || undefined, eyes: k % 29 < 1 ? 'closed' : 'open' };
    ctx.drawImage(lit(charCanvas(w.look, { ...o, flip: !!w.flip && w.view === 'side' }), this.env?.moment, 'gente'), Math.round(w.x) - 12, Math.round(w.y) - 30);
    if (!p.moving && w.i === 0 && this.pair) drawHeart(ctx, Math.round(w.x) + 3, Math.round(w.y) - 41 - (Math.floor(f / 3) % 2));
  }
  // Walks to a tile along the streets, the camera following. Resolves true on arrival.
  walkTo(tx, ty) {
    const W = this.city.w, H = this.city.h, p = this.player; if (!p) return Promise.resolve(false);
    const goal = [Math.max(0, Math.min(W - 1, tx)), Math.max(0, Math.min(H - 1, ty))];
    p.path = findPath(this.grid, this.solid, W, H, this.tileOf(p), goal).map(([x, y]) => [x * TS + 8, y * TS + 14]);
    if (!p.path.length) return Promise.resolve(true);
    const id = (this.walkId = (this.walkId || 0) + 1), far = p.path.length > 70, speed = far ? 0.32 : p.path.length > 25 ? 0.2 : 0.13;   // px per ms
    p.moving = true; p.rest = null; if (!p.trail.length) { const b = this.beside(1); for (let k = 60; k > 0; k--) { const m = Math.min(1, k / 14); p.trail.push([p.x + (b.x - p.x) * m, p.y + (b.y - p.y) * m, 'side', b.x > p.x]); } }
    return new Promise((res) => {
      let t0 = performance.now(), acc = 0;
      const step = (t) => {
        if (this.walkId !== id) { res(false); return; }
        let d = Math.min(24, Math.max(0, (t - t0) * speed)); t0 = t;
        while (d > 0 && p.path.length) {
          const [gx, gy] = p.path[0], dx = gx - p.x, dy = gy - p.y;
          if (Math.abs(dx) > 0.5) { p.view = 'side'; p.flip = dx < 0; } else { p.view = dy < 0 ? 'back' : 'front'; p.flip = false; }
          const m = Math.min(1, d, Math.abs(dx) + Math.abs(dy)); if (Math.abs(dx) > 0.01) p.x += Math.sign(dx) * Math.min(m, Math.abs(dx)); else p.y += Math.sign(dy) * Math.min(m, Math.abs(dy));
          d -= m || 1; p.trail.push([p.x, p.y, p.view, p.flip]); if (p.trail.length > 90) p.trail.shift();
          if (Math.abs(gx - p.x) < 0.02 && Math.abs(gy - p.y) < 0.02) { p.path.shift(); if (acc++ % 2 === 0) sfx('step'); }
        }
        const s = this.k, mx = this.w / 2 / s - 50, my = this.h / 2 / s - 80;
        if (!this.pointers.size) { if (p.x > this.cam[0] + mx) this.cam[0] = p.x - mx; if (p.x < this.cam[0] - mx) this.cam[0] = p.x + mx; if (p.y > this.cam[1] + my) this.cam[1] = p.y - my; if (p.y < this.cam[1] - my) this.cam[1] = p.y + my; this.clamp(); }
        if (p.path.length) { this.draw(); requestAnimationFrame(step); return; }
        p.rest = {}; this.walkersAt(); let left = 0; this.walkers.forEach((look, i) => { if (!i) return; left += isPet(look) ? 13 : 14; const q = p.trail[p.trail.length - left]; p.rest[i] = q ? { x: q[0], y: q[1] } : { x: p.x + 14, y: p.y }; });
        p.moving = false; p.view = 'front'; this.draw(); res(true);
      };
      requestAnimationFrame(step);
    });
  }

  drawMission(ctx, m, bob) {
    drawIcon(ctx, 'mision', m.tx * TS + TS / 2 + (m.dx || 0) - 6, m.ty * TS - 22 - bob);
  }

  drawCrosshair(ctx) {
    const x = Math.round(this.w / 2), y = Math.round(this.h / 2), g = this.ghost;
    if (g && this.near) { ctx.globalAlpha = 0.85; ctx.drawImage(g, x - (g.width >> 1), y - g.height); ctx.globalAlpha = 1; }
    for (const [a, b, c, d] of [[-11, -2, 8, 3], [4, -2, 8, 3], [-1, -12, 3, 8], [-1, 3, 3, 8]]) rect(ctx, x + a, y + b, c, d, INK);
    for (const [a, b, c, d] of [[-10, -1, 6, 1], [5, -1, 6, 1], [0, -11, 1, 6], [0, 4, 1, 6]]) rect(ctx, x + a, y + b, c, d, '#F7CF4A');
    rect(ctx, x, y - 1, 1, 1, INK);
  }

  // ---------------------------------------------------------------- celebrations
  celebrate(placeId) {
    const p = this.places.find((q) => q.id === placeId);
    if (!p) return;
    const cx = p.tx * TS + TS / 2, cy = p.ty * TS - 24, t0 = performance.now();
    for (let i = 0; i < 14; i++) this.fx.push({ x: cx, y: cy, vx: (Math.random() - 0.5) * 1.6, vy: -1.2 - Math.random() * 1.4, t0, life: 1100 + Math.random() * 500 });
    p.hop = 0.01;
    const anim = (t) => {
      p.hop = (t - t0) < 900 ? ((t - t0) / 900) * Math.PI * 3 : 0;
      this.draw();
      if (t - t0 < 1700) requestAnimationFrame(anim); else { p.hop = 0; this.fx = []; this.draw(); }
    };
    requestAnimationFrame(anim);
  }

  drawFx(ctx) {
    const now = performance.now();
    for (const f of this.fx) {
      const k = (now - f.t0) / f.life;
      if (k > 1) continue;
      const t = (now - f.t0) / 16;
      drawHeart(ctx, Math.round(f.x + f.vx * t), Math.round(f.y + f.vy * t + 0.02 * t * t));
    }
  }

  // ---------------------------------------------------------------- input
  hit(sx, sy) {
    const [wx, wy] = this.toWorld(sx, sy), s = this.k;
    let best = null, bd = Infinity;
    for (const p of [...this.places, ...this.missions.map((m) => ({ ...m, mission: true }))]) {
      const cx = p.tx * TS + TS / 2 + (p.mission && this.near ? p.dx || 0 : 0), cy = this.near ? p.ty * TS + (p.mission ? -12 : -2) : p.ty * TS + TS / 2 - 8 / s;
      const r = this.near ? (p.mission ? 13 : 24) : 13 / s;
      const dd = Math.hypot(wx - cx, wy - cy);
      if (dd < r && dd < bd) { bd = dd; best = p; }
    }
    return best;
  }

  _bind() {
    const cv = this.cv, at = (e) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * this.w, ((e.clientY - r.top) / r.height) * this.h]; };
    let start = null, moved = false, pinch0 = null;
    cv.addEventListener('pointerdown', (e) => {
      cv.setPointerCapture(e.pointerId);
      const q = at(e); this.pointers.set(e.pointerId, q);
      if (this.painter) { if (this.pointers.size === 1) this.painter.down(this.toWorld(q[0], q[1])); else this.painter.cancel(); }
      if (this.pointers.size === 1) { start = [q[0], q[1], this.cam[0], this.cam[1]]; moved = false; }
      if (this.pointers.size === 2) { const [a, b] = [...this.pointers.values()]; pinch0 = [Math.hypot(a[0] - b[0], a[1] - b[1]), this.zi]; }
    });
    cv.addEventListener('pointermove', (e) => {
      if (!this.pointers.has(e.pointerId)) return;
      const q = at(e); this.pointers.set(e.pointerId, q);
      if (this.pointers.size === 2 && pinch0) {
        const [a, b] = [...this.pointers.values()], dist = Math.hypot(a[0] - b[0], a[1] - b[1]);
        const steps = Math.round(Math.log2(dist / pinch0[0])), mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        if (this.painter) { if (pinch0[2]) { this.cam = [this.cam[0] - (mid[0] - pinch0[2][0]) / this.k, this.cam[1] - (mid[1] - pinch0[2][1]) / this.k]; this.clamp(); this.draw(); } pinch0[2] = mid; } else this.setZoom(pinch0[1] + steps, mid);
        moved = true; return;
      }
      if (this.painter && !this.painter.pan) { if (this.pointers.size === 1) this.painter.move(this.toWorld(q[0], q[1])); return; }
      if (!start) return;
      const dx = q[0] - start[0], dy = q[1] - start[1];
      if (Math.abs(dx) + Math.abs(dy) > 3) moved = true;
      if (moved) { this.cam = [start[2] - dx / this.k, start[3] - dy / this.k]; this.clamp(); this.draw(); }
    });
    const end = (e) => {
      if (!this.pointers.has(e.pointerId)) return;
      this.pointers.delete(e.pointerId);
      if (this.pointers.size < 2) pinch0 = null;
      if (this.pointers.size === 0) {
        if (this.painter) { this.painter.up(); start = null; return; }
        if (!moved && start && !this.picking) {
          const q = at(e), p = this.hit(q[0], q[1]);
          this.selected = p && !p.mission ? p.id : null;
          this.draw();
          this.onSelect && this.onSelect(p);
          const [wx, wy] = this.toWorld(q[0], q[1]), onHome = this.home && this.near && !p && Math.abs(wx - this.home.tx * TS - 8) < 20 && wy < this.home.ty * TS + 12 && wy > this.home.ty * TS - 28;
          if (onHome) { this.walkTo(this.home.tx, this.home.ty + 1).then((ok) => ok && this.onHome && this.onHome()); } else if (this.zi >= 2 && this.city) { const id = p && !p.mission ? p : null; this.walkTo(id ? id.tx : Math.floor(wx / TS), id ? id.ty + 1 : Math.floor(wy / TS)); }
        }
        start = null;
        if (this.picking && moved) this.onPick && this.onPick(this.centerTile());
      } else {
        const [rest] = [...this.pointers.values()];
        start = [rest[0], rest[1], this.cam[0], this.cam[1]];
      }
    };
    cv.addEventListener('pointerup', end);
    cv.addEventListener('pointercancel', end);
    cv.addEventListener('wheel', (e) => { e.preventDefault(); if (this.painter) { this.painter.zoom?.(e.deltaY < 0 ? 1 : -1); return; } this.setZoom(this.zi + (e.deltaY < 0 ? 1 : -1), at(e)); }, { passive: false });
  }

  destroy() { clearInterval(this._tick); }
}
