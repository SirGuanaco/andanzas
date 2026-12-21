// Real places → pixel tiles. Geocoding with Nominatim, map data with Overpass (both OpenStreetMap).
export const T = { GRASS: 0, PARK: 1, FOREST: 2, WATER: 3, SAND: 4, ROAD: 5, PATH: 6, PLAZA: 7, BUILDING: 8, PITCH: 9, FARM: 10, BRIDGE: 11, MEADOW: 12 };
export const TILE_M = 25;
export const GW = 96, GH = 144;

export function makeFrame(lat, lon, w = GW, h = GH) {
  const mLat = 110540, mLon = 111320 * Math.cos((lat * Math.PI) / 180);
  const halfW = (w * TILE_M) / 2 / mLon, halfH = (h * TILE_M) / 2 / mLat;
  return { lat, lon, w, h, mLat, mLon, north: lat + halfH, south: lat - halfH, west: lon - halfW, east: lon + halfW };
}

export function toTile(f, lat, lon) {
  return [((lon - f.west) * f.mLon) / TILE_M, ((f.north - lat) * f.mLat) / TILE_M];
}
export function toLatLon(f, tx, ty) {
  return [f.north - (ty * TILE_M) / f.mLat, f.west + (tx * TILE_M) / f.mLon];
}
export const inFrame = (f, lat, lon) => lat <= f.north && lat >= f.south && lon >= f.west && lon <= f.east;

// ---------------------------------------------------------------- geocoding
let lastCall = 0;
async function nominatim(path, params) {
  const wait = Math.max(0, lastCall + 1100 - Date.now());
  if (wait) await new Promise((r) => setTimeout(r, wait));
  lastCall = Date.now();
  const u = new URL('https://nominatim.openstreetmap.org/' + path);
  Object.entries({ format: 'jsonv2', 'accept-language': 'es', ...params }).forEach(([k, v]) => u.searchParams.set(k, v));
  const r = await fetch(u);
  if (!r.ok) throw new Error('Nominatim ' + r.status);
  return r.json();
}

function shortAddress(x) {
  const a = x.address || {};
  const street = [a.road || a.pedestrian || a.footway, a.house_number].filter(Boolean).join(' ');
  const area = a.suburb || a.neighbourhood || a.quarter || a.city_district || '';
  const city = a.city || a.town || a.village || '';
  return [street, area, city].filter(Boolean).join(' · ') || x.display_name.split(',').slice(1, 3).join(',').trim();
}

export async function searchCities(q) {
  const res = await nominatim('search', { q, limit: 6, addressdetails: 1, featureType: 'settlement' });
  return res.map((x) => ({
    name: x.name || x.display_name.split(',')[0],
    detail: x.display_name.split(',').slice(1, 3).join(',').trim(),
    lat: +x.lat, lon: +x.lon,
  }));
}

export async function searchPlaces(q, frame) {
  const params = { q, limit: 8, addressdetails: 1 };
  if (frame) Object.assign(params, { viewbox: `${frame.west},${frame.north},${frame.east},${frame.south}`, bounded: 1 });
  let res = await nominatim('search', params);
  if (!res.length && frame) res = await nominatim('search', { q, limit: 8, addressdetails: 1 });
  return res.map((x) => ({
    id: x.osm_type[0] + x.osm_id,
    name: x.name || x.display_name.split(',')[0],
    address: shortAddress(x),
    lat: +x.lat, lon: +x.lon,
  }));
}

export async function reverse(lat, lon) {
  try {
    const x = await nominatim('reverse', { lat, lon, zoom: 18, addressdetails: 1 });
    return { name: x.name || (x.address && (x.address.road || x.address.pedestrian)) || '', address: shortAddress(x) };
  } catch { return { name: '', address: '' }; }
}

// ---------------------------------------------------------------- overpass
const ENDPOINTS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];

function query(f) {
  const bb = `${f.south},${f.west},${f.north},${f.east}`;
  return `[out:json][timeout:90][bbox:${bb}];
(
  way["highway"~"^(motorway|trunk|primary|secondary|tertiary|motorway_link|trunk_link|primary_link|secondary_link|unclassified|residential|living_street|pedestrian|service|footway|path|cycleway|steps|track|bridleway)$"];
  way["leisure"~"^(park|garden|pitch|playground|recreation_ground|dog_park|track)$"];
  way["landuse"~"^(residential|commercial|retail|industrial)$"];
  way["landuse"~"^(grass|forest|meadow|recreation_ground|village_green|cemetery|farmland|orchard|vineyard|reservoir|basin|allotments)$"];
  way["natural"~"^(water|wood|beach|sand|scrub|grassland|heath|coastline)$"];
  way["waterway"~"^(river|canal|stream|riverbank)$"];
  way["place"="square"];
  way["area:highway"];
  relation["natural"~"^(water|wood|beach)$"];
  relation["leisure"="park"];
  relation["landuse"~"^(forest|grass|meadow|reservoir|residential|commercial|retail|industrial)$"];
  relation["waterway"="riverbank"];
)->.o;
.o out tags geom qt;`;
}

export async function fetchOverpass(f, onProgress) {
  const body = 'data=' + encodeURIComponent(query(f));
  let lastErr;
  for (const url of ENDPOINTS) {
    try {
      onProgress && onProgress('Descargando calles, parques y edificios…');
      const r = await fetch(url, { method: 'POST', body, headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });
      if (!r.ok) throw new Error('Overpass ' + r.status);
      onProgress && onProgress('Dibujando el mapa en píxeles…');
      return (await r.json()).elements || [];
    } catch (e) { lastErr = e; }
  }
  throw lastErr || new Error('Overpass');
}

// ---------------------------------------------------------------- rasterising
const same = (a, b) => Math.abs(a.lat - b.lat) < 1e-9 && Math.abs(a.lon - b.lon) < 1e-9;

function stitch(ways) {
  const pool = ways.filter((w) => w && w.length > 1).map((w) => w.slice());
  const rings = [];
  while (pool.length) {
    let ring = pool.shift(), guard = 0;
    while (!same(ring[0], ring[ring.length - 1]) && guard++ < 400) {
      const end = ring[ring.length - 1];
      const i = pool.findIndex((w) => same(w[0], end) || same(w[w.length - 1], end));
      if (i < 0) break;
      let w = pool.splice(i, 1)[0];
      if (!same(w[0], end)) w = w.reverse();
      ring = ring.concat(w.slice(1));
    }
    rings.push(ring);
  }
  return rings;
}

function classifyArea(t) {
  if (/^(residential|commercial|retail|industrial)$/.test(t.landuse || '')) return T.BUILDING;
  if (t.leisure === 'park' || t.leisure === 'garden' || t.leisure === 'playground' || t.leisure === 'dog_park' || t.landuse === 'cemetery' || t.landuse === 'allotments') return T.PARK;
  if (t.landuse === 'forest' || t.natural === 'wood' || t.landuse === 'orchard') return T.FOREST;
  if (t.natural === 'water' || t.landuse === 'reservoir' || t.landuse === 'basin' || t.waterway === 'riverbank') return T.WATER;
  if (t.natural === 'beach' || t.natural === 'sand') return T.SAND;
  if (t.leisure === 'pitch' || t.leisure === 'track') return T.PITCH;
  if (t.landuse === 'farmland' || t.landuse === 'vineyard') return T.FARM;
  if (t.place === 'square' || t['area:highway'] || (t.highway === 'pedestrian' && t.area === 'yes')) return T.PLAZA;
  if (t.landuse || t.natural === 'scrub' || t.natural === 'grassland' || t.natural === 'heath' || t.leisure === 'recreation_ground') return T.MEADOW;
  return null;
}
const AREA_ORDER = [T.BUILDING, T.FARM, T.MEADOW, T.PARK, T.FOREST, T.SAND, T.PITCH, T.WATER, T.PLAZA];

export function rasterize(f, elements) {
  const W = f.w, H = f.h, g = new Uint8Array(W * H), bc = new Uint8Array(W * H);
  const P = (p) => toTile(f, p.lat, p.lon);
  const areas = new Map(AREA_ORDER.map((k) => [k, []]));
  const roads = { major: [], minor: [], ped: [], path: [] }, rivers = [], coast = [];

  for (const el of elements) {
    const t = el.tags || {};
    let rings = [];
    if (el.type === 'way' && el.geometry) rings = [el.geometry];
    else if (el.type === 'relation' && el.members) rings = stitch(el.members.filter((m) => m.role !== 'inner' && m.geometry).map((m) => m.geometry));
    if (!rings.length) continue;
    if (t.natural === 'coastline') { coast.push(...rings.map((r) => r.map(P))); continue; }
    if (t.highway && !(t.area === 'yes' && t.highway === 'pedestrian')) {
      if (t.footway === 'sidewalk' || t.footway === 'crossing' || t.footway === 'traffic_island' || t.highway === 'service' || t.highway === 'track') continue;
      const pts = rings[0].map(P);
      if (/^(motorway|trunk|primary|secondary)/.test(t.highway)) roads.major.push(pts);
      else if (/^(footway|path|cycleway|steps|track|bridleway)$/.test(t.highway)) roads.path.push(pts);
      else if (t.highway === 'pedestrian') roads.ped.push(pts);
      else roads.minor.push(pts);
      continue;
    }
    if (t.waterway && t.waterway !== 'riverbank') { rivers.push({ pts: rings[0].map(P), w: t.waterway === 'stream' ? 1 : 2 }); continue; }
    const kind = classifyArea(t);
    if (kind == null) continue;
    for (const r of rings) if (r.length > 2) areas.get(kind).push(r.map(P));
  }

  const fillPoly = (pts, code) => {
    let y0 = Infinity, y1 = -Infinity;
    for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    y0 = Math.max(0, Math.floor(y0)); y1 = Math.min(H - 1, Math.ceil(y1));
    for (let y = y0; y <= y1; y++) {
      const sy = y + 0.5, xs = [];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        if ((a[1] <= sy && b[1] > sy) || (b[1] <= sy && a[1] > sy)) xs.push(a[0] + ((sy - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const xa = Math.max(0, Math.ceil(xs[k] - 0.5)), xb = Math.min(W - 1, Math.floor(xs[k + 1] - 0.5));
        for (let x = xa; x <= xb; x++) g[y * W + x] = code;
      }
    }
  };
  const line = (pts, width, fn) => {
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
      const len = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(len * 4));
      const nx = len ? -(by - ay) / len : 0, ny = len ? (bx - ax) / len : 0;
      for (let s = 0; s <= n; s++) {
        const x = ax + ((bx - ax) * s) / n, y = ay + ((by - ay) * s) / n;
        for (let k = 0; k < width; k++) {
          const o = k - (width - 1) / 2;
          const tx = Math.floor(x + nx * o), ty = Math.floor(y + ny * o);
          if (tx >= 0 && ty >= 0 && tx < W && ty < H) fn(ty * W + tx);
        }
      }
    }
  };

  for (const k of AREA_ORDER) for (const pts of areas.get(k)) fillPoly(pts, k);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const cx = Math.floor(x / 3) + (y % 4 < 2 ? 0 : 7), cy = Math.floor(y / 2);
    bc[y * W + x] = (((cx * 73856093) ^ (cy * 19349663)) >>> 0) % 5;
  }
  // Sea: flood from the water side of the coastline (land is on its left).
  if (coast.length) {
    const wall = new Uint8Array(W * H);
    for (const pts of coast) line(pts, 1, (i) => { wall[i] = 1; });
    const seeds = [];
    for (const pts of coast) for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1], len = Math.hypot(bx - ax, by - ay) || 1;
      const sx = Math.floor((ax + bx) / 2 + (-(by - ay) / len) * 1.6), sy = Math.floor((ay + by) / 2 + ((bx - ax) / len) * 1.6);
      if (sx >= 0 && sy >= 0 && sx < W && sy < H) seeds.push(sy * W + sx);
    }
    const sea = new Uint8Array(W * H), stack = [];
    for (const s of seeds) if (!wall[s] && (g[s] === T.GRASS || g[s] === T.MEADOW || g[s] === T.WATER)) stack.push(s);
    let count = 0;
    while (stack.length) {
      const i = stack.pop();
      if (sea[i] || wall[i]) continue;
      const c = g[i];
      if (c !== T.GRASS && c !== T.MEADOW && c !== T.WATER && c !== T.SAND) continue;
      sea[i] = 1; count++;
      const x = i % W, y = (i / W) | 0;
      if (x > 0) stack.push(i - 1); if (x < W - 1) stack.push(i + 1);
      if (y > 0) stack.push(i - W); if (y < H - 1) stack.push(i + W);
    }
    if (count < W * H * 0.7) {
      for (let i = 0; i < W * H; i++) {
        if (sea[i]) g[i] = T.WATER;
        else if (wall[i] && (g[i] === T.GRASS || g[i] === T.MEADOW)) g[i] = T.SAND;
      }
    }
  }

  for (const r of rivers) line(r.pts, r.w, (i) => { if (g[i] !== T.BUILDING) g[i] = T.WATER; });
  const pave = (code) => (i) => { g[i] = g[i] === T.WATER || g[i] === T.BRIDGE ? T.BRIDGE : code; };
  const toBridge = (i) => { if (g[i] === T.WATER || g[i] === T.BRIDGE) { g[i] = T.BRIDGE; return true; } return false; };
  for (const pts of roads.path) line(pts, 1, (i) => { if (!toBridge(i) && g[i] !== T.ROAD && g[i] !== T.PLAZA && g[i] !== T.BUILDING) g[i] = T.PATH; });
  for (const pts of roads.minor) line(pts, 1, (i) => { if (!toBridge(i) && g[i] !== T.ROAD && g[i] !== T.PLAZA) g[i] = T.PATH; });
  for (const pts of roads.ped) line(pts, 1, (i) => { if (!toBridge(i) && g[i] !== T.ROAD) g[i] = T.PLAZA; });
  for (const pts of roads.major) line(pts, 1, (i) => { if (!toBridge(i)) g[i] = T.ROAD; });

  // City blocks: open ground boxed in by streets on 3+ sides becomes houses.
  const solid = (c) => c === T.ROAD || c === T.PATH || c === T.PLAZA || c === T.BRIDGE || c === T.BUILDING;
  const fill = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (g[y * W + x] !== T.GRASS) continue;
    let sides = 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      for (let k = 1; k <= 4; k++) {
        const xx = x + dx * k, yy = y + dy * k;
        if (xx < 0 || yy < 0 || xx >= W || yy >= H) break;
        if (solid(g[yy * W + xx])) { sides++; break; }
      }
    }
    if (sides >= 4 || (sides === 3 && (x + y) % 5)) fill.push(y * W + x);
  }
  for (const i of fill) g[i] = T.BUILDING;

  return { grid: encode(g), bcol: encode(bc) };
}

export const encode = (arr) => String.fromCharCode(...arr.map((v) => 48 + v));
export function decode(s) { const a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i) - 48; return a; }

export async function buildCityMap(name, lat, lon, onProgress) {
  const frame = makeFrame(lat, lon);
  const elements = await fetchOverpass(frame, onProgress);
  const { grid, bcol } = rasterize(frame, elements);
  return { name, lat, lon, w: frame.w, h: frame.h, grid, bcol, source: 'osm', createdAt: Date.now() };
}
