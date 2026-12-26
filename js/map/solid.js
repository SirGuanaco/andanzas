// What nobody can walk through: water, houses, trees, peaks, the buildings of the places and the things.
import { T } from './tiles.js';
import { grown, clearings } from './render.js';
import { landmark, isOpen } from './landmark.js';
import { propCanvas } from '../scene/props.js';

const SOFT = new Set(['flores', 'toalla', 'huerta', 'arco']);          // these are stepped on, or walked under
export function solidMask(world, g, { places = [], things = [], home = null, season }) {
  const W = world.w, H = world.h, m = new Uint8Array(W * H), clear = clearings(world);
  const block = (x0, y0, x1, y1) => { for (let y = Math.max(0, y0); y <= Math.min(H - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(W - 1, x1); x++) m[y * W + x] = 1; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = g[y * W + x]; if (c === T.WATER || c === T.BUILDING || grown(g, W, H, x, y, season, clear)) m[y * W + x] = 1; }
  for (const o of things) { if (SOFT.has(o.id)) continue; const p = propCanvas(o.id, null, { moment: 'mañana' }); if (!p) continue; const r = Math.max(0, Math.round((p.width - 20) / 32)); block(o.tx - r, o.ty, o.tx + r, o.ty); }
  const fronts = [];
  const house = (x, y, tall) => { block(x - 1, y - tall, x + 1, y); fronts.push([x, y + 1]); };
  for (const p of places) {
    if (p.home) house(p.tx, p.ty, 1);
    else if (!isOpen(p.venue)) house(p.tx, p.ty, 2);
    else { const r = Math.max(0, Math.round((landmark(p.kind, p.venue, p.type, p.id).width - 20) / 32)); block(p.tx - r, p.ty, p.tx + r, p.ty); fronts.push([p.tx, p.ty + 1]); }
  }
  if (home) house(home.tx, home.ty, 1);
  for (const [x, y] of fronts) if (y < H && g[y * W + x] !== T.WATER) m[y * W + x] = 0;       // a door can always be reached
  return m;
}
