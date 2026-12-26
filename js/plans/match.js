// From what someone types to one of our plans, with no AI: words are cut to their root, accents and small
// typing mistakes do not count, and rare words weigh more than common ones.
import { KINDS } from './catalog.js';

const STOP = new Set('de la el los las un una unos unas en con sin a al del y e o u por para que se nos me te le lo mi tu su mis tus sus es fue era hay muy mas fui fuimos fuisteis ido hacer hicimos hice hacemos ir vamos vimos ver dia plan juntos juntas nuestro nuestra este esta esto primer primera nuevo nueva rato todo toda solo casa'.split(' '));
// Words that go with many plans: they count, but whatever comes next counts more.
const WEAK = new Set(['clase', 'clases', 'taller', 'curso', 'sesion', 'noche', 'tarde', 'manana', 'tienda', 'fiesta', 'visita', 'ruta', 'amigos', 'amigas', 'comida', 'comprar', 'jugar', 'hacer']);
export const plain = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

// The root of a Spanish word, roughly: enough for "conciertos", "corrimos" or "pintando".
const WHOLE = new Set(['escape', 'super', 'mujer', 'lugar', 'poker', 'laser', 'roller', 'sando']);
export function root(w) {
  if (WHOLE.has(w)) return w;
  if (w.length < 5) return w.length === 4 && w.endsWith('s') ? w.slice(0, 3) : w;
  let r = w.replace(/(citos|citas|cito|cita|itos|itas|ito|ita|azo)$/, '');
  if (r.length < 3) r = w;
  if (r === w) r = w.replace(/(aremos|eremos|iremos|abamos|iendo|ando|amos|emos|imos|aron|ieron|aste|iste|amos|ados|idos|adas|idas|ado|ido|ada|ida|ar|er|ir)$/, '');
  if (r.length < 3) r = w;
  r = r.replace(/(es|as|os|is|a|e|o|s)$/, '');
  return r.length < 3 ? w : r;
}
const near = (a, b) => {   // one letter wrong, missing, extra or swapped
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  return a.length > b.length ? a.slice(i + 1) === b.slice(i) : b.slice(i + 1) === a.slice(i);
};

let INDEX = null, IDF = null;
function build() {
  const df = new Map(), all = Object.values(KINDS);
  INDEX = all.map((k) => {
    const phrases = [k.name, ...k.words].map((t, i) => { const words = plain(t).split(' ').filter(Boolean), kept = words.filter((w) => !STOP.has(w)); return { name: i === 0, roots: [...new Set((kept.length ? kept : words).map(root))], text: plain(t) }; });
    // Plans at home answer to the word "casa".
    for (const r of new Set(phrases.flatMap((p) => p.roots))) df.set(r, (df.get(r) || 0) + 1);
    return { k, phrases };
  });
  IDF = (r) => Math.log(1 + all.length / (df.get(r) || 0.7));
}

// How well a typed word matches a root of ours. The last word may still be half typed.
function hit(q, r, last) {
  if (q.root === r) return 1;
  if (last && q.word.length > 1 && r.startsWith(q.root)) return 0.55 + 0.4 * (q.root.length / r.length);
  if (q.root.length > 3 && r.length > 3 && (r.startsWith(q.root) || q.root.startsWith(r)) && Math.abs(q.root.length - r.length) < 4) return 0.62;
  if (q.root.length > 4 && r.length > 3 && near(q.root, r)) return 0.6;
  return 0;
}

// Best plans for a text. `past`: { root → { kindId: times } } from what this couple wrote before.
export function match(text, { max = 6, past = null } = {}) {
  if (!INDEX) build();
  const full = plain(text), words = full.split(' ').filter(Boolean), home = /\b(casa|sofa|piso)\b/.test(full);
  let toks = words.map((w, i) => ({ word: w, root: root(w), i })).filter((t) => !STOP.has(t.word));
  if (!toks.length) toks = words.filter((w) => w.length > 1).map((w, i) => ({ word: w, root: root(w), i }));
  if (!toks.length) return [];
  const strong = toks.some((t) => !WEAK.has(t.word)); for (const t of toks) t.w = strong && WEAK.has(t.word) ? 0.4 : 1;
  const lastI = words.length - 1, typing = !/\s$/.test(text), out = [];
  for (const { k, phrases } of INDEX) {
    let best = 0, sum = 0; const used = new Set();
    for (const p of phrases) {
      let got = 0, tot = 0;
      for (const r of p.roots) {
        const w = IDF(r); tot += w;
        let b = 0, bt = null; for (const t of toks) { const q = hit(t, r, typing && t.i === lastI) * t.w * (1 - Math.min(0.3, t.i * 0.05)); if (q > b) { b = q; bt = t; } }
        got += w * b; if (bt && !used.has(bt.word + r)) { used.add(bt.word + r); sum += w * b; }
      }
      if (!got) continue;
      const cover = got / tot, s = got * (0.35 + 0.65 * cover) * (p.name ? 1.25 : 1) + (p.text.includes(' ') && full.includes(p.text) ? 4 : 0) + (full === p.text ? 3 : 0);
      if (s > best) best = s;
    }
    let s = best ? best + Math.min(best, sum) * 0.12 : 0;
    if (s) s *= home ? (k.home ? 1.5 : 0.85) : !k.home ? 1 : /casa/.test(k.name) ? 0.72 : 0.86;
    if (past) for (const t of toks) { const n = past[t.root]?.[k.id]; if (n) s += IDF(t.root) * Math.min(1.4, 0.7 + n * 0.2); }
    if (s > 0.9) out.push([s, k]);
  }
  out.sort((a, b) => b[0] - a[0]);
  const top = out[0]?.[0] || 0;
  return out.filter(([s]) => s > top * 0.3).slice(0, max).map(([, k]) => k);
}

// What this world has called things before: "Casa Lola" was tapas, so next time it is tapas again.
export function learn(plans, nameOf) {
  const past = {};
  for (const p of plans) { if (!p.kind) continue; for (const w of new Set(plain(`${p.title} ${nameOf(p) || ''}`).split(' '))) { if (w.length < 3 || STOP.has(w)) continue; const r = root(w), o = (past[r] = past[r] || {}); o[p.kind] = (o[p.kind] || 0) + 1; } }
  return past;
}
