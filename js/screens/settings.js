// Ajustes: city, home, backup (export / import), reset.
import * as store from '../store.js';
import { h, icon, openSheet, toast, confirmDialog, closeAllSheets } from '../ui.js';
import { nav } from '../nav.js';
import { chooseCity } from './onboarding.js';

export function openSettings() {
  const sheet = openSheet({
    title: 'Ajustes',
    render: () => {
      const s = store.get();
      const nPlans = Object.keys(s.plans).length;
      return h('div.stack',
        h('section.panel', { style: { padding: '14px' } },
          h('p.label.muted', null, 'Vuestra ciudad'),
          h('h3', { style: { margin: '4px 0 2px' } }, s.city.name),
          h('p.muted', { style: { fontSize: '15px' } }, s.city.source === 'osm' ? 'Dibujada con datos de OpenStreetMap.' : 'Mapa de ejemplo.'),
          h('div.row.wrap', { style: { marginTop: '12px' } },
            h('button.btn.small', { type: 'button', onClick: async () => {
              sheet.close();
              await new Promise((r) => setTimeout(r, 220));
              nav.go('mapa');
              const ll = await nav.map.pick('Mueve el mapa hasta vuestra casa y pulsa Aquí.');
              if (ll) { store.update((st) => { st.home = { lat: ll[0], lon: ll[1] }; }); toast('Casa movida'); }
            } }, icon('casa', 20), 'Mover vuestra casa'),
            h('button.btn.small', { type: 'button', onClick: changeCity }, 'Cambiar de ciudad'))),
        h('section.panel', { style: { padding: '14px' } },
          h('p.label.muted', null, 'Copia de seguridad'),
          h('p', { style: { margin: '6px 0 12px', fontSize: '16px' } }, 'Todo se guarda en este navegador. Descargad una copia de vez en cuando; también sirve para pasar el mapa al móvil del otro.'),
          h('div.row.wrap',
            h('button.btn.small.yes', { type: 'button', onClick: exportFile }, 'Descargar copia'),
            h('label.btn.small', null, 'Cargar copia', h('input', { type: 'file', accept: '.json,application/json', hidden: true, onChange: importFile })))),
        h('section.panel', { style: { padding: '14px' } },
          h('p.label.muted', null, 'Pronto'),
          h('p', { style: { marginTop: '6px', fontSize: '16px' } }, 'Mapa compartido en tiempo real entre los dos móviles, fotos en los recuerdos, sellos y mapa del mundo para los viajes.')),
        h('button.btn.small.danger', { type: 'button', onClick: async () => {
          if (await confirmDialog({ title: '¿Borrar todo?', text: `Se borrarán ${nPlans} planes, la pandilla y el mapa de este navegador. No se puede deshacer. Descargad antes una copia si la queréis.`, yes: 'Borrar todo', danger: true })) {
            store.reset(); location.reload();
          }
        } }, 'Borrar todo'),
        h('p.muted.center', { style: { fontSize: '13px', marginTop: '20px' } }, 'Andanzas v1 · Datos del mapa: colaboradores de OpenStreetMap (ODbL) · Búsqueda: Nominatim'),
      );
    },
  });
  return sheet;
}

function exportFile() {
  const s = store.get();
  const names = store.couplePeople().map((p) => p.name).join('-').toLowerCase().normalize('NFD').replace(/[^a-z-]/g, '');
  const blob = new Blob([store.exportData()], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `andanzas-${names || 'copia'}-${store.today()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast('Copia descargada');
}

async function importFile(e) {
  const f = e.target.files[0];
  if (!f) return;
  try {
    const text = await f.text();
    const data = JSON.parse(text);
    const n = Object.keys(data.plans || {}).length;
    if (!(await confirmDialog({ title: '¿Cargar esta copia?', text: `Tiene ${n} planes. Sustituirá lo que hay ahora en este navegador.`, yes: 'Cargar' }))) return;
    store.importData(data);
    location.reload();
  } catch (err) {
    toast('Ese archivo no es una copia de Andanzas');
  }
}

async function changeCity() {
  if (!(await confirmDialog({ title: '¿Cambiar de ciudad?', text: 'Se dibujará un mapa nuevo. Vuestros planes no se borran; los que queden fuera del nuevo mapa seguirán en el diario.', yes: 'Elegir ciudad' }))) return;
  closeAllSheets();
  const city = await chooseCity({ canCancel: true });
  if (city) {
    store.update((s) => { s.city = city; s.home = { lat: city.lat, lon: city.lon }; });
    location.reload();
  }
}

export { exportFile, importFile };
