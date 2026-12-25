// Sound: short effects made with a square wave, and the music of js/audio (recorded on the phone the
// first time each tune is needed). What plays is whatever the screen in front says in data-tema.
const pref = (k, d) => { const v = localStorage.getItem('andanzas.' + k); return v == null ? d : v === '1'; };
const st = { sfx: pref('sfx', true), music: pref('musica', true), mute: pref('silencio', false) };
const KEY = { sfx: 'sfx', music: 'musica', mute: 'silencio' }, watch = new Set();
export const soundPrefs = () => ({ ...st });
export const onSound = (fn) => { watch.add(fn); return () => watch.delete(fn); };
export function setSound(k, v) {
  st[k] = v; localStorage.setItem('andanzas.' + KEY[k], v ? '1' : '0');
  if (k !== 'mute' && v && st.mute) { st.mute = false; localStorage.setItem('andanzas.silencio', '0'); }   // asking for sound ends the silence
  if (ac) master.gain.setTargetAtTime(st.mute ? 0 : 0.16, ac.currentTime, 0.02);
  tick(); watch.forEach((fn) => fn());
}

let ac = null, master = null, band = null;
function ctx() {
  if (!ac) {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
    try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch { /* only on iPhone: respects the silent switch and other apps' music */ }
    ac = new C(); master = ac.createGain(); master.gain.value = st.mute ? 0 : 0.16; master.connect(ac.destination);
    band = ac.createGain(); band.gain.value = 0.62; band.connect(ac.destination);
  }
  if (ac.state !== 'running' && !document.hidden) ac.resume().catch(() => {});
  return ac;
}
const F = (n) => 440 * 2 ** ((n - 69) / 12);
function note(n, t, len, { type = 'square', vol = 0.5, slide = 0 } = {}) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(F(n), t); if (slide) o.frequency.linearRampToValueAtTime(F(n + slide), t + len);
  g.gain.setValueAtTime(vol, t); g.gain.setValueAtTime(vol, t + len * 0.6); g.gain.linearRampToValueAtTime(0.0001, t + len);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + len + 0.02);
}
const FX = {
  tick: [[72, 0, 0.03]], tap: [[76, 0, 0.04], [81, 0.04, 0.05]], back: [[74, 0, 0.04], [69, 0.04, 0.05]], hop: [[72, 0, 0.09, 7]], pet: [[84, 0, 0.06, -5], [79, 0.08, 0.08, 4]], step: [[55, 0, 0.02]],
  place: [[60, 0, 0.05, -4]], pop: [[67, 0, 0.04, 5]], save: [[72, 0, 0.08], [76, 0.08, 0.08], [79, 0.16, 0.08], [84, 0.24, 0.2]], heart: [[79, 0, 0.07], [83, 0.07, 0.07], [86, 0.14, 0.16]],
  stamp: [[48, 0, 0.09, -7], [67, 0.18, 0.09], [72, 0.27, 0.09], [76, 0.36, 0.09], [79, 0.45, 0.09], [84, 0.54, 0.3]], spin: [[64, 0, 0.03]], win: [[67, 0, 0.1], [71, 0.1, 0.1], [74, 0.2, 0.1], [79, 0.3, 0.25]], shutter: [[90, 0, 0.02], [70, 0.05, 0.03]],
};
export function sfx(name) {
  if (!st.sfx || st.mute || !FX[name]) return;
  const a = ctx(); if (!a) return;
  for (const [n, d, len, slide] of FX[name]) note(n, a.currentTime + d + 0.005, len, { vol: 0.4, slide });
}

// ---------------------------------------------------------------- music
const FADE = 0.7, KEEP = 3;
const tunes = new Map();       // id → recorded loop, the last few used
const left = {};               // where each tune was, to carry on from there
let now = null, want = '', since = 0, busy = '', touched = false;
const on = () => st.music && !st.mute && !document.hidden;
function wanted() {
  const all = document.querySelectorAll('[data-tema]');
  for (let i = all.length - 1; i >= 0; i--) if (!all[i].closest('[hidden]')) return all[i].dataset.tema;
  return '';
}
function stop(fade = FADE) {
  if (!now) return; const { src, g, id, t0, len } = now, t = ac.currentTime; now = null;
  left[id] = (t - t0) % len; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, fade / 4); src.stop(t + fade * 1.5);
}
function play(id) {
  const a = ctx(), b = tunes.get(id); if (!a || !b) return; tunes.delete(id); tunes.set(id, b);
  stop(); const src = a.createBufferSource(), g = a.createGain(), from = left[id] || 0, t = a.currentTime + 0.03;
  src.buffer = b; src.loop = true; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + (from ? FADE : 0.05)); src.connect(g); g.connect(band); src.start(t, from);
  now = { id, src, g, t0: t - from, len: b.duration };
}
// In a worker; on phones that cannot, in between frames.
let worker = null;
function recordTune(id) {
  if (worker === null) try { worker = new Worker(new URL('./audio/worker.js', import.meta.url), { type: 'module' }); } catch { worker = false; }
  const here = async () => { worker = false; return (await import('./audio/band.js')).record(id); };
  if (!worker) return here();
  return new Promise((ok, no) => { worker.onmessage = (e) => (e.data.error ? no(new Error(e.data.error)) : ok(e.data.out)); worker.onerror = (e) => { e.preventDefault(); here().then(ok, no); }; worker.postMessage(id); });
}
async function load(id) {
  if (busy) return; busy = id;
  try {
    const out = await recordTune(id), b = ac.createBuffer(2, out[0].length, 32000); out.forEach((x, c) => b.getChannelData(c).set(x)); tunes.set(id, b);
    for (const k of [...tunes.keys()]) if (tunes.size > KEEP && k !== now?.id && k !== id) tunes.delete(k);
  } catch (e) { console.warn(e); failed.add(id); } finally { busy = ''; tick(); }
}
const failed = new Set();
// A tune changes only when the new screen has stayed for a moment, so that passing through does not chop it.
function tick() {
  if (!touched) return;
  if (!on()) { stop(0.2); return; }
  const id = wanted(), t = performance.now(); if (id !== want) { want = id; since = t; }
  if (!id || now?.id === id || failed.has(id)) return;
  if (now && t - since < 500) return;
  if (tunes.has(id)) play(id); else load(id);
}
export const playing = () => now && { id: now.id, at: (ac.currentTime - now.t0) % now.len, len: now.len };
setInterval(tick, 250);
document.addEventListener('visibilitychange', () => { tick(); if (!ac) return; if (document.hidden) setTimeout(() => document.hidden && ac.suspend(), 400); else ctx(); });
// Browsers only allow sound after a touch, and an iPhone may take it away after a call.
for (const e of ['pointerup', 'keydown']) window.addEventListener(e, () => { if (st.mute || !(st.music || st.sfx)) return; touched = true; ctx(); tick(); }, true);
