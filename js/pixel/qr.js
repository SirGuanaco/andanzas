// A small QR writer (bytes, low correction, versions 1 to 5): enough for a link.
const SIZES = [[19, 7], [34, 10], [55, 15], [80, 20], [108, 26]];        // data and correction bytes
const EXP = [], LOG = [];
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 285; }
const mul = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);

export function qr(text) {
  const bytes = [...new TextEncoder().encode(text)], v = SIZES.findIndex(([n]) => bytes.length + 2 <= n) + 1; if (!v) throw new Error('Too long');
  const [nd, ne] = SIZES[v - 1], n = 17 + 4 * v;
  let bits = '0100' + bytes.length.toString(2).padStart(8, '0') + bytes.map((b) => b.toString(2).padStart(8, '0')).join('');
  bits += '0'.repeat(Math.min(4, nd * 8 - bits.length)); bits += '0'.repeat(-bits.length & 7);
  const data = bits.match(/.{8}/g).map((b) => parseInt(b, 2)); for (let i = 0; data.length < nd; i++) data.push(i % 2 ? 17 : 236);
  let gen = [1]; for (let i = 0; i < ne; i++) { const g = Array(gen.length + 1).fill(0); gen.forEach((c, k) => { g[k] ^= c; g[k + 1] ^= mul(c, EXP[i]); }); gen = g; }
  const rest = [...data, ...Array(ne).fill(0)]; for (let i = 0; i < nd; i++) { const c = rest[i]; if (c) gen.forEach((g, k) => { rest[i + k] ^= mul(g, c); }); }
  const stream = [...data, ...rest.slice(nd)].map((b) => b.toString(2).padStart(8, '0')).join('');

  const m = Array.from({ length: n }, () => Array(n).fill(null)), set = (r, c, on) => { if (r >= 0 && c >= 0 && r < n && c < n) m[r][c] = on ? 1 : 0; };
  for (const [r0, c0] of [[0, 0], [0, n - 7], [n - 7, 0]]) for (let r = -1; r < 8; r++) for (let c = -1; c < 8; c++) { const d = Math.max(Math.abs(r - 3), Math.abs(c - 3)); set(r0 + r, c0 + c, d !== 2 && d < 4); }
  if (v > 1) for (let r = -2; r < 3; r++) for (let c = -2; c < 3; c++) set(n - 7 + r, n - 7 + c, Math.max(Math.abs(r), Math.abs(c)) !== 1);
  for (let i = 8; i < n - 8; i++) { m[6][i] = m[i][6] = i % 2 ? 0 : 1; }
  const format = (mask) => {                       // low correction = 01
    const d = (1 << 3) | mask; let e = d << 10; for (let i = 14; i >= 10; i--) if ((e >> i) & 1) e ^= 0x537 << (i - 10);
    const f = ((d << 10) | e) ^ 0x5412, b = (i) => (f >> i) & 1, cells = [];
    for (let i = 0; i < 15; i++) {
      cells.push(i < 6 ? [i, 8, b(i)] : i < 8 ? [i + 1, 8, b(i)] : [n - 15 + i, 8, b(i)]);
      cells.push(i < 8 ? [8, n - 1 - i, b(i)] : i < 9 ? [8, 7, b(i)] : [8, 14 - i, b(i)]);
    }
    return [...cells, [n - 8, 8, 1]];
  };
  format(0).forEach(([r, c]) => set(r, c, 0));
  const free = m.map((r) => r.map((c) => c === null)); let k = 0, up = true;
  for (let c = n - 1; c > 0; c -= 2) { if (c === 6) c--; for (let i = 0; i < n; i++) for (const x of [c, c - 1]) { const r = up ? n - 1 - i : i; if (free[r][x]) m[r][x] = stream[k++] === '1' ? 1 : 0; } up = !up; }
  const RULES = [(r, c) => (r + c) % 2, (r) => r % 2, (r, c) => c % 3, (r, c) => (r + c) % 3, (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2, (r, c) => ((r * c) % 2) + ((r * c) % 3), (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2, (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2];
  const score = (q) => {
    let s = 0, dark = 0; const T = q[0].map((_, c) => q.map((r) => r[c]));
    for (const g of [q, T]) for (const r of g) { let run = 1; for (let i = 1; i <= n; i++) { if (r[i] === r[i - 1]) run++; else { if (run > 4) s += run - 2; run = 1; } } const t = r.join(''); for (const p of ['10111010000', '00001011101']) for (let i = t.indexOf(p); i >= 0; i = t.indexOf(p, i + 1)) s += 40; }
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { dark += q[r][c]; if (r && c && q[r][c] === q[r - 1][c] && q[r][c] === q[r][c - 1] && q[r][c] === q[r - 1][c - 1]) s += 3; }
    return s + Math.floor(Math.abs((dark * 20) / (n * n) - 10)) * 10;
  };
  let best = null;
  RULES.forEach((rule, i) => { const q = m.map((r, y) => r.map((c, x) => (free[y][x] && rule(y, x) === 0 ? c ^ 1 : c))); format(i).forEach(([r, c, b]) => { q[r][c] = b; }); const s = score(q); if (!best || s < best[0]) best = [s, q]; });
  return best[1];
}
