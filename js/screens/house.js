// Your house: a room you decorate together, and the door to the workshop, the stamps and the rest.
import * as store from '../store.js';
import { h, pic, openSheet, toast } from '../ui.js';
import { nav } from '../nav.js';
import { SceneView } from '../scene/view.js';
import { propDef } from '../scene/props.js';
import { artURL, artSize } from '../pixel/art.js';
import { momentNow } from '../map/render.js';
import { openRoom } from '../studio/room.js';
import { openStudio } from '../studio/studio.js';
import { stamps, lockOf } from '../album.js';
import { sfx } from '../sound.js';

const cast = () => store.castOf(store.pets().slice(0, 3).map((p) => p.id));
const scene = (out) => ({ stage: out ? store.yardStage() : store.houseStage(), venue: 'salon', moment: momentNow(), weather: '', cast: cast() });

export function decorate(out = false) {
  const list = stamps();
  return openRoom({ stage: out ? store.yardStage() : store.houseStage(), side: out ? 'out' : 'in', cast: cast(), moment: momentNow(), title: out ? 'Fuera' : 'Dentro', templates: false, lock: (id) => lockOf(id, list), onSave: (stage) => { (out ? store.setYard : store.setHouse)(stage); toast('¡Qué bien queda!'); } });
}

export function openHouse() {
  let out = false; const view = new SceneView(scene(out));
  const sheet = openSheet({
    title: store.us('Vuestra casa', 'Tu casa'), className: 'house',
    render: () => {
      view.update(scene(out));
      const st = stamps(), got = st.filter((x) => x.got).length, tile = (ic, name, go, extra) => h('button.tile.panel', { type: 'button', onClick: go }, h('span.art', pic(artURL(ic), ...artSize(ic))), h('b', null, name), extra ? h('span.chip', null, extra) : null);
      return [h('div.scenebox', view.el), h('div.seg.sides', [['Dentro', false], ['Fuera', true]].map(([name, v]) => h('button.toggle', { type: 'button', 'aria-pressed': String(out === v), onClick: () => { out = v; sheet.refresh(); } }, name))), h('div.tiles',
        tile('casa', 'Decorar', () => decorate(out)),
        tile('taller', 'Taller', openStudio),
        tile('sellos', 'Sellos', () => nav.openAlbum(), `${got}/${st.length}`),
        tile('mundo', 'Mundo', () => nav.openWorld()),
        tile('dado', store.us('¿Qué hacemos?', '¿Qué hago?'), () => nav.openRoulette()),
        tile('diario', store.today().slice(0, 4), () => nav.openRecap()))];
    },
  });
  const unsub = store.subscribe(() => sheet.refresh());
  sheet.onClose = () => { unsub(); view.destroy(); };
  return sheet;
}

// Finds a gap on the wall for a photo.
export function hangInHouse(photoId) {
  const stage = JSON.parse(JSON.stringify(store.houseStage())), id = 'p:' + photoId, d = propDef(id); if (!d) return;
  if (stage.props.some((p) => p.id === id)) { toast('Ya está colgada'); openHouse(); return; }
  const wall = stage.props.map((p) => [p, propDef(p.id)]).filter(([, q]) => q && q.h);
  // Bought pictures make room for yours.
  const swap = (p) => ['cuadro', 'abstracto', 'retrato', 'poster'].includes(p.id);
  const cover = (p, q, x, y) => Math.max(0, Math.min(x + d.w / 2, p.x + q.w / 2) - Math.max(x - d.w / 2, p.x - q.w / 2)) * Math.max(0, Math.min(y, p.y) - Math.max(y - d.h, p.y - q.h));
  let best = null;
  for (let x = d.w / 2 + 3; x <= 176 - d.w / 2 - 3; x += 4) for (const y of [36, 42, 48]) {
    if (y - d.h < 1) continue;
    const over = wall.reduce((a, [p, q]) => a + cover(p, q, x, y) * (swap(p) ? 0.05 : 1), 0) + Math.abs(x - 88) * 0.1;
    if (!best || over < best[0]) best = [over, x, y];
  }
  if (best) stage.props = stage.props.filter((p) => { const q = propDef(p.id); return !(swap(p) && q && cover(p, q, best[1], best[2]) > 0); });
  stage.props.push({ id, x: Math.round(best ? best[1] : 88), y: best ? best[2] : 48 });
  store.setHouse(stage); sfx('place'); openHouse();
}
