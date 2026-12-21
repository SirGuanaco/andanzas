// Diario: every memory, newest first, grouped by month, with filters by type and by person.
import * as store from '../store.js';
import { h, icon, sprite, hearts, fmtDate, monthLabel } from '../ui.js';
import { nav } from '../nav.js';
import { TYPES } from '../pixel/icons.js';
import { sceneURL } from '../pixel/scenes.js';
import { spriteURL } from '../pixel/sprites.js';

const filter = { type: null, person: null };

export function memoryRow(p) {
  const s = store.get(), place = s.places[p.placeId];
  const others = p.people.map((id) => s.people[id]).filter(Boolean);
  return h('button.memory.panel', { type: 'button', onClick: () => nav.openPlan(p.id) },
    h('img.px.scene', { src: sceneURL({ type: p.type, moment: p.moment, ...store.sceneCast(p) }, 1), alt: '' }),
    h('div.body',
      h('div.t', null, p.title),
      h('div.s', null, `${fmtDate(p.date, { year: false })}${place ? ' · ' + place.name : ''}`),
      h('div.row', { style: { marginTop: 'auto', gap: '6px' } },
        others.length ? h('div.minicast', others.slice(0, 5).map((x) => h('img.px', { src: spriteURL(x.look, 3), alt: x.name, title: x.name }))) : h('span.s', null, 'Los dos'),
        p.rating ? h('span', { style: { marginLeft: 'auto' } }, hearts(p.rating)) : null)));
}

export function diaryScreen() {
  const s = store.get();
  const all = store.memories();
  const used = new Set(all.map((p) => p.type));
  const people = store.gang().filter((g) => all.some((p) => p.people.includes(g.id)));
  if (filter.person && !s.people[filter.person]) filter.person = null;
  const list = all.filter((p) => (!filter.type || p.type === filter.type) && (!filter.person || p.people.includes(filter.person)));
  const rerender = () => nav.refresh();

  const groups = [];
  for (const p of list) {
    const key = p.date ? p.date.slice(0, 7) : '';
    let g = groups[groups.length - 1];
    if (!g || g.key !== key) groups.push((g = { key, items: [] }));
    g.items.push(p);
  }

  return h('div.pad',
    h('div.topbar', h('h1', null, 'Diario'), h('span.chip', null, `${all.length} ${all.length === 1 ? 'recuerdo' : 'recuerdos'}`)),
    all.length ? h('div.filters', { role: 'toolbar', 'aria-label': 'Filtros' },
      TYPES.filter(([k]) => used.has(k)).map(([k, n]) => h('button.toggle', { type: 'button', 'aria-pressed': String(filter.type === k), onClick: () => { filter.type = filter.type === k ? null : k; rerender(); } }, icon(k, 20), n)),
      people.map((g) => h('button.toggle', { type: 'button', 'aria-pressed': String(filter.person === g.id), onClick: () => { filter.person = filter.person === g.id ? null : g.id; rerender(); } }, h('img.px', { src: spriteURL(g.look, 2), alt: '' }), g.name))) : null,
    !all.length ? empty() : !list.length ? h('p.empty.muted', null, 'Nada con estos filtros.') : null,
    groups.map((g) => [
      h('p.label.month.muted', null, g.key ? monthLabel(g.key + '-01') : 'Sin fecha'),
      h('div.list', g.items.map(memoryRow)),
    ]),
  );
}

function empty() {
  const couple = store.couplePeople();
  return h('div.empty',
    h('div.row', { style: { justifyContent: 'center', gap: '0' } }, couple.map((p) => sprite(p.look, 48))),
    h('h3', null, 'El diario está en blanco'),
    h('p', null, 'Cada plan que apuntéis aparecerá aquí, con su escena, quién vino y qué tal fue.'),
    h('button.btn.primary', { type: 'button', onClick: () => nav.addPlan({}) }, '+ Apuntar el primero'));
}
