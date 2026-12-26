// "Apuntar un plan": what it was (you write, the list guesses), when, who, and the details.
import * as store from '../store.js';
import { h, icon, sprite, hearts, openSheet, closeAllSheets, toast, MOMENTS } from '../ui.js';
import { nav } from '../nav.js';
import { TYPES, typeName } from '../pixel/icons.js';
import { canvas } from '../pixel/core.js';
import { propCanvas } from '../scene/props.js';
import { SceneView } from '../scene/view.js';
import { lazyScene } from '../scene/lazy.js';
import { Strip } from '../scene/strip.js';
import { VENUES, venuesOf, venueOr, seedOf, DEFAULT_VENUE } from '../scene/venues.js';
import { KINDS, kindsOf, kindOf } from '../plans/catalog.js';
import { match, plain } from '../plans/match.js';
import { openRoom } from '../studio/room.js';
import { sfx } from '../sound.js';

const guessMoment = () => { const hr = new Date().getHours(); return hr >= 6 && hr < 14 ? 'mañana' : hr >= 14 && hr < 20 ? 'tarde' : 'noche'; };
const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return store.isoDate(d); };

// The little drawing of a plan: its sign, or the icon of its type.
const signs = new Map();
export function signOf(k) {
  const p = !k.sign.startsWith('i:') && propCanvas(k.sign, null, { moment: 'mañana' });
  if (!p) return h('span.sign', icon(k.sign.startsWith('i:') ? k.sign.slice(2) : k.type));
  if (!signs.has(k.sign)) { const [cv, x] = canvas(36, 30); x.drawImage(p, Math.round(18 - p.width / 2), p.height > 30 ? 0 : Math.round(15 - p.height / 2));   // what is bigger is cut, never shrunk
    signs.set(k.sign, cv.toDataURL()); }
  return h('span.sign', h('img.px', { src: signs.get(k.sign), width: 72, height: 60, alt: '', draggable: 'false' }));
}

export function openAddPlan({ plan = null, placeId = null, people = null, mission = false, again = false, kind = null } = {}) {
  const s0 = store.get(), editing = !!plan && !again;
  const last = placeId ? Object.values(s0.plans).filter((p) => p.placeId === placeId).sort((a, b) => (b.date || '').localeCompare(a.date || ''))[0] : null, base = plan || last;
  const whereOf = (p, k) => { const pl = p && s0.places[p.placeId]; return !pl ? '' : store.isHome(pl) ? (KINDS[k]?.home ? '' : 'Casa') : pl.name || ''; };
  const k0 = base ? kindOf(base)?.id || null : kind;
  const d = { kind: k0, type: base?.type || KINDS[k0]?.type || null, venue: base?.venue || KINDS[k0]?.venue || null, room: base?.room || null, title: base?.title || '', where: whereOf(base, k0),
    date: editing ? plan.date : mission ? null : store.today(), moment: base?.moment || guessMoment(), weather: editing ? plan.weather || '' : '', note: editing ? plan.note || '' : '', people: plan ? [...plan.people] : people ? [...people] : [] };
  let mine = editing ? plan.ratings?.[s0.me] ?? plan.rating ?? 0 : 0;
  let picked = !!k0, cat = null, own = false, touched = !!d.where, view = null, strip = null, extra = {};
  let step = last && !plan ? 1 : 0;
  const past = store.pastWords();
  const future = () => store.isFuture(d.date), K = () => KINDS[d.kind] || null;
  const STEPS = [['¿Qué plan fue?', '¿Qué plan será?'], ['¿Cuándo?', '¿Cuándo?'], ['¿Quién vino?', '¿Quién vendrá?'], null];
  const label = () => d.title.trim() || K()?.name || (d.type ? typeName(d.type) : '');
  // The place it goes to: one that exists, or null for a new one.
  const target = () => store.placeFor({ kind: d.kind, where: d.where, label: label() });
  const place = () => ({ ...(target() || {}), ...extra });
  const seed = () => { const p = place(); return p.seed || seedOf(p.name || p.id || d.where || label() || 'x'); };
  const ownStage = () => { const p = place(), v = venueOr(d.venue, d.type); return (d.room && store.get().stuff[d.room]?.stage) || (p.stage && (!p.venue || p.venue === v) ? p.stage : null) || (v === 'salon' && s0.house && (store.isHome(p) || (!target() && (K()?.home || plain(d.where) === 'casa'))) ? store.houseStage() : null); };
  const scene = () => ({ stage: ownStage() || undefined, venue: venueOr(d.venue, d.type || 'naturaleza'), type: d.type || 'naturaleza', seed: seed(), moment: d.moment, weather: d.weather || '', cast: store.castOf(d.people) });

  const go = (n) => { step = n; sheet.refresh(); sheet.body.scrollTop = 0; };
  const next = () => { if (step === 0) guessWhere(); go(step + 1); };
  const sheet = openSheet({
    top: true, className: 'addplan',
    // Going back goes back one question; only the first one closes.
    guard: async () => { if (step) { go(step - 1); return false; } if (cat || own) { cat = null; own = false; sheet.refresh(); return false; } return true; },
    title: editing ? 'Editar' : mission ? 'Nueva misión' : 'Nuevo plan',
    render: () => [
      h('div.progress', { 'aria-label': `Paso ${step + 1} de 4`, style: { marginBottom: '14px' } }, [0, 1, 2, 3].map((i) => h('i' + (i <= step ? '.on' : '')))),
      STEPS[step] ? h('h2', { style: { marginBottom: '14px' } }, STEPS[step][future() ? 1 : 0]) : null,
      [stepWhat, stepWhen, stepWho, stepMore][step](),
    ],
    foot: () => [
      step < 3 ? h('button.btn.small' + (editing ? '' : '.yes'), { type: 'button', disabled: !d.type, onClick: next }, 'Siguiente') : null,
      step === 3 || editing ? h('button.btn.small.yes', { type: 'button', disabled: !d.type, onClick: save }, 'Guardar') : null,
    ],
    onClose: () => { view?.destroy(); strip?.destroy(); },
  });

  // ------------------------------------------------------------ 1. what
  function setKind(id) { const k = KINDS[id]; if (d.kind !== id) { d.room = null; extra = {}; } d.kind = id; d.type = k?.type || null; d.venue = k?.venue || null; }
  function stepWhat() {
    const list = h('div.what');
    const choose = (id) => { setKind(id); picked = true; own = false; next(); };
    const row = (k) => h('button', { type: 'button', 'aria-pressed': String(d.kind === k.id), onClick: () => choose(k.id) }, signOf(k), h('span.grow', null, k.name), d.kind === k.id ? h('span', { 'aria-hidden': 'true' }, '→') : null);
    const types = (go) => h('div.types', TYPES.map(([k, n]) => h('button.type', { type: 'button', 'aria-pressed': String(own && !d.kind && d.type === k), onClick: () => go(k) }, icon(k), n)));
    const asOwn = (t) => { d.kind = null; d.type = t; d.venue = DEFAULT_VENUE[t]; d.room = null; extra = {}; picked = true; next(); };
    function fill() {
      const q = d.title.trim(), found = q ? match(d.title, { past, max: 6 }) : [];
      if (q && !own) {
        const kept = picked && (editing || !found.length || found.some((k) => k.id === d.kind));
        if (!kept) { picked = false; setKind(found[0]?.id || null); }
      } else if (!q && !picked) setKind(null);
      const mineRow = KINDS[d.kind] && !found.some((k) => k.id === d.kind) ? [KINDS[d.kind]] : [];
      list.replaceChildren(...[
        own ? types(asOwn)
          : q && (found.length || mineRow.length) ? h('div.places.sugs', [...mineRow, ...found].map(row), h('button', { type: 'button', onClick: () => { own = true; d.kind = null; fill(); sheet.refreshFoot(); } }, h('span.sign', icon('pincel')), h('span.grow', null, `«${q}»`)))
            : q ? types(asOwn)
              : cat ? [h('button.catback', { type: 'button', onClick: () => { cat = null; fill(); } }, h('span', { 'aria-hidden': 'true' }, '←'), icon(cat), typeName(cat)), h('div.places.sugs', kindsOf(cat).map(row))]
                : types((t) => { cat = t; fill(); sheet.body.scrollTop = 0; })].flat());
    }
    fill();
    return h('div.stack',
      h('input.input.big', { value: d.title, placeholder: 'Cine con palomitas…', 'aria-label': 'Qué plan', maxlength: 80, autocomplete: 'off', enterkeyhint: 'next',
        onInput: (e) => { d.title = e.target.value; own = false; cat = null; fill(); sheet.refreshFoot(); }, onKeydown: (e) => { if (e.key === 'Enter' && d.type) { e.preventDefault(); next(); } } }),
      list);
  }
  // "Concierto en Mestalla", "Paella en casa" or a place you already have, named in the text.
  function guessWhere() {
    if (touched || d.where) return;
    const t = plain(d.title), known = Object.values(store.get().places).filter((p) => p.name && plain(p.name).length > 3 && !store.isHome(p) && ` ${t} `.includes(` ${plain(p.name)} `)).sort((a, b) => b.name.length - a.name.length)[0];
    if (known) { d.where = known.name; return; }
    if (/\ben casa\b/.test(t)) { d.where = K()?.home ? '' : 'Casa'; return; }
    const m = d.title.match(/(?:^|\s)en ((?:el |la |los |las )?\p{Lu}[^,.;:!?]*?)(?= con | y |[,.;:!?]|$)/u); if (m) d.where = m[1].trim().replace(/^./, (c) => c.toUpperCase());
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
    const s = store.get(), couple = store.couplePeople(), gang = store.gang();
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

  // ------------------------------------------------------------ 4. the details
  function stepMore() {
    const sc = scene(); if (!view) view = new SceneView(sc); else view.update(sc);
    const setVenue = (v) => { d.venue = v; d.room = null; sheet.refresh(); };
    const rooms = store.rooms(), cur = venueOr(d.venue, d.type), stats = store.placeStats();
    const names = h('div.seg.names'), input = h('input.input', { value: d.where, placeholder: 'Dónde', 'aria-label': 'Dónde', maxlength: 60, autocomplete: 'off', onInput: (e) => { d.where = e.target.value; touched = true; extra = {}; hint(); }, onChange: () => { view.update(scene()); } });
    function hint() {
      const q = plain(d.where), l = [...new Map(Object.values(store.get().places).filter((p) => p.name && !store.isHome(p)).sort((a, b) => (stats[b.id]?.count || 0) - (stats[a.id]?.count || 0)).map((p) => [plain(p.name), p.name])).entries()].filter(([n]) => n !== q && (!q || n.includes(q))).slice(0, 5).map(([, n]) => n);
      if (!K()?.home && plain(d.where) !== 'casa' && (!q || 'casa'.includes(q))) l.unshift('Casa');
      names.replaceChildren(...l.map((n) => h('button.toggle', { type: 'button', onClick: () => { d.where = n; touched = true; extra = {}; sheet.refresh(); } }, n))); names.hidden = !l.length;
    }
    hint();
    const list = venuesOf(d.type), kv = K()?.venue && VENUES[K().venue]; if (kv && !list.includes(kv)) list.unshift(kv);
    return h('div.stack',
      h('div.scenebox', view.el,
        h('div.scenebtns',
          h('button.btn.small.icon', { type: 'button', 'aria-label': 'Otra versión', title: 'Otra versión', onClick: () => { extra = { ...extra, seed: 1 + Math.floor(Math.random() * 9000), stage: null }; d.room = null; sfx('spin'); sheet.refresh(); } }, icon('dado')),
          h('button.btn.small.icon', { type: 'button', 'aria-label': 'Decorar', title: 'Decorar', onClick: () => openRoom({ stage: ownStage(), venue: cur, seed: seed(), cast: store.castOf(d.people), moment: d.moment, title: d.where || label(), onSave: (st) => { d.room = null; d.venue = st.venue; extra = { ...extra, stage: st, venue: st.venue }; sheet.refresh(); } }) }, icon('taller')))),
      h('input.input.big', { value: d.title, placeholder: K()?.name || 'Título', 'aria-label': 'Título', maxlength: 80, onInput: (e) => { d.title = e.target.value; } }),
      !future() ? h('div.center', hearts(mine, { big: true, onSet: (n) => { mine = n; if (n) { view.love(n * 2); sfx('heart'); } sheet.refresh(); } })) : null,
      h('div', input, names),
      h('div.seg.weather', [['', 'sol', 'Buen tiempo'], ['lluvia', 'lluvia', 'Lluvia'], ['nieve', 'nieve', 'Nieve']].map(([k, ic, n]) => h('button.toggle', { type: 'button', 'aria-label': n, title: n, 'aria-pressed': String((d.weather || '') === k), onClick: () => { d.weather = k; sheet.refresh(); } }, icon(ic)))),
      h('textarea.input', { placeholder: 'Notas', 'aria-label': 'Notas', maxlength: 2000, onInput: (e) => { d.note = e.target.value; } }, d.note),
      h('div.venues', [
        ...rooms.map((r) => h('button', { type: 'button', 'aria-pressed': String(d.room === r.id), onClick: () => { d.room = d.room === r.id ? null : r.id; sheet.refresh(); } }, lazyScene({ stage: r.stage, moment: 'tarde', cast: [] }), h('span', null, r.name))),
        ...list.map((v) => h('button', { type: 'button', 'aria-pressed': String(!d.room && cur === v.id), onClick: () => setVenue(v.id) }, lazyScene({ venue: v.id, seed: 3, moment: 'tarde', cast: [] }), h('span', null, v.name)))]),
    );
  }

  // ------------------------------------------------------------ save
  function save() {
    if (step === 0) guessWhere();
    const before = store.placeStats(), v = venueOr(d.venue, d.type), k = K(), where = d.where.trim(), w = plain(where), home = w ? w === 'casa' || w === 'en casa' : !!k?.home, was = editing ? s0.places[plan.placeId] : null;
    let t = target();
    // A new name for a place only this plan uses is just that: a new name.
    if (!t && was && where && !home && !store.isHome(was) && !Object.values(store.get().plans).some((p) => p.placeId === was.id && p.id !== plan.id)) t = was;
    // Editing something else leaves it where it was, even if today another place would fit better.
    if (was && plain(where) === plain(whereOf(plan, d.kind)) && d.kind === (kindOf(plan)?.id || null) && (was.name || store.isHome(was) || t === null)) t = was;
    const pid = store.savePlace({
      ...(t ? { id: t.id } : { kind: home ? null : d.kind, venue: home ? 'salon' : v, ...(home ? { home: true } : {}), ...(!k && !where && !home ? { label: label() } : {}) }),
      name: home ? 'Casa' : where || t?.name || '', ...(extra.seed ? { seed: extra.seed } : {}), ...('stage' in extra ? { stage: extra.stage, ...(extra.venue && !home ? { venue: extra.venue } : {}) } : {}) });
    const title = d.title.trim() ? d.title.trim().replace(/^./, (c) => c.toUpperCase()) : k?.name || typeName(d.type);
    const id = store.savePlan({ ...(editing ? { id: plan.id } : {}), title, kind: d.kind, placeId: pid, date: d.date, moment: d.moment, people: d.people, type: d.type, venue: v, weather: d.weather || '', room: d.room || null, note: d.note.trim(), rating: 0, ratings: { ...(editing ? plan.ratings : {}), ...(future() ? {} : { [s0.me]: mine }) }, says: editing ? plan.says || {} : {} });
    sfx('save');
    const p = store.get().plans[id], fresh = !before[pid];
    if (editing) sheet.close(); else closeAllSheets();
    setTimeout(async () => {
      if (editing) { toast('Cambios guardados'); return; }
      const shown = await nav.map.focusPlace(pid, p.status === 'hecho');
      if (p.status !== 'hecho') toast('¡Misión apuntada!');
      else if (!shown) { nav.openPlan(id); toast('Recuerdo guardado'); }
      else toast(fresh ? '¡Nuevo sitio en el mapa!' : '¡Recuerdo guardado!');
    }, 220);
  }
  return sheet;
}
