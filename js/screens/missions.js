// Misiones: plans for the future. Marking one done turns it into a memory on the map.
import * as store from '../store.js';
import { h, icon, toast, fmtDate } from '../ui.js';
import { nav } from '../nav.js';
import { spriteURL } from '../pixel/sprites.js';

const IDEAS = ['Ese restaurante que siempre decís', 'Ver amanecer desde un mirador', 'Una escapada de fin de semana', 'Un concierto', 'Cocinar algo nuevo en casa'];

export function missionsScreen() {
  const s = store.get();
  const list = store.missions();
  const done = store.memories().length;
  return h('div.pad',
    h('div.topbar', h('h1', null, 'Misiones'), h('button.btn.small.yes', { type: 'button', onClick: () => nav.addPlan({ mission: true }) }, '+ Nueva')),
    list.length ? h('div.list', list.map((m) => {
      const place = s.places[m.placeId];
      const others = m.people.map((id) => s.people[id]).filter(Boolean);
      const soon = m.date && (Date.parse(m.date) - Date.parse(store.today())) / 86400000 <= 7;
      return h('div.item.panel', { style: { alignItems: 'stretch' } },
        h('button', { type: 'button', style: { all: 'unset', cursor: 'pointer', display: 'flex', gap: '12px', flex: 1, minWidth: 0, alignItems: 'center' }, onClick: () => nav.openPlan(m.id) },
          icon(m.type, 36),
          h('div.grow',
            h('div.t', null, m.title),
            h('div.s', null, [place?.name, fmtDate(m.date, { year: false })].filter(Boolean).join(' · ')),
            others.length ? h('div.minicast', { style: { marginTop: '4px' } }, others.slice(0, 8).map((x) => h('img.px', { src: spriteURL(x.look, 3), alt: x.name }))) : null,
            soon ? h('span.chip', { style: { background: 'var(--pink)', marginTop: '4px' } }, 'Esta semana') : null)),
        h('button.btn.small.yes', { type: 'button', style: { alignSelf: 'center' }, onClick: () => {
          store.completeMission(m.id);
          toast('¡Misión cumplida!');
          nav.map.celebrate(m.placeId);
        } }, '¡Hecho!'));
    })) : h('div.empty',
      icon('mision', 48),
      h('h3', { style: { marginTop: '12px' } }, 'Planes por hacer'),
      h('p', null, 'Apuntad aquí lo que os apetece hacer. Saldrá en el mapa con un «!» y, cuando lo hagáis, pasará a ser un recuerdo.'),
      h('div.seg', { style: { justifyContent: 'center', margin: '0 0 18px' } }, IDEAS.map((t) => h('span.chip', null, t))),
      h('button.btn.primary', { type: 'button', onClick: () => nav.addPlan({ mission: true }) }, '+ Primera misión')),
    list.length && done ? h('p.muted.center', { style: { marginTop: '22px', fontSize: '15px' } }, `Lleváis ${done} ${done === 1 ? 'plan hecho' : 'planes hechos'}.`) : null,
  );
}
