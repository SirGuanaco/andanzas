// The stamp album and the little party when you win one.
import { h, openSheet, app, topSheet } from '../ui.js';
import { stamps, newStamps, markSeen } from '../album.js';
import { propThumb } from '../studio/room.js';
import { propDef } from '../scene/props.js';
import { sfx } from '../sound.js';
import { nav } from '../nav.js';

const stamp = (x, cls = '') => h('div.stamp' + (x.got ? '.got' : '') + cls, { 'aria-label': x.name + (x.got ? '' : `, ${x.n} de ${x.goal}`) },
  h('div.pic', propThumb(x.prize)), h('b', null, x.name), x.got ? null : h('span', null, `${x.n}/${x.goal}`));

export function openAlbum() {
  const list = stamps(), got = list.filter((x) => x.got);
  markSeen(got);
  return openSheet({ tema: 'recuerdos', title: `Sellos ${got.length}/${list.length}`, className: 'album', render: () => h('div.stamps', [...list].sort((a, b) => b.got - a.got || b.n / b.goal - a.n / a.goal).map((x) => stamp(x))) });
}

let open = false;
export function celebrateStamps() {
  if (open || topSheet() || nav.busy()) return;
  const list = newStamps(); if (!list.length) return;
  open = true; markSeen(list); sfx('stamp');
  const close = () => { bg.remove(); open = false; };
  const bg = h('div.dialog-bg', { onClick: (e) => e.target === bg && close() }, h('div.dialog.panel.won', { role: 'alertdialog', 'aria-label': 'Sello nuevo' },
    h('h2', null, list.length > 1 ? '¡Sellos nuevos!' : '¡Sello nuevo!'), h('div.stamps', list.slice(0, 4).map((x) => stamp(x, '.pop'))),
    h('p', null, 'Para la casa: ' + list.slice(0, 4).map((x) => propDef(x.prize).name.toLowerCase()).join(', ')), h('button.btn.yes.block', { type: 'button', onClick: close }, '¡Bien!')));
  app().append(bg); bg.querySelector('.btn').focus();
}
