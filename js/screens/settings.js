// Ajustes: your code, your worlds, sound, a downloadable copy.
import * as store from '../store.js';
import * as cloud from '../cloud.js';
import { h, icon, openSheet, toast, confirmDialog } from '../ui.js';
import { nav } from '../nav.js';
import { openLegal } from './legal.js';
import { canInstall, install, inviteLink, openQR, shareLink } from './share-app.js';
import { soundPrefs, setSound, sfx } from '../sound.js';
import { openMusic } from './music.js';
import { cleanCopy } from '../clean.js';
import { shareFile } from '../share.js';

export function openSettings() {
  const sheet = openSheet({
    title: 'Ajustes',
    render: () => {
      const s = store.get();
      const me = cloud.myProfile();
      return h('div.stack',
        me ? h('section.panel.codecard',
          h('p.label.muted', null, 'Tu código'),
          h('div.code', null, cloud.showCode(me.code)),
          h('div.row', h('button.btn.small.yes', { type: 'button', onClick: () => shareLink(inviteLink(me.code), `Te espero en Andanzas. Mi código: ${cloud.showCode(me.code)}`) }, 'Compartir'), h('button.btn.small', { type: 'button', onClick: () => openQR(inviteLink(me.code)) }, 'QR'), canInstall() ? h('button.btn.small', { type: 'button', onClick: install }, 'Instalar') : null)) : null,

        me ? h('button.btn.block', { type: 'button', onClick: () => { sheet.close(); setTimeout(() => nav.openWorlds(), 220); } }, icon('mundo'), 'Mundos') : null,

        s.world ? h('button.btn.block', { type: 'button', onClick: () => nav.openWorld() }, icon('pincel'), s.world.name || 'Mundo') : null,

        h('button.btn.block', { type: 'button', onClick: () => (nav.trial ? nav.leaveTrial() : nav.startTrial()) }, icon('girar'), nav.trial ? 'Volver a mi partida' : 'Ver desde el principio'),

        h('section.panel', { style: { padding: '14px' } },
          h('p.label.muted', null, 'Sonido'),
          h('div.seg', { style: { marginTop: '10px' } }, [['sfx', 'Efectos'], ['music', 'Música']].map(([k, n]) => { const on = soundPrefs()[k] && !soundPrefs().mute; return h('button.toggle', { type: 'button', 'aria-pressed': String(on), onClick: () => { setSound(k, !on); if (k === 'sfx') sfx('win'); sheet.refresh(); } }, n); })),
          h('div.row', { style: { marginTop: '10px' } }, h('button.btn.small', { type: 'button', onClick: openMusic }, icon('musica'), 'Banda sonora'))),

        h('section.panel', { style: { padding: '14px' } },
          h('p.label.muted', null, 'Copia'),
          h('div.row.wrap', { style: { marginTop: '10px' } },
            h('button.btn.small', { type: 'button', onClick: exportFile }, 'Descargar'),
            h('button.btn.small', { type: 'button', onClick: importFile }, 'Cargar'))),

        h('div.row.wrap', { style: { justifyContent: 'center', marginTop: '20px' } },
          h('button.btn.small.ghost', { type: 'button', onClick: openLegal }, 'Privacidad'),
          nav.trial ? null : h('button.btn.small.ghost.danger', { type: 'button', onClick: removeAndanza }, store.us('Borrar Andanza', 'Borrar mundo')),
          nav.trial ? null : h('button.btn.small.ghost.danger', { type: 'button', onClick: removeAccount }, 'Borrar cuenta')),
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
    const n = store.importData(d); toast(n ? '¡Todo dentro!' : 'Ya estaba todo');
  });
  inp.click();
}
async function removeAndanza() {
  const s = store.get(), names = store.couplePeople().map((p) => p.name).join(' y ');
  if (!(await confirmDialog({ title: store.us(`¿Borrar la Andanza de ${names}?`, '¿Borrar tu mundo?'), text: store.us('Se borra para los dos: planes, fotos, pandilla y mapa. No se puede recuperar.', 'Planes, fotos, pandilla y mapa. No se puede recuperar.'), yes: 'Borrar', danger: true }))) return;
  try { await cloud.wipeAndanza(s.aid); localStorage.removeItem('andanzas.aid'); location.reload(); } catch (e) { console.warn(e); toast('Sin conexión'); }
}
export async function removeAccount() {
  if (!(await confirmDialog({ title: '¿Borrar tu cuenta?', text: 'Se borran tu perfil, tu código y tu mundo. Las Andanzas en pareja se quedan para la otra persona: si quieres borrarlas, hazlo antes.', yes: 'Borrar', danger: true }))) return;
  try { await cloud.deleteAccount(); Object.keys(localStorage).filter((k) => k.startsWith('andanzas.')).forEach((k) => localStorage.removeItem(k)); location.reload(); } catch (e) { console.warn(e); toast('Sin conexión'); }
}
