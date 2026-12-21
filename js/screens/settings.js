// Ajustes: your code, your Andanzas, city and home, a downloadable copy.
import * as store from '../store.js';
import * as cloud from '../cloud.js';
import { h, icon, sprite, openSheet, toast, confirmDialog, closeAllSheets } from '../ui.js';
import { nav } from '../nav.js';
import { heartURL } from '../pixel/icons.js';
import { chooseCity } from './onboarding.js';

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

        h('button.btn.small', { type: 'button', onClick: exportFile }, 'Descargar copia'),
        h('p.muted.center', { style: { fontSize: '13px', marginTop: '20px' } }, 'Mapa: © colaboradores de OpenStreetMap (ODbL)'),
      );
    },
  });
  sheet.onClose = store.subscribe(() => sheet.refresh());
  return sheet;
}

function exportFile() {
  const names = store.couplePeople().map((p) => p.name).join('-').toLowerCase().normalize('NFD').replace(/[^a-z-]/g, '');
  const blob = new Blob([store.exportData()], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `andanzas-${names || 'copia'}-${store.today()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

async function changeCity() {
  if (!(await confirmDialog({ title: '¿Cambiar de ciudad?', text: '', yes: 'Cambiar' }))) return;
  closeAllSheets();
  const city = await chooseCity({ canCancel: true });
  if (city) store.setCity(city);
}
