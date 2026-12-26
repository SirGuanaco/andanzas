// Diario: every memory, newest first, grouped by month, with filters by type and by person.
import * as store from '../store.js';
import { h, icon, hearts, fmtDate, monthLabel } from '../ui.js';
import { nav } from '../nav.js';
import { TYPES } from '../pixel/icons.js';
import { lazyScene } from '../scene/lazy.js';
import { Strip } from '../scene/strip.js';

const filter = { type: null, person: null };
let shown = 40;

export const thumb = (p, cls = '') => lazyScene(store.sceneOf(p), cls);

export function memoryRow(p) {
  const s = store.get(), place = s.places[p.placeId], n = store.photosOf(p.id).length;
  return h('button.memory.panel', { type: 'button', onClick: () => nav.openPlan(p.id) },
    thumb(p),
    h('div.body',
      h('div.t', null, p.title),
      h('div.meta',
        h('span.s', null, `${fmtDate(p.date, { year: false })}${place?.name ? ' · ' + place.name : ''}`),
        n ? icon('camara', 'Con fotos') : null,
        store.ratingOf(p) ? hearts(store.ratingOf(p)) : null)));
}

export function diaryScreen() {
  const s = store.get();
  const all = store.memories();
  const used = new Set(all.map((p) => p.type));
  const people = store.gang().filter((g) => all.some((p) => p.people.includes(g.id)));
  if (filter.person && !s.people[filter.person]) filter.person = null;
  const list = all.filter((p) => (!filter.type || p.type === filter.type) && (!filter.person || p.people.includes(filter.person)));
  const rerender = () => { shown = 40; nav.refresh(); };

  const groups = [];
  for (const p of list.slice(0, shown)) {
    const key = p.date ? p.date.slice(0, 7) : '';
    let g = groups[groups.length - 1];
    if (!g || g.key !== key) groups.push((g = { key, items: [] }));
    g.items.push(p);
  }

  return h('div.pad',
    h('div.topbar', h('h1', null, 'Diario'), all.length ? h('button.btn.small', { type: 'button', onClick: () => nav.openRecap() }, icon('sellos'), store.today().slice(0, 4)) : null),
    all.length ? h('div.filters', { role: 'toolbar', 'aria-label': 'Filtros' },
      TYPES.filter(([k]) => used.has(k)).map(([k, n]) => h('button.toggle', { type: 'button', 'aria-pressed': String(filter.type === k), onClick: () => { filter.type = filter.type === k ? null : k; rerender(); } }, icon(k), n)),
      people.map((g) => h('button.toggle', { type: 'button', 'aria-pressed': String(filter.person === g.id), onClick: () => { filter.person = filter.person === g.id ? null : g.id; rerender(); } }, g.name))) : null,
    !all.length ? empty() : !list.length ? h('p.empty.muted', null, '—') : null,
    groups.map((g) => [
      h('p.label.month.muted', null, g.key ? monthLabel(g.key + '-01') : 'Sin fecha'),
      h('div.list', g.items.map(memoryRow)),
    ]),
    list.length > shown ? h('button.btn.block', { type: 'button', style: { marginTop: '16px' }, onClick: () => { shown += 60; nav.refresh(); } }, 'Más') : null,
  );
}

function empty() {
  return h('div',
    h('div.strip', new Strip(store.couplePeople().map((p) => p.look)).el),
    h('button.btn.primary.block', { type: 'button', style: { marginTop: '18px' }, onClick: () => nav.addPlan({}) }, '+ Primer plan'));
}
