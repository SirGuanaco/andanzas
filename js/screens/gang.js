// Pandilla: the couple and the people (and pets) of your life, their affinity, and the sprite editor.
import * as store from '../store.js';
import { h, icon, sprite, hearts, openSheet, toast, confirmDialog, fmtDate, fmtNum, monthLabel } from '../ui.js';
import { nav } from '../nav.js';
import { OPTIONS, randomLook, spriteURL, normLook, isPet } from '../pixel/sprites.js';
import { sfx } from '../sound.js';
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
        h('h3', null, couple.map((p) => p.name).join(' y ')),
        h('p', { style: { fontSize: '15px', marginTop: '4px' } }, days != null ? `${fmtNum(days)} días` : ''),
        h('p.muted', { style: { fontSize: '15px' } }, `${shared} ${shared === 1 ? 'plan' : 'planes'}`))),
    gang.length ? h('div.filters', { style: { marginTop: '18px' }, role: 'toolbar', 'aria-label': 'Filtrar' },
      h('button.toggle', { type: 'button', 'aria-pressed': String(!relFilter), onClick: () => { relFilter = null; nav.refresh(); } }, 'Todos'),
      store.RELS.filter(([k]) => gang.some((p) => p.rel === k)).map(([k, n]) => h('button.toggle', { type: 'button', 'aria-pressed': String(relFilter === k), onClick: () => { relFilter = relFilter === k ? null : k; nav.refresh(); } }, n))) : null,
    gang.length
      ? h('div.list', { style: { marginTop: '10px' } }, list.map(({ p, st }) => h('button.item.panel', { type: 'button', onClick: () => openPerson(p.id) },
          sprite(p.look, 48),
          h('div.grow',
            h('div.t', null, p.name),
            h('div.s', null, REL_NAMES[p.rel] || 'Otros'),
            h('div.s', null, st.count ? `${st.count} ${st.count === 1 ? 'plan' : 'planes'}` : '')),
          hearts(st.hearts))))
      : h('div.empty',
          h('button.btn.primary', { type: 'button', style: { marginTop: '24px' }, onClick: () => editPerson({}) }, '+ Primer personaje')),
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
        h('div.preview', h('img.px', { src: spriteURL(p.look, 5, 'full'), alt: p.name })),
        h('div.row', { style: { justifyContent: 'space-between' } },
          h('div', null, h('h2', null, p.name), !isCouple ? h('p.muted', null, REL_NAMES[p.rel] || 'Otros') : null),
          !isCouple ? hearts(st.hearts, { big: true }) : null),
        h('div.row', { style: { margin: '14px 0 20px' } },
          h('button.btn.small', { type: 'button', onClick: () => editPerson({ id }) }, 'Aspecto'),
          !isCouple ? h('button.btn.small.yes', { type: 'button', onClick: () => nav.addPlan({ people: [id] }) }, '+ Plan juntos') : null),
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
        h('img.px', { src: spriteURL(store.get().people[p.id].look, 3), width: 72, height: 72, alt: '' }),
        h('input.input', { value: d.names[i], 'aria-label': `Nombre ${i + 1}`, maxlength: 24, style: { textAlign: 'center', marginTop: '6px' }, onInput: (e) => { d.names[i] = e.target.value; } }),
        h('button.btn.small.block', { type: 'button', style: { marginTop: '8px' }, onClick: () => editPerson({ id: p.id }) }, 'Aspecto')))),
      h('label.field', { style: { marginTop: '18px' } }, h('span.label', null, 'Juntos desde'),
        h('input.input', { type: 'date', value: d.since, max: store.today(), onChange: (e) => { d.since = e.target.value; } })),
    ],
    foot: () => h('button.btn.yes', { type: 'button', onClick: () => {
      couple.forEach((p, i) => { const n = d.names[i].trim(); const cur = store.get().people[p.id]; if (n && n !== cur.name) store.savePerson({ ...cur, name: n }); });
      if (d.since !== (store.get().couple.since || '')) store.setSince(d.since);
      sheet.close(); toast('Guardado');
    } }, 'Guardar'),
  });
  sheet.onClose = store.subscribe(() => sheet.refresh());
}

// ---------------------------------------------------------------- editor
export function editPerson({ id = null, onSaved = null, draft = null } = {}) {
  const s = store.get();
  const prev = id ? s.people[id] : null;
  const isCouple = !!draft || prev?.rel === 'pareja';
  const d = draft ? { name: draft.name, rel: 'pareja', look: { ...draft.look } }
    : prev ? { name: prev.name, rel: prev.rel, look: { ...prev.look } } : { name: '', rel: 'amigos', look: randomLook('persona') };

  const setLook = (k, v) => { d.look = { ...d.look, [k]: v }; sheet.refresh(); };
  const swatches = (key, colors) => h('div.swatches', colors.map((c) => h('button.swatch', { type: 'button', style: { background: c }, 'aria-label': c, 'aria-pressed': String(d.look[key] === c), onClick: () => setLook(key, c) })), h('label.swatch.more', '+', h('input', { type: 'color', value: /^#/.test(d.look[key] || '') ? d.look[key] : '#ffffff', 'aria-label': 'Otro color', onChange: (e) => setLook(key, e.target.value.toUpperCase()) })));
  // Every option is shown worn, not named.
  const wear = (key, opts, mode = 'bust') => h('div.wear' + (mode === 'full' ? '.full' : ''), opts.map(([k, n]) => h('button', { type: 'button', 'aria-label': n, title: n, 'aria-pressed': String((d.look[key] || '') === k), onClick: () => setLook(key, k) }, h('img.px', { src: spriteURL({ ...d.look, [key]: k }, 2, mode), alt: '' }))));
  const opt = (label, ...el) => h('div.opt', h('span.label', null, label), el);
  let tab = 'pelo', turn = 0;
  const VIEWS = [{ view: 'front' }, { view: 'side' }, { view: 'back' }, { view: 'front', act: 'cheer', eyes: 'happy' }];

  const sheet = openSheet({
    title: draft ? 'Tu aspecto' : prev ? prev.name : 'Nuevo personaje', className: 'editor',
    render: () => {
      const L = (d.look = normLook(d.look)), person = !isPet(L);
      const TABS = { pelo: 'Cabeza', cara: 'Cara', ropa: 'Ropa', extra: 'Extras' };
      const panes = {
        pelo: () => [opt('Pelo', wear('head', OPTIONS.heads), swatches('hair', OPTIONS.hair)), opt('Sombrero', wear('hat', OPTIONS.hats), L.hat && L.hat !== 'paja' && L.hat !== 'corona' ? swatches('capColor', OPTIONS.shirt) : null)],
        cara: () => [opt('Piel', swatches('skin', OPTIONS.skin)), opt('Gafas', wear('glasses', OPTIONS.glasses), L.glasses ? swatches('glassesColor', OPTIONS.glassesColor) : null), opt('Barba', wear('beard', OPTIONS.beard))],
        ropa: () => [opt('Ropa', wear('outfit', OPTIONS.outfit, 'full'), swatches('shirt', OPTIONS.shirt)), opt('Estampado', wear('pattern', OPTIONS.pattern, 'full'), L.pattern && L.pattern !== 'liso' ? swatches('shirt2', OPTIONS.shirt) : null), L.outfit !== 'vestido' ? opt('Pantalón', swatches('pants', OPTIONS.pants)) : null, opt('Zapatos', swatches('shoes', OPTIONS.shoes))],
        extra: () => [opt('Accesorio', wear('acc', OPTIONS.acc, 'full'), L.acc ? swatches('accColor', OPTIONS.shirt) : null), opt('Estatura', wear('size', OPTIONS.size, 'full'))],
      };
      return [
        h('button.preview', { type: 'button', 'aria-label': 'Girar', onClick: () => { turn = (turn + 1) % VIEWS.length; sheet.refresh(); } }, h('img.px', { src: spriteURL(L, 5, 'full', person || turn !== 2 ? VIEWS[turn] : { view: 'front', act: 'cheer' }), alt: 'Vista previa' })),
        h('div.row',
          draft ? h('div.grow') : h('input.input.grow', { value: d.name, placeholder: 'Nombre', 'aria-label': 'Nombre', maxlength: 24, onInput: (e) => { d.name = e.target.value; sheet.refreshFoot(); } }),
          h('button.btn.icon', { type: 'button', 'aria-label': 'Azar', title: 'Azar', onClick: () => { d.look = randomLook(d.look.kind); sfx('spin'); sheet.refresh(); } }, icon('dado', 24))),
        !isCouple ? h('div.seg', { style: { marginTop: '14px' } }, store.RELS.map(([k, n]) => h('button.toggle', { type: 'button', 'aria-pressed': String(d.rel === k), onClick: () => {
          d.rel = k;
          if (k === 'mascotas' && person) d.look = randomLook('perro');
          if (k !== 'mascotas' && !person) d.look = randomLook('persona');
          sheet.refresh();
        } }, n))) : null,
        !person ? [
          opt('Animal', h('div.wear', OPTIONS.pets.map(([k, n]) => h('button', { type: 'button', 'aria-label': n, title: n, 'aria-pressed': String(L.kind === k), onClick: () => setLook('kind', k) }, h('img.px', { src: spriteURL({ ...L, kind: k }, 2), alt: '' }))))),
          opt('Pelaje', swatches('fur', OPTIONS.fur)), opt('Manchas', swatches('fur2', OPTIONS.fur)),
        ] : [
          h('div.tabs', { role: 'tablist', style: { marginTop: '16px' } }, Object.entries(TABS).map(([k, n]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(tab === k), onClick: () => { tab = k; sheet.refresh(); } }, n))),
          panes[tab](),
        ],
        prev && !isCouple ? h('button.btn.small.danger', { type: 'button', style: { marginTop: '28px' }, onClick: async () => {
          if (await confirmDialog({ title: `¿Borrar a ${prev.name}?`, text: '', yes: 'Borrar', danger: true })) {
            store.deletePerson(id); history.go(-2); toast('Personaje borrado');
          }
        } }, 'Borrar personaje') : null,
      ];
    },
    foot: () => h('button.btn.yes', { type: 'button', disabled: !draft && !d.name.trim(), onClick: () => {
      if (draft) { sheet.close(); onSaved && onSaved({ name: d.name, look: d.look }); return; }
      const newId = store.savePerson({ ...(id ? { id } : {}), name: d.name.trim(), rel: isCouple ? 'pareja' : d.rel, look: d.look });
      sheet.close();
      toast(id ? 'Guardado' : `¡${d.name.trim()} se une a la pandilla!`);
      onSaved && onSaved(newId);
    } }, 'Guardar'),
  });
  return sheet;
}
