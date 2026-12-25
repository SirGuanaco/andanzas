// First run: welcome → who you are → your code / your partner's code → the Andanza's city.
import * as store from '../store.js';
import * as cloud from '../cloud.js';
import { h, app, sprite, toast, fmtDate } from '../ui.js';
import { nav } from '../nav.js';
import { editPerson } from './gang.js';
import { searchCities, buildCityMap } from '../map/osm.js';
import { demoCity } from '../map/demo.js';
import { crowd, logo } from '../pixel/crowd.js';
import { randomLook } from '../pixel/sprites.js';
import { Dressing } from '../scene/dressing.js';
import { Strip } from '../scene/strip.js';
import { SceneView } from '../scene/view.js';
import { openLegal } from './legal.js';
import { canInstall, install, inviteLink, shareLink, openQR, qrImage } from './share-app.js';
import { pictureOf } from './worlds.js';

function overlay(z = 30) {
  const el = h('div.screen.full', { 'data-tema': 'portada', style: { zIndex: z, background: 'var(--paper)' } });
  app().append(el);
  return el;
}

// The logo over the walking crowd; whatever the moment needs goes below.
const titleScreen = (...below) => h('div.title', crowd().el, logo(), h('div.below', ...below));

export function loadingScreen(text = '') {
  const el = overlay(50);
  el.append(titleScreen(text ? h('p', null, text) : null));
  return el;
}

// ---------------------------------------------------------------- welcome
export function welcome() {
  return new Promise((resolve) => {
    const root = overlay();
    // On a computer, a QR to carry on with the phone.
    const aside = h('aside.deskqr.panel', qrImage(inviteLink(sessionStorage.getItem('andanzas.codigo'))), h('b', null, 'En tu móvil')); document.body.append(aside);
    const go = () => { aside.remove(); root.remove(); resolve(); };
    root.append(titleScreen(
      h('button.btn.primary.block.big', { type: 'button', onClick: go }, 'Empezar'),
      canInstall() ? h('button.btn.block', { type: 'button', onClick: install }, 'Instalar') : null,
      h('button.smallprint', { type: 'button', onClick: openLegal }, '+14 · Privacidad')));
  });
}

// ---------------------------------------------------------------- who are you
export function whoAreYou() {
  return new Promise((resolve) => {
    const root = overlay();
    const d = { name: '', look: randomLook('persona') };
    let busy = false; const room = new Dressing(d.look);
    function render() {
      let input; room.update(d.look);
      root.replaceChildren(h('div.pad.stack.who',
        h('h1', null, '¿Quién eres?'),
        h('button.preview', { type: 'button', 'aria-label': 'Girar', onClick: () => room.next() }, room.el),
        h('div.row',
          h('button.btn.grow', { type: 'button', onClick: () => { d.look = randomLook('persona'); render(); } }, 'Azar'),
          h('button.btn.grow', { type: 'button', onClick: () => editPerson({ draft: { ...d }, onSaved: (x) => { d.name = x.name || d.name; d.look = x.look; render(); } }) }, 'Aspecto')),
        h('input.input', { ref: (el) => (input = el), value: d.name, placeholder: 'Tu nombre', 'aria-label': 'Tu nombre', maxlength: 24, autocomplete: 'given-name', style: { textAlign: 'center' }, onInput: (e) => { d.name = e.target.value; } }),
        h('button.btn.yes.block', { type: 'button', disabled: busy, style: { marginTop: '10px' }, onClick: async () => {
          if (!d.name.trim()) { toast('Pon tu nombre'); input.focus(); return; }
          busy = true; render();
          try { const p = await cloud.createProfile({ name: d.name.trim(), look: d.look }); room.destroy(); root.remove(); resolve(p); }
          catch (e) { console.warn(e); busy = false; render(); toast('Sin conexión'); }
        } }, busy ? '…' : 'Siguiente')));
    }
    render();
  });
}

// ---------------------------------------------------------------- your code + your partner's
// Resolves with the id of the new Andanza (made by you or by the other person), or null if cancelled.
export function lobby({ known = [], canCancel = false, code = '' } = {}) {
  return new Promise((resolve) => {
    const root = overlay(canCancel ? 60 : 30);
    const me = cloud.myProfile(), view = new SceneView(pictureOf(me, null, true));
    const st = { code, target: null, since: store.today(), busy: false, incoming: [], outgoing: [] };
    const unsubs = [];
    let finished = false, met = false;
    const finish = (aid) => { if (finished) return; finished = true; unsubs.forEach((u) => u()); view.destroy(); root.remove(); resolve(aid); };

    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    unsubs.push(cloud.watchIncoming((l) => { if (!same(l, st.incoming)) { st.incoming = l; render(); } }));
    unsubs.push(cloud.watchOutgoing((l) => { if (same(l, st.outgoing)) return;
      // A yes to what was pending here opens the Andanza at once, even if the list of Andanzas is still on its way.
      const yes = l.find((i) => i.status === 'accepted' && i.aid && st.outgoing.some((o) => o.id === i.id && o.status === 'pending'));
      st.outgoing = l; if (yes) finish(yes.aid); else render();
    }));
    unsubs.push(cloud.watchAndanzas((l) => { const n = l.find((a) => !known.includes(a.id)); if (n) finish(n.id); }));

    const share = () => shareLink(inviteLink(me.code), `Te espero en Andanzas. Mi código: ${cloud.showCode(me.code)}`);

    const find = async (e) => {
      e?.preventDefault();
      const c = cloud.normCode(st.code);
      if (c.length !== 6) { toast('Son 6 letras y números'); return; }
      if (c === me.code) { toast('Ese es tu código'); return; }
      st.busy = true; render();
      try { st.target = await cloud.lookupCode(c); if (!st.target) toast('No existe ese código'); else if (st.target.uid === cloud.me()) { st.target = null; toast('Ese es tu código'); } }
      catch { toast('Sin conexión'); }
      st.busy = false; render();
    };

    const send = async () => {
      const to = st.target; st.busy = true; render();
      try { await cloud.sendInvite(to, st.since); st.target = null; st.code = ''; }
      catch { toast('Sin conexión'); }
      st.busy = false; render();
    };

    function render() {
      if (finished) return;
      const waiting = st.outgoing.find((i) => i.status === 'pending');
      if (waiting) st.target = null;
      const declined = st.outgoing.find((i) => i.status === 'declined');
      const inv = st.incoming[0];
      const other = inv ? { name: inv.fromName, look: inv.fromLook } : waiting ? { name: waiting.toName, look: waiting.toLook } : st.target;
      view.update(pictureOf(me, other, true));
      if (!!other !== met) { met = !!other; if (met) view.love(10); }
      root.replaceChildren(h('div.pad.stack.lobby',
        canCancel ? h('button.btn.small.ghost', { type: 'button', style: { alignSelf: 'flex-start' }, onClick: () => finish(null) }, '← Volver') : null,
        h('div.scenebox', view.el),
        h('h2.center', null, other ? `${me.name} y ${other.name}` : me.name),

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
            h('div.row', h('button.btn.small.yes', { type: 'button', onClick: share }, 'Compartir'), h('button.btn.small', { type: 'button', onClick: () => openQR(inviteLink(me.code)) }, 'QR'))),
          declined ? h('p.muted.center', null, `${declined.toName}: «ahora no»`) : null,
          h('form.row', { onSubmit: find },
            h('input.input.grow.codeinput', { value: st.code, placeholder: 'Código de tu pareja', 'aria-label': 'Código de tu pareja', maxlength: 8, autocapitalize: 'characters', autocomplete: 'off', spellcheck: 'false', onInput: (e) => { st.code = e.target.value; } }),
            h('button.btn.yes', { type: 'submit', disabled: st.busy }, st.busy ? '…' : 'Ir')),
          h('div.center', { style: { marginTop: 'auto' } }, h('button.smallprint', { type: 'button', onClick: openLegal }, 'Privacidad')),
        ]));
    }
    render();
    if (code) find();
  });
}

// ---------------------------------------------------------------- city
// Search a city and draw its map. Resolves the city object, or null if cancelled or if
// cancelIf() becomes true (the other person picked the city first).
export function chooseCity({ canCancel = false, cancelIf = null } = {}) {
  return new Promise((resolve) => {
    const root = overlay(45);
    const st = { q: '', busy: false, results: null, error: '' };
    // Cities already drawn in your other worlds.
    const here = store.get().city?.name, known = [...new Map(nav.andanzas().map((a) => a.city).filter((c) => c?.source === 'osm' && c.name !== here).map((c) => [c.name, c])).values()];
    let finished = false; const couple = store.couplePeople(), street = couple.length ? new Strip(couple.map((p) => p.look), { place: 'calle', heart: couple.length > 1 }) : null;
    const unsub = cancelIf ? store.subscribe(() => cancelIf() && done(null)) : () => {};
    function done(v) { if (finished) return; finished = true; unsub(); street?.destroy(); root.remove(); resolve(v); }

    function render() {
      let input;
      root.replaceChildren(h('div.pad.stack',
        h('h1', null, store.us('¿Dónde vivís?', '¿Dónde vives?')),
        street ? h('div.strip', street.el) : null,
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
        !st.results && known.length ? h('div.results', known.map((c) => h('button', { type: 'button', onClick: () => done(c) }, h('div.t', null, c.name)))) : null,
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
      root.replaceChildren(titleScreen(h('div.panel.building',
        h('div.row', couple.map((p) => sprite(p.look)), h('h2.grow', null, c.name)),
        h('div.bar', h('i')),
        msg)));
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
