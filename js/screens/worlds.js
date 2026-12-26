// Your worlds: your own, the ones you share, and how to start another.
import * as store from '../store.js';
import * as cloud from '../cloud.js';
import { h, app, icon, toast } from '../ui.js';
import { nav } from '../nav.js';
import { lazyScene } from '../scene/lazy.js';
import { composeStage } from '../scene/venues.js';
import { randomLook } from '../pixel/sprites.js';
import { sfx } from '../sound.js';
import { lobby } from './onboarding.js';
import { openLegal } from './legal.js';
import { inviteLink, openQR } from './share-app.js';
import { removeAccount } from './settings.js';

export const otherOf = (a) => a.profiles?.[a.members.find((x) => x !== cloud.me())] || null;
const ghostLook = randomLook('persona');
// Who stands in the picture of a world. Without `other` the second one is still a shadow.
export function castFor(me, other, pair) {
  if (!pair) return [{ id: 'me', look: me.look, solo: true }];
  return [{ id: 'me', look: me.look }, other ? { id: 'you', look: other.look } : { id: 'you', look: ghostLook, ghost: true }];
}
// Everyone on their feet, in the open and in the middle.
export function pictureOf(me, other, pair) {
  const s = composeStage(pair ? 'mirador' : 'parque', { seed: 4, n: 2 });
  return { tema: 'portada', stage: { ...s, props: s.props.filter((p) => p.id !== 'banco'), spots: pair ? [{ x: 77, y: 114 }, { x: 99, y: 114 }] : [{ x: 88, y: 114 }] }, moment: pair ? 'tarde' : 'mañana', cast: castFor(me, other, pair) };
}

// Resolves with the id of the world to open, or null if you go back.
// trial: the character of someone who only looks around; then it resolves 'solo' or 'pareja'.
export function chooseWorld({ canCancel = false, trial = null } = {}) {
  return new Promise((resolve) => {
    const root = h('div.screen.full', { 'data-tema': 'portada', style: { zIndex: 55, background: 'var(--paper)' } });
    app().append(root);
    const me = trial || cloud.myProfile(), current = store.get().aid;
    const st = { list: nav.andanzas(), incoming: [], outgoing: [], busy: false };
    const unsubs = trial ? [] : [
      cloud.watchAndanzas((l) => { st.list = l.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0)); render(); }),
      cloud.watchIncoming((l) => { st.incoming = l; render(); }),
      cloud.watchOutgoing((l) => { st.outgoing = l; render(); }),
    ];
    let finished = false;
    const finish = (aid) => { if (finished) return; finished = true; unsubs.forEach((u) => u()); root.remove(); resolve(aid); };

    async function mine() {
      if (trial) { sfx('win'); finish('solo'); return; }
      if (st.busy) return;
      if (!navigator.onLine) { toast('Sin conexión'); return; }
      st.busy = true; render();
      try { const aid = await cloud.createSolo(store.today()); sfx('win'); finish(aid); } catch (e) { console.warn(e); st.busy = false; render(); toast('Sin conexión'); }
    }
    async function pair() {
      if (trial) { sfx('win'); finish('pareja'); return; }
      const aid = await lobby({ known: st.list.map((a) => a.id), canCancel: true });
      if (aid) finish(aid);
    }
    const card = (o, title, sub, chip, onClick, extra = '') => h('button.wcard.panel' + extra, { type: 'button', disabled: st.busy, onClick },
      lazyScene(o),
      h('div.name', h('b', null, title), sub ? h('span', null, sub) : null),
      chip ? h('span.chip', null, chip) : null);

    function render() {
      if (finished) return;
      const solo = st.list.filter(cloud.isSolo), shared = st.list.filter((a) => !cloud.isSolo(a));
      const inv = st.incoming[0], waiting = st.outgoing.find((i) => i.status === 'pending');
      const news = inv ? `¡${inv.fromName} te invita!` : waiting ? `Esperando a ${waiting.toName}…` : null;
      const open = (a) => () => (a.id === current ? finish(null) : finish(a.id));
      const mark = (a) => (a.id === current ? icon('mapa') : nav.isNew(a.id) ? 'Nuevo' : null);
      const top = root.scrollTop;
      root.replaceChildren(h('div.pad.stack.worlds',
        canCancel ? h('button.btn.small.ghost', { type: 'button', style: { alignSelf: 'flex-start' }, onClick: () => finish(null) }, '← Volver') : null,
        solo.length ? solo.map((a) => card(pictureOf(me, null, false), 'Mi mundo', a.world?.name, mark(a), open(a)))
          : card(pictureOf(me, null, false), 'Mi mundo', '', st.busy ? '…' : '+', mine, '.new'),
        shared.map((a) => { const o = otherOf(a); return card(pictureOf(me, o, true), o ? `Con ${o.name}` : '…', a.world?.name, mark(a), open(a)); }),
        shared.length && !news ? h('button.btn.block', { type: 'button', onClick: pair }, '+ En pareja')
          : card(pictureOf(me, inv ? { look: inv.fromLook } : null, true), 'En pareja', '', news || '+', pair, '.new'),
        trial ? null : h('div.center', { style: { marginTop: 'auto' } }, h('button.smallprint', { type: 'button', onClick: () => openQR(inviteLink(me.code)) }, 'Compartir'), h('button.smallprint', { type: 'button', onClick: openLegal }, 'Privacidad'), h('button.smallprint', { type: 'button', onClick: removeAccount }, 'Borrar cuenta'))));
      root.scrollTop = top;
    }
    render();
  });
}
