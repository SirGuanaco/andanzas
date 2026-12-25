// A living scene: draws the stage about 9 times per second while it is on screen. Touch someone and
// they jump; touch a thing and it wobbles.
import { drawStage, resolveStage, makeActors, SW, SH } from './stage.js';
import { propDef } from './props.js';
import { sfx } from '../sound.js';
import { songOf } from '../audio/songs.js';

const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

export class SceneView {
  constructor(o, { onTap = null, interactive = true } = {}) {
    this.el = document.createElement('canvas');
    this.el.width = SW; this.el.height = SH; this.el.className = 'scene-live';
    this.el.setAttribute('role', 'img');
    this.ctx = this.el.getContext('2d');
    this.t = Math.floor(Math.random() * 40); this.fx = { hop: {}, hearts: [] }; this.idle = 0; this.onTap = onTap;
    this.update(o);
    if (interactive) this.el.addEventListener('pointerup', (e) => this.tap(e));
    this.timer = setInterval(() => this.tick(), 110);
  }
  update(o) {
    const key = JSON.stringify([o.stage || [o.venue, o.type, o.seed], o.moment, o.weather, (o.cast || []).map((c) => [c.look, !!c.ghost]), !!o.cast?.[0]?.solo]);
    this.o = o;
    if (key !== this.key) { this.key = key; this.stage = resolveStage(o); this.actors = makeActors(this.stage, o.cast); this.el.dataset.tema = o.tema || songOf(this.stage, o.weather); }
    this.draw();
  }
  tick() {
    if (!this.el.isConnected) { if (++this.idle > 60) this.destroy(); return; }
    this.idle = 0;
    if (document.hidden || (calm.matches && !this.busy())) return;
    this.t++;
    for (const k of Object.keys(this.fx.hop)) { this.fx.hop[k] += 0.11; if (this.fx.hop[k] >= 1) delete this.fx.hop[k]; }
    if (this.fx.prop != null) { this.fx.k += 0.12; if (this.fx.k >= 1) this.fx.prop = null; }
    this.fx.hearts = this.fx.hearts.filter((q) => { q.x += q.vx; q.y += q.vy; q.vy += 0.12; return q.life-- > 0; });
    this.draw();
  }
  busy() { return Object.keys(this.fx.hop).length || this.fx.hearts.length || this.fx.prop != null; }
  draw() { drawStage(this.ctx, this.stage, this.actors, this.o, this.t, this.fx); }
  at(e) { const r = this.el.getBoundingClientRect(); return [((e.clientX - r.left) * SW) / r.width, ((e.clientY - r.top) * SH) / r.height]; }
  actorAt(x, y) { return [...this.actors].sort((a, b) => b.z - a.z).find((a) => Math.abs(x - a.x) < 9 && y < a.y + 2 && y > a.y - (a.pet ? 18 : 29)); }
  propAt(x, y) {
    let best = null;
    this.stage.props.forEach((p, i) => { const d = propDef(p.id); if (!d || Math.abs(x - p.x) > d.w / 2 || y > p.y + 1 || y < p.y - d.h) return; const area = d.w * d.h; if (!best || area < best[1]) best = [i, area]; });
    return best ? best[0] : null;
  }
  love(n = 8) { const [a, b] = this.actors; const x = b ? (a.x + b.x) / 2 : a ? a.x : 88, y = (a?.y || 100) - 34; for (let i = 0; i < n; i++) this.fx.hearts.push({ x: x - 4, y, vx: (Math.random() - 0.5) * 5, vy: -1.6 - Math.random() * 2, life: 14 + Math.random() * 8 }); this.actors.forEach((q) => { this.fx.hop[q.i] = 0; }); }
  tap(e) {
    const [x, y] = this.at(e), a = this.actorAt(x, y);
    if (a) { this.fx.hop[a.i] = 0; this.fx.hearts.push({ x: a.x - 4, y: a.y - 38, vx: (Math.random() - 0.5) * 2, vy: -1.4, life: 12 }); sfx(a.pet ? 'pet' : 'hop'); this.onTap && this.onTap(a); this.draw(); return; }
    const i = this.propAt(x, y);
    if (i != null) { this.fx.prop = i; this.fx.k = 0; sfx('tick'); }
  }
  destroy() { clearInterval(this.timer); }
}
