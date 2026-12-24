// Handing the game on: install it, send the link, or let another phone point at the QR.
import { h, icon, openSheet, toast } from '../ui.js';
import { qr } from '../pixel/qr.js';
import { canvas } from '../pixel/core.js';

export const APP_URL = ['localhost', '127.0.0.1'].includes(location.hostname) ? 'https://sirguanaco.github.io/andanzas/' : location.origin + location.pathname.replace(/index\.html$/, '');
export const inviteLink = (code) => (code ? `${APP_URL}?c=${code}` : APP_URL);

const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const installed = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
let ready = null;                 // the browser's own offer, kept for our button
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); ready = e; });
window.addEventListener('appinstalled', () => { ready = null; });
export const canInstall = () => !installed() && (!!ready || matchMedia('(pointer: coarse)').matches);

export async function install() {
  if (ready) { ready.prompt(); const { outcome } = await ready.userChoice.catch(() => ({})); if (outcome === 'accepted') ready = null; return; }
  const steps = ios ? [[icon('compartir'), 'Compartir'], ['+', 'Añadir a pantalla de inicio']] : [[icon('menu'), 'Menú del navegador'], ['+', 'Añadir a pantalla de inicio']];
  // The installed app starts afresh (always on iPhone), so an invitation's code has to travel by hand.
  const code = sessionStorage.getItem('andanzas.codigo');
  if (code) steps.push(['?', `Código: ${code.slice(0, 3)} ${code.slice(3)}`]);
  openSheet({ title: 'Instalar', render: () => [h('img.px.appicon', { src: 'icons/icon-192.png', alt: '' }), h('ol.steps', steps.map(([k, t]) => h('li.panel', h('b', null, k), t)))] });
}

export async function shareLink(url, text = 'Andanzas') {
  if (navigator.share) { try { await navigator.share({ title: 'Andanzas', text, url }); } catch { /* changed their mind */ } return; }
  try { await navigator.clipboard.writeText(url); toast('Enlace copiado'); } catch { toast(url); }
}

export function qrImage(url) {
  const m = qr(url), n = m.length, [cv, x] = canvas(n + 8, n + 8);
  x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, n + 8, n + 8); x.fillStyle = '#2A1F2D';
  m.forEach((r, y) => r.forEach((on, c) => on && x.fillRect(c + 4, y + 4, 1, 1)));
  return h('img.px.qr', { src: cv.toDataURL(), alt: `QR: ${url}`, width: (n + 8) * (n > 34 ? 6 : 8) });
}

export function openQR(url = APP_URL) {
  openSheet({
    title: 'Compartir',
    render: () => h('div.stack.center', h('div.panel.qrbox', qrImage(url), h('div.walk', { 'aria-hidden': 'true' }))),
    foot: () => [h('button.btn.yes', { type: 'button', onClick: () => shareLink(url) }, navigator.share ? 'Enviar enlace' : 'Copiar enlace'), canInstall() ? h('button.btn', { type: 'button', onClick: install }, 'Instalar') : null],
  });
}
