// Pandilla: the couple and the people (and pets) of your life, their affinity, and the sprite editor.
import * as store from '../store.js';
import { h, icon, sprite, hearts, openSheet, toast, confirmDialog, fmtDate, fmtNum, monthLabel } from '../ui.js';
import { nav } from '../nav.js';
import { OPTIONS, randomLook, spriteURL } from '../pixel/sprites.js';
import { heartURL } from '../pixel/icons.js';
import { memoryRow } from './diary.js';

let relFilter = null;
const REL_NAMES = Object.fromEntries(store.RELS);

export function gangScreen() {
  const s = store.get();
  const couple = store.couplePeople();
  const days = store.daysTogether();
  const gang = store.gang();
  const list = gang.filter((p) => !relFilter || p.rel === relFilter)
    .map((p) => ({ p, st: store.personStats(p.id) }))
    .sort((a, b) => b.st.count - a.st.count || a.p.name.localeCompare(b.p.name, 'es'));
  const shared = store.memories().length;

  return h('div.pad',
    h('div.topbar', h('h1', null, 'Pandilla'), h('button.btn.small.yes', { type: 'button', onClick: () => editPerson({}) }, '+ Nuevo')),
    h('button.couplecard.panel', { type: 'button', style: { width: '100%', textAlign: 'left' }, onClick: () => openCouple() },
      h('div.duo', h('img.px.h', { src: heartURL(true, 3), alt: '' }), couple.map((p) => sprite(p.look, 64, p.name))),
      h('div.grow',
        h('p.label.muted', null, 'La pareja'),
        h('h3', null, couple.map((p) => p.name).join(' y ')),
        h('p', { style: { fontSize: '15px', marginTop: '4px' } }, days != null ? `${fmtNum(days)} días juntos` : 'Toca para poner desde cuándo'),
        h('p.muted', { style: { fontSize: '15px' } }, `${shared} ${shared === 1 ? 'plan' : 'planes'} juntos`))),
    gang.length ? h('div.filters', { style: { marginTop: '18px' }, role: 'toolbar', 'aria-label': 'Filtrar' },
      h('button.toggle', { type: 'button', 'aria-pressed': String(!relFilter), onClick: () => { relFilter = null; nav.refresh(); } }, 'Todos'),
      store.RELS.filter(([k]) => gang.some((p) => p.rel === k)).map(([k, n]) => h('button.toggle', { type: 'button', 'aria-pressed': String(relFilter === k), onClick: () => { relFilter = relFilter === k ? null : k; nav.refresh(); } }, n))) : null,
    gang.length
      ? h('div.list', { style: { marginTop: '10px' } }, list.map(({ p, st }) => h('button.item.panel', { type: 'button', onClick: () => openPerson(p.id) },
          sprite(p.look, 48),
          h('div.grow',
            h('div.t', null, p.name),
            h('div.s', null, REL_NAMES[p.rel] || 'Otros'),
            h('div.s', null, st.count ? `${st.count} ${st.count === 1 ? 'plan' : 'planes'} · desde ${monthLabel(st.first.date)}` : 'Aún sin planes')),
          hearts(st.hearts))))
      : h('div.empty',
          h('h3', { style: { marginTop: '24px' } }, 'Los personajes de vuestra vida'),
          h('p', null, 'Amigos, familia, mascotas… Cread a cada uno con su pelo, sus gafas y su ropa. Aparecerán en el mapa allí donde estuvisteis juntos.'),
          h('button.btn.primary', { type: 'button', onClick: () => editPerson({}) }, '+ Crear el primero')),
  );
}

// ---------------------------------------------------------------- person sheet
export function openPerson(id) {
  const sheet = openSheet({
    title: store.get().people[id]?.name || 'Personaje',
    render: (sheet) => {
      const s = store.get(), p = s.people[id];
      if (!p) { setTimeout(() => sheet.close(), 0); return null; }
      sheet.setTitle(p.name);
      const isCouple = p.rel === 'pareja';
      const plans = isCouple ? store.memories() : store.memories().filter((m) => m.people.includes(id));
      const st = store.personStats(id);
      return [
        h('div.preview', h('img.px', { src: spriteURL(p.look, 8), alt: p.name })),
        h('div.row', { style: { justifyContent: 'space-between' } },
          h('div', null, h('h2', null, p.name), h('p.muted', null, isCouple ? 'La pareja' : REL_NAMES[p.rel] || 'Otros')),
          !isCouple ? hearts(st.hearts, { big: true }) : null),
        h('p', { style: { margin: '10px 0 4px' } }, isCouple
          ? `${plans.length} ${plans.length === 1 ? 'recuerdo' : 'recuerdos'} en el diario.`
          : st.count ? `${st.count} ${st.count === 1 ? 'plan' : 'planes'} con vosotros. El primero, el ${fmtDate(st.first.date)}.` : 'Aún no ha venido a ningún plan.'),
        !isCouple && st.hearts < 5 ? h('p.muted', { style: { fontSize: '15px' } }, `Cuantos más planes juntos, más corazones.`) : null,
        h('div.row', { style: { margin: '14px 0 20px' } },
          h('button.btn.small', { type: 'button', onClick: () => editPerson({ id }) }, 'Cambiar aspecto'),
          !isCouple ? h('button.btn.small.yes', { type: 'button', onClick: () => nav.addPlan({ people: [id] }) }, '+ Plan juntos') : null),
        plans.length ? h('p.label.muted', { style: { marginBottom: '8px' } }, 'Recuerdos') : null,
        h('div.list', plans.slice(0, 30).map(memoryRow)),
      ];
    },
  });
  sheet.onClose = store.subscribe(() => sheet.refresh());
  return sheet;
}

// ---------------------------------------------------------------- couple sheet
function openCouple() {
  const s = store.get();
  const couple = store.couplePeople();
  const d = { names: couple.map((p) => p.name), since: s.couple.since || '' };
  const sheet = openSheet({
    title: 'La pareja',
    render: () => [
      h('div.row', { style: { gap: '12px', alignItems: 'stretch' } }, couple.map((p, i) => h('div.panel.grow', { style: { padding: '10px', textAlign: 'center' } },
        h('img.px', { src: spriteURL(store.get().people[p.id].look, 4), width: 64, height: 64, alt: '' }),
        h('input.input', { value: d.names[i], 'aria-label': `Nombre ${i + 1}`, maxlength: 24, style: { textAlign: 'center', marginTop: '6px' }, onInput: (e) => { d.names[i] = e.target.value; } }),
        h('button.btn.small.block', { type: 'button', style: { marginTop: '8px' }, onClick: () => editPerson({ id: p.id }) }, 'Aspecto')))),
      h('label.field', { style: { marginTop: '18px' } }, h('span.label', null, 'Juntos desde'),
        h('input.input', { type: 'date', value: d.since, max: store.today(), onChange: (e) => { d.since = e.target.value; } })),
      h('p.muted', { style: { fontSize: '15px', marginTop: '8px' } }, 'Sirve para el contador de días del mapa.'),
    ],
    foot: () => h('button.btn.yes', { type: 'button', onClick: () => {
      store.update((st) => {
        couple.forEach((p, i) => { if (d.names[i].trim()) st.people[p.id].name = d.names[i].trim(); });
        st.couple.since = d.since;
      });
      sheet.close(); toast('Guardado');
    } }, 'Guardar'),
  });
  sheet.onClose = store.subscribe(() => sheet.refresh());
}

// ---------------------------------------------------------------- editor
export function editPerson({ id = null, onSaved = null } = {}) {
  const s = store.get();
  const prev = id ? s.people[id] : null;
  const isCouple = prev?.rel === 'pareja';
  const d = prev ? { name: prev.name, rel: prev.rel, look: { ...prev.look } } : { name: '', rel: 'amigos', look: randomLook('persona') };

  const setLook = (k, v) => { d.look = { ...d.look, [k]: v }; sheet.refresh(); };
  const swatches = (key, colors) => h('div.swatches', colors.map((c) => h('button.swatch', { type: 'button', style: { background: c }, 'aria-label': c, 'aria-pressed': String(d.look[key] === c), onClick: () => setLook(key, c) })));
  const seg = (key, opts) => h('div.seg', opts.map(([k, n]) => h('button.toggle', { type: 'button', 'aria-pressed': String((d.look[key] || '') === k), onClick: () => setLook(key, k) }, n)));
  const opt = (label, el) => h('div.opt', h('span.label', null, label), el);

  const sheet = openSheet({
    title: prev ? `Editar a ${prev.name}` : 'Nuevo personaje',
    render: () => {
      const L = d.look, person = L.kind === 'persona';
      return [
        h('div.preview', h('img.px', { src: spriteURL(L, 8), alt: 'Vista previa' })),
        h('div.row',
          h('label.field.grow', null, h('span.label', null, 'Nombre'),
            h('input.input', { value: d.name, placeholder: person ? 'Ej.: Lucía' : 'Ej.: Pipa', maxlength: 24, onInput: (e) => { d.name = e.target.value; sheet.refreshFoot(); } })),
          h('button.btn', { type: 'button', 'aria-label': 'Aspecto al azar', title: 'Al azar', style: { alignSelf: 'flex-end' }, onClick: () => { d.look = randomLook(d.look.kind); sheet.refresh(); } }, 'Azar')),
        !isCouple ? opt('Es…', h('div.seg', store.RELS.map(([k, n]) => h('button.toggle', { type: 'button', 'aria-pressed': String(d.rel === k), onClick: () => {
          d.rel = k;
          if (k === 'mascotas' && person) d.look = randomLook('perro');
          if (k !== 'mascotas' && !person) d.look = randomLook('persona');
          sheet.refresh();
        } }, n)))) : null,
        !person ? [
          opt('Animal', seg('kind', [['perro', 'Perro'], ['gato', 'Gato']])),
          opt('Pelaje', swatches('fur', OPTIONS.fur)),
        ] : [
          opt('Pelo', seg('head', OPTIONS.heads)),
          opt('Color de pelo', swatches('hair', OPTIONS.hair)),
          opt('Piel', swatches('skin', OPTIONS.skin)),
          opt('Gafas', seg('glasses', OPTIONS.glasses)),
          L.glasses ? opt('Montura', swatches('glassesColor', OPTIONS.glassesColor)) : null,
          opt('Barba', h('div.seg', [[false, 'No'], [true, 'Sí']].map(([v, n]) => h('button.toggle', { type: 'button', 'aria-pressed': String(!!L.beard === v), onClick: () => setLook('beard', v) }, n)))),
          opt('Ropa', seg('outfit', OPTIONS.outfit)),
          opt('Color de la camiseta', swatches('shirt', OPTIONS.shirt)),
          opt('Estampado', seg('pattern', OPTIONS.pattern)),
          L.pattern && L.pattern !== 'liso' ? opt('Color del estampado', swatches('shirt2', OPTIONS.shirt)) : null,
          L.outfit !== 'vestido' ? opt('Pantalón', swatches('pants', OPTIONS.pants)) : null,
          L.head === 'gorra' ? opt('Gorra', swatches('capColor', OPTIONS.shirt)) : null,
        ],
        prev && !isCouple ? h('button.btn.small.danger', { type: 'button', style: { marginTop: '28px' }, onClick: async () => {
          if (await confirmDialog({ title: `¿Borrar a ${prev.name}?`, text: 'Desaparecerá de la pandilla y de los planes donde salía. Los planes no se borran.', yes: 'Borrar', danger: true })) {
            store.deletePerson(id); history.go(-2); toast('Personaje borrado');
          }
        } }, 'Borrar personaje') : null,
      ];
    },
    foot: () => h('button.btn.yes', { type: 'button', disabled: !d.name.trim(), onClick: () => {
      const newId = store.savePerson({ ...(id ? { id } : {}), name: d.name.trim(), rel: isCouple ? 'pareja' : d.rel, look: d.look });
      sheet.close();
      toast(id ? 'Guardado' : `¡${d.name.trim()} se une a la pandilla!`);
      onSaved && onSaved(newId);
    } }, 'Guardar'),
  });
  return sheet;
}
