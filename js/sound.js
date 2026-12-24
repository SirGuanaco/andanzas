// Sound chip: square and triangle waves only, everything synthesised here (no audio files, no samples).
let ac = null, master = null, musicOn = false, loop = null;
const pref = (k, d) => { const v = localStorage.getItem('andanzas.' + k); return v == null ? d : v === '1'; };
const st = { sfx: pref('sfx', true), music: pref('music', false) };
export const soundPrefs = () => ({ ...st });
export function setSound(k, v) { st[k] = v; localStorage.setItem('andanzas.' + k, v ? '1' : '0'); if (k === 'music') v ? startMusic() : stopMusic(); }

function ctx() {
  if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ac = new C(); master = ac.createGain(); master.gain.value = 0.16; master.connect(ac.destination); }
  if (ac.state === 'suspended') ac.resume();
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
  if (!st.sfx || !FX[name]) return;
  const a = ctx(); if (!a) return;
  for (const [n, d, len, slide] of FX[name]) note(n, a.currentTime + d + 0.005, len, { vol: 0.4, slide });
}

// An original little tune: 8 bars, melody over an arpeggio and a bass.
const CH = [[60, 64, 67], [57, 60, 64], [65, 69, 72], [67, 71, 74], [60, 64, 67], [64, 67, 71], [65, 69, 72], [67, 71, 74]];
const MEL = ['76 . 79 . 84 . 83 79', '81 . . 79 76 . 72 .', '77 . 81 . 84 . 81 77', '79 . . . 74 . 76 77', '76 . 79 . 84 . 86 84', '83 . 79 . 76 . 79 .', '81 . 77 81 84 . 81 .', '83 . 79 . 74 . . .'].map((b) => b.split(' '));
function bar(i, t) {
  const c = CH[i % 8], e = 0.23;
  for (let k = 0; k < 8; k++) { note(c[k % 3] - (k % 4 === 3 ? 0 : 0), t + k * e, e * 0.5, { vol: 0.07 }); const m = MEL[i % 8][k]; if (m !== '.') note(+m - 12, t + k * e, e * 0.9, { type: 'triangle', vol: 0.34 }); if (k % 4 === 0) note(c[0] - 24, t + k * e, e * 1.6, { type: 'triangle', vol: 0.4 }); }
  return e * 8;
}
function startMusic() {
  if (musicOn || !st.music) return;
  const a = ctx(); if (!a) return;
  musicOn = true; let i = 0, next = a.currentTime + 0.1;
  loop = setInterval(() => { if (document.hidden) { next = Math.max(next, a.currentTime + 0.1); return; } while (next < a.currentTime + 0.6) next += bar(i++, next); }, 150);
}
function stopMusic() { musicOn = false; clearInterval(loop); }
// Browsers only allow sound after the first touch.
window.addEventListener('pointerdown', () => { if (st.music) startMusic(); }, { once: true });
