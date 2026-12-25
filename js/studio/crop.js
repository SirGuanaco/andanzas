// Choose a photo and frame it: drag to move, pinch or slide to zoom, and see it turn into pixels.
import { h, openSheet, toast, confirmDialog } from '../ui.js';
import { canvas } from '../pixel/core.js';
import { drawPixels } from '../scene/props.js';
import { loadImage, pixelate } from './pixelate.js';
import { sfx } from '../sound.js';

// The one-time reminder before the first picture.
async function agreed() {
  if (localStorage.getItem('andanzas.fotos')) return true;
  const ok = await confirmDialog({ title: 'Sube solo imágenes tuyas o con permiso', text: 'La foto se convierte en píxeles aquí mismo. El original no sale del móvil.', yes: 'Vale' });
  if (ok) localStorage.setItem('andanzas.fotos', '1');
  return ok;
}
export async function pickImage() {
  if (!(await agreed())) return null;
  const file = await new Promise((resolve) => {
    const inp = h('input', { type: 'file', accept: 'image/*', style: { display: 'none' } });
    inp.addEventListener('change', () => { resolve(inp.files[0] || null); inp.remove(); });
    inp.addEventListener('cancel', () => { resolve(null); inp.remove(); });
    document.body.append(inp); inp.click();
  });
  if (!file) return null;
  try { return await loadImage(file); } catch { toast('No se puede abrir esa imagen'); return null; }
}

// sizes: [[label, w, h, colours]…]; object: offers removing the background. Resolves pixels or null.
export function frameImage(src, { title = 'Foto', sizes, object = false, okLabel = 'Guardar' }) {
  return new Promise((resolve) => {
    let si = object ? 1 : 0, cut = object ? 34 : 0, result = null, done = false;
    const [cv, ctx] = canvas(sizes[si][1], sizes[si][2]);
    cv.className = 'cropper'; const K = object ? 6 : 2;     // CSS pixels per drawn pixel: objects are framed under a magnifier
    const ar = () => sizes[si][1] / sizes[si][2];
    const base = () => (src.width / src.height > ar() ? { w: src.height * ar(), h: src.height } : { w: src.width, h: src.width / ar() });
    let z = 1, cx = src.width / 2, cy = src.height / 2, raf = 0;
    const box = () => { const b = base(), w = b.w / z, ht = b.h / z; cx = Math.max(w / 2, Math.min(src.width - w / 2, cx)); cy = Math.max(ht / 2, Math.min(src.height - ht / 2, cy)); return { x: cx - w / 2, y: cy - ht / 2, w, h: ht }; };
    const render = () => {
      raf = 0; const [, w, ht, colors] = sizes[si];
      result = pixelate(src, box(), { w, h: ht, colors, dither: object ? 0 : 14, cut });
      cv.width = w; cv.height = ht; cv.style.width = w * K + 'px'; cv.style.height = ht * K + 'px'; ctx.clearRect(0, 0, w, ht); drawPixels(ctx, 0, 0, w, ht, result.pal, result.px);
    };
    const draw = () => { if (!raf) raf = requestAnimationFrame(render); };
    const pts = new Map(); let last = null;
    cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); last = null; });
    cv.addEventListener('pointermove', (e) => {
      if (!pts.has(e.pointerId)) return;
      const old = pts.get(e.pointerId), r = cv.getBoundingClientRect(), b = box();
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) { const [p, q] = [...pts.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (last) setZ(z * (d / last)); last = d; return; }
      cx -= ((e.clientX - old[0]) * b.w) / r.width; cy -= ((e.clientY - old[1]) * b.h) / r.height; draw();
    });
    const up = (e) => { pts.delete(e.pointerId); last = null; };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', (e) => { e.preventDefault(); setZ(z * (e.deltaY < 0 ? 1.12 : 0.89)); }, { passive: false });
    const slider = h('input.range', { type: 'range', min: 100, max: 600, value: 100, 'aria-label': 'Acercar', onInput: (e) => { z = e.target.value / 100; draw(); } });
    function setZ(v) { z = Math.max(1, Math.min(6, v)); slider.value = z * 100; draw(); }

    const sheet = openSheet({
      title, className: 'framing',
      render: () => [
        h('div.cropbox' + (object ? '.checker' : ''), { style: { minHeight: Math.max(...sizes.map((s) => s[2])) * K + 28 + 'px' } }, cv), slider,
        h('div.seg', { style: { justifyContent: 'center', marginTop: '12px' } }, sizes.map(([n], i) => h('button.toggle', { type: 'button', 'aria-pressed': String(i === si), onClick: () => { si = i; draw(); sheet.refresh(); } }, n))),
        object ? h('label.field', { style: { marginTop: '16px' } }, h('span.label', null, 'Quitar fondo'), h('input.range', { type: 'range', min: 0, max: 90, value: cut, onInput: (e) => { cut = +e.target.value; draw(); } })) : null,
      ],
      top: true, foot: () => h('button.btn.small.yes', { type: 'button', onClick: () => { render(); done = true; sfx('shutter'); sheet.close(); setTimeout(() => resolve(result), 230); } }, okLabel),
      onClose: () => { if (!done) resolve(null); },
    });
    render();
  });
}
