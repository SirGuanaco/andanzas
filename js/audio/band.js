// The band: reads a tune of the score, works out what everybody plays and records it once as a loop.
// Plain arithmetic, so that it can run in a worker (worker.js) without slowing the game.
import { SONGS } from './songs.js';
import { RATE, sample, drum } from './instruments.js';

export const OUT = 32000; const TAIL = 2.6;
const PC = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const midi = (s) => { const m = /^([a-g])(#?)(\d)$/.exec(s); if (!m) throw new Error('note ' + s); return 12 * (+m[3] + 1) + PC[m[1]] + (m[2] ? 1 : 0); };
const QUAL = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], m6: [0, 3, 7, 9], add9: [0, 4, 7, 14], sus4: [0, 5, 7], '7sus4': [0, 5, 7, 10], m7b5: [0, 3, 6, 10] };
const root = (s) => (PC[s[0].toLowerCase()] + (s[1] === '#' ? 1 : s[1] === 'b' ? 11 : 0)) % 12;
export function chord(name) {
  const m = /^([A-G][#b]?)([^/]*)(?:\/([A-G][#b]?))?$/.exec(name), q = m && QUAL[m[2]]; if (!q) throw new Error('chord ' + name);
  const r = root(m[1]); return { name, r, bass: m[3] ? root(m[3]) : r, pcs: q.map((x) => (r + x) % 12), fifth: (r + (m[2] === 'm7b5' ? 6 : 7)) % 12 };
}
// → bars of { t, d, n } in eighths
export const melody = (txt) => txt.split('|').map((b) => { let t = 0; return b.trim().split(/\s+/).map((x) => { const [n, d] = x.split(':'), e = { t, d: +(d || 1), n: n === '-' ? null : midi(n) }; t += e.d; return e; }); });
export const chordsOf = (txt) => txt.trim().split(/\s+/).map((b) => b.split(',').map(chord));

// Chord notes near the middle of the keyboard, moving as little as possible from the ones before.
function voicing(c, prev, mid = 62) {
  let best = null; const pcs = c.pcs.length > 3 ? c.pcs.slice(1) : c.pcs;
  for (let i = 0; i < pcs.length; i++) for (const o of [48, 60]) { const v = []; let last = 0; for (let k = 0; k < pcs.length; k++) { let n = o + pcs[(i + k) % pcs.length]; while (n <= last) n += 12; v.push(n); last = n; } const s = v.reduce((a, n, k) => a + Math.abs(n - (prev ? prev[Math.min(k, prev.length - 1)] : mid - 4 + k * 4)), 0) + 0.6 * Math.abs(v[1] - mid); if (!best || s < best[0]) best = [s, v]; }
  return best[1];
}
const low = (pc, from = 29) => { let n = 24 + pc; while (n < from) n += 12; return n; };

// Styles: (chord notes, beats in the bar) → [start, length, note indexes, strength], in eighths
const arp = (step, order) => (v, t0, n) => { const o = []; for (let i = 0; i * step < n; i++) { const k = order[i % order.length]; o.push([t0 + i * step, step * 2.6, [k], i % (2 / step) ? 0.72 : 1]); } return o; };
const hits = (list) => (v, t0, n) => list.filter(([t]) => t < n).map(([t, d, s = 1]) => [t0 + t, d, 'all', s]);
const STYLE = {
  arp8: arp(1, [0, 1, 2, 3, 2, 1]), arp16: arp(0.5, [0, 1, 2, 3, 4, 3, 2, 1]),
  strum: (v, t0, n) => [[0, 2, 1], [2, 1, 0.75], [3, 1, 0.55], [5, 1, 0.6], [6, 1, 0.8], [7, 1, 0.55]].filter(([t]) => t < n).map(([t, d, s]) => [t0 + t, d, 'strum', s]),
  offbeat: hits([[1, 0.7], [3, 0.7, 0.85], [5, 0.7], [7, 0.7, 0.85]]), reggae: hits([[2, 0.6], [2.5, 0.5, 0.5], [6, 0.6], [6.5, 0.5, 0.5]]),
  waltz: hits([[2, 1, 0.9], [4, 1, 0.75]]), comp: hits([[1, 0.6, 0.8], [4, 1.4, 1], [7, 0.6, 0.7]]), bossa: hits([[0, 1.2], [3, 1, 0.8], [4, 0.8, 0.7], [6, 1.4, 0.9]]),
  disco: hits([[0, 0.8], [1.5, 0.5, 0.7], [3, 0.9, 0.9], [5, 0.6, 0.8], [6.5, 0.8, 0.8]]), lofi: hits([[0, 3, 0.9], [3, 1.4, 0.55], [5, 2.6, 0.75]]),
};
// Bass: r root (or the note after the slash), f fifth, o octave, n leading to the next chord
const BASS = {
  hold: [[0, 7.6, 'r']], half: [[0, 3.6, 'r'], [4, 3.2, 'f', 0.85]], march: [[0, 2.6, 'r'], [3, 0.9, 'r', 0.7], [4, 2, 'f', 0.9], [6, 1.6, 'o', 0.8]],
  bounce: [[0, 1.4, 'r'], [2, 0.8, 'f', 0.8], [3, 0.9, 'o', 0.75], [4, 1.4, 'r'], [6, 0.9, 'f', 0.85], [7, 0.8, 'n', 0.8]],
  waltz: [[0, 1.8, 'r']], bossa: [[0, 2.6, 'r'], [3, 0.9, 'f', 0.8], [4, 2.6, 'f'], [7, 0.9, 'n', 0.8]],
  walk: [[0, 1.9, 'r'], [2, 1.9, 't', 0.88], [4, 1.9, 'f', 0.95], [6, 1.9, 'n', 0.9]], octaves: [0, 1, 2, 3, 4, 5, 6, 7].map((t) => [t, 0.7, t % 2 ? 'o' : 'r', t % 2 ? 0.8 : 1]),
  calypso: [[0, 1.3, 'r'], [3, 0.9, 'f', 0.9], [4, 1.3, 'o', 0.85], [6, 1.5, 'f', 0.9]], train: [0, 2, 4, 6].map((t, i) => [t, 1.3, 'rfrf'[i], 1]), eighths: [0, 1, 2, 3, 4, 5, 6, 7].map((t) => [t, 0.8, t === 6 ? 'f' : t === 7 ? 'n' : 'r', t % 2 ? 0.75 : 1]),
};
const PAN = { harp: -0.3, guitar: 0.32, piano: -0.18, epiano: -0.15, organ: -0.3, harpsi: 0.25, strings: 0.2, choir: -0.2, marimba: 0.15, hat: 0.25, open: 0.25, shaker: -0.35, tamb: 0.35, rim: -0.2, conga: 0.3, tri: -0.3, brush: 0.12 };
const WET = { bass: 0.02, synbass: 0, upright: 0.05, kick: 0, snare: 0.18, strings: 0.4, choir: 0.5, bell: 0.45, harp: 0.35, piano: 0.24, ocarina: 0.35, flute: 0.3 };

// Everything that sounds: { ins, t, d, n, v } in eighths from the start.
export function arrange(id) {
  const S = SONGS[id], bar = S.beat || 8, ev = [], dr = []; let at = 0;
  const used = new Set(), beats = new Set();
  S.parts.forEach((P, pi) => {
    const mel = melody(S.mel[P.m]), ch = chordsOf(S.ch[P.m]), nextCh = chordsOf(S.ch[S.parts[(pi + 1) % S.parts.length].m])[0][0];
    let prev = null;
    const play = (ins, t, d, n, v, part) => { used.add(ins); ev.push({ ins, t, d, n, v, part }); };
    mel.forEach((notes, b) => {
      const T = at + b * bar, cs = ch[b], span = bar / cs.length, chordAt = (t) => cs[Math.min(cs.length - 1, Math.floor(t / span))];
      for (const e of notes) if (e.n != null) {
        play(P.lead[0], T + e.t, e.d * 0.94, e.n, P.lead[1] * (e.t % 4 === 0 ? 1 : 0.9), 'lead');
        // The second voice: the nearest note of the chord at least a third below, only on long notes.
        if (P.harm && e.d >= 2) { const c = chordAt(e.t); for (let n = e.n - 3; n > e.n - 11; n--) if (c.pcs.includes(n % 12)) { play(P.harm[0], T + e.t, e.d * 0.94, n, P.harm[1], 'harm'); break; } }
      }
      cs.forEach((c, i) => {
        const t0 = T + i * span, v = voicing(c, prev); prev = v; const wide = [...v, ...v.map((n) => n + 12)];
        if (P.chords) for (const [t, d, k, s] of STYLE[P.chords[2]](v, t0, span)) {
          if (k === 'all') v.forEach((n) => play(P.chords[0], t, d, n, P.chords[1] * s * 0.72, 'chords'));
          else if (k === 'strum') { const up = (t - t0) % 2 === 1; (up ? [...v].reverse() : [low(c.r, 40), ...v]).forEach((n, j) => play(P.chords[0], t + j * 0.05, d, n, P.chords[1] * s * 0.7, 'chords')); }
          else k.forEach((x) => play(P.chords[0], t, d, wide[x], P.chords[1] * s, 'chords'));
        }
        if (P.pad) v.forEach((n) => play(P.pad[0], t0, span * 0.98, n, P.pad[1], 'pad'));
        if (P.bass) {
          const nx = i + 1 < cs.length ? cs[i + 1] : ch[b + 1] ? ch[b + 1][0] : nextCh, r = low(c.bass), f0 = low(c.fifth), f = f0 > r + 7 ? f0 - 12 : f0, to = low(nx.bass);
          const lead = Math.abs(to - r) <= 2 ? f : to > r ? to - (c.pcs.includes((to - 2) % 12) ? 2 : 1) : to + (c.pcs.includes((to + 2) % 12) ? 2 : 1);
          const N = { r, f: f < 28 ? f + 12 : f, o: r + 12, n: lead, t: low(c.pcs[1], r) };
          for (const [t, d, k, s = 1] of BASS[P.bass[2]]) if (t < span) play(P.bass[0], t0 + t, Math.min(d, span - t), N[k], P.bass[1] * s, 'bass');
        }
      });
      const last = b === mel.length - 1, has = P.drums.snare || P.drums.clap;
      for (const [name, pat] of Object.entries(P.drums)) { beats.add(name); [...pat].forEach((x, i) => { if (x !== '.' && i / 2 < bar && !(last && has && i >= 12 && name !== 'kick')) dr.push({ name, t: T + i / 2, v: x === 'x' ? 1 : 0.5 }); }); }
      if (last && has) { beats.add('tom'); beats.add('snare'); [[12, 'snare', 0.7], [13, 'snare', 0.5], [14, 'tom', 0.9], [15, 'tom', 0.7]].forEach(([i, name, v]) => dr.push({ name, t: T + i / 2, v })); }
      if (b === 0 && has) { beats.add('crash'); dr.push({ name: 'crash', t: T, v: 0.55 }); }
    });
    at += mel.length * bar;
  });
  return { ev, dr, len: at, tones: [...used], drums: [...beats], sec: (at * 30) / S.bpm };
}
const HIT = { kick: 0.62, snare: 0.36, brush: 0.2, rim: 0.24, clap: 0.32, hat: 0.13, open: 0.13, shaker: 0.14, tamb: 0.15, crash: 0.17, tri: 0.12, tom: 0.45, conga: 0.3 };

// Echoes of a small hall: loops of different lengths, each one softer and duller, then smeared.
function hall(x, y, spread) {
  const n = x.length, sum = new Float32Array(n);
  for (const d0 of [1123, 1279, 1427, 1559]) { const d = d0 + spread, b = new Float32Array(d); let lp = 0; for (let i = 0, j = 0; i < n; i++) { const v = b[j]; lp += (v - lp) * 0.55; b[j] = x[i] + lp * 0.83; sum[i] += v; if (++j === d) j = 0; } }
  for (const d0 of [401, 139]) { const d = d0 + (spread >> 2), b = new Float32Array(d); for (let i = 0, j = 0; i < n; i++) { const v = b[j], z = sum[i]; b[j] = z + v * 0.5; sum[i] = v - z * 0.5; if (++j === d) j = 0; } }
  for (let i = 0; i < n; i++) y[i] += sum[i] * 0.3;
}
// Records a tune → [left, right], exactly as long as the tune: what still rings at the end is laid over the start.
// only: a single part, for the check page.
export function record(id, only = '') {
  const S = SONGS[id], A = arrange(id), e = 30 / S.bpm, len = Math.round(A.sec * OUT), all = len + Math.ceil(TAIL * OUT);
  const L = new Float32Array(all), R = new Float32Array(all), W = new Float32Array(all);
  const swing = (t) => { const f = Math.floor(t + 1e-6), s = S.swing || 0; return (f % 2 ? t + s * (1 - (t - f)) : t + s * (t - f)) * e; };
  const put = (b, name, when, rate, vol, sec, env) => {
    const step = (rate * RATE) / OUT, i0 = Math.round(when * OUT), pan = PAN[name] || 0, l = vol * Math.min(1, 1 - pan), r = vol * Math.min(1, 1 + pan), w = vol * (WET[name] ?? 0.16);
    const at = env ? Math.max(1, Math.min(env.attack, sec * 0.4) * OUT) : 0, hold = env ? Math.max(at, sec * OUT) : 1e9, rel = env ? env.release * OUT : 1;
    const end = Math.min(all - i0, Math.floor((b.length - 2) / step), hold + rel);
    for (let i = 0, p = 0; i < end; i++, p += step) { const k = p | 0; let v = b[k] + (b[k + 1] - b[k]) * (p - k); if (i < at) v *= i / at; else if (i > hold) v *= 1 - (i - hold) / rel; const j = i0 + i; L[j] += v * l; R[j] += v * r; W[j] += v * w; }
  };
  let k = 0; const human = () => { k = (k * 73 + 41) % 997; return 0.93 + 0.14 * (k / 997); };
  for (const n of A.ev) {
    if (only && n.part !== only) continue;
    const [b, r, env] = sample(n.ins, n.n), t = swing(n.t), sec = swing(n.t + n.d) - t, v = n.v * human() * 0.5; put(b, n.ins, t, r, v, sec, env);
    if (S.echo && n.part === 'lead' && n.d < 5) { put(b, n.ins, t + e * 1.5, r, v * S.echo, sec, env); put(b, n.ins, t + e * 3, r, v * S.echo * 0.35, sec, env); }
  }
  if (!only || only === 'drums') for (const d of A.dr) put(drum(d.name), d.name, swing(d.t), 1, HIT[d.name] * d.v * human() * 0.62, 0, null);
  hall(W, L, 0); hall(W, R, 23);
  const out = [L, R].map((x) => { const y = x.slice(0, len); for (let i = 0; len + i < all && i < len; i++) y[i] += x[len + i]; return y; });
  if (only) return out;
  let sum = 0; for (const y of out) for (let i = 0; i < len; i++) sum += y[i] * y[i];
  // All tunes equally loud; the odd peak is rounded off instead of cut.
  const gain = 0.12 / Math.sqrt(sum / (2 * len)); for (const y of out) for (let i = 0; i < len; i++) { const v = y[i] * gain, a = Math.abs(v); y[i] = a < 0.6 ? v : Math.sign(v) * (0.6 + 0.35 * Math.tanh((a - 0.6) / 0.35)); }
  return out;
}
