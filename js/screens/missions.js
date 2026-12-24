// Misiones: plans for the future. Marking one done turns it into a memory on the map.
import * as store from '../store.js';
import { h, icon, toast, fmtDate } from '../ui.js';
import { nav } from '../nav.js';
import { Strip } from '../scene/strip.js';
import { thumb } from './diary.js';
import { sfx } from '../sound.js';

const inDays = (d) => { const n = Math.round((Date.parse(d) - Date.parse(store.today())) / 86400000); return n < 0 ? '¿Lo hicisteis?' : n === 0 ? '¡Hoy!' : n === 1 ? 'Mañana' : n <= 60 ? `En ${n} días` : ''; };

export function missionsScreen() {
  const s = store.get(), list = store.missions();
  return h('div.pad',
    h('div.topbar', h('h1', null, 'Misiones'), h('button.btn.small.icon', { type: 'button', 'aria-label': store.us('¿Qué hacemos?', '¿Qué hago?'), title: store.us('¿Qué hacemos?', '¿Qué hago?'), onClick: () => nav.openRoulette() }, icon('dado')), h('button.btn.small.icon.yes', { type: 'button', 'aria-label': 'Nueva misión', title: 'Nueva misión', onClick: () => nav.addPlan({ mission: true }) }, '+')),
    list.length ? h('div.list', list.map((m) => {
      const place = s.places[m.placeId], soon = m.date ? inDays(m.date) : '';
      return h('div.quest.panel',
        h('button.memory', { type: 'button', onClick: () => nav.openPlan(m.id) }, thumb(m), soon ? h('span.chip.soon', null, soon) : null,
          h('div.body',
            h('div.t', null, m.title),
            h('div.meta', h('span.s', null, [place?.name, m.date ? fmtDate(m.date, { year: false }) : ''].filter(Boolean).join(' · '))))),
        h('button.done', { type: 'button', onClick: () => { store.completeMission(m.id); sfx('save'); toast('¡Misión cumplida!'); nav.map.celebrate(m.placeId).then((ok) => ok || nav.openPlan(m.id)); } }, '¡Hecho!'));
    })) : h('div',
      h('div.strip', new Strip(store.couplePeople().map((p) => p.look), { place: 'calle' }).el),
      h('div.stack', { style: { marginTop: '18px' } },
        h('button.btn.primary.block', { type: 'button', onClick: () => nav.addPlan({ mission: true }) }, '+ Primera misión'),
        h('button.btn.block', { type: 'button', onClick: () => nav.openRoulette() }, icon('dado'), store.us('¿Qué hacemos?', '¿Qué hago?')))),
  );
}
