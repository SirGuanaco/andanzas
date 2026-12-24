// People standing together in a place: a wide, low strip of street or park with whoever is coming.
import { canvas } from '../pixel/core.js';
import { pen, cached } from '../pixel/paint.js';
import { charCanvas, isPet, lookKey } from '../pixel/sprites.js';
import { drawHeart } from '../pixel/icons.js';
import { C, put, within, shadow, grass, path, flowers, bush, hedge, house, woods } from './terrain.js';

const W = 216, H = 76;
const GROUND = {
  // The path of a park, with the hedge behind.
  parque: (g) => {
    grass(g, 0, 0, W, H, '#8CCB6E'); woods(g, -8, W + 8, 26, { rows: 1, step: 24 });
    for (let x = 0; x < W; x += 72) put(g, hedge(72), x, 21);
    path(g, [[-8, 42, W + 16, 26]]); flowers(g, [[14, 37, C.gold], [62, 38, '#F27BA0'], [150, 37, '#FFFFFF'], [196, 38, C.gold], [30, 70, '#FFFFFF'], [120, 71, '#F27BA0'], [184, 70, C.gold]]);
  },
  // Your street: the doors of the neighbours.
  calle: (g) => {
    g.r(0, 0, W, H, '#5A4A66');
    [['#E07A5F', '#F6E8CF'], ['#5B7FD0', '#F3D3B4'], ['#4FA38C', '#EFE0A8'], ['#E9A050', '#E3EBD8']].forEach(([roof, wall], i) => put(g, house({ w: 54, h: 56, roof, wall, lit: 0, k: i, aw: i % 2 ? '#E05A4F' : '#3FA39A' }), i * 54, -14));
    g.r(0, 41, W, H - 41, '#EFE1BC').r(0, 41, W, 1, '#D6C294'); for (let x = 0; x < W; x += 18) for (let y = 42, j = 0; y < 68; y += 9, j++) g.r(x + (j % 2) * 9, y, 1, 9, '#DDCCA0').r(x, y + 8, 18, 1, '#DDCCA0');
    g.r(0, 68, W, 1, '#B9A878').r(0, 69, W, 7, '#A8A2B6').r(0, 69, W, 1, '#8D879E');
    for (const x of [22, 178]) { shadow(g, x + 2, 54, 16, 2); put(g, bush('#4E9A55'), x, 40); }
  },
};
const back = (k) => cached('strip' + k, W, H, (g) => within(g, 0, 0, W, H, () => GROUND[k](g)), { ink: false });

export class Strip {
  constructor(looks, { place = 'parque', heart = false } = {}) {
    [this.el, this.ctx] = canvas(W, H); this.el.className = 'px'; this.el.style.width = W * 2 + 'px'; this.el.style.height = H * 2 + 'px'; this.el.style.marginLeft = -W + 'px'; this.el.setAttribute('aria-hidden', 'true');
    this.place = place; this.heart = heart; this.t = 0; this.idle = 0; this.hop = {}; this.update(looks);
    this.timer = setInterval(() => { if (!this.el.isConnected) { if (++this.idle > 40) this.destroy(); return; } this.idle = 0; if (document.hidden) return; this.t++; this.draw(); }, 170);
  }
  // Whoever has just joined arrives with a jump.
  update(looks) {
    const old = new Set((this.looks || []).map(lookKey)), first = !this.looks; this.looks = looks;
    if (!first) looks.forEach((l) => { if (!old.has(lookKey(l))) this.hop[lookKey(l)] = 5; });
    this.draw();
  }
  draw() {
    const c = this.ctx, g = pen(c), n = this.looks.length, per = n > 8 ? Math.ceil(n / 2) : n, gap = Math.min(24, Math.floor(184 / Math.max(1, per)));
    c.drawImage(back(this.place), 0, 0);
    const row = (list, y, k0) => list.forEach((look, i) => {
      const x = Math.round(W / 2 + (i - (list.length - 1) / 2) * gap), k = this.t + (k0 + i) * 9, key = lookKey(look), h = this.hop[key] ? this.hop[key]-- : 0;
      shadow(g, x - 6, y, 12, 2);
      c.drawImage(charCanvas(look, { bob: Math.floor(k / 5) % 2 || undefined, eyes: h ? 'happy' : k % 31 < 1 ? 'closed' : 'open', ...(h && !isPet(look) ? { act: 'cheer' } : {}) }), x - 12, y - 30 - [0, 2, 5, 6, 5, 2][h]);
    });
    if (n > 8) { row(this.looks.slice(per), 50, per); row(this.looks.slice(0, per), 66, 0); } else row(this.looks, 62, 0);
    if (this.heart && n > 1) drawHeart(c, Math.round(W / 2 - ((n - 2) * gap) / 2) - 5, 21 - (Math.floor(this.t / 3) % 2));
  }
  destroy() { clearInterval(this.timer); }
}
