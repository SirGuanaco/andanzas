// "Vuestro año": the year in figures and scenes, and a poster to send.
import * as store from '../store.js';
import { h, icon, heart, sprite, openSheet, fmtNum } from '../ui.js';
import { nav } from '../nav.js';
import { typeName } from '../pixel/icons.js';
import { sceneCanvas } from '../scene/stage.js';
import { memoryRow } from './diary.js';
import { canvas, rect, INK } from '../pixel/core.js';
import { loadFonts, pixelText } from '../pixel/text.js';
import { frame, fit, sendBig, PAPER } from './postcard.js';

function sum(year) {
  const s = store.get(), list = store.memories().filter((p) => (p.date || '').startsWith(year)), by = (f) => { const o = {}; for (const p of list) for (const k of [f(p)].flat()) if (k) o[k] = (o[k] || 0) + 1; return Object.entries(o).sort((a, b) => b[1] - a[1]); };
  const best = [...list].sort((a, b) => store.ratingOf(b) - store.ratingOf(a) || (b.people.length - a.people.length))[0];
  return { list, best, types: by((p) => p.type), places: by((p) => p.placeId).filter(([id]) => s.places[id]), people: by((p) => p.people).filter(([id]) => s.people[id]), towns: by((p) => s.places[p.placeId]?.town), months: Array.from({ length: 12 }, (_, i) => list.filter((p) => +p.date.slice(5, 7) === i + 1).length) };
}

export function openRecap() {
  const years = [...new Set(store.memories().map((p) => (p.date || '').slice(0, 4)).filter(Boolean))].sort().reverse();
  let year = years[0] || store.today().slice(0, 4);
  const sheet = openSheet({ tema: 'recuerdos',
    title: store.us('Vuestro año', 'Tu año'), className: 'recap',
    render: () => {
      const s = store.get(), r = sum(year), max = Math.max(1, ...r.months), top = r.places[0], pal = r.people[0];
      return [
        years.length > 1 ? h('div.filters', years.map((y) => h('button.toggle', { type: 'button', 'aria-pressed': String(y === year), onClick: () => { year = y; sheet.refresh(); } }, y))) : null,
        h('section.big', h('b', null, r.list.length), h('span', null, r.list.length === 1 ? 'plan' : 'planes'), heart()),
        h('div.bars', { role: 'img', 'aria-label': 'Planes por mes: ' + r.months.join(', ') }, r.months.map((n, i) => h('div', h('i', { style: { height: `${Math.round((n / max) * 42) * 2}px` } }), h('span', null, 'EFMAMJJASOND'[i])))),
        r.best ? h('div', h('p.label.month.muted', null, 'El mejor'), memoryRow(r.best)) : null,
        h('div.facts2',
          r.types[0] ? h('div.panel', icon(r.types[0][0]), h('b', null, typeName(r.types[0][0])), h('span', null, `× ${r.types[0][1]}`)) : null,
          top ? h('button.panel', { type: 'button', onClick: () => nav.openPlace(top[0]) }, icon('mapa'), h('b', null, s.places[top[0]].name), h('span', null, `× ${top[1]}`)) : null,
          pal ? h('button.panel', { type: 'button', onClick: () => nav.openPerson(pal[0]) }, sprite(s.people[pal[0]].look), h('b', null, s.people[pal[0]].name), h('span', null, `× ${pal[1]}`)) : null,
          r.towns.length > 1 ? h('button.panel', { type: 'button', onClick: () => nav.openWorld() }, icon('mundo'), h('b', null, `${r.towns.length} ciudades`)) : null),
      ];
    },
    foot: () => (years.length ? h('button.btn.yes', { type: 'button', onClick: async () => sendBig(await poster(year), 6, `andanzas-${year}.png`) }, icon('postal'), 'Compartir') : null),
  });
  return sheet;
}

export async function poster(year) {
  await loadFonts();
  const r = sum(year), [cv, c] = canvas(200, 250);
  rect(c, 0, 0, 200, 250, '#F7CF4A'); for (let y = 2; y < 250; y += 10) for (let x = (y % 20) === 2 ? 2 : 7; x < 200; x += 10) rect(c, x, y, 2, 2, '#F2BE38');
  pixelText(c, `${store.us('Nuestro', 'Mi')} ${year}`, 100, 28, 'cartel', INK, 'center');
  if (r.best) { frame(c, 12, 38, 176, 128, INK); c.drawImage(sceneCanvas(store.sceneOf(r.best)), 12, 38); }
  const facts = [[fmtNum(r.list.length), 'planes'], [fmtNum(r.places.length), 'sitios'], r.towns.length > 1 ? [r.towns.length, 'ciudades'] : [fmtNum(r.people.length), 'personas']];
  facts.forEach(([n, t], i) => { const x = 12 + i * 61; frame(c, x, 175, 54, 38, PAPER); pixelText(c, n, x + 27, 197, 'cartel', '#E5574B', 'center'); pixelText(c, t, x + 27, 208, 'mini', INK, 'center'); });
  pixelText(c, fit(store.couplePeople().map((p) => p.name).join(' y '), 'fuerte', 176), 100, 230, 'fuerte', INK, 'center'); pixelText(c, 'Andanzas', 100, 242, 'mini', INK, 'center');
  return cv;
}
