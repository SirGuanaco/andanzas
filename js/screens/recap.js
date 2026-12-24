// "Vuestro año": the year in figures and scenes, and a poster to send.
import * as store from '../store.js';
import { h, icon, sprite, openSheet, fmtNum } from '../ui.js';
import { nav } from '../nav.js';
import { typeName, iconURL, heartURL } from '../pixel/icons.js';
import { sceneCanvas } from '../scene/stage.js';
import { memoryRow } from './diary.js';
import { shareFile } from '../share.js';

function sum(year) {
  const s = store.get(), list = store.memories().filter((p) => (p.date || '').startsWith(year)), by = (f) => { const o = {}; for (const p of list) for (const k of [f(p)].flat()) if (k) o[k] = (o[k] || 0) + 1; return Object.entries(o).sort((a, b) => b[1] - a[1]); };
  const best = [...list].sort((a, b) => store.ratingOf(b) - store.ratingOf(a) || (b.people.length - a.people.length))[0];
  return { list, best, types: by((p) => p.type), places: by((p) => p.placeId).filter(([id]) => s.places[id]), people: by((p) => p.people).filter(([id]) => s.people[id]), towns: by((p) => s.places[p.placeId]?.town), months: Array.from({ length: 12 }, (_, i) => list.filter((p) => +p.date.slice(5, 7) === i + 1).length) };
}

export function openRecap() {
  const years = [...new Set(store.memories().map((p) => (p.date || '').slice(0, 4)).filter(Boolean))].sort().reverse();
  let year = years[0] || store.today().slice(0, 4);
  const sheet = openSheet({
    title: 'Vuestro año', className: 'recap',
    render: () => {
      const s = store.get(), r = sum(year), max = Math.max(1, ...r.months), top = r.places[0], pal = r.people[0];
      return [
        years.length > 1 ? h('div.filters', years.map((y) => h('button.toggle', { type: 'button', 'aria-pressed': String(y === year), onClick: () => { year = y; sheet.refresh(); } }, y))) : null,
        h('section.big', h('b', null, r.list.length), h('span', null, r.list.length === 1 ? 'plan' : 'planes'), h('img.px', { src: heartURL(true, 4), alt: '' })),
        h('div.bars', { role: 'img', 'aria-label': 'Planes por mes: ' + r.months.join(', ') }, r.months.map((n, i) => h('div', h('i', { style: { height: `${Math.round((n / max) * 84)}px` } }), h('span', null, 'EFMAMJJASOND'[i])))),
        r.best ? h('div', h('p.label.month.muted', null, 'El mejor'), memoryRow(r.best)) : null,
        h('div.facts2',
          r.types[0] ? h('div.panel', h('img.px', { src: iconURL(r.types[0][0], 4), alt: '' }), h('b', null, typeName(r.types[0][0])), h('span', null, `× ${r.types[0][1]}`)) : null,
          top ? h('button.panel', { type: 'button', onClick: () => nav.openPlace(top[0]) }, h('img.px', { src: iconURL('mapa', 4), alt: '' }), h('b', null, s.places[top[0]].name), h('span', null, `× ${top[1]}`)) : null,
          pal ? h('button.panel', { type: 'button', onClick: () => nav.openPerson(pal[0]) }, sprite(s.people[pal[0]].look, 48), h('b', null, s.people[pal[0]].name), h('span', null, `× ${pal[1]}`)) : null,
          r.towns.length > 1 ? h('button.panel', { type: 'button', onClick: () => nav.openWorld() }, h('img.px', { src: iconURL('mundo', 4), alt: '' }), h('b', null, `${r.towns.length} ciudades`)) : null),
      ];
    },
    foot: () => (years.length ? h('button.btn.yes', { type: 'button', onClick: () => poster(year) }, icon('postal', 24), 'Compartir') : null),
  });
  return sheet;
}

const font = async () => { try { await Promise.all([document.fonts.load('700 40px Cifras, "Pixelify Sans"', 'a0'), document.fonts.load('16px Silkscreen')]); } catch { /* falls back */ } };
async function poster(year) {
  await font();
  const r = sum(year), cv = document.createElement('canvas'), c = cv.getContext('2d'); cv.width = 1080; cv.height = 1350; c.imageSmoothingEnabled = false; c.textAlign = 'center';
  c.fillStyle = '#F7CF4A'; c.fillRect(0, 0, 1080, 1350); c.fillStyle = '#F2BE38'; for (let y = 0; y < 1350; y += 48) for (let x = (y / 48) % 2 ? 24 : 0; x < 1080; x += 48) c.fillRect(x, y, 12, 12);
  const box = (x, y, w, hh, col) => { c.fillStyle = '#2A1F2D'; c.fillRect(x, y + 12, w, hh); c.fillRect(x - 9, y - 9, w + 18, hh + 18); c.fillStyle = col; c.fillRect(x, y, w, hh); };
  c.fillStyle = '#2A1F2D'; c.font = '700 104px Cifras, "Pixelify Sans", sans-serif'; c.fillText(`Nuestro ${year}`, 540, 140);
  if (r.best) { box(100, 200, 880, 640, '#fff'); c.drawImage(sceneCanvas(store.sceneOf(r.best)), 100, 200, 880, 640); }
  const facts = [[fmtNum(r.list.length), 'planes'], [fmtNum(r.places.length), 'sitios'], r.towns.length > 1 ? [r.towns.length, 'ciudades'] : [fmtNum(r.people.length), 'personas']];
  facts.forEach(([n, t], i) => { const x = 100 + i * 304; box(x, 900, 272, 210, '#FFF6E3'); c.fillStyle = '#E05A4F'; c.font = '700 110px Cifras, "Pixelify Sans", sans-serif'; c.fillText(String(n), x + 136, 1010); c.fillStyle = '#2A1F2D'; c.font = '34px Silkscreen, monospace'; c.fillText(t, x + 136, 1076); });
  c.font = '700 54px Cifras, "Pixelify Sans", sans-serif'; c.fillText(store.couplePeople().map((p) => p.name).join(' y '), 540, 1220); c.font = '28px Silkscreen, monospace'; c.fillText('Andanzas', 540, 1290);
  cv.toBlob((b) => shareFile(b, `andanzas-${year}.png`), 'image/png');
}
