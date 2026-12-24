// The dressing room: where you see someone whole, with a mirror on each side. Touch to turn round.
import { INK, canvas } from '../pixel/core.js';
import { pen, cached, lt, dk } from '../pixel/paint.js';
import { charCanvas, isPet, normLook } from '../pixel/sprites.js';
import { propCanvas } from './props.js';

const W = 216, H = 90, FLOOR = 56;
const POSES = [{ view: 'front' }, { view: 'side' }, { view: 'back' }, { view: 'front', act: 'cheer', eyes: 'happy' }];
const room = () => cached('probador', W, H, (g) => {
  const a = '#F6D9C4', b = '#EFC4AE';
  g.r(0, 0, W, FLOOR, a); for (let x = 6; x < W; x += 12) g.r(x, 0, 5, FLOOR, '#F9E3D2');
  for (let y = 7, j = 0; y < FLOOR - 14; y += 12, j++) for (let x = 2 + (j % 2) * 12; x < W; x += 24) g.p(x, y, b).p(x + 2, y, b).p(x + 1, y + 1, b).p(x + 1, y - 1, b);
  g.r(0, 42, W, 14, '#C98C5A').r(0, 41, W, 1, INK).r(0, 42, W, 1, '#E3AE7C').r(0, 53, W, 2, '#9A6A42').r(0, 55, W, 1, INK); for (let x = 4; x < W; x += 18) g.k(x, 45, 13, 7, '#D69C68');
  g.r(0, FLOOR, W, H - FLOOR, '#B5784E'); for (let y = FLOOR, k = 0; y < H; y += 8, k++) { g.r(0, y, W, 1, '#CB9062').r(0, y + 7, W, 1, '#8A5638'); for (let x = (k * 37) % 46; x < W; x += 46) g.r(x, y, 1, 8, '#8A5638').p(x + 2, y + 2, '#8A5638').p(x - 2, y + 2, '#8A5638'); }
  g.ctx.fillStyle = 'rgba(42,31,45,.2)'; g.ctx.fillRect(0, FLOOR, W, 3);
  // A rug to stand on.
  g.e(70, 66, 76, 23, INK).e(71, 67, 74, 21, '#3C9C8E').e(74, 69, 68, 17, '#FFF6E3').e(76, 70, 64, 15, '#4FB3A3').e(92, 74, 32, 7, '#3C9C8E');
  // Curtains, and the bulbs over the mirrors.
  for (const s of [0, 1]) { const f = (x, y, w, h, c) => g.r(s ? W - x - w : x, y, w, h, c); f(0, 0, 25, 62, INK); for (let i = 0; i < 6; i++) f(i * 4, 0, 4, 61 - (i % 2), i % 2 ? '#C9484A' : '#E05A4F'); f(0, 34, 24, 3, '#F7CF4A'); f(0, 37, 24, 1, '#B98F1E'); f(18, 36, 3, 6, '#F7CF4A'); }
  g.r(0, 0, W, 3, '#8A5A3C').r(0, 3, W, 1, INK);
}, { ink: false });
const mirror = () => cached('espejoP', 34, 50, (g) => g.b(1, 1, 32, 48, '#E9B949').r(2, 1, 30, 1, lt('#E9B949', 1.5)).r(1, 46, 32, 2, dk('#E9B949')).k(4, 4, 26, 41, '#BFE3EE').f([[5, 24], [5, 14], [16, 5], [24, 5]], '#D9F1F7').r(15, 0, 4, 2, '#E05A4F'));

export class Dressing {
  constructor(look, { turn = 0, onTurn = null } = {}) {
    [this.el, this.ctx] = canvas(W, H); this.el.style.width = W * 2 + 'px'; this.el.style.height = H * 2 + 'px'; this.el.style.marginLeft = -W + 'px'; this.el.className = 'px';
    this.turn = turn; this.t = 0; this.onTurn = onTurn; this.update(look);
    this.timer = setInterval(() => { if (this.el.isConnected && !document.hidden) { this.t++; this.draw(); } }, 160);
  }
  update(look) { this.look = normLook(look); this.draw(); }
  next() { this.turn = (this.turn + 1) % POSES.length; this.draw(); }
  draw() {
    const c = this.ctx, g = pen(c), pet = isPet(this.look), blink = this.t % 26 < 1, bob = Math.floor(this.t / 5) % 2 || undefined;
    c.drawImage(room(), 0, 0);
    const p = POSES[pet && this.turn === 2 ? 3 : this.turn], alive = p.act ? { f: Math.floor(this.t / 2) % 2 } : { bob, eyes: blink ? 'closed' : 'open' };
    [[30, 'side', false], [152, pet ? 'front' : 'back', false]].forEach(([x, view, flip]) => {
      const m = mirror(); c.drawImage(m, x, 8); c.save(); c.beginPath(); c.rect(x + 5, 13, 24, 39); c.clip(); c.drawImage(charCanvas(this.look, { view, flip, bob }), x + 5, 21); c.restore();
      g.r(x + 25, 16, 1, 9, '#FFFFFF').r(x + 23, 15, 1, 5, '#FFFFFF');
    });
    c.drawImage(propCanvas('planta', null, {}), 128, 34);
    c.fillStyle = 'rgba(42,31,45,.3)'; c.fillRect(101, 80, 14, 2); c.fillRect(103, 82, 10, 1);
    c.drawImage(charCanvas(this.look, { ...p, ...alive }), 96, 50 - (p.act ? Math.floor(this.t / 2) % 2 : 0));
  }
  destroy() { clearInterval(this.timer); }
}
