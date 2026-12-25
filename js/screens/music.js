// The soundtrack: every tune of the game, to listen to on its own.
import { h, icon, openSheet } from '../ui.js';
import { SONGS } from '../audio/songs.js';
import { playing, onSound, soundPrefs, setSound } from '../sound.js';

const ICON = { portada: 'pandilla', mapa: 'mapa', noche: 'noche', casa: 'casa', mesa: 'cena', cafe: 'cafe', copas: 'copas', fiesta: 'fiesta', campo: 'naturaleza', mar: 'viaje', cultura: 'cultura', viaje: 'mundo', nieve: 'nieve', deporte: 'deporte', recuerdos: 'diario' };
export function openMusic() {
  let id = playing()?.id || 'mapa';
  const row = (k) => { const on = id === k && soundPrefs().music && !soundPrefs().mute; return h('button.tune', { type: 'button', 'aria-pressed': String(on), onClick: () => { id = k; sheet.el.dataset.tema = k; if (!on) setSound('music', true); else setSound('music', false); sheet.refresh(); } }, icon(ICON[k]), h('b', null, SONGS[k].name), on ? h('span.eq', { 'aria-hidden': 'true' }, h('i'), h('i'), h('i')) : null); };
  const sheet = openSheet({ title: 'Banda sonora', className: 'music', tema: id, render: () => h('div.tunes', Object.keys(SONGS).map(row)) });
  sheet.onClose = onSound(() => sheet.refresh());
  return sheet;
}
