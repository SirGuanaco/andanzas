// Taller: everything the two of you have made, and a file to pass it on to other people.
import * as store from '../store.js';
import { h, icon, openSheet, toast, confirmDialog } from '../ui.js';
import { lazyScene } from '../scene/lazy.js';
import { PROPS, CATS } from '../scene/props.js';
import { openRoom, propThumb } from './room.js';
import { openDraw, copyOf } from './draw.js';
import { pickImage, frameImage } from './crop.js';
import { pixURL, trim } from './pixelate.js';
import { cleanPack } from '../clean.js';
import { sfx } from '../sound.js';
import { shareFile } from '../share.js';

const OBJ_SIZES = [['Pequeño', 16, 16, 12], ['Mediano', 32, 32, 18], ['Grande', 48, 48, 28]];

export function editRoom(room = null) {
  let name = room?.name || '';
  openRoom({
    stage: room?.stage || null, venue: 'cafe', seed: 1 + Math.floor(Math.random() * 900), title: room?.name || 'Nuevo local',
    foot2: () => h('input.input.grow', { value: name, placeholder: 'Nombre', 'aria-label': 'Nombre del local', maxlength: 30, onInput: (e) => { name = e.target.value; } }),
    onSave: (stage) => { store.saveStuff({ ...(room ? { id: room.id } : {}), kind: 'room', name: name.trim() || 'Local', stage }); toast('Guardado'); },
  });
}
export async function objectFromPhoto(onSaved) {
  const src = await pickImage(); if (!src) return;
  const px = await frameImage(src, { title: 'Objeto', sizes: OBJ_SIZES, object: true, okLabel: 'Usar' });
  const t = px && trim(px); if (t) openDraw({ from: t, onSaved });
}

export function openStudio() {
  let picking = false, choosing = null, cat = 'comida';
  const sheet = openSheet({
    title: 'Taller',
    render: () => {
      const rooms = store.rooms(), objs = store.objects();
      if (picking) return [h('div.filters', CATS.filter(([k]) => k !== 'gente').map(([k, t]) => h('button.toggle', { type: 'button', 'aria-pressed': String(cat === k), onClick: () => { cat = k; sheet.refresh(); } }, t))),
        h('div.propgrid', Object.values(PROPS).filter((d) => d.cat === cat && Math.max(d.w, d.h) <= 50).map((d) => h('button', { type: 'button', 'aria-label': d.name, title: d.name, onClick: () => { picking = false; sheet.refresh(); openDraw({ from: copyOf(d.id) }); } }, h('img.px', { src: propThumb(d.id), alt: '' })))),
        h('button.btn.small.ghost', { type: 'button', onClick: () => { picking = false; sheet.refresh(); } }, 'Cancelar')];
      const card = (x, img) => h('button' + (choosing?.has(x.id) ? '.on' : ''), { type: 'button', 'aria-label': x.name, 'aria-pressed': choosing ? String(choosing.has(x.id)) : null, onClick: () => { if (choosing) { choosing.has(x.id) ? choosing.delete(x.id) : choosing.add(x.id); sheet.refresh(); } else x.kind === 'room' ? editRoom(x) : openDraw({ item: x }); } }, img, h('span', null, x.name));
      return [
        h('div.head', h('h3', null, 'Locales'), h('button.btn.small.yes', { type: 'button', onClick: () => editRoom() }, '+ Local')),
        rooms.length ? h('div.patgrid.wide', rooms.map((r) => card(r, lazyScene({ stage: r.stage, moment: 'tarde', cast: [] })))) : h('button.bigadd', { type: 'button', 'aria-label': 'Nuevo local', onClick: () => editRoom() }, icon('casa', 48)),
        h('div.head', h('h3', null, 'Objetos')),
        h('div.row.wrap', h('button.btn.small.yes', { type: 'button', onClick: () => openDraw() }, icon('taller', 20), 'Dibujar'), h('button.btn.small', { type: 'button', onClick: () => objectFromPhoto() }, icon('camara', 20), 'De una foto'), h('button.btn.small', { type: 'button', onClick: () => { picking = true; sheet.refresh(); } }, 'Copiar uno')),
        objs.length ? h('div.propgrid.named', objs.map((x) => card(x, h('img.px', { src: pixURL(x, 2), alt: '' })))) : null,
      ];
    },
    foot: () => {
      if (picking) return null;
      if (choosing) return [h('button.btn', { type: 'button', onClick: () => { choosing = null; sheet.refresh(); } }, 'Cancelar'), h('button.btn.danger', { type: 'button', disabled: !choosing.size, onClick: async () => { if (await confirmDialog({ title: `¿Borrar ${choosing.size}?`, text: '', yes: 'Borrar', danger: true })) { [...choosing].forEach(store.deleteStuff); choosing = null; sheet.refresh(); } } }, 'Borrar'), h('button.btn.yes', { type: 'button', disabled: !choosing.size, onClick: send }, 'Enviar')];
      return [h('button.btn', { type: 'button', onClick: receive }, 'Abrir archivo'), store.rooms().length + store.objects().length ? h('button.btn', { type: 'button', onClick: () => { choosing = new Set(); sheet.refresh(); } }, 'Elegir') : null];
    },
  });
  async function send() {
    const all = store.get().stuff, ids = new Set(choosing);
    // A place takes along the objects of yours that are in it; photos stay at home.
    for (const id of choosing) for (const p of all[id].stage?.props || []) if (p.id.startsWith('u:') && all[p.id.slice(2)]) ids.add(p.id.slice(2));
    const stuff = [...ids].map((id) => { const { by, ...x } = all[id]; if (x.stage) x.stage = { ...x.stage, props: x.stage.props.filter((p) => !p.id.startsWith('p:')) }; return x; });
    await shareFile(new Blob([JSON.stringify({ app: 'andanzas', pack: 1, stuff })], { type: 'application/json' }), 'andanzas-creaciones.json');
    choosing = null; sheet.refresh();
  }
  function receive() {
    const inp = h('input', { type: 'file', accept: '.json,application/json' });
    inp.addEventListener('change', async () => {
      let list = null; try { const f = inp.files[0]; if (f.size < 3e6) list = cleanPack(JSON.parse(await f.text())); } catch { /* not a pack */ }
      if (!list) { toast('Ese archivo no vale'); return; }
      if (!(await confirmDialog({ title: `¿Añadir ${list.length} ${list.length === 1 ? 'creación' : 'creaciones'}?`, text: list.map((x) => x.name).slice(0, 6).join(', '), yes: 'Añadir' }))) return;
      const map = Object.fromEntries(list.map((x) => [x.id, store.uid()]));
      for (const x of list) { if (x.stage) x.stage.props.forEach((p) => { if (p.id.startsWith('u:') && map[p.id.slice(2)]) p.id = 'u:' + map[p.id.slice(2)]; }); store.saveStuff({ ...x, id: map[x.id], createdAt: Date.now() }); }
      sfx('win'); toast('Añadido al taller');
    });
    inp.click();
  }
  sheet.onClose = store.subscribe(() => sheet.refresh());
  return sheet;
}
