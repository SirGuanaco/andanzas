// Interactive map: pan, zoom, places with their characters, missions, fog, celebrations.
import { canvas, rect } from '../pixel/core.js';
import { drawLook } from '../pixel/sprites.js';
import { drawHeart, drawIcon } from '../pixel/icons.js';
import { renderTerrain, renderFog, TS } from './render.js';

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
    this._tick = setInterval(() => { this.frame++; this.draw(); }, 420);
    new ResizeObserver(() => this.resize()).observe(this.el);
  }

  get scale() { return SCALES[this.zi]; }

  setCity(city) {
    if (this.city === city) return;
    this.city = city;
    this.terrain = renderTerrain(city);
    this.fog = null;
    this.draw();
  }

  setFog(mask) { if (this.city) { this.fog = renderFog(this.city, mask); this.draw(); } }

  setData({ places = [], missions = [], home = null }) {
    this.places = places; this.missions = missions; this.home = home;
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
    const bob = this.frame % 2;
    const items = [];
    if (this.home) items.push({ y: this.home.ty, draw: () => this.drawHome(ctx, bob) });
    for (const p of this.places) items.push({ y: p.ty, draw: () => this.drawPlace(ctx, p, bob) });
    items.sort((a, b) => a.y - b.y).forEach((it) => it.draw());
    for (const m of this.missions) this.drawMission(ctx, m, bob);
    this.drawFx(ctx);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (this.picking) this.drawCrosshair(ctx);
    this.onDraw && this.onDraw();
  }

  groupX(p, n) { return p.tx * TS + TS / 2 - (n * 12 + 4) / 2; }

  drawPlace(ctx, p, bob) {
    const s = this.scale;
    const cx = p.tx * TS + TS / 2, cy = p.ty * TS + TS / 2;
    if (s < 1) {
      const k = 1 / s;
      ctx.save(); ctx.translate(cx, cy); ctx.scale(k * 0.9, k * 0.9);
      rect(ctx, -6, -7, 13, 11, '#2A1F2D'); drawHeart(ctx, -4, -5);
      ctx.restore();
      return;
    }
    const hop = p.hop ? Math.round(Math.sin(p.hop) * -6) : 0;
    const n = p.looks.length, x0 = this.groupX(p, n), top = cy - 14;
    if (this.selected === p.id) {
      ctx.fillStyle = 'rgba(247,207,74,0.45)';
      ctx.fillRect(x0 - 3, top - 3, n * 12 + 10, 22);
    }
    ctx.fillStyle = 'rgba(42,31,45,0.25)';
    ctx.fillRect(x0 + 2, cy + 1, n * 12 + 2, 2);
    p.looks.forEach((look, i) => drawLook(ctx, look, Math.round(x0 + i * 12), top + hop - (this.selected === p.id && (bob + i) % 2 ? 1 : 0)));
    // badge
    const bx = Math.round(cx - 9), by = top - 12;
    rect(ctx, bx, by, 19, 10, '#2A1F2D'); rect(ctx, bx + 1, by + 1, 17, 8, '#FFF6E3');
    drawHeart(ctx, bx + 1, by + 1);
    ctx.fillStyle = '#2A1F2D'; ctx.font = '8px Silkscreen, monospace'; ctx.textBaseline = 'top';
    ctx.fillText(String(Math.min(p.count, 99)), bx + 11, by + 1);
  }

  drawHome(ctx, bob) {
    const h = this.home, s = this.scale;
    const cx = h.tx * TS + TS / 2, cy = h.ty * TS + TS / 2;
    if (s < 1) {
      const k = 1 / s;
      ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k);
      rect(ctx, -7, -7, 14, 14, '#2A1F2D'); drawIcon(ctx, 'casa', -6, -6);
      ctx.restore(); return;
    }
    h.looks.forEach((look, i) => drawLook(ctx, look, Math.round(cx - 14 + i * 12), cy - 14 - (bob === i ? 1 : 0)));
    drawHeart(ctx, cx - 5, cy - 24 + (bob ? 0 : -1));
  }

  drawMission(ctx, m, bob) {
    const s = this.scale, cx = m.tx * TS + TS / 2 + (s < 1 ? 0 : m.dx || 0), cy = m.ty * TS;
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
    const cx = p.tx * TS + TS / 2, cy = p.ty * TS - 10, t0 = performance.now();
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
      const cx = p.tx * TS + TS / 2 + (p.mission && s >= 1 ? p.dx || 0 : 0), cy = p.ty * TS + (p.mission ? -16 : 0);
      const r = s < 1 ? 14 / s : 22;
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
