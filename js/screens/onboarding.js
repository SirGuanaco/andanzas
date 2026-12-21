// First run: welcome → who you are → your city (drawn from OpenStreetMap).
import * as store from '../store.js';
import { h, app, sprite, toast } from '../ui.js';
import { editPerson } from './gang.js';
import { searchCities, buildCityMap } from '../map/osm.js';
import { demoCity } from '../map/demo.js';
import { heartURL } from '../pixel/icons.js';
import { spriteURL } from '../pixel/sprites.js';

function overlay() {
  const el = h('div.screen.full', { style: { zIndex: 30, background: 'var(--paper)' } });
  app().append(el);
  return el;
}

export function startOnboarding() {
  return new Promise((resolve) => {
    const root = overlay();
    let step = 'welcome';
    const unsub = store.subscribe(() => step === 'couple' && render());
    const d = { names: null, since: store.get().couple?.since || '' };

    function render() {
      root.replaceChildren(step === 'welcome' ? welcome() : couple());
    }

    function welcome() {
      const look = store.defaultCouple();
      return h('div.welcome',
        h('div',
          h('p.label', null, 'Diario de planes en pareja'),
          h('h1.logo', { style: { marginTop: '10px' } }, 'Andanzas'),
          h('p', { style: { marginTop: '16px', fontSize: '19px', maxWidth: '300px' } }, 'Apuntad cada plan que hacéis y vuestra ciudad se irá llenando de recuerdos, con todos los que estuvieron.')),
        h('div.hero', h('img.px.h', { src: heartURL(true, 5), alt: '' }), sprite(look.lookA, 128, ''), sprite(look.lookB, 128, '')),
        h('div.ground.stack',
          h('button.btn.primary.block', { type: 'button', onClick: () => { if (!store.get().couple) store.setupCouple(store.defaultCouple()); step = 'couple'; render(); } }, 'Empezar'),
          h('label.btn.ghost.block', null, 'Ya tengo una copia', h('input', { type: 'file', accept: '.json,application/json', hidden: true, onChange: async (e) => {
            try { store.importData(await e.target.files[0].text()); location.reload(); } catch { toast('Ese archivo no es una copia de Andanzas'); }
          } }))));
    }

    function couple() {
      const people = store.couplePeople();
      if (!d.names) d.names = people.map((p) => p.name);
      return h('div.pad.stack',
        h('p.label.muted', null, 'Paso 1 de 2'),
        h('h1', null, '¿Quiénes sois?'),
        h('p.muted', null, 'Seréis los protagonistas de todos los recuerdos. Podéis cambiar vuestro aspecto cuando queráis.'),
        h('div.row', { style: { gap: '12px', alignItems: 'stretch' } }, people.map((p, i) => h('div.panel.grow', { style: { padding: '12px', textAlign: 'center', background: i ? '#E3ECFA' : '#FBE3E8' } },
          h('img.px', { src: spriteURL(p.look, 4), width: 80, height: 80, alt: '' }),
          h('input.input', { value: d.names[i], placeholder: 'Nombre', 'aria-label': `Nombre ${i + 1}`, maxlength: 24, style: { textAlign: 'center', marginTop: '8px' }, onInput: (e) => { d.names[i] = e.target.value; } }),
          h('button.btn.small.block', { type: 'button', style: { marginTop: '8px' }, onClick: () => { saveNames(); editPerson({ id: p.id }); } }, 'Aspecto')))),
        h('label.field', null, h('span.label', null, 'Juntos desde (opcional)'),
          h('input.input', { type: 'date', value: d.since, max: store.today(), onChange: (e) => { d.since = e.target.value; } })),
        h('button.btn.yes.block', { type: 'button', style: { marginTop: '22px' }, onClick: async () => {
          saveNames();
          const missing = store.couplePeople().findIndex((p) => !p.name.trim());
          if (missing >= 0) { toast('Poned vuestros dos nombres'); root.querySelectorAll('input')[missing]?.focus(); return; }
          const city = await chooseCity({ step: 'Paso 2 de 2' });
          if (!city) return;
          store.update((s) => { s.city = city; s.home = { lat: city.lat, lon: city.lon }; });
          unsub(); root.remove(); resolve();
        } }, 'Siguiente'));
    }

    function saveNames() {
      const people = store.couplePeople();
      store.update((s) => {
        people.forEach((p, i) => { if (d.names[i]?.trim()) s.people[p.id].name = d.names[i].trim(); });
        s.couple.since = d.since;
      });
    }

    render();
  });
}

// Search a city and draw its map. Resolves the city object, or null if cancelled.
export function chooseCity({ step = '', canCancel = false } = {}) {
  return new Promise((resolve) => {
    const root = overlay();
    root.style.zIndex = 45;
    const st = { q: '', busy: false, results: null, error: '' };
    const done = (v) => { root.remove(); resolve(v); };

    function render() {
      let input;
      root.replaceChildren(h('div.pad.stack',
        step ? h('p.label.muted', null, step) : null,
        h('h1', null, '¿Dónde vivís?'),
        h('p.muted', null, 'Dibujaremos vuestra ciudad en pixel art con los datos de OpenStreetMap: calles, parques, el río, el mar…'),
        h('form.row', { role: 'search', onSubmit: async (e) => {
          e.preventDefault();
          st.q = input.value.trim();
          if (st.q.length < 2) return;
          st.busy = true; st.error = ''; render();
          try { st.results = await searchCities(st.q); } catch { st.error = 'No hemos podido buscar. ¿Hay conexión?'; st.results = null; }
          st.busy = false; render();
        } },
          h('input.input.grow', { ref: (el) => (input = el), value: st.q, placeholder: 'Ciudad o pueblo', 'aria-label': 'Ciudad', autocomplete: 'address-level2', enterkeyhint: 'search' }),
          h('button.btn.yes', { type: 'submit', disabled: st.busy }, st.busy ? '…' : 'Buscar')),
        st.error ? h('p', { style: { color: 'var(--red)' } }, st.error) : null,
        st.results ? (st.results.length
          ? h('div.results', st.results.map((c) => h('button', { type: 'button', onClick: () => build(c) }, h('div.t', null, c.name), h('div.s', null, c.detail))))
          : h('p.muted', null, 'No la encontramos. Prueba a escribirla de otra forma.')) : null,
        h('p.muted', { style: { fontSize: '15px', marginTop: '18px' } }, 'El mapa cubre unos 2,4 × 3,6 km alrededor del centro. Más adelante habrá mapa del mundo para los viajes.'),
        h('div.row.wrap', { style: { marginTop: '8px' } },
          h('button.btn.ghost', { type: 'button', onClick: () => done(demoCity()) }, 'Usar un mapa de ejemplo'),
          canCancel ? h('button.btn.ghost', { type: 'button', onClick: () => done(null) }, 'Cancelar') : null)));
      setTimeout(() => input && !st.results && input.focus(), 50);
    }

    async function build(c) {
      const couple = store.couplePeople();
      const msg = h('p.muted', null, 'Preparando…');
      root.replaceChildren(h('div.loading',
        h('div.row', { style: { gap: 0 } }, couple.map((p) => h('img.px', { src: spriteURL(p.look, 3), width: 48, height: 48, alt: '', style: { animation: 'hop .5s steps(2) infinite' } }))),
        h('h2', null, `Dibujando ${c.name}`),
        h('div.bar', h('i')),
        msg,
        h('p.muted', { style: { fontSize: '14px', maxWidth: '280px' } }, 'Puede tardar hasta un minuto. Solo se hace una vez.')));
      try {
        const city = await buildCityMap(c.name, c.lat, c.lon, (m) => (msg.textContent = m));
        done(city);
      } catch (e) {
        root.replaceChildren(h('div.loading',
          h('h2', null, 'No hemos podido dibujar el mapa'),
          h('p.muted', null, 'El servidor de mapas está ocupado o no hay conexión. Podéis probar de nuevo o empezar con un mapa de ejemplo y cambiarlo luego en Ajustes.'),
          h('button.btn.yes', { type: 'button', onClick: () => build(c) }, 'Probar otra vez'),
          h('button.btn', { type: 'button', onClick: () => done({ ...demoCity(c.name, c.lat, c.lon) }) }, 'Usar mapa de ejemplo'),
          h('button.btn.ghost', { type: 'button', onClick: render }, 'Elegir otra ciudad')));
      }
    }

    render();
  });
}
