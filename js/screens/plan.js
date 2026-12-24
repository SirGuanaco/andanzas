// A memory (or mission) in full, and the list of memories at one place.
import * as store from '../store.js';
import { h, icon, sprite, hearts, openSheet, closeAllSheets, toast, confirmDialog, fmtDate, momentName } from '../ui.js';
import { nav } from '../nav.js';
import { typeName } from '../pixel/icons.js';
import { SceneView } from '../scene/view.js';
import { memoryRow } from './diary.js';
import { addPhoto, viewPhoto, photoURL } from './photos.js';
import { sharePostcard } from './postcard.js';
import { sfx } from '../sound.js';

export function openPlan(id) {
  let view = null, typing = null;
  const sheet = openSheet({
    title: 'Recuerdo', className: 'plan',
    render: (sheet) => {
      const s = store.get(), p = s.plans[id];
      if (!p) { setTimeout(() => sheet.close(), 0); return h('p', null, ''); }
      const done = p.status === 'hecho', scene = store.sceneOf(p);
      sheet.setTitle(done ? 'Recuerdo' : 'Misión');
      if (!view) view = new SceneView(scene); else view.update(scene);
      const place = s.places[p.placeId];
      const others = p.people.map((x) => s.people[x]).filter(Boolean), photos = store.photosOf(id);
      return [
        h('div.scenebox', view.el),
        h('div.stack', { style: { padding: '16px' } },
          h('h1', { style: { fontSize: '27px' } }, p.title),
          h('div.facts',
            h('span.chip', null, icon(p.type, 16), typeName(p.type)),
            h('span.chip', null, fmtDate(p.date, { year: !!p.date && p.date.slice(0, 4) !== store.today().slice(0, 4) }) + (p.date ? ' · ' + momentName(p.moment).toLowerCase() : ''))),
          place ? h('button.item.panel', { type: 'button', onClick: () => { closeAllSheets(); setTimeout(async () => { if (!(await nav.map.focusPlace(place.id))) nav.openWorld(place.id); }, 200); } },
            icon('mapa', 32),
            h('div.grow', h('div.t', null, place.name), h('div.s', null, place.address || '')),
            h('span', { 'aria-hidden': 'true' }, '→')) : null,
          done ? h('div.opinions', store.couplePeople().map((c) => opinion(c, p))) : null,
          others.length ? h('div.castrow', others.map((x) => h('button.who', { type: 'button', onClick: () => nav.openPerson(x.id) }, sprite(x.look, 48), x.name))) : null,
          p.note ? h('div.note', null, p.note) : null,
          done ? h('div.polaroids',
            photos.map((f, i) => h('button.polaroid', { type: 'button', 'aria-label': 'Ver foto', style: { transform: `rotate(${[-2, 1.5, -1, 2][i % 4]}deg)` }, onClick: () => viewPhoto(f.id) }, h('img.px', { src: photoURL(f), alt: '' }))),
            h('button.polaroid.add', { type: 'button', 'aria-label': 'Añadir foto', onClick: () => addPhoto(id) }, icon('camara', 36))) : null,
          h('div.row.wrap', { style: { marginTop: '24px' } },
            h('button.btn.small', { type: 'button', onClick: () => nav.addPlan({ plan: p }) }, 'Editar'),
            done ? h('button.btn.small', { type: 'button', onClick: () => nav.addPlan({ plan: p, again: true }) }, 'Volver a ir') : null,
            done ? h('button.btn.small', { type: 'button', onClick: () => sharePostcard(p) }, icon('postal', 20), 'Postal') : null,
            h('button.btn.small.danger', { type: 'button', onClick: async () => {
              if (await confirmDialog({ title: '¿Borrar este plan?', text: `«${p.title}»`, yes: 'Borrar', danger: true })) {
                store.deletePlan(id); sheet.close(); toast('Plan borrado');
              }
            } }, 'Borrar'))),
      ];
    },
    foot: () => {
      const p = store.get().plans[id];
      if (!p || p.status === 'hecho') return null;
      return h('button.btn.yes', { type: 'button', onClick: () => {
        store.completeMission(id);
        sheet.refresh(); sheet.refreshFoot(); view?.love(12); sfx('save');
        toast('¡Misión cumplida!');
      } }, '¡Lo hicimos!');
    },
  });

  // One row per partner: portrait, hearts and a phrase. Only yours can be changed.
  function opinion(c, p) {
    const mine = c.id === store.get().me, n = p.ratings?.[c.id] ?? (mine ? p.rating : 0) ?? 0, says = p.says?.[c.id] || '';
    if (!mine && !n && !says) return null;
    return h('div.opinion',
      sprite(c.look, 48, c.name),
      h('div.grow',
        hearts(n || 0, mine ? { big: true, onSet: (k) => { store.rate(p.id, k); if (k) { view?.love(k * 2); sfx('heart'); } } } : { big: true }),
        mine ? h('input.say', { value: typing ?? says, placeholder: '«…»', 'aria-label': 'Tu frase', maxlength: 140, onInput: (e) => { typing = e.target.value; }, onChange: (e) => { typing = null; store.say(p.id, e.target.value.trim()); } })
          : says ? h('div.say', null, says) : null));
  }

  const unsub = store.subscribe(() => { if (document.activeElement?.classList.contains('say') && sheet.el.contains(document.activeElement)) return; sheet.refresh(); });
  sheet.onClose = () => { unsub(); view?.destroy(); };
  return sheet;
}

export function openPlace(placeId) {
  const sheet = openSheet({
    title: store.get().places[placeId]?.name || 'Sitio',
    render: () => {
      const list = store.memories().filter((p) => p.placeId === placeId);
      const pl = store.get().places[placeId];
      return [
        pl?.address ? h('p.muted', { style: { marginBottom: '14px' } }, pl.address) : null,
        h('div.list', list.map(memoryRow)),
        h('button.btn.yes.block', { type: 'button', style: { marginTop: '18px' }, onClick: () => nav.addPlan({ placeId }) }, '+ Otro plan aquí'),
      ];
    },
  });
  const unsub = store.subscribe(() => sheet.refresh());
  sheet.onClose = unsub;
  return sheet;
}
