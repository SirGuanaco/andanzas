// A memory (or mission) in full, and the list of memories at one place.
import * as store from '../store.js';
import { h, icon, sprite, hearts, openSheet, closeAllSheets, toast, confirmDialog, fmtDate, momentName } from '../ui.js';
import { nav } from '../nav.js';
import { typeName } from '../pixel/icons.js';
import { sceneURL } from '../pixel/scenes.js';
import { memoryRow } from './diary.js';

export function openPlan(id) {
  const sheet = openSheet({
    title: 'Recuerdo',
    render: (sheet) => {
      const s = store.get(), p = s.plans[id];
      if (!p) { setTimeout(() => sheet.close(), 0); return h('p', null, 'Este plan ya no existe.'); }
      const done = p.status === 'hecho';
      sheet.setTitle(done ? 'Recuerdo' : 'Misión');
      const place = s.places[p.placeId];
      const who = [...store.couplePeople(), ...p.people.map((x) => s.people[x]).filter(Boolean)];
      sheet.body.style.padding = '0';
      return [
        h('div.scenebox', h('img.px', { src: sceneURL({ type: p.type, moment: p.moment, ...store.sceneCast(p) }, 3), alt: `Escena: ${typeName(p.type)}` })),
        h('div.stack', { style: { padding: '16px' } },
          !done ? h('span.chip', { style: { background: 'var(--yellow)' } }, icon('mision', 16), 'Misión pendiente') : null,
          h('h1', { style: { fontSize: '27px' } }, p.title),
          h('div.facts',
            h('span.chip', null, icon(p.type, 16), typeName(p.type)),
            h('span.chip', null, fmtDate(p.date) + (p.date ? ' · ' + momentName(p.moment).toLowerCase() : ''))),
          place ? h('button.item.panel', { type: 'button', onClick: () => { closeAllSheets(); setTimeout(async () => { if (!(await nav.map.focusPlace(place.id))) toast('Este sitio queda fuera de vuestro mapa'); }, 200); } },
            icon('mapa', 32),
            h('div.grow', h('div.t', null, place.name), h('div.s', null, place.address || 'Ver en el mapa')),
            h('span', { 'aria-hidden': 'true' }, '→')) : null,
          h('p.label', { style: { marginTop: '20px' } }, done ? 'Quiénes fuisteis' : 'Quiénes vais'),
          h('div.castrow', who.map((x) => h('button.who', { type: 'button', style: { border: 0, background: 'none', padding: 0 }, onClick: () => nav.openPerson(x.id) }, sprite(x.look, 48), x.name))),
          done && p.rating ? h('div', null, h('p.label', { style: { margin: '18px 0 4px' } }, 'Qué tal fue'), hearts(p.rating, { big: true })) : null,
          p.note ? h('div', null, h('p.label', { style: { margin: '18px 0 6px' } }, done ? 'Para recordar' : 'Notas'), h('div.note', null, p.note)) : null,
          h('div.row.wrap', { style: { marginTop: '24px' } },
            h('button.btn.small', { type: 'button', onClick: () => nav.addPlan({ plan: p }) }, 'Editar'),
            done ? h('button.btn.small', { type: 'button', onClick: () => nav.addPlan({ plan: p, again: true }) }, 'Volver a ir') : null,
            h('button.btn.small.danger', { type: 'button', onClick: async () => {
              if (await confirmDialog({ title: '¿Borrar este plan?', text: `«${p.title}» desaparecerá del diario y del mapa. No se puede deshacer.`, yes: 'Borrar', danger: true })) {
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
        sheet.refresh();
        toast('¡Misión cumplida! Ahora es un recuerdo');
      } }, '¡Lo hicimos!');
    },
  });
  const unsub = store.subscribe(() => sheet.refresh());
  sheet.onClose = unsub;
  return sheet;
}

export function openPlace(placeId) {
  const sheet = openSheet({
    title: store.get().places[placeId]?.name || 'Sitio',
    render: () => {
      const list = store.memories().filter((p) => p.placeId === placeId);
      const pl = store.get().places[placeId];
      return [
        h('p.muted', { style: { marginBottom: '14px' } }, `${pl?.address || ''}`),
        h('div.list', list.map(memoryRow)),
        h('button.btn.yes.block', { type: 'button', style: { marginTop: '18px' }, onClick: () => nav.addPlan({ placeId }) }, '+ Otro plan aquí'),
      ];
    },
  });
  const unsub = store.subscribe(() => sheet.refresh());
  sheet.onClose = unsub;
  return sheet;
}
