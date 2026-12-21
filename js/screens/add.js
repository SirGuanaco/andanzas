// "Apuntar un plan": four quick questions — where, when, who, what.
import * as store from '../store.js';
import { h, icon, sprite, hearts, openSheet, closeAllSheets, toast, MOMENTS } from '../ui.js';
import { nav } from '../nav.js';
import { searchPlaces, reverse, makeFrame, inFrame } from '../map/osm.js';
import { TYPES, typeName, iconURL } from '../pixel/icons.js';
import { sceneURL } from '../pixel/scenes.js';

const guessMoment = () => { const hr = new Date().getHours(); return hr >= 6 && hr < 14 ? 'mañana' : hr >= 14 && hr < 20 ? 'tarde' : 'noche'; };
const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return store.isoDate(d); };

export function openAddPlan({ plan = null, placeId = null, people = null, mission = false, again = false } = {}) {
  const s0 = store.get();
  const editing = !!plan && !again;
  const d = plan
    ? { ...plan, people: [...plan.people], ...(again ? { date: store.today(), rating: 0, note: '', title: '' } : {}) }
    : { placeId, date: mission ? null : store.today(), moment: guessMoment(), people: people ? [...people] : [], type: null, title: '', note: '', rating: 0 };
  let place = d.placeId && s0.places[d.placeId] ? { ...s0.places[d.placeId] } : null;
  let step = place && !editing ? 1 : 0;
  const search = { q: '', busy: false, results: null, error: '' };
  const frame = s0.city ? makeFrame(s0.city.lat, s0.city.lon) : null;
  const future = () => store.isFuture(d.date);

  const STEPS = [
    ['¿Dónde fue?', '¿Dónde será?'], ['¿Cuándo?', '¿Cuándo?'], ['¿Quién vino?', '¿Quién vendrá?'], ['¿Qué fue?', '¿Qué será?'],
  ];
  const canNext = () => [place && place.name.trim(), true, true, d.type][step];

  const sheet = openSheet({
    title: editing ? 'Editar plan' : mission ? 'Nueva misión' : 'Apuntar un plan',
    render: () => [
      h('div.row', { style: { marginBottom: '14px' } },
        h('div.progress', { 'aria-label': `Paso ${step + 1} de 4` }, [0, 1, 2, 3].map((i) => h('i' + (i <= step ? '.on' : '')))),
        h('span.label.muted', null, `${step + 1}/4`)),
      h('h2', { style: { marginBottom: '14px' } }, STEPS[step][future() ? 1 : 0]),
      [stepWhere, stepWhen, stepWho, stepWhat][step](),
    ],
    foot: () => [
      step > 0 ? h('button.btn', { type: 'button', onClick: () => { step--; sheet.refresh(); } }, 'Atrás') : null,
      step < 3
        ? h('button.btn.yes', { type: 'button', disabled: !canNext(), onClick: () => { step++; sheet.refresh(); sheet.body.scrollTop = 0; } }, 'Siguiente')
        : h('button.btn.primary', { type: 'button', disabled: !canNext(), onClick: save }, 'Guardar'),
    ],
  });

  // ------------------------------------------------------------ 1. where
  function stepWhere() {
    const mine = Object.values(store.get().places);
    const stats = store.placeStats();
    mine.sort((a, b) => (stats[b.id]?.count || 0) - (stats[a.id]?.count || 0));
    let input;
    const doSearch = async (e) => {
      e.preventDefault();
      search.q = input.value.trim();
      if (search.q.length < 2) return;
      search.busy = true; search.error = ''; sheet.refresh();
      try { search.results = await searchPlaces(search.q + (frame ? '' : ''), frame); }
      catch { search.results = null; search.error = 'No hemos podido buscar. ¿Hay conexión?'; }
      search.busy = false; sheet.refresh();
    };
    const choose = (p) => { place = { ...p }; delete place.id; const ex = mine.find((m) => Math.abs(m.lat - p.lat) < 0.00015 && Math.abs(m.lon - p.lon) < 0.00015); if (ex) place = { ...ex }; search.results = null; sheet.refresh(); };
    const pickOnMap = async () => {
      sheet.el.hidden = true;
      const ll = await nav.map.pick('Mueve el mapa hasta el sitio y pulsa Aquí.');
      sheet.el.hidden = false;
      if (!ll) return;
      place = { name: '', address: '…', lat: ll[0], lon: ll[1] };
      sheet.refresh();
      const r = await reverse(ll[0], ll[1]);
      if (place && place.lat === ll[0]) { place.address = r.address; if (!place.name) place.name = r.name; sheet.refresh(); }
    };
    return h('div.stack',
      place ? h('div.chosen.panel',
        icon('mapa', 36),
        h('div.grow',
          h('label.field', null, h('span.label', null, 'Nombre del sitio'),
            h('input.input', { value: place.name, placeholder: 'Ej.: La terraza de siempre', maxlength: 60, onInput: (e) => { place.name = e.target.value; sheet.refreshFoot(); } })),
          h('p.muted', { style: { fontSize: '14px', marginTop: '6px' } }, place.address || ''),
          frame && !inFrame(frame, place.lat, place.lon) ? h('p', { style: { fontSize: '14px', color: 'var(--red)' } }, 'Queda fuera de vuestro mapa: se guardará en el diario, pero no saldrá en el mapa.') : null),
        h('button.btn.small', { type: 'button', 'aria-label': 'Quitar sitio', onClick: () => { place = null; sheet.refresh(); } }, '×')) : null,
      h('form.row', { onSubmit: doSearch, role: 'search' },
        h('input.input.grow', { ref: (el) => (input = el), value: search.q, placeholder: 'Busca un bar, un parque, una calle…', 'aria-label': 'Buscar sitio', enterkeyhint: 'search' }),
        h('button.btn.icon', { type: 'submit', 'aria-label': 'Buscar', disabled: search.busy }, search.busy ? '…' : 'Ir')),
      search.error ? h('p', { style: { color: 'var(--red)' } }, search.error) : null,
      search.results ? (search.results.length
        ? h('div.results', search.results.map((r) => h('button', { type: 'button', onClick: () => choose(r) }, h('div.t', null, r.name), h('div.s', null, r.address))))
        : h('p.muted', null, 'No hemos encontrado nada. Prueba con otras palabras o elígelo en el mapa.')) : null,
      h('button.btn.block', { type: 'button', onClick: pickOnMap }, icon('mapa', 24), 'Elegir en el mapa'),
      mine.length ? h('div',
        h('p.label.muted', { style: { margin: '18px 0 8px' } }, 'Vuestros sitios'),
        h('div.seg', mine.slice(0, 14).map((p) => h('button.toggle', { type: 'button', 'aria-pressed': String(place?.id === p.id), onClick: () => { place = { ...p }; sheet.refresh(); } }, p.name)))) : null,
    );
  }

  // ------------------------------------------------------------ 2. when
  function stepWhen() {
    const set = (v) => { d.date = v; sheet.refresh(); };
    return h('div.stack',
      h('label.field', null, h('span.label', null, 'Fecha'),
        h('input.input', { type: 'date', value: d.date || '', onChange: (e) => set(e.target.value || null) })),
      h('div.seg',
        h('button.toggle', { type: 'button', 'aria-pressed': String(d.date === store.today()), onClick: () => set(store.today()) }, 'Hoy'),
        h('button.toggle', { type: 'button', 'aria-pressed': String(d.date === yesterday()), onClick: () => set(yesterday()) }, 'Ayer'),
        h('button.toggle', { type: 'button', 'aria-pressed': String(!d.date), onClick: () => set(null) }, 'Algún día')),
      h('div', null,
        h('p.label', { style: { margin: '18px 0 8px' } }, 'Momento del día'),
        h('div.seg', MOMENTS.map(([k, n]) => h('button.toggle', { type: 'button', 'aria-pressed': String(d.moment === k), onClick: () => { d.moment = k; sheet.refresh(); } }, n)))),
      future() ? h('p.panel', { style: { padding: '10px 12px', background: 'var(--yellow)', marginTop: '18px' } }, icon('mision', 20), ' Aún no ha pasado: se guardará como misión. Cuando lo hagáis, marcadla como hecha y pasará a ser un recuerdo.') : null,
    );
  }

  // ------------------------------------------------------------ 3. who
  function stepWho() {
    const s = store.get();
    const couple = store.couplePeople();
    const gang = store.gang();
    const toggle = (id) => { d.people = d.people.includes(id) ? d.people.filter((x) => x !== id) : [...d.people, id]; sheet.refresh(); };
    const chosen = d.people.map((id) => s.people[id]).filter(Boolean);
    return h('div',
      h('div.group', { 'aria-label': 'Quiénes' }, [...couple, ...chosen].map((p) => sprite(p.look, 48, p.name))),
      h('div.people',
        couple.map((p) => h('div.person.locked', { title: 'Siempre' }, sprite(p.look, 48), h('span', null, p.name))),
        gang.map((p) => h('button.person', { type: 'button', 'aria-pressed': String(d.people.includes(p.id)), onClick: () => toggle(p.id) }, sprite(p.look, 48), h('span', null, p.name))),
        h('button.person.add', { type: 'button', 'aria-label': 'Nuevo personaje', onClick: () => nav.editPerson({ onSaved: (id) => { if (!d.people.includes(id)) d.people.push(id); sheet.refresh(); } }) }, '+')),
      !gang.length ? h('p.muted', { style: { marginTop: '12px' } }, 'Si fuisteis solos, pulsa «Siguiente». Si vino alguien, créalo con «+» y quedará en vuestra pandilla.') : null,
    );
  }

  // ------------------------------------------------------------ 4. what
  function stepWhat() {
    const auto = d.type && place ? `${typeName(d.type)} en ${place.name}` : 'Ponle un título';
    return h('div.stack',
      h('div.scenebox.panel', { style: { borderBottom: '3px solid var(--ink)' } },
        h('img.px', { src: sceneURL({ type: d.type || 'copas', moment: d.moment, ...store.sceneCast(d) }, 3), alt: 'Vista previa del recuerdo' })),
      h('div.types', TYPES.map(([k, n]) => h('button.type', { type: 'button', 'aria-pressed': String(d.type === k), onClick: () => { d.type = k; sheet.refresh(); } }, h('img.px', { src: iconURL(k, 4), alt: '' }), n))),
      h('label.field', null, h('span.label', null, 'Título'),
        h('input.input', { value: d.title, placeholder: auto, maxlength: 80, onInput: (e) => { d.title = e.target.value; } })),
      !future() ? h('div', null, h('span.label', { style: { display: 'block', marginBottom: '4px' } }, '¿Qué tal fue?'),
        hearts(d.rating, { big: true, onSet: (n) => { d.rating = n; sheet.refresh(); } })) : null,
      h('label.field', null, h('span.label', null, future() ? 'Notas' : 'Algo para recordar'),
        h('textarea.input', { placeholder: future() ? 'Reservar antes, llevar chaqueta…' : 'Lo que pedisteis, lo que os reísteis…', maxlength: 2000, onInput: (e) => { d.note = e.target.value; } }, d.note)),
    );
  }

  // ------------------------------------------------------------ save
  function save() {
    const statsBefore = store.placeStats();
    const pid = store.savePlace({ id: place.id, name: place.name.trim(), address: place.address || '', lat: place.lat, lon: place.lon });
    const isNew = !statsBefore[pid];
    const title = d.title.trim() || `${typeName(d.type)} en ${place.name.trim()}`;
    const id = store.savePlan({ ...(editing ? { id: plan.id } : {}), title, placeId: pid, date: d.date, moment: d.moment, people: d.people, type: d.type, note: d.note.trim(), rating: future() ? 0 : d.rating });
    const p = store.get().plans[id];
    if (editing) sheet.close(); else closeAllSheets();
    setTimeout(async () => {
      if (editing) { toast('Cambios guardados'); return; }
      const shown = await nav.map.focusPlace(pid, p.status === 'hecho');
      if (p.status !== 'hecho') toast('¡Misión apuntada!');
      else if (!shown) { nav.openPlan(id); toast('Recuerdo guardado'); }
      else toast(isNew ? '¡Nuevo sitio en el mapa!' : '¡Recuerdo guardado!');
    }, 220);
  }
  return sheet;
}
