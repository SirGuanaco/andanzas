// Misiones: plans for the future. Marking one done turns it into a memory on the map.
import * as store from '../store.js';
import { h, icon, toast, fmtDate } from '../ui.js';
import { nav } from '../nav.js';
import { spriteURL } from '../pixel/sprites.js';
import { thumb } from './diary.js';
import { sfx } from '../sound.js';

const inDays = (d) => { const n = Math.round((Date.parse(d) - Date.parse(store.today())) / 86400000); return n < 0 ? '¿Lo hicisteis?' : n === 0 ? '¡Hoy!' : n === 1 ? 'Mañana' : n <= 60 ? `En ${n} días` : ''; };

export function missionsScreen() {
  const s = store.get(), list = store.missions();
  return h('div.pad',
    h('div.topbar', h('h1', null, 'Misiones'), h('button.btn.small.icon', { type: 'button', 'aria-label': '¿Qué hacemos?', title: '¿Qué hacemos?', onClick: () => nav.openRoulette() }, icon('dado', 20)), h('button.btn.small.yes', { type: 'button', onClick: () => nav.addPlan({ mission: true }) }, '+ Nueva')),
    list.length ? h('div.list', list.map((m) => {
      const place = s.places[m.placeId], others = m.people.map((id) => s.people[id]).filter(Boolean), soon = m.date ? inDays(m.date) : '';
      return h('div.quest.panel',
        h('button.memory', { type: 'button', onClick: () => nav.openPlan(m.id) }, thumb(m),
          h('div.body',
            h('div.t', null, m.title),
            h('div.s', null, [place?.name, m.date ? fmtDate(m.date, { year: false }) : ''].filter(Boolean).join(' · ')),
            h('div.row', { style: { marginTop: 'auto', gap: '6px' } }, soon ? h('span.chip.soon', null, soon) : null, others.length ? h('div.minicast', { style: { marginLeft: 'auto' } }, others.slice(0, 4).map((x) => h('img.px', { src: spriteURL(x.look, 1), alt: x.name }))) : null))),
        h('button.done', { type: 'button', onClick: () => { store.completeMission(m.id); sfx('save'); toast('¡Misión cumplida!'); nav.map.celebrate(m.placeId).then((ok) => ok || nav.openPlan(m.id)); } }, '¡Hecho!'));
    })) : h('div.empty',
      icon('mision', 96),
      h('div.stack',
        h('button.btn.primary.block', { type: 'button', onClick: () => nav.addPlan({ mission: true }) }, '+ Primera misión'),
        h('button.btn.block', { type: 'button', onClick: () => nav.openRoulette() }, icon('dado', 24), '¿Qué hacemos?'))),
  );
}
