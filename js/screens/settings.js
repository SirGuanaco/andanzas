// Ajustes: your code, your Andanzas, city and home, a downloadable copy.
import * as store from '../store.js';
import * as cloud from '../cloud.js';
import { h, icon, sprite, openSheet, toast, confirmDialog, closeAllSheets } from '../ui.js';
import { nav } from '../nav.js';
import { heartURL } from '../pixel/icons.js';
import { chooseCity } from './onboarding.js';
import { openLegal } from './legal.js';
import { soundPrefs, setSound, sfx } from '../sound.js';
import { cleanCopy } from '../clean.js';
import { shareFile } from '../share.js';

export function openSettings() {
  const sheet = openSheet({
    title: 'Ajustes',
    render: () => {
      const s = store.get();
      const me = cloud.myProfile();
      const list = nav.andanzas();
      return h('div.stack',
        me ? h('section.panel.codecard',
          h('p.label.muted', null, 'Tu código'),
          h('div.code', null, cloud.showCode(me.code)),
          h('button.btn.small', { type: 'button', onClick: async () => { try { await navigator.clipboard.writeText(me.code); toast('Copiado'); } catch { toast(cloud.showCode(me.code)); } } }, 'Copiar')) : null,

        h('section.panel', { style: { padding: '14px' } },
          h('p.label.muted', null, list.length > 1 ? 'Vuestras Andanzas' : 'Andanza'),
          h('div.list', { style: { marginTop: '8px' } }, list.map((a) => {
            const other = a.members.find((x) => x !== s.me);
            const p = a.profiles?.[other] || {};
            return h('button.item' + (a.id === s.aid ? '.panel' : ''), { type: 'button', style: { width: '100%' }, onClick: () => a.id !== s.aid && nav.switchAndanza(a.id) },
              p.look ? sprite(p.look, 40) : null, h('div.grow', h('div.t', null, p.name || '…'), h('div.s', null, a.city?.name || '')),
              a.id === s.aid ? h('img.px', { src: heartURL(true, 2), width: 18, height: 16, alt: '' }) : null);
          })),
          h('button.btn.small', { type: 'button', style: { marginTop: '10px' }, onClick: () => { sheet.close(); setTimeout(() => nav.newAndanza(), 220); } }, '+ Nueva Andanza')),

        h('section.panel', { style: { padding: '14px' } },
          h('p.label.muted', null, s.city?.name || ''),
          h('div.row.wrap', { style: { marginTop: '10px' } },
            h('button.btn.small', { type: 'button', onClick: async () => {
              sheet.close();
              await new Promise((r) => setTimeout(r, 220));
              nav.go('mapa');
              const ll = await nav.map.pick('Pulsa Aquí');
              if (ll) { store.setHome(ll[0], ll[1]); toast('Casa movida'); }
            } }, icon('casa', 20), 'Mover casa'),
            h('button.btn.small', { type: 'button', onClick: changeCity }, 'Cambiar de ciudad'))),

        h('section.panel', { style: { padding: '14px' } },
          h('p.label.muted', null, 'Sonido'),
          h('div.seg', { style: { marginTop: '10px' } }, [['sfx', 'Efectos'], ['music', 'Música']].map(([k, n]) => h('button.toggle', { type: 'button', 'aria-pressed': String(soundPrefs()[k]), onClick: () => { setSound(k, !soundPrefs()[k]); if (k === 'sfx') sfx('win'); sheet.refresh(); } }, n)))),

        h('section.panel', { style: { padding: '14px' } },
          h('p.label.muted', null, 'Copia'),
          h('div.row.wrap', { style: { marginTop: '10px' } },
            h('button.btn.small', { type: 'button', onClick: exportFile }, 'Descargar'),
            h('button.btn.small', { type: 'button', onClick: importFile }, 'Cargar'))),

        h('div.row.wrap', { style: { justifyContent: 'center', marginTop: '20px' } },
          h('button.btn.small.ghost', { type: 'button', onClick: openLegal }, 'Privacidad'),
          h('button.btn.small.ghost.danger', { type: 'button', onClick: removeAndanza }, 'Borrar Andanza'),
          h('button.btn.small.ghost.danger', { type: 'button', onClick: removeAccount }, 'Borrar cuenta')),
        h('p.muted.center', { style: { fontSize: '13px' } }, 'Mapas © ', h('a', { href: 'https://www.openstreetmap.org/copyright', target: '_blank', rel: 'noopener' }, 'OpenStreetMap')),
      );
    },
  });
  sheet.onClose = store.subscribe(() => sheet.refresh());
  return sheet;
}

function exportFile() {
  const names = store.couplePeople().map((p) => p.name).join('-').toLowerCase().normalize('NFD').replace(/[^a-z-]/g, '');
  shareFile(new Blob([store.exportData()], { type: 'application/json' }), `andanzas-${names || 'copia'}-${store.today()}.json`);
}
function importFile() {
  const inp = h('input', { type: 'file', accept: '.json,application/json' });
  inp.addEventListener('change', async () => {
    let d = null; try { const f = inp.files[0]; if (f.size < 4e7) d = cleanCopy(JSON.parse(await f.text())); } catch { /* not a copy */ }
    if (!d) { toast('Ese archivo no vale'); return; }
    if (!(await confirmDialog({ title: `¿Añadir ${d.plans.length} planes?`, text: '', yes: 'Añadir' }))) return;
    const n = store.importData(d); toast(n ? '¡Todo dentro!' : 'Ya lo teníais todo');
  });
  inp.click();
}
async function removeAndanza() {
  const s = store.get(), names = store.couplePeople().map((p) => p.name).join(' y ');
  if (!(await confirmDialog({ title: `¿Borrar la Andanza de ${names}?`, text: 'Se borra para los dos: planes, fotos, pandilla y mapas. No se puede recuperar.', yes: 'Borrar', danger: true }))) return;
  try { await cloud.wipeAndanza(s.aid); localStorage.removeItem('andanzas.aid'); location.reload(); } catch (e) { console.warn(e); toast('Sin conexión'); }
}
export async function removeAccount() {
  if (!(await confirmDialog({ title: '¿Borrar tu cuenta?', text: 'Se borran tu perfil y tu código, y dejas de poder entrar. Vuestras Andanzas se quedan para la otra persona: si quieres borrarlas, hazlo antes.', yes: 'Borrar', danger: true }))) return;
  try { await cloud.deleteAccount(); Object.keys(localStorage).filter((k) => k.startsWith('andanzas.')).forEach((k) => localStorage.removeItem(k)); location.reload(); } catch (e) { console.warn(e); toast('Sin conexión'); }
}

async function changeCity() {
  if (!(await confirmDialog({ title: '¿Cambiar de ciudad?', text: '', yes: 'Cambiar' }))) return;
  closeAllSheets();
  const city = await chooseCity({ canCancel: true });
  if (city) store.setCity(city);
}
