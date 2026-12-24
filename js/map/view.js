// Interactive map: pan, zoom, places with their characters, missions, fog, celebrations.
import { rect } from '../pixel/core.js';
import { charCanvas, isPet } from '../pixel/sprites.js';
import { drawHeart, drawIcon } from '../pixel/icons.js';
import { renderTerrain, renderFog, TS } from './render.js';
import { landmark, homeMark } from './landmark.js';
import { findPath, nearestWalkable } from './path.js';
import { decode } from './osm.js';
import { sfx } from '../sound.js';

const SCALES = [0.25, 0.5, 1, 2, 3];

export class MapView {
  constructor({ onSelect, onPick } = {}) {
    this.el = document.createElement('div');
    this.el.className = 'mapview';
    this.cv = document.createElement('canvas');
    this.cv.setAttribute('aria-label', 'Mapa de vuestra ciudad');
    this.cv.setAttribute('role', 'img');
    this.el.append(this.cv);
    this.ctx = this.cv.getContext('2d');
    this.onSelect = onSelect; this.onPick = onPick;
    this.zi = 3; this.cam = [0, 0]; this.places = []; this.missions = []; this.home = null;
    this.selected = null; this.frame = 0; this.fx = []; this.picking = false;
    this.pointers = new Map();
    this._bind();
    this._tick = setInterval(() => { if (document.hidden || !this.el.offsetParent) return; this.frame++; this.draw(); }, 170);
    this.player = null;
    new ResizeObserver(() => this.resize()).observe(this.el);
  }

  get scale() { return SCALES[this.zi]; }

  // env: { moment, season, xmas }
  setCity(city, env = {}) {
    const key = JSON.stringify(env);
    if (this.city === city && this.envKey === key) return;
    if (this.city !== city) { this.player = null; this.fogMask = null; }
    this.city = city; this.env = env; this.envKey = key; this.grid = decode(city.grid);
    const t = renderTerrain(city, env);
    this.terrain = t.cv; this.water = t.water;
    this.fog = this.fogMask ? renderFog(city, this.fogMask, env.moment === 'noche') : null;
    this.draw();
  }

  setFog(mask) { if (this.city) { this.fogMask = mask; this.fog = renderFog(this.city, mask, this.env?.moment === 'noche'); this.draw(); } }

  setData({ places = [], missions = [], home = null, walkers = [] }) {
    this.places = places; this.missions = missions; this.home = home; this.walkers = walkers;
    if (!this.player && this.city) this.placePlayer(home ? [home.tx, home.ty] : places[0] ? [places[0].tx, places[0].ty] : [this.city.w / 2 | 0, this.city.h / 2 | 0]);
    if (this.selected && !places.find((p) => p.id === this.selected)) this.selected = null;
    this.draw();
  }

  resize() {
    const r = this.el.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 3);
    this.w = r.width; this.h = r.height; this.dpr = dpr;
    this.cv.width = Math.round(r.width * dpr); this.cv.height = Math.round(r.height * dpr);
    this.cv.style.width = r.width + 'px'; this.cv.style.height = r.height + 'px';
    this.draw();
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
    const zi = Math.max(0, Math.min(SCALES.length - 1, i));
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
    const s = this.scale, W = this.city.w * TS, H = this.city.h * TS, hw = this.w / 2 / s, hh = this.h / 2 / s;
    this.cam[0] = W < hw * 2 ? W / 2 : Math.max(hw, Math.min(W - hw, this.cam[0]));
    this.cam[1] = H < hh * 2 ? H / 2 : Math.max(hh, Math.min(H - hh, this.cam[1]));
  }

  toScreen(wx, wy) { const s = this.scale; return [(wx - this.cam[0]) * s + this.w / 2, (wy - this.cam[1]) * s + this.h / 2]; }
  toWorld(sx, sy) { const s = this.scale; return [(sx - this.w / 2) / s + this.cam[0], (sy - this.h / 2) / s + this.cam[1]]; }
  centerTile() { return [this.cam[0] / TS, this.cam[1] / TS]; }

  // ---------------------------------------------------------------- drawing
  draw() {
    const ctx = this.ctx;
    if (!ctx || !this.w) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#F4F0FA'; ctx.fillRect(0, 0, this.cv.width, this.cv.height);
    if (!this.terrain) return;
    const s = this.scale, d = this.dpr;
    ctx.setTransform(s * d, 0, 0, s * d, (this.w / 2 - this.cam[0] * s) * d, (this.h / 2 - this.cam[1] * s) * d);
    ctx.imageSmoothingEnabled = s < 1;
    ctx.drawImage(this.terrain, 0, 0);
    if (this.fog) { ctx.globalAlpha = 0.94; ctx.drawImage(this.fog, 0, 0); ctx.globalAlpha = 1; }
    ctx.imageSmoothingEnabled = false;
    const f = this.frame, bob = Math.floor(f / 3) % 2;
    if (s >= 1) this.drawWater(ctx, f);
    const items = [];
    if (this.home && !this.places.some((p) => Math.abs(p.tx - this.home.tx) < 2 && Math.abs(p.ty - this.home.ty) < 2)) items.push({ y: this.home.ty * TS + 6, draw: () => this.drawHome(ctx, bob) });
    for (const p of this.places) items.push({ y: p.ty * TS + 14, draw: () => this.drawPlace(ctx, p) });
    if (s >= 1) for (const w of this.walkersAt()) items.push({ y: w.y, draw: () => this.drawWalker(ctx, w) });
    items.sort((a, b) => a.y - b.y).forEach((it) => it.draw());
    for (const m of this.missions) this.drawMission(ctx, m, bob);
    this.drawFx(ctx);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (this.picking) this.drawCrosshair(ctx);
    this.onDraw && this.onDraw();
  }

  drawWater(ctx, f) {
    const s = this.scale, x0 = this.cam[0] - this.w / 2 / s - TS, x1 = this.cam[0] + this.w / 2 / s, y0 = this.cam[1] - this.h / 2 / s - TS, y1 = this.cam[1] + this.h / 2 / s;
    ctx.fillStyle = this.env?.moment === 'noche' ? 'rgba(190,200,255,.5)' : 'rgba(255,255,255,.75)';
    for (const [tx, ty] of this.water) {
      const x = tx * TS, y = ty * TS; if (x < x0 || x > x1 || y < y0 || y > y1) continue;
      const k = (tx * 7 + ty * 13) % 11, p = (f + k * 5) % 44; if (k < 5 && p < 12) ctx.fillRect(x + 2 + (k % 4) + (p >> 2), y + 4 + (k * 3) % 8, 5, 1);
    }
  }

  drawPlace(ctx, p) {
    const s = this.scale, cx = p.tx * TS + TS / 2, cy = p.ty * TS + TS / 2;
    if (s < 1) { const k = 1 / s; ctx.save(); ctx.translate(cx, cy); ctx.scale(k * 0.9, k * 0.9); rect(ctx, -8, -8, 16, 16, '#2A1F2D'); rect(ctx, -7, -7, 14, 14, '#FFF6E3'); drawIcon(ctx, p.type || 'cena', -6, -6); ctx.restore(); return; }
    const sel = this.selected === p.id, atHome = !!this.home && Math.abs(p.tx - this.home.tx) < 2 && Math.abs(p.ty - this.home.ty) < 2, lm = atHome ? homeMark(this.env?.moment !== 'mañana') : landmark(p.venue, p.type), base = cy - 2, here = this.playerNear(cx, cy + 12);
    if (sel) { ctx.fillStyle = 'rgba(247,207,74,.55)'; ctx.fillRect(cx - 26, cy - 6, 52, 22); ctx.fillRect(cx - 24, cy + 16, 48, 2); ctx.fillRect(cx - 24, cy - 8, 48, 2); }
    ctx.fillStyle = 'rgba(42,31,45,.2)'; ctx.fillRect(cx - lm.width / 2 + 3, base - 1, lm.width - 6, 3);
    ctx.drawImage(lm, Math.round(cx - lm.width / 2), base - lm.height + 1);
    const looks = here ? p.looks.slice(p.nc) : p.looks, n = looks.length, hop = p.hop ? Math.round(Math.abs(Math.sin(p.hop)) * 7) : 0, f = this.frame;
    looks.forEach((look, i) => {
      const x = Math.round(cx + (i - (n - 1) / 2) * 13) + (here ? 26 : 0), y = cy + 13, up = hop || (sel && (Math.floor(f / 2) + i) % 4 === 0 ? 2 : 0), k = f + i * 9;
      ctx.fillStyle = 'rgba(42,31,45,.25)'; ctx.fillRect(x - 6, y, 12, 2);
      ctx.drawImage(charCanvas(look, { bob: Math.floor(k / 5) % 2 || undefined, eyes: hop ? 'happy' : k % 31 < 1 ? 'closed' : 'open', ...(hop ? { act: 'cheer' } : {}) }), x - 12, y - 30 - up);
    });
    const bx = Math.round(cx - 11), by = base - lm.height - 11;
    rect(ctx, bx + 1, by, 21, 12, '#2A1F2D'); rect(ctx, bx, by + 1, 23, 10, '#2A1F2D'); rect(ctx, bx + 1, by + 1, 21, 10, '#FFF6E3');
    drawHeart(ctx, bx + 2, by + 2);
    ctx.fillStyle = '#2A1F2D'; ctx.font = '8px Silkscreen, monospace'; ctx.textBaseline = 'top'; ctx.fillText(String(Math.min(p.count, 99)), bx + 13, by + 2);
  }

  drawHome(ctx, bob) {
    const hm = this.home, s = this.scale, cx = hm.tx * TS + TS / 2, cy = hm.ty * TS + TS / 2, cv = homeMark(this.env?.moment !== 'mañana');
    if (s < 1) { const k = 1 / s; ctx.save(); ctx.translate(cx, cy); ctx.scale(k * 0.8, k * 0.8); ctx.drawImage(cv, -22, -24); ctx.restore(); return; }
    ctx.fillStyle = 'rgba(42,31,45,.2)'; ctx.fillRect(cx - 19, cy + 3, 38, 3); ctx.drawImage(cv, Math.round(cx - 22), cy - 36);
    if (bob) { ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillRect(cx + 9, cy - 38, 3, 2); ctx.fillRect(cx + 11, cy - 41, 3, 2); }
  }

  // ---------------------------------------------------------------- the two of you, walking
  placePlayer(t) { const [x, y] = nearestWalkable(this.grid, this.city.w, this.city.h, t[0], t[1] + 1); this.player = { x: x * TS + 8, y: y * TS + 14, path: [], trail: [], view: 'front', flip: false, moving: false }; }
  // Walks in from just round the corner, so the camera can stay on the place.
  arrive(tx, ty) { const p = this.player; if (!p) return; if (Math.hypot(p.x / TS - tx, p.y / TS - ty) > 7) { this.walkId = (this.walkId || 0) + 1; this.placePlayer([Math.max(0, tx - 5), ty]); } this.walkTo(tx, ty); }
  playerNear(x, y) { const p = this.player; return !!p && !p.moving && Math.abs(p.x - x) < 26 && Math.abs(p.y - y) < 20; }
  walkersAt() {
    const p = this.player; if (!p || !this.walkers) return [];
    let left = 0; return this.walkers.slice(0, 5).map((look, i) => {
      if (!i) return { look, x: p.x, y: p.y, view: p.view, flip: p.flip, i };
      left += isPet(look) ? 13 : 14;
      const q = p.trail[p.trail.length - left]; if (p.moving && q) return { look, x: q[0], y: q[1], view: q[2], flip: q[3], i };
      const side = i % 2 ? 1 : -1, k = Math.ceil(i / 2), goal = { x: p.x + side * k * 14, y: p.y + (isPet(look) ? 2 : 0) }, st = (p.rest = p.rest || {})[i];
      if (p.moving || !st) return { look, ...goal, view: 'front', i };
      st.x += Math.sign(Math.round(goal.x - st.x)) * Math.min(2, Math.abs(goal.x - st.x)); st.y += Math.sign(Math.round(goal.y - st.y)) * Math.min(2, Math.abs(goal.y - st.y));
      return { look, x: Math.round(st.x), y: Math.round(st.y), view: 'front', i };
    });
  }
  drawWalker(ctx, w) {
    const p = this.player, f = this.frame, k = f + w.i * 7, step = p.moving ? Math.floor(performance.now() / 130 + w.i) % 2 : 0;
    ctx.fillStyle = 'rgba(42,31,45,.25)'; ctx.fillRect(Math.round(w.x) - 6, Math.round(w.y), 12, 2);
    const o = p.moving ? { view: w.view, act: 'walk', f: step } : { view: 'front', bob: Math.floor(k / 5) % 2 || undefined, eyes: k % 29 < 1 ? 'closed' : 'open' };
    ctx.drawImage(charCanvas(w.look, { ...o, flip: !!w.flip && w.view === 'side' }), Math.round(w.x) - 12, Math.round(w.y) - 30);
    if (!p.moving && w.i === 0 && this.walkers.length > 1) drawHeart(ctx, Math.round(w.x) + 3, Math.round(w.y) - 41 - (Math.floor(f / 3) % 2));
  }
  // Walks to a tile along the streets, the camera following. Resolves true on arrival.
  walkTo(tx, ty) {
    const W = this.city.w, H = this.city.h, p = this.player; if (!p) return Promise.resolve(false);
    const goal = nearestWalkable(this.grid, W, H, Math.max(0, Math.min(W - 1, tx)), Math.max(0, Math.min(H - 1, ty)));
    const from = [Math.max(0, Math.min(W - 1, Math.floor(p.x / TS))), Math.max(0, Math.min(H - 1, Math.floor((p.y - 6) / TS)))];
    p.path = findPath(this.grid, W, H, from, goal).map(([x, y]) => [x * TS + 8, y * TS + 14]);
    if (!p.path.length) return Promise.resolve(true);
    const id = (this.walkId = (this.walkId || 0) + 1), far = p.path.length > 70, speed = far ? 0.32 : p.path.length > 25 ? 0.2 : 0.13;   // px per ms
    p.moving = true; p.rest = null; if (!p.trail.length) for (let k = 60; k > 0; k--) p.trail.push([p.x + k, p.y, 'side', true]);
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
        const s = this.scale, mx = this.w / 2 / s - 60, my = this.h / 2 / s - 90;
        if (!this.pointers.size) { if (p.x > this.cam[0] + mx) this.cam[0] = p.x - mx; if (p.x < this.cam[0] - mx) this.cam[0] = p.x + mx; if (p.y > this.cam[1] + my) this.cam[1] = p.y - my; if (p.y < this.cam[1] - my) this.cam[1] = p.y + my; this.clamp(); }
        if (p.path.length) { this.draw(); requestAnimationFrame(step); return; }
        p.rest = {}; this.walkersAt(); let left = 0; this.walkers.forEach((look, i) => { if (!i) return; left += isPet(look) ? 13 : 14; const q = p.trail[p.trail.length - left]; p.rest[i] = q ? { x: q[0], y: q[1] } : { x: p.x + 14, y: p.y }; });
        p.moving = false; p.view = 'front'; this.draw(); res(true);
      };
      requestAnimationFrame(step);
    });
  }

  drawMission(ctx, m, bob) {
    const s = this.scale, cx = m.tx * TS + TS / 2 + (s < 1 ? 0 : m.dx || 0), cy = m.ty * TS + 6;
    const k = s < 1 ? 1 / s : 1;
    ctx.save(); ctx.translate(cx, cy - (s < 1 ? 0 : 22)); ctx.scale(k, k);
    drawIcon(ctx, 'mision', -6, -6 - bob);
    ctx.restore();
  }

  drawCrosshair(ctx) {
    const d = this.dpr, x = (this.w / 2) * d, y = (this.h / 2) * d, r = 14 * d;
    ctx.fillStyle = '#2A1F2D';
    ctx.fillRect(x - r, y - 2 * d, r * 2, 4 * d); ctx.fillRect(x - 2 * d, y - r, 4 * d, r * 2);
    ctx.fillStyle = '#F7CF4A';
    ctx.fillRect(x - r + d, y - d, r * 2 - 2 * d, 2 * d); ctx.fillRect(x - d, y - r + d, 2 * d, r * 2 - 2 * d);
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
    const [wx, wy] = this.toWorld(sx, sy), s = this.scale;
    let best = null, bd = Infinity;
    for (const p of [...this.places, ...this.missions.map((m) => ({ ...m, mission: true }))]) {
      const cx = p.tx * TS + TS / 2 + (p.mission && s >= 1 ? p.dx || 0 : 0), cy = p.ty * TS + (p.mission ? -12 : -2);
      const r = s < 1 ? 14 / s : p.mission ? 13 : 24;
      const dd = Math.hypot(wx - cx, wy - cy);
      if (dd < r && dd < bd) { bd = dd; best = p; }
    }
    return best;
  }

  _bind() {
    const cv = this.cv;
    let start = null, moved = false, pinch0 = null;
    cv.addEventListener('pointerdown', (e) => {
      cv.setPointerCapture(e.pointerId);
      this.pointers.set(e.pointerId, [e.offsetX, e.offsetY]);
      if (this.pointers.size === 1) { start = [e.offsetX, e.offsetY, this.cam[0], this.cam[1]]; moved = false; }
      if (this.pointers.size === 2) { const [a, b] = [...this.pointers.values()]; pinch0 = [Math.hypot(a[0] - b[0], a[1] - b[1]), this.zi]; }
    });
    cv.addEventListener('pointermove', (e) => {
      if (!this.pointers.has(e.pointerId)) return;
      this.pointers.set(e.pointerId, [e.offsetX, e.offsetY]);
      if (this.pointers.size === 2 && pinch0) {
        const [a, b] = [...this.pointers.values()], dist = Math.hypot(a[0] - b[0], a[1] - b[1]);
        const steps = Math.round(Math.log2(dist / pinch0[0]));
        this.setZoom(pinch0[1] + steps, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
        moved = true; return;
      }
      if (!start) return;
      const dx = e.offsetX - start[0], dy = e.offsetY - start[1];
      if (Math.abs(dx) + Math.abs(dy) > 6) moved = true;
      if (moved) { this.cam = [start[2] - dx / this.scale, start[3] - dy / this.scale]; this.clamp(); this.draw(); }
    });
    const end = (e) => {
      if (!this.pointers.has(e.pointerId)) return;
      this.pointers.delete(e.pointerId);
      if (this.pointers.size < 2) pinch0 = null;
      if (this.pointers.size === 0) {
        if (!moved && start && !this.picking) {
          const p = this.hit(e.offsetX, e.offsetY);
          this.selected = p && !p.mission ? p.id : null;
          this.draw();
          this.onSelect && this.onSelect(p);
          const [wx, wy] = this.toWorld(e.offsetX, e.offsetY), onHome = this.home && this.scale >= 1 && !p && Math.abs(wx - this.home.tx * TS - 8) < 20 && wy < this.home.ty * TS + 12 && wy > this.home.ty * TS - 28;
          if (onHome) { this.walkTo(this.home.tx, this.home.ty + 1).then((ok) => ok && this.onHome && this.onHome()); } else if (this.scale >= 1 && this.city) { const id = p && !p.mission ? p : null; this.walkTo(id ? id.tx : Math.floor(wx / TS), id ? id.ty + 1 : Math.floor(wy / TS)); }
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
    cv.addEventListener('wheel', (e) => { e.preventDefault(); this.setZoom(this.zi + (e.deltaY < 0 ? 1 : -1), [e.offsetX, e.offsetY]); }, { passive: false });
  }

  screenOf(p) { return this.toScreen(p.tx * TS + TS / 2, p.ty * TS); }

  destroy() { clearInterval(this._tick); }
}
