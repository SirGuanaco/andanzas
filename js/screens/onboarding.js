// First run: welcome → who you are → your code / your partner's code → the Andanza's city.
import * as store from '../store.js';
import * as cloud from '../cloud.js';
import { h, app, sprite, toast, fmtDate } from '../ui.js';
import { editPerson } from './gang.js';
import { searchCities, buildCityMap } from '../map/osm.js';
import { demoCity } from '../map/demo.js';
import { heartURL } from '../pixel/icons.js';
import { spriteURL, randomLook, DEFAULT_LOOKS } from '../pixel/sprites.js';
import { SceneView } from '../scene/view.js';
import { openLegal } from './legal.js';
import { removeAccount } from './settings.js';

function overlay(z = 30) {
  const el = h('div.screen.full', { style: { zIndex: z, background: 'var(--paper)' } });
  app().append(el);
  return el;
}

export function loadingScreen(text = '') {
  const el = overlay(50);
  el.append(h('div.loading', h('img.px', { src: heartURL(true, 5), width: 45, height: 40, alt: '', style: { animation: 'float 1.6s ease-in-out infinite' } }), text ? h('p.muted', null, text) : null));
  return el;
}

// ---------------------------------------------------------------- welcome
export function welcome() {
  return new Promise((resolve) => {
    const root = overlay();
    const cast = [{ id: 'a', look: DEFAULT_LOOKS.a }, { id: 'b', look: DEFAULT_LOOKS.b }];
    const places = [['mirador', 'tarde'], ['restaurante', 'noche'], ['playa', 'mañana'], ['cafe', 'tarde'], ['festival', 'noche'], ['parque', 'mañana'], ['japones', 'noche'], ['nieve', 'tarde']];
    let i = 0; const scene = () => ({ venue: places[i][0], type: 'cena', seed: 4, moment: places[i][1], weather: places[i][0] === 'nieve' ? 'nieve' : '', cast });
    const view = new SceneView(scene()), timer = setInterval(() => { i = (i + 1) % places.length; view.update(scene()); }, 3200);
    root.append(h('div.welcome',
      h('h1.logo', null, 'Andanzas'),
      h('div.scenebox.panel.live', view.el),
      h('div.ground', h('button.btn.primary.block', { type: 'button', onClick: () => { clearInterval(timer); view.destroy(); root.remove(); resolve(); } }, 'Empezar'),
        h('button.smallprint', { type: 'button', onClick: openLegal }, '+14 · Privacidad'))));
  });
}

// ---------------------------------------------------------------- who are you
export function whoAreYou() {
  return new Promise((resolve) => {
    const root = overlay();
    const d = { name: '', look: randomLook('persona') };
    let busy = false;
    function render() {
      let input;
      root.replaceChildren(h('div.pad.stack.who',
        h('h1', null, '¿Quién eres?'),
        h('div.preview', h('img.px', { src: spriteURL(d.look, 5, 'full'), alt: '' })),
        h('div.row',
          h('button.btn.grow', { type: 'button', onClick: () => { d.look = randomLook('persona'); render(); } }, 'Azar'),
          h('button.btn.grow', { type: 'button', onClick: () => editPerson({ draft: { ...d }, onSaved: (x) => { d.name = x.name || d.name; d.look = x.look; render(); } }) }, 'Aspecto')),
        h('input.input', { ref: (el) => (input = el), value: d.name, placeholder: 'Tu nombre', 'aria-label': 'Tu nombre', maxlength: 24, autocomplete: 'given-name', style: { textAlign: 'center', fontSize: '22px' }, onInput: (e) => { d.name = e.target.value; } }),
        h('button.btn.yes.block', { type: 'button', disabled: busy, style: { marginTop: '10px' }, onClick: async () => {
          if (!d.name.trim()) { toast('Pon tu nombre'); input.focus(); return; }
          busy = true; render();
          try { const p = await cloud.createProfile({ name: d.name.trim(), look: d.look }); root.remove(); resolve(p); }
          catch (e) { console.warn(e); busy = false; render(); toast('Sin conexión'); }
        } }, busy ? '…' : 'Siguiente')));
    }
    render();
  });
}

// ---------------------------------------------------------------- your code + your partner's
// Resolves with the id of the new Andanza (made by you or by the other person), or null if cancelled.
export function lobby({ known = [], canCancel = false } = {}) {
  return new Promise((resolve) => {
    const root = overlay(canCancel ? 60 : 30);
    const me = cloud.myProfile();
    const st = { code: '', target: null, since: store.today(), busy: false, incoming: [], outgoing: [] };
    const unsubs = [];
    let finished = false;
    const finish = (aid) => { if (finished) return; finished = true; unsubs.forEach((u) => u()); root.remove(); resolve(aid); };

    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    unsubs.push(cloud.watchIncoming((l) => { if (!same(l, st.incoming)) { st.incoming = l; render(); } }));
    unsubs.push(cloud.watchOutgoing((l) => { if (!same(l, st.outgoing)) { st.outgoing = l; render(); } }));
    unsubs.push(cloud.watchAndanzas((l) => { const n = l.find((a) => !known.includes(a.id)); if (n) finish(n.id); }));

    const share = async () => {
      const text = `Mi código de Andanzas: ${cloud.showCode(me.code)}\n${location.origin + location.pathname}`;
      if (navigator.share) { try { await navigator.share({ text }); } catch {} return; }
      try { await navigator.clipboard.writeText(me.code); toast('Copiado'); } catch { toast(cloud.showCode(me.code)); }
    };

    const find = async (e) => {
      e.preventDefault();
      const c = cloud.normCode(st.code);
      if (c.length !== 6) { toast('Son 6 letras y números'); return; }
      if (c === me.code) { toast('Ese es tu código'); return; }
      st.busy = true; render();
      try { st.target = await cloud.lookupCode(c); if (!st.target) toast('No existe ese código'); else if (st.target.uid === cloud.me()) { st.target = null; toast('Ese es tu código'); } }
      catch { toast('Sin conexión'); }
      st.busy = false; render();
    };

    const send = async () => {
      st.busy = true; render();
      try { await cloud.sendInvite(st.target, st.since); st.target = null; st.code = ''; }
      catch { toast('Sin conexión'); }
      st.busy = false; render();
    };

    function render() {
      if (finished) return;
      const waiting = st.outgoing.find((i) => i.status === 'pending');
      const declined = st.outgoing.find((i) => i.status === 'declined');
      const inv = st.incoming[0];
      const other = inv ? { name: inv.fromName, look: inv.fromLook } : waiting ? { name: waiting.toName, look: waiting.toLook } : st.target;
      root.replaceChildren(h('div.pad.stack.lobby',
        canCancel ? h('button.btn.small.ghost', { type: 'button', style: { alignSelf: 'flex-start' }, onClick: () => finish(null) }, '← Volver') : null,
        h('div.pair',
          h('div.slot', sprite(me.look, 96, me.name), h('span', null, me.name)),
          h('img.px.h', { src: heartURL(!!other, 4), alt: '' }),
          h('div.slot' + (other ? '' : '.empty'), other ? [sprite(other.look, 96, other.name), h('span', null, other.name)] : [h('b', null, '?'), h('span', null, '\u00a0')])),

        inv ? h('div.panel', { style: { padding: '16px', textAlign: 'center' } },
          h('h2', null, `${inv.fromName} quiere empezar una Andanza contigo`),
          inv.since ? h('p.muted', { style: { marginTop: '6px' } }, `Desde el ${fmtDate(inv.since)}`) : null,
          h('div.row', { style: { marginTop: '14px' } },
            h('button.btn.grow', { type: 'button', disabled: st.busy, onClick: () => cloud.declineInvite(inv.id).catch(() => toast('Sin conexión')) }, 'Ahora no'),
            h('button.btn.yes.grow', { type: 'button', disabled: st.busy, onClick: async () => {
              st.busy = true; render();
              try { finish(await cloud.acceptInvite(inv)); } catch (e) { console.warn(e); st.busy = false; render(); toast('Sin conexión'); }
            } }, '¡Vamos!')))

        : waiting ? h('div.panel', { style: { padding: '16px', textAlign: 'center' } },
          h('h2', null, `Esperando a ${waiting.toName}…`),
          h('button.btn.small.ghost', { type: 'button', style: { marginTop: '10px' }, onClick: () => cloud.cancelInvite(waiting.id).catch(() => {}) }, 'Cancelar'))

        : st.target ? h('div.panel', { style: { padding: '16px' } },
          h('label.field', null, h('span.label', null, 'Desde'),
            h('input.input', { type: 'date', value: st.since, max: store.today(), onChange: (e) => { st.since = e.target.value; } })),
          h('div.row', { style: { marginTop: '14px' } },
            h('button.btn', { type: 'button', 'aria-label': 'Otro código', onClick: () => { st.target = null; render(); } }, '×'),
            h('button.btn.primary.grow', { type: 'button', disabled: st.busy, onClick: send }, 'Empezar Andanza')))

        : [
          h('div.panel.codecard',
            h('p.label.muted', null, 'Tu código'),
            h('div.code', null, cloud.showCode(me.code)),
            h('button.btn.small.yes', { type: 'button', onClick: share }, navigator.share ? 'Compartir' : 'Copiar')),
          declined ? h('p.muted.center', null, `${declined.toName}: «ahora no»`) : null,
          h('form.row', { onSubmit: find },
            h('input.input.grow.codeinput', { value: st.code, placeholder: 'Código de tu pareja', 'aria-label': 'Código de tu pareja', maxlength: 8, autocapitalize: 'characters', autocomplete: 'off', spellcheck: 'false', onInput: (e) => { st.code = e.target.value; } }),
            h('button.btn.yes', { type: 'submit', disabled: st.busy }, st.busy ? '…' : 'Ir')),
          h('div.center', { style: { marginTop: 'auto' } }, h('button.smallprint', { type: 'button', onClick: openLegal }, 'Privacidad'), h('button.smallprint', { type: 'button', onClick: removeAccount }, 'Borrar cuenta')),
        ]));
    }
    render();
  });
}

// ---------------------------------------------------------------- city
// Search a city and draw its map. Resolves the city object, or null if cancelled or if
// cancelIf() becomes true (the other person picked the city first).
export function chooseCity({ canCancel = false, cancelIf = null } = {}) {
  return new Promise((resolve) => {
    const root = overlay(45);
    const st = { q: '', busy: false, results: null, error: '' };
    let finished = false;
    const unsub = cancelIf ? store.subscribe(() => cancelIf() && done(null)) : () => {};
    function done(v) { if (finished) return; finished = true; unsub(); root.remove(); resolve(v); }

    function render() {
      let input;
      root.replaceChildren(h('div.pad.stack',
        h('h1', null, '¿Dónde vivís?'),
        h('form.row', { role: 'search', onSubmit: async (e) => {
          e.preventDefault();
          st.q = input.value.trim();
          if (st.q.length < 2) return;
          st.busy = true; st.error = ''; render();
          try { st.results = await searchCities(st.q); } catch { st.error = 'Sin conexión'; st.results = null; }
          st.busy = false; render();
        } },
          h('input.input.grow', { ref: (el) => (input = el), value: st.q, placeholder: 'Ciudad o pueblo', 'aria-label': 'Ciudad', autocomplete: 'address-level2', enterkeyhint: 'search' }),
          h('button.btn.yes', { type: 'submit', disabled: st.busy }, st.busy ? '…' : 'Buscar')),
        st.error ? h('p', { style: { color: 'var(--red)' } }, st.error) : null,
        st.results ? (st.results.length
          ? h('div.results', st.results.map((c) => h('button', { type: 'button', onClick: () => build(c) }, h('div.t', null, c.name), h('div.s', null, c.detail))))
          : h('p.muted', null, 'Sin resultados')) : null,
        h('div.row.wrap', { style: { marginTop: '18px' } },
          h('button.btn.ghost', { type: 'button', onClick: () => done(demoCity()) }, 'Mapa de ejemplo'),
          canCancel ? h('button.btn.ghost', { type: 'button', onClick: () => done(null) }, 'Cancelar') : null)));
      setTimeout(() => input && !st.results && input.focus(), 50);
    }

    async function build(c) {
      const couple = store.couplePeople();
      const msg = h('p.muted', null, '…');
      root.replaceChildren(h('div.loading',
        h('div.row', { style: { gap: 0 } }, couple.map((p) => h('img.px', { src: spriteURL(p.look, 3), width: 48, height: 48, alt: '', style: { animation: 'hop .5s steps(2) infinite' } }))),
        h('h2', null, c.name),
        h('div.bar', h('i')),
        msg));
      try {
        const city = await buildCityMap(c.name, c.lat, c.lon, (m) => (msg.textContent = m));
        done(city);
      } catch {
        if (finished) return;
        root.replaceChildren(h('div.loading',
          h('h2', null, 'No se pudo dibujar el mapa'),
          h('button.btn.yes', { type: 'button', onClick: () => build(c) }, 'Reintentar'),
          h('button.btn', { type: 'button', onClick: () => done({ ...demoCity(c.name, c.lat, c.lon) }) }, 'Mapa de ejemplo'),
          h('button.btn.ghost', { type: 'button', onClick: render }, 'Otra ciudad')));
      }
    }

    render();
  });
}
