// "Apuntar un plan": four quick questions — where, when, who, what.
import * as store from '../store.js';
import { h, icon, sprite, hearts, openSheet, closeAllSheets, toast, MOMENTS } from '../ui.js';
import { nav } from '../nav.js';
import { searchPlaces, reverse, makeFrame, inFrame } from '../map/osm.js';
import { TYPES, typeName } from '../pixel/icons.js';
import { SceneView } from '../scene/view.js';
import { lazyScene } from '../scene/lazy.js';
import { Strip } from '../scene/strip.js';
import { VENUES, venuesOf, venueOr, guessVenue, seedOf, DEFAULT_VENUE } from '../scene/venues.js';
import { openRoom } from '../studio/room.js';
import { sfx } from '../sound.js';

const guessMoment = () => { const hr = new Date().getHours(); return hr >= 6 && hr < 14 ? 'mañana' : hr >= 14 && hr < 20 ? 'tarde' : 'noche'; };
const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return store.isoDate(d); };

export function openAddPlan({ plan = null, placeId = null, people = null, mission = false, again = false, type = null, venue = null } = {}) {
  const s0 = store.get();
  const editing = !!plan && !again;
  const d = plan
    ? { ...plan, people: [...plan.people], ...(again ? { date: store.today(), rating: 0, ratings: {}, says: {}, note: '', title: '', weather: '' } : {}) }
    : { placeId, date: mission ? null : store.today(), moment: guessMoment(), people: people ? [...people] : [], type, venue, weather: '', title: '', note: '', rating: 0 };
  let place = d.placeId && s0.places[d.placeId] ? { ...s0.places[d.placeId] } : null;
  if (place && !d.venue) d.venue = place.venue || null;
  if (place && !d.type && d.venue) d.type = VENUES[d.venue]?.type || null;
  let mine = plan && !again ? plan.ratings?.[s0.me] ?? plan.rating ?? 0 : 0;
  let view = null, strip = null;
  let step = place && !editing ? 1 : 0;
  const search = { q: '', busy: false, results: null, error: '' };
  const frame = s0.city ? makeFrame(s0.city.lat, s0.city.lon) : null;
  const future = () => store.isFuture(d.date);

  const STEPS = [
    ['¿Dónde fue?', '¿Dónde será?'], ['¿Cuándo?', '¿Cuándo?'], ['¿Quién vino?', '¿Quién vendrá?'], ['¿Qué fue?', '¿Qué será?'],
  ];
  const canNext = () => [place && place.name.trim(), true, true, d.type][step];
  // The map tells what kind of place it is; the scene starts from there.
  const guess = () => { if (!place || place.venue) { if (place?.venue && !d.room) { d.venue = place.venue; d.type = VENUES[d.venue].type; } return; } const v = guessVenue(place); if (v && VENUES[v]) { d.venue = v; d.type = VENUES[v].type; } };
  const seed = () => place?.seed || seedOf(place?.name || 'x');
  const ownStage = () => (d.room && store.get().stuff[d.room]?.stage) || (place?.stage && (!place.venue || place.venue === venueOr(d.venue, d.type)) ? place.stage : null) || atHome();
  const atHome = () => { const s = store.get(); return d.type === 'casa' && venueOr(d.venue, d.type) === 'salon' && s.house && s.home && place && Math.abs(place.lat - s.home.lat) < 0.001 && Math.abs(place.lon - s.home.lon) < 0.001 ? store.houseStage() : null; };
  const scene = () => ({ stage: ownStage() || undefined, venue: venueOr(d.venue, d.type || 'naturaleza'), type: d.type || 'naturaleza', seed: seed(), moment: d.moment, weather: d.weather || '', cast: store.castOf(d.people) });

  const sheet = openSheet({
    top: true,
    // Going back goes back one question; only the first one closes.
    guard: async () => { if (!step) return true; step--; sheet.refresh(); sheet.body.scrollTop = 0; return false; },
    title: editing ? 'Editar' : mission ? 'Nueva misión' : 'Nuevo plan',
    render: () => [
      h('div.progress', { 'aria-label': `Paso ${step + 1} de 4`, style: { marginBottom: '14px' } }, [0, 1, 2, 3].map((i) => h('i' + (i <= step ? '.on' : '')))),
      h('h2', { style: { marginBottom: '14px' } }, STEPS[step][future() ? 1 : 0]),
      [stepWhere, stepWhen, stepWho, stepWhat][step](),
    ],
    foot: () => [
      step < 3
        ? h('button.btn.small' + (editing ? '' : '.yes'), { type: 'button', disabled: !canNext(), onClick: () => { step++; sheet.refresh(); sheet.body.scrollTop = 0; } }, 'Siguiente')
        : null,
      step === 3 || editing ? h('button.btn.small.yes', { type: 'button', disabled: !canNext(), onClick: save }, 'Guardar') : null,
    ],
    onClose: () => { view?.destroy(); strip?.destroy(); },
  });

  // ------------------------------------------------------------ 1. where
  function stepWhere() {
    const known = Object.values(store.get().places);
    const stats = store.placeStats();
    known.sort((a, b) => (stats[b.id]?.count || 0) - (stats[a.id]?.count || 0));
    let input;
    const doSearch = async (e) => {
      e.preventDefault();
      search.q = input.value.trim();
      if (search.q.length < 2) return;
      search.busy = true; search.error = ''; sheet.refresh();
      try { search.results = await searchPlaces(search.q + (frame ? '' : ''), frame); }
      catch { search.results = null; search.error = 'Sin conexión'; }
      search.busy = false; sheet.refresh();
    };
    const choose = (p) => { place = { ...p }; delete place.id; const ex = known.find((m) => Math.abs(m.lat - p.lat) < 0.00015 && Math.abs(m.lon - p.lon) < 0.00015); if (ex) place = { ...ex }; search.results = null; if (!venue) guess(); sheet.refresh(); };
    const pickOnMap = async () => {
      sheet.el.hidden = true;
      const ll = await nav.map.pick('Mueve el mapa hasta el sitio y pulsa Aquí.');
      sheet.el.hidden = false;
      if (!ll) return;
      place = { name: '', address: '…', lat: ll[0], lon: ll[1] };
      sheet.refresh();
      const r = await reverse(ll[0], ll[1]);
      if (place && place.lat === ll[0]) { place = { ...place, ...r, name: place.name || r.name, address: r.address }; if (!venue) guess(); sheet.refresh(); }
    };
    return h('div.stack',
      place ? h('div.chosen.panel',
        icon('mapa'),
        h('div.grow',
          h('input.input', { value: place.name, placeholder: 'Nombre del sitio', 'aria-label': 'Nombre del sitio', maxlength: 60, onInput: (e) => { place.name = e.target.value; sheet.refreshFoot(); } }),
          h('p.small.muted', { style: { marginTop: '6px' } }, place.address || ''),
          frame && !inFrame(frame, place.lat, place.lon) ? h('span.chip', { style: { marginTop: '6px', background: 'var(--pink)' } }, 'Fuera del mapa') : null),
        h('button.btn.small', { type: 'button', 'aria-label': 'Quitar sitio', onClick: () => { place = null; sheet.refresh(); } }, '×')) : null,
      h('form.row', { onSubmit: doSearch, role: 'search' },
        h('input.input.grow', { ref: (el) => (input = el), value: search.q, placeholder: 'Buscar', 'aria-label': 'Buscar sitio', enterkeyhint: 'search' }),
        h('button.btn.icon', { type: 'submit', 'aria-label': 'Buscar', disabled: search.busy }, search.busy ? '…' : 'Ir')),
      search.error ? h('p', { style: { color: 'var(--red)' } }, search.error) : null,
      search.results ? (search.results.length
        ? h('div.results', search.results.map((r) => h('button', { type: 'button', onClick: () => choose(r) }, h('div.t', null, r.name), h('div.s', null, r.address))))
        : h('p.muted', null, 'Sin resultados')) : null,
      h('div.row', h('button.btn.grow', { type: 'button', onClick: pickOnMap }, icon('mapa'), 'En el mapa'),
        s0.home ? h('button.btn', { type: 'button', onClick: () => choose({ name: 'Casa', address: '', lat: s0.home.lat, lon: s0.home.lon, town: '', country: '', type: 'home' }) }, icon('casa'), 'En casa') : null),
      known.length ? h('div',
        h('p.label.muted', { style: { margin: '18px 0 8px' } }, 'Tus sitios'),
        h('div.places', known.slice(0, 14).map((p) => h('button', { type: 'button', 'aria-pressed': String(place?.id === p.id), onClick: () => { place = { ...p }; if (!venue) guess(); sheet.refresh(); } }, icon(VENUES[p.venue]?.type || 'mapa'), h('span', null, p.name))))) : null,
    );
  }

  // ------------------------------------------------------------ 2. when
  function stepWhen() {
    const set = (v) => { d.date = v; sheet.refresh(); };
    return h('div.stack',
      h('input.input', { type: 'date', 'aria-label': 'Fecha', value: d.date || '', onChange: (e) => set(e.target.value || null) }),
      h('div.seg',
        h('button.toggle', { type: 'button', 'aria-pressed': String(d.date === store.today()), onClick: () => set(store.today()) }, 'Hoy'),
        h('button.toggle', { type: 'button', 'aria-pressed': String(d.date === yesterday()), onClick: () => set(yesterday()) }, 'Ayer'),
        h('button.toggle', { type: 'button', 'aria-pressed': String(!d.date), onClick: () => set(null) }, 'Algún día')),
      h('div.seg', { style: { marginTop: '22px' } }, MOMENTS.map(([k, n]) => h('button.toggle', { type: 'button', 'aria-pressed': String(d.moment === k), onClick: () => { d.moment = k; sheet.refresh(); } }, n))),
      future() ? h('span.chip', { style: { background: 'var(--yellow)', marginTop: '22px' } }, 'Misión') : null,
    );
  }

  // ------------------------------------------------------------ 3. who
  function stepWho() {
    const s = store.get();
    const couple = store.couplePeople();
    const gang = store.gang();
    const toggle = (id) => { d.people = d.people.includes(id) ? d.people.filter((x) => x !== id) : [...d.people, id]; sheet.refresh(); };
    const chosen = d.people.map((id) => s.people[id]).filter(Boolean);
    const looks = [...couple, ...chosen].map((p) => p.look); if (!strip) strip = new Strip(looks); else strip.update(looks);
    return h('div',
      h('div.strip', strip.el),
      h('div.people',
        couple.map((p) => h('div.person.locked', { title: 'Siempre' }, sprite(p.look), h('span', null, p.name))),
        gang.map((p) => h('button.person', { type: 'button', 'aria-pressed': String(d.people.includes(p.id)), onClick: () => toggle(p.id) }, sprite(p.look), h('span', null, p.name))),
        h('button.person.add', { type: 'button', 'aria-label': 'Nuevo personaje', onClick: () => nav.editPerson({ onSaved: (id) => { if (!d.people.includes(id)) d.people.push(id); sheet.refresh(); } }) }, '+')),
    );
  }

  // ------------------------------------------------------------ 4. what
  function stepWhat() {
    const sc = scene(); if (!view) view = new SceneView(sc); else view.update(sc);
    const auto = d.type && place ? store.autoTitle(d.venue ? VENUES[d.venue].name : typeName(d.type), place.name || '…') : 'Título';
    const setVenue = (v) => { d.venue = v; d.room = null; sheet.refresh(); };
    const rooms = store.rooms(), cur = venueOr(d.venue, d.type || 'naturaleza');
    return h('div.stack',
      h('div.scenebox', view.el,
        h('div.scenebtns',
          h('button.btn.small.icon', { type: 'button', 'aria-label': 'Otra versión', title: 'Otra versión', onClick: () => { place.seed = 1 + Math.floor(Math.random() * 9000); place.stage = null; d.room = null; sfx('spin'); sheet.refresh(); } }, icon('dado')),
          h('button.btn.small.icon', { type: 'button', 'aria-label': 'Decorar', title: 'Decorar', disabled: !d.type, onClick: () => openRoom({ stage: ownStage(), venue: cur, seed: seed(), cast: store.castOf(d.people), moment: d.moment, title: place?.name || 'Decorar', onSave: (st) => { d.room = null; d.venue = st.venue; if (VENUES[st.venue]) d.type = VENUES[st.venue].type; place.stage = st; place.venue = st.venue; sheet.refresh(); } }) }, icon('taller')))),
      h('div.seg.weather', [['', 'sol', 'Buen tiempo'], ['lluvia', 'lluvia', 'Lluvia'], ['nieve', 'nieve', 'Nieve']].map(([k, ic, n]) => h('button.toggle', { type: 'button', 'aria-label': n, title: n, 'aria-pressed': String((d.weather || '') === k), onClick: () => { d.weather = k; sheet.refresh(); } }, icon(ic)))),
      h('div.types', TYPES.map(([k, n]) => h('button.type', { type: 'button', 'aria-pressed': String(d.type === k), onClick: () => { if (d.type === k) return; d.type = k; const g = place && guessVenue(place); d.venue = g && VENUES[g]?.type === k ? g : place?.venue && VENUES[place.venue].type === k ? place.venue : DEFAULT_VENUE[k]; d.room = null; sheet.refresh(); } }, icon(k), n))),
      d.type ? h('div.venues', [
        ...rooms.map((r) => h('button', { type: 'button', 'aria-pressed': String(d.room === r.id), onClick: () => { d.room = d.room === r.id ? null : r.id; sheet.refresh(); } }, lazyScene({ stage: r.stage, moment: 'tarde', cast: [] }), h('span', null, r.name))),
        ...venuesOf(d.type).map((v) => h('button', { type: 'button', 'aria-pressed': String(!d.room && cur === v.id), onClick: () => setVenue(v.id) }, lazyScene({ venue: v.id, seed: 3, moment: 'tarde', cast: [] }), h('span', null, v.name)))]) : null,
      h('input.input', { value: d.title, placeholder: auto, 'aria-label': 'Título', maxlength: 80, onInput: (e) => { d.title = e.target.value; } }),
      !future() ? h('div.center', hearts(mine, { big: true, onSet: (n) => { mine = n; if (n) { view.love(n * 2); sfx('heart'); } sheet.refresh(); } })) : null,
      h('textarea.input', { placeholder: 'Notas', 'aria-label': 'Notas', maxlength: 2000, onInput: (e) => { d.note = e.target.value; } }, d.note),
    );
  }

  // ------------------------------------------------------------ save
  function save() {
    const statsBefore = store.placeStats();
    const v = venueOr(d.venue, d.type), keep = !d.room && (!place.venue || !place.id || place.stage);
    const pid = store.savePlace({ ...(place.id ? { id: place.id } : {}), name: place.name.trim(), address: place.address || '', lat: place.lat, lon: place.lon, town: place.town || '', country: place.country || '', ...(keep ? { venue: v } : {}), ...(place.seed ? { seed: place.seed } : {}), ...('stage' in place ? { stage: place.stage } : {}) });
    const isNew = !statsBefore[pid];
    const title = d.title.trim() || store.autoTitle(VENUES[v].name, place.name.trim());
    const id = store.savePlan({ ...(editing ? { id: plan.id } : {}), title, placeId: pid, date: d.date, moment: d.moment, people: d.people, type: d.type, venue: v, weather: d.weather || '', room: d.room || null, note: d.note.trim(), rating: 0, ratings: { ...(editing ? plan.ratings : {}), ...(future() ? {} : { [s0.me]: mine }) }, says: editing ? plan.says || {} : {} });
    sfx('save');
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
