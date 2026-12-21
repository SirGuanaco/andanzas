// Tile grid → pixel-art canvas (16 px tiles), plus the fog-of-war layer.
import { INK, canvas, rect, px, stamp, disc, hash } from '../pixel/core.js';
import { T, decode } from './osm.js';

export const TS = 16;
const C = {
  grass: '#8CCB6E', tuft: '#6BB05A', glight: '#A6DB82', meadow: '#98D277', park: '#84C467', forest: '#5FA05A',
  water: '#6CB7E8', deep: '#4A93D1', foam: '#D4EEFB', sand: '#F3E1A6', sandd: '#E2C985',
  road: '#EBDAAE', roadd: '#CDB380', stone: '#E4DACB', stoned: '#CBBBA5', pitch: '#7BC66A',
  farm1: '#C9D98A', farm2: '#B5C870', plank: '#C98C5A', plankd: '#A86F45', rail: '#7A4A30',
  wall: '#F6E8CF', walld: '#DCC6A2', glass: '#9AD3F0', door: '#8A5A3C', gold: '#F7CF4A',
};
const ROOFS = [
  ['#E86A5C', '#B8443D', '#F39283'], ['#5B7FD0', '#3E5DA8', '#86A3E3'], ['#4FA37A', '#377C5A', '#77C29A'],
  ['#F09A4A', '#C47432', '#F7BC7E'], ['#8E6CC8', '#6A4E9E', '#B096DE'],
];
const TREE = [
  '......KKKK......', '....KKTTTTKK....', '...KTTLLTTTTK...', '..KTTLLTTTTTTK..', '..KTLLTTTTTtTK..',
  '.KTTTTTTTTTttTK.', '.KTTTtTTTTTTtTK.', '.KTTTTTTTTtTTTK.', '.KtTTTTTTTTTTtK.', '..KtTTTtTTTTtK..',
  '..KKttTTTTttKK..', '....KKttttKK....', '......KbbK......', '......KbbK......', '.....KKbbKK.....', '....gggggggg....',
];
const TREE_PAL = { K: INK, T: '#3E8E57', t: '#2C6B44', L: '#62B46C', b: '#8A5A3C', g: '#6BB05A' };
const PINE_PAL = { K: INK, T: '#2F7A4E', t: '#225C3B', L: '#4E9A66', b: '#8A5A3C', g: '#4E8A47' };

const isWater = (c) => c === T.WATER;
const isPaved = (c) => c === T.ROAD || c === T.PATH || c === T.PLAZA || c === T.BRIDGE;

function grassBase(ctx, x, y, tx, ty, base) {
  rect(ctx, x, y, TS, TS, base);
  for (let k = 0; k < 2; k++) {
    const hx = Math.floor(hash(tx, ty, k) * 13), hy = Math.floor(hash(ty, tx, k + 7) * 14);
    px(ctx, x + hx, y + hy, C.tuft); px(ctx, x + hx + 2, y + hy, C.tuft); px(ctx, x + hx + 1, y + hy + 1, C.tuft);
  }
  if (hash(tx, ty, 9) < 0.5) px(ctx, x + Math.floor(hash(tx, ty, 3) * 16), y + Math.floor(hash(tx, ty, 4) * 16), C.glight);
}

function flower(ctx, x, y, col) {
  px(ctx, x + 1, y, col); px(ctx, x, y + 1, col); px(ctx, x + 2, y + 1, col); px(ctx, x + 1, y + 2, col); px(ctx, x + 1, y + 1, C.gold);
}

export function renderTerrain(city) {
  const W = city.w, H = city.h, g = decode(city.grid), bc = decode(city.bcol);
  const [cv, ctx] = canvas(W * TS, H * TS);
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? T.GRASS : g[y * W + x]);
  const bcol = (x, y) => bc[y * W + x];
  const trees = [];

  for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) {
    const c = g[ty * W + tx], x = tx * TS, y = ty * TS, n = (dx, dy) => at(tx + dx, ty + dy);
    const h = hash(tx, ty);
    switch (c) {
      case T.PARK:
        grassBase(ctx, x, y, tx, ty, C.park);
        if (h < 0.3) trees.push([x, y, TREE_PAL]);
        else if (h < 0.5) flower(ctx, x + 4 + Math.floor(h * 20) % 8, y + 6, ['#F27BA0', '#FFFFFF', '#F7CF4A'][Math.floor(h * 30) % 3]);
        break;
      case T.FOREST:
        grassBase(ctx, x, y, tx, ty, C.forest);
        if (h < 0.75) trees.push([x + Math.floor(hash(tx, ty, 5) * 5) - 2, y + Math.floor(hash(tx, ty, 6) * 4) - 2, h < 0.35 ? PINE_PAL : TREE_PAL]);
        break;
      case T.MEADOW:
        grassBase(ctx, x, y, tx, ty, C.meadow);
        if (h < 0.35) flower(ctx, x + 3 + Math.floor(hash(tx, ty, 2) * 9), y + 3 + Math.floor(hash(tx, ty, 8) * 9), ['#F27BA0', '#FFFFFF', '#F7CF4A'][Math.floor(h * 30) % 3]);
        break;
      case T.FARM:
        for (let k = 0; k < TS; k += 2) rect(ctx, x, y + k, TS, 2, (ty * 8 + k / 2) % 2 ? C.farm1 : C.farm2);
        break;
      case T.WATER: {
        rect(ctx, x, y, TS, TS, C.water);
        if (h < 0.4) rect(ctx, x + Math.floor(hash(tx, ty, 2) * 10), y + 3 + Math.floor(hash(tx, ty, 3) * 10), 4, 1, C.foam);
        const edge = (dx, dy) => !isWater(n(dx, dy)) && n(dx, dy) !== T.BRIDGE;
        if (edge(0, -1)) { rect(ctx, x, y, TS, 1, INK); rect(ctx, x, y + 1, TS, 2, C.deep); }
        if (edge(0, 1)) { rect(ctx, x, y + 15, TS, 1, INK); rect(ctx, x, y + 13, TS, 2, C.deep); }
        if (edge(-1, 0)) { rect(ctx, x, y, 1, TS, INK); rect(ctx, x + 1, y, 2, TS, C.deep); }
        if (edge(1, 0)) { rect(ctx, x + 15, y, 1, TS, INK); rect(ctx, x + 13, y, 2, TS, C.deep); }
        break;
      }
      case T.SAND:
        rect(ctx, x, y, TS, TS, C.sand);
        for (let k = 0; k < 3; k++) px(ctx, x + Math.floor(hash(tx, ty, k) * 16), y + Math.floor(hash(ty, tx, k) * 16), C.sandd);
        break;
      case T.ROAD: {
        rect(ctx, x, y, TS, TS, C.road);
        if (h < 0.5) px(ctx, x + Math.floor(hash(tx, ty, 1) * 16), y + Math.floor(hash(tx, ty, 2) * 16), C.roadd);
        if (!isPaved(n(0, -1))) rect(ctx, x, y, TS, 1, C.roadd);
        if (!isPaved(n(0, 1))) rect(ctx, x, y + 15, TS, 1, C.roadd);
        if (!isPaved(n(-1, 0))) rect(ctx, x, y, 1, TS, C.roadd);
        if (!isPaved(n(1, 0))) rect(ctx, x + 15, y, 1, TS, C.roadd);
        break;
      }
      case T.PATH: {
        grassBase(ctx, x, y, tx, ty, C.grass);
        const arms = [[0, -1, 5, 0, 6, 8], [0, 1, 5, 8, 6, 8], [-1, 0, 0, 5, 8, 6], [1, 0, 8, 5, 8, 6]];
        rect(ctx, x + 4, y + 4, 8, 8, C.roadd); rect(ctx, x + 5, y + 5, 6, 6, C.road);
        for (const [dx, dy, ax, ay, aw, ah] of arms) if (isPaved(n(dx, dy))) {
          rect(ctx, x + ax - (dx ? 0 : 1), y + ay - (dy ? 0 : 1), aw + (dx ? 0 : 2), ah + (dy ? 0 : 2), C.roadd);
        }
        for (const [dx, dy, ax, ay, aw, ah] of arms) if (isPaved(n(dx, dy))) rect(ctx, x + ax, y + ay, aw, ah, C.road);
        rect(ctx, x + 5, y + 5, 6, 6, C.road);
        break;
      }
      case T.PLAZA:
        rect(ctx, x, y, TS, TS, C.stone);
        rect(ctx, x, y, TS, 1, C.stoned); rect(ctx, x, y + 8, TS, 1, C.stoned);
        rect(ctx, x, y, 1, TS, C.stoned); rect(ctx, x + 8, y, 1, TS, C.stoned);
        break;
      case T.PITCH:
        rect(ctx, x, y, TS, TS, (tx + ty) % 2 ? C.pitch : '#86CF72');
        if (n(0, -1) !== T.PITCH) rect(ctx, x, y + 1, TS, 1, '#FFFFFF');
        if (n(0, 1) !== T.PITCH) rect(ctx, x, y + 14, TS, 1, '#FFFFFF');
        if (n(-1, 0) !== T.PITCH) rect(ctx, x + 1, y, 1, TS, '#FFFFFF');
        if (n(1, 0) !== T.PITCH) rect(ctx, x + 14, y, 1, TS, '#FFFFFF');
        break;
      case T.BRIDGE: {
        const vertical = isPaved(n(0, -1)) || isPaved(n(0, 1)) || n(0, -1) === T.BRIDGE;
        rect(ctx, x, y, TS, TS, C.plank);
        if (vertical) {
          for (let k = 1; k < TS; k += 3) rect(ctx, x, y + k, TS, 1, C.plankd);
          rect(ctx, x, y, 2, TS, C.rail); rect(ctx, x + 14, y, 2, TS, C.rail);
        } else {
          for (let k = 1; k < TS; k += 3) rect(ctx, x + k, y, 1, TS, C.plankd);
          rect(ctx, x, y, TS, 2, C.rail); rect(ctx, x, y + 14, TS, 2, C.rail);
        }
        break;
      }
      case T.BUILDING: {
        const [r, rd, rl] = ROOFS[bcol(tx, ty) % 5];
        const bN = n(0, -1) === T.BUILDING, bS = n(0, 1) === T.BUILDING, bW = n(-1, 0) === T.BUILDING, bE = n(1, 0) === T.BUILDING;
        const diff = (dx, dy) => at(tx + dx, ty + dy) === T.BUILDING && bcol(tx + dx, ty + dy) !== bcol(tx, ty);
        const facade = !bS || ty % 2 === 1;
        const roofH = facade ? 9 : TS;
        rect(ctx, x, y, TS, roofH, r);
        for (let k = 2; k < roofH; k += 3) rect(ctx, x, y + k, TS, 1, rd);
        if (!bN || diff(0, -1) || ty % 2 === 0) { rect(ctx, x, y, TS, 1, INK); rect(ctx, x, y + 1, TS, 1, rl); }
        if (facade) {
          rect(ctx, x, y + 9, TS, 1, rd); rect(ctx, x, y + 10, TS, 1, INK);
          rect(ctx, x, y + 11, TS, 4, C.wall); rect(ctx, x, y + 11, TS, 1, C.walld); rect(ctx, x, y + 15, TS, 1, INK);
          if (hash(tx, ty, 11) < 0.22) { rect(ctx, x + 6, y + 11, 4, 4, INK); rect(ctx, x + 7, y + 12, 2, 3, C.door); }
          else for (const wx of [3, 10]) { rect(ctx, wx + x, y + 12, 3, 2, C.glass); px(ctx, wx + x, y + 12, '#FFFFFF'); }
        }
        if (!bW || diff(-1, 0)) rect(ctx, x, y, 1, TS, INK);
        if (!bE || diff(1, 0)) rect(ctx, x + 15, y, 1, TS, INK);
        break;
      }
      default:
        grassBase(ctx, x, y, tx, ty, C.grass);
    }
  }
  trees.sort((a, b) => a[1] - b[1]);
  for (const [x, y, pal] of trees) stamp(ctx, x, y, TREE, pal);
  return cv;
}

// Explored mask: tiles within R of any anchor [tx,ty].
export function exploredMask(city, anchors, R = 9) {
  const W = city.w, H = city.h, m = new Uint8Array(W * H);
  for (const [ax, ay] of anchors) {
    const x0 = Math.max(0, Math.floor(ax - R)), x1 = Math.min(W - 1, Math.ceil(ax + R));
    const y0 = Math.max(0, Math.floor(ay - R)), y1 = Math.min(H - 1, Math.ceil(ay + R));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if ((x + 0.5 - ax) ** 2 + (y + 0.5 - ay) ** 2 <= R * R) m[y * W + x] = 1;
  }
  let n = 0; for (let i = 0; i < m.length; i++) n += m[i];
  return { mask: m, pct: Math.round((100 * n) / m.length) };
}

export function renderFog(city, mask) {
  const W = city.w, H = city.h;
  const [cv, ctx] = canvas(W * TS, H * TS);
  const un = (x, y) => x < 0 || y < 0 || x >= W || y >= H || !mask[y * W + x];
  const edge = [], inner = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!un(x, y)) continue;
    const border = !un(x - 1, y) || !un(x + 1, y) || !un(x, y - 1) || !un(x, y + 1) || !un(x - 1, y - 1) || !un(x + 1, y + 1) || !un(x + 1, y - 1) || !un(x - 1, y + 1);
    (border ? edge : inner).push([x, y]);
  }
  const ctr = ([x, y]) => [x * TS + 8 + Math.round((hash(x, y, 1) - 0.5) * 4), y * TS + 8 + Math.round((hash(x, y, 2) - 0.5) * 4)];
  for (const t of edge) { const [cx, cy] = ctr(t); disc(ctx, cx, cy, 12, '#8F86B0'); }
  for (const t of edge) { const [cx, cy] = ctr(t); disc(ctx, cx, cy, 11, '#D9D0EA'); }
  for (const t of edge) { const [cx, cy] = ctr(t); disc(ctx, cx - 1, cy - 1, 9, '#F4F0FA'); }
  for (const [x, y] of inner) {
    rect(ctx, x * TS, y * TS, TS, TS, '#F4F0FA');
    if (hash(x, y, 3) < 0.12) { rect(ctx, x * TS + 3, y * TS + 9, 10, 1, '#E4DDF0'); rect(ctx, x * TS + 5, y * TS + 10, 6, 1, '#E4DDF0'); }
  }
  return cv;
}
