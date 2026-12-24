// Photos of a memory: kept only as pixel art.
import * as store from '../store.js';
import { h, openSheet, toast, confirmDialog } from '../ui.js';
import { pickImage, frameImage } from '../studio/crop.js';
import { pixURL } from '../studio/pixelate.js';
import { hangInHouse } from './house.js';

export const photoURL = (f, scale = 2) => pixURL(f, scale);
const SIZES = [['Fino', 128, 96, 40], ['Medio', 96, 72, 32], ['Gordo', 64, 48, 20]];

export async function addPhoto(planId) {
  if (store.photosOf(planId).length >= 8) { toast('Ocho fotos por recuerdo'); return null; }
  const src = await pickImage(); if (!src) return null;
  const px = await frameImage(src, { sizes: SIZES }); if (!px) return null;
  return store.savePhoto({ planId, ...px });
}

export function viewPhoto(id) {
  const f = store.get().photos[id]; if (!f) return;
  const plan = store.get().plans[f.planId];
  const sheet = openSheet({
    title: plan?.title || 'Foto',
    render: () => h('div.bigphoto', h('div.polaroid.big', h('img.px', { src: photoURL(f, 4), alt: plan?.title || '' }))),
    foot: () => [
      h('button.btn', { type: 'button', onClick: async () => { if (await confirmDialog({ title: '¿Borrar la foto?', text: '', yes: 'Borrar', danger: true })) { store.deletePhoto(id); sheet.close(); } } }, 'Borrar'),
      h('button.btn.yes', { type: 'button', onClick: () => { sheet.close(); setTimeout(() => hangInHouse(id), 230); } }, 'Colgar en casa'),
    ],
  });
}
