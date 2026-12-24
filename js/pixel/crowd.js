// The opening picture: a tide of people walking along paths that cross and join like a net. When two
// meet at a crossing, they stop and say hello.
import { charCanvas, randomLook, isPet } from './sprites.js';
import { canvas, rng } from './core.js';
import { drawHeart } from './icons.js';

const C = { bg: '#3C9C8E', dark: '#338679', path: '#5DB7A5', edge: '#2C776C', dash: '#A9DDCB', node: '#FFF0A8', ring: '#2A1F2D' };
const PX = 2, DX = 58, DY = 50;                 // css pixels per drawn pixel, and distance between crossings
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
const TWO = Math.PI * 2;

let looks = null;
// Always different people; about one in six brings an animal.
const cast = () => (looks = looks || Array.from({ length: 34 }, (_, i) => randomLook(i % 6 === 5 ? (i % 12 === 5 ? 'perro' : 'gato') : 'persona')));

const poses = new WeakMap();
function pose(look, o) {
  let m = poses.get(look); if (!m) poses.set(look, (m = {}));
  const k = `${o.view[0]}${o.act[0]}${o.f}${o.flip ? 1 : 0}`;
  return m[k] || (m[k] = charCanvas(look, o));
}

export class Crowd {
  // veil: share of the height, from the top, kept clear for the logo.
  constructor({ veil = 0.29 } = {}) {
    this.el = document.createElement('canvas'); this.el.className = 'crowd'; this.el.setAttribute('aria-hidden', 'true');
    this.veil = veil; this.t = 0; this.cam = [0, 0]; this.hearts = [];
    this.last = 0; this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
  }
  setup(w, h) {
    this.w = w; this.h = h; this.el.width = w; this.el.height = h; this.el.style.width = w * PX + 'px'; this.el.style.height = h * PX + 'px'; this.ctx = this.el.getContext('2d');
    const r = rng(Math.floor(Math.random() * 1e6)), nx = this.nx = Math.ceil((w + 40) / DX), ny = this.ny = Math.ceil((h + 50) / DY);
    this.W = nx * DX; this.H = ny * DY;
    this.nodes = Array.from({ length: nx * ny }, (_, i) => ({ x: (i % nx) * DX + DX / 2 + Math.round((r() - 0.5) * 26), y: Math.floor(i / nx) * DY + DY / 2 + Math.round((r() - 0.5) * 20), out: [], lit: 0 }));
    // The net wraps round, so nobody ever reaches an end.
    const join = (a, cx, cy, dx, dy) => {
      const b = ((cy + dy + ny) % ny) * nx + ((cx + dx + nx) % nx), A = this.nodes[a], B = this.nodes[b];
      const vx = B.x + (cx + dx >= nx ? this.W : cx + dx < 0 ? -this.W : 0) - A.x, vy = B.y + (cy + dy >= ny ? this.H : 0) - A.y, len = Math.hypot(vx, vy);
      A.out.push({ to: b, vx, vy, len }); B.out.push({ to: a, vx: -vx, vy: -vy, len });
    };
    for (let cy = 0; cy < ny; cy++) for (let cx = 0; cx < nx; cx++) {
      const a = cy * nx + cx; if (r() < 0.82) join(a, cx, cy, 1, 0); if (r() < 0.78) join(a, cx, cy, 0, 1); if (r() < 0.36) join(a, cx, cy, r() < 0.5 ? 1 : -1, 1);
    }
    this.nodes.forEach((n, a) => { if (!n.out.length) join(a, a % nx, Math.floor(a / nx), 1, 0); });
    this.paint();
    const people = cast(), n = Math.round((this.W * this.H) / 1500);
    this.walkers = Array.from({ length: n }, (_, i) => { const from = Math.floor(r() * this.nodes.length), e = this.nodes[from].out[Math.floor(r() * this.nodes[from].out.length)]; return { look: people[i % people.length], from, e, d: r() * e.len, v: 13 + r() * 11, wait: 0, k: i }; });
    this.veilCv = this.fog();
  }
  // The ground and its paths, once.
  paint() {
    const [cv, x] = canvas(this.W, this.H), dots = (px, py, s, c) => { x.fillStyle = c; for (const ox of [-this.W, 0, this.W]) for (const oy of [-this.H, 0, this.H]) x.fillRect(Math.round(px + ox - s / 2), Math.round(py + oy - s / 2), s, s); };
    const disc = (px, py, rad, c) => { x.fillStyle = c; for (const ox of [-this.W, 0, this.W]) for (const oy of [-this.H, 0, this.H]) for (let j = -rad; j <= rad; j++) { const l = Math.floor(Math.sqrt(rad * rad - j * j + rad * 0.7)); x.fillRect(Math.round(px + ox) - l, Math.round(py + oy) + Math.round(j * 0.72), l * 2 + 1, 1); } };
    x.fillStyle = C.bg; x.fillRect(0, 0, this.W, this.H);
    const r = rng(5); for (let i = 0; i < (this.W * this.H) / 260; i++) { const a = Math.floor(r() * this.W), b = Math.floor(r() * this.H); x.fillStyle = C.dark; x.fillRect(a, b, 3, 1); x.fillRect(a + 1, b - 1, 1, 1); }
    const each = (fn) => this.nodes.forEach((n, a) => n.out.forEach((e) => { if (e.to > a || (e.to === a && e.vx > 0) || e.vx > this.W / 2) fn(n, e); }));
    const along = (step, s, c, dy = 0, gap = 0) => each((n, e) => { for (let d = 0, i = 0; d <= e.len; d += step, i++) { if (gap && i % gap >= gap / 2) continue; dots(n.x + (e.vx * d) / e.len, n.y + (e.vy * d) / e.len + dy, s, c); } });
    along(2, 11, C.edge, 2); this.nodes.forEach((n) => disc(n.x, n.y + 2, 11, C.edge));
    along(2, 11, C.path); this.nodes.forEach((n) => disc(n.x, n.y, 11, C.path));
    along(1, 1, C.dash, 0, 10);
    this.nodes.forEach((n) => { disc(n.x, n.y, 4, C.dash); disc(n.x, n.y, 2, C.path); });
    this.ground = cv;
  }
  // Clear above, and it opens with dots, like the old screens.
  fog() {
    const top = Math.round(this.h * this.veil), H = top + 46, [cv, x] = canvas(this.w, H); if (!this.veil) return null;
    x.fillStyle = C.bg; x.fillRect(0, 0, this.w, top);
    for (let y = top; y < H; y += 1) for (let a = 0; a < this.w; a++) if (BAYER[(Math.floor(y / 2) % 4) * 4 + (Math.floor(a / 2) % 4)] / 16 > (y - top) / 46) x.fillRect(a, y, 1, 1);
    return cv;
  }
  loop(now) {
    if (this.dead) return;
    requestAnimationFrame(this.loop);
    // It may hop from one screen to the next; left out for long, it ends.
    if (!this.el.isConnected) { this.gone = this.gone || now; if (now - this.gone > 4000) this.destroy(); return; }
    this.gone = 0;
    if (document.hidden || now - this.last < 32) return;
    const box = this.el.parentElement, w = Math.ceil(box.clientWidth / PX), h = Math.ceil(box.clientHeight / PX); if (!w || !h) return;
    const resized = w !== this.w || h !== this.h; if (resized) this.setup(w, h);
    if (calm.matches && !resized) return;
    const dt = Math.min(0.08, (now - (this.last || now)) / 1000); this.last = now;
    this.step(dt); this.draw();
  }
  step(dt) {
    this.t += dt; this.cam[0] = (this.cam[0] + dt * 5) % this.W; this.cam[1] = (this.cam[1] + dt * 8) % this.H;
    for (const n of this.nodes) if (n.lit > 0) n.lit -= dt;
    for (const p of this.walkers) {
      if (p.wait > 0) { p.wait -= dt; continue; }
      // Nobody treads on the one in front.
      const close = this.walkers.some((q) => q !== p && q.from === p.from && q.e === p.e && q.d >= p.d && (q.d > p.d || q.k > p.k) && q.d - p.d < 17);
      p.d += p.v * dt * (close ? 0.25 : 1); if (p.d < p.e.len) continue;
      const at = p.e.to, n = this.nodes[at], back = p.from, ways = n.out.filter((e) => e.to !== back);
      p.from = at; p.e = (ways.length ? ways : n.out)[Math.floor(Math.random() * (ways.length || n.out.length))]; p.d = 0;
      if (isPet(p.look)) continue;
      const other = n.guest;
      if (other && other !== p && !(other.wait > 0) && other.from === at && other.d < 9 && n.lit <= 0) {
        p.wait = other.wait = 1.5; other.d = 0; p.side = 1; other.side = -1; n.lit = 1.5; this.hearts.push({ n, life: 1.5 });
      }
      n.guest = p;
    }
    this.hearts = this.hearts.filter((q) => (q.life -= dt) > 0);
  }
  draw() {
    const x = this.ctx, { W, H, w, h } = this, cx = Math.floor(this.cam[0]), cy = Math.floor(this.cam[1]);
    for (let ox = -cx; ox < w; ox += W) for (let oy = -cy; oy < h; oy += H) x.drawImage(this.ground, ox, oy);
    const put = (px, py, fn) => { const a = (((px - cx + 20) % W) + W) % W - 20, b = (((py - cy + 6) % H) + H) % H - 6; fn(Math.round(a), Math.round(b)); };
    if (this.veilCv) x.drawImage(this.veilCv, 0, 0);
    // People come out of the mist whole, never cut.
    const top = this.h * this.veil, seen = (b, dy = 0) => { const a = this.veil ? Math.max(0, Math.min(1, (b + dy - top - 30) / 22)) : 1; x.globalAlpha = Math.round(a * 4) / 4; return a > 0; };
    for (const n of this.nodes) if (n.lit > 0) put(n.x, n.y, (a, b) => { if (!seen(b)) return; x.fillStyle = C.node; for (let i = 0; i < 28; i++) { const k = (i / 28) * TWO; x.fillRect(Math.round(a + Math.cos(k) * 13), Math.round(b + Math.sin(k) * 9), 2, 2); } });
    const list = this.walkers.map((p) => {
      const n = this.nodes[p.from], e = p.e, meet = p.wait > 0, lane = meet ? 0 : 3, k = p.d / e.len;
      return { p, x: n.x + e.vx * k - (e.vy / e.len) * lane + (meet ? p.side * 8 : 0), y: n.y + e.vy * k + (e.vx / e.len) * lane, meet };
    }).map((q) => { q.sy = (((q.y - cy + 6) % H) + H) % H; return q; }).sort((a, b) => a.sy - b.sy);
    for (const q of list) put(q.x, q.y, (a, b) => {
      if (a > w + 12 || b > h + 34 || !seen(b)) return;
      const e = q.p.e, f = Math.floor((this.t * q.p.v) / 5 + q.p.k) % 2, side = Math.abs(e.vx) > Math.abs(e.vy) * 0.9;
      const o = q.meet ? { view: 'front', act: 'cheer', eyes: 'happy', f: Math.floor(this.t * 5) % 2 } : { view: side ? 'side' : e.vy < 0 ? 'back' : 'front', act: 'walk', f, flip: side && e.vx < 0 };
      x.fillStyle = 'rgba(20,50,48,.35)'; x.fillRect(a - 6, b, 12, 2);
      x.drawImage(pose(q.p.look, o), a - 12, b - 30);
    });
    for (const q of this.hearts) put(q.n.x, q.n.y, (a, b) => seen(b) && drawHeart(x, a - 4, b - 42 - Math.round((1.5 - q.life) * 5)));
    x.globalAlpha = 1;
  }
  destroy() { this.dead = true; }
}
let shared = null;
export const crowd = () => (shared && !shared.dead ? shared : (shared = new Crowd()));

// The name of the game, with its A on the move.
export function logo() { const el = document.createElement('div'); el.className = 'logo'; el.setAttribute('role', 'img'); el.setAttribute('aria-label', 'Andanzas'); return el; }
