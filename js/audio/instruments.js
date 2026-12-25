// The instruments: short low-rate recordings, like the sound chip of an old handheld, except that
// nothing was recorded. Each note is calculated here once and then played faster or slower.
export const RATE = 22050;
const TAU = Math.PI * 2, F = (n) => 440 * 2 ** ((n - 69) / 12);
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
const buf = (sec) => new Float32Array(Math.round(sec * RATE));

// Sum of partials: amp(h, t) per partial, with vibrato that comes in late.
function partials(n, sec, count, amp, { vib = 0, rate = 5.2, stretch = 0, detune = [0], noise = 0 } = {}) {
  const f = F(n), o = buf(sec), top = RATE * 0.45;
  for (const cents of detune) for (let k = 1; k <= count; k++) {
    const fk = f * k * Math.sqrt(1 + stretch * k * k) * 2 ** (cents / 1200); if (fk > top) break;
    let ph = rnd() * (detune.length > 1 ? 3 : 0.2), a = 0;
    for (let i = 0; i < o.length; i++) {
      if (i % 64 === 0) a = amp(k, i / RATE);
      const t = i / RATE, v = vib && t > 0.18 ? 1 + vib * Math.min(1, (t - 0.18) * 3) * Math.sin(TAU * rate * t) : 1;
      ph += (TAU * fk * v) / RATE; o[i] += a * Math.sin(ph);
    }
  }
  if (noise) { let y = 0; for (let i = 0; i < o.length; i++) { y += (rnd() - y) * 0.35; o[i] += y * noise * (i < 1500 ? 2.2 - i / 1250 : 1); } }
  return o;
}
// A plucked string: noise going round a loop that softens it.
function pluck(n, sec, bright, damp) {
  const o = buf(sec), p = RATE / F(n), N = Math.floor(p - 0.5), frac = p - 0.5 - N, c = (1 - frac) / (1 + frac), d = new Float32Array(N);
  let y = 0, mean = 0; for (let i = 0; i < N; i++) { y += (rnd() - y) * bright; d[i] = y; mean += y / N; } for (let i = 0; i < N; i++) d[i] -= mean;
  let last = 0, ax = 0, ay = 0;
  for (let i = 0, j = 0; i < o.length; i++) { const x = d[j]; o[i] = x; const s = (x + last) * 0.5 * damp; last = x; const q = c * s + ax - c * ay; ax = s; ay = q; d[j] = q; j = (j + 1) % N; }
  return o;
}
const strike = (n, sec, modes) => { const o = buf(sec), f = F(n); for (const [r, a, d] of modes) if (f * r < RATE * 0.45) for (let i = 0; i < o.length; i++) o[i] += a * Math.exp((-i / RATE) * d) * Math.sin((TAU * f * r * i) / RATE); return o; };
const fm = (n, sec, ratio, idx, decay, idxDecay) => { const o = buf(sec), w = (TAU * F(n)) / RATE; for (let i = 0; i < o.length; i++) { const t = i / RATE; o[i] = Math.exp(-t * decay) * Math.sin(w * i + idx * Math.exp(-t * idxDecay) * Math.sin(w * ratio * i)); } return o; };

// name: [roots, make(root), { attack, release, gain }]   attack/release in seconds
const LONG = 3.2;
export const TONES = {
  flute: [[60, 72, 84], (n) => partials(n, LONG, 5, (k) => [0, 1, 0.42, 0.16, 0.05, 0.02][k], { vib: 0.0055, noise: 0.05 }), { attack: 0.045, release: 0.1 }],
  ocarina: [[60, 72, 84], (n) => partials(n, LONG, 3, (k) => [0, 1, 0.09, 0.12][k], { vib: 0.006, rate: 5.6, noise: 0.03 }), { attack: 0.03, release: 0.09 }],
  clarinet: [[57, 69, 81], (n) => partials(n, LONG, 9, (k) => (k % 2 ? 1 / k ** 1.15 : 0.08 / k), { vib: 0.003, noise: 0.015 }), { attack: 0.04, release: 0.08 }],
  strings: [[48, 60, 72, 84], (n) => partials(n, LONG, 12, (k) => 1 / k ** 1.25, { detune: [-7, 6], vib: 0.0035 }), { attack: 0.14, release: 0.3 }],
  choir: [[60, 72, 84], (n) => partials(n, LONG, 8, (k) => { const f = F(n) * k; return (0.25 + Math.exp(-(((f - 750) / 300) ** 2)) + 0.5 * Math.exp(-(((f - 1150) / 300) ** 2))) / k ** 0.8; }, { detune: [-6, 7], vib: 0.005 }), { attack: 0.18, release: 0.35 }],
  brass: [[55, 67, 79], (n) => partials(n, LONG, 12, (k, t) => (1 / k ** 0.75) * Math.exp(-k * (0.1 + 0.55 * Math.exp(-t * 14) + 0.06 * Math.min(t, 1))), { vib: 0.004 }), { attack: 0.025, release: 0.09 }],
  accordion: [[60, 72, 84], (n) => partials(n, LONG, 10, (k) => (k % 2 ? 1 : 0.65) / k ** 0.95, { detune: [-9, 0, 9] }), { attack: 0.03, release: 0.07 }],
  lead: [[60, 72, 84], (n) => partials(n, 2.4, 9, (k) => (k % 2 ? 1 : 0.35) / k ** 1.05, { detune: [-4, 5], vib: 0.004 }), { attack: 0.006, release: 0.07 }],
  organ: [[48, 60, 72], (n) => partials(n, LONG, 8, (k) => [0, 1, 0.7, 0.4, 0.3, 0, 0.12, 0, 0.15][k], { vib: 0.002, rate: 6 }), { attack: 0.01, release: 0.06 }],
  piano: [[36, 48, 60, 72, 84], (n) => partials(n, LONG, 12, (k, t) => (1 / k ** 1.2) * Math.exp(-t * (0.9 + (n - 36) * 0.022) * (0.7 + 0.35 * k)), { stretch: 0.0003, detune: [-1.5, 1.5] }), { attack: 0.003, release: 0.16 }],
  epiano: [[48, 60, 72, 84], (n) => { const a = fm(n, LONG, 1, 1.1, 1.3, 2.2), b = fm(n, LONG, 14, 0.35, 5, 9); return a.map((x, i) => x + b[i] * 0.22); }, { attack: 0.003, release: 0.16 }],
  guitar: [[43, 55, 67, 79], (n) => pluck(n, 2.4, 0.45, 0.994), { attack: 0.002, release: 0.09 }],
  harp: [[48, 60, 72, 84], (n) => pluck(n, 2.8, 0.22, 0.997), { attack: 0.002, release: 0.4 }],
  harpsi: [[48, 60, 72, 84], (n) => pluck(n, 2.4, 0.95, 0.996), { attack: 0.001, release: 0.08 }],
  marimba: [[48, 60, 72, 84], (n) => strike(n, 1.2, [[1, 1, 5], [3.93, 0.28, 16], [9.2, 0.1, 34]]), { attack: 0.001, release: 0.2 }],
  steel: [[60, 72, 84], (n) => strike(n, 1.8, [[1, 1, 3.2], [2.005, 0.55, 4.5], [3.01, 0.22, 7], [4.1, 0.1, 11]]), { attack: 0.004, release: 0.2 }],
  vibes: [[60, 72, 84], (n) => strike(n, LONG, [[1, 1, 1.3], [4, 0.2, 5], [10, 0.05, 18]]).map((x, i) => x * (0.82 + 0.18 * Math.sin((TAU * 5 * i) / RATE))), { attack: 0.001, release: 0.35 }],
  bell: [[72, 84, 96], (n) => strike(n, 2.6, [[1, 1, 2], [2.76, 0.4, 3.6], [5.4, 0.2, 7], [8.9, 0.07, 12]]), { attack: 0.001, release: 0.6 }],
  bass: [[31, 43, 55], (n) => partials(n, 2, 10, (k, t) => (1 / k ** 1.1) * Math.exp(-t * (0.9 + k * 0.9)), {}), { attack: 0.004, release: 0.06 }],
  upright: [[31, 43, 55], (n) => pluck(n, 1.8, 0.16, 0.99), { attack: 0.003, release: 0.08 }],
  synbass: [[31, 43, 55], (n) => partials(n, 1.6, 14, (k, t) => (1 / k) * Math.exp(-k * (0.05 + t * 0.9)), {}), { attack: 0.003, release: 0.04 }],
};

const env = (sec, fn) => { const o = buf(sec); for (let i = 0; i < o.length; i++) o[i] = fn(i / RATE, i); return o; };
const hiss = (sec, d, hp, extra = null) => { let y = 0; return env(sec, (t) => { const x = rnd(); y += (x - y) * hp; return (x - y) * Math.exp(-t * d) + (extra ? extra(t) : 0); }); };
const tone = (f0, f1, k, d) => { let ph = 0; return (t) => { ph += (TAU * (f1 + (f0 - f1) * Math.exp(-t * k))) / RATE; return Math.sin(ph) * Math.exp(-t * d); }; };
export const DRUMS = {
  kick: () => { const a = tone(150, 48, 32, 9); return env(0.32, (t) => a(t) * 1.2 + rnd() * 0.25 * Math.exp(-t * 260)); },
  snare: () => { const a = tone(260, 185, 40, 22); return hiss(0.24, 17, 0.35, (t) => a(t) * 0.7); },
  brush: () => hiss(0.22, 15, 0.5).map((x, i) => x * Math.min(1, i / 500) * 0.8),
  rim: () => { const a = tone(1700, 820, 200, 70), b = tone(480, 440, 50, 60); return env(0.09, (t) => a(t) * 0.7 + b(t)); },
  clap: () => hiss(0.24, 18, 0.25).map((x, i) => { const t = i / RATE; return x * (t < 0.03 ? ((t * 100) % 1 < 0.45 ? 1 : 0.2) : 0.9); }),
  hat: () => hiss(0.07, 62, 0.75), open: () => hiss(0.32, 11, 0.75),
  shaker: () => hiss(0.1, 34, 0.6).map((x, i) => x * Math.min(1, i / 420)),
  tamb: () => { const a = tone(6100, 6100, 1, 24), b = tone(8200, 8200, 1, 28); return hiss(0.2, 24, 0.7, (t) => (a(t) + b(t)) * 0.3); },
  crash: () => hiss(1.5, 3, 0.6), tri: () => strike(100, 1, [[1, 1, 5], [2.4, 0.6, 7]]),
  tom: () => { const a = tone(190, 105, 18, 9); return env(0.36, (t) => a(t) + rnd() * 0.1 * Math.exp(-t * 90)); },
  conga: () => { const a = tone(330, 235, 60, 16); return env(0.24, (t) => a(t) + rnd() * 0.2 * Math.exp(-t * 200)); },
};

const made = {};
const level = (a) => { let m = 0; for (const x of a) m = Math.max(m, Math.abs(x)); const k = m ? 0.9 / m : 1; for (let i = 0; i < a.length; i++) a[i] = Math.round(a[i] * k * 2047) / 2047; return a; };   // 12 bits
export function sample(name, n) {
  const roots = TONES[name][0], r = roots.reduce((a, b) => (Math.abs(b - n) < Math.abs(a - n) ? b : a)), k = name + r;
  return [made[k] || (made[k] = level(TONES[name][1](r))), 2 ** ((n - r) / 12), TONES[name][2]];
}
export const drum = (name) => made['*' + name] || (made['*' + name] = level(DRUMS[name]()));
