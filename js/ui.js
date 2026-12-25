// Tiny DOM helpers: element builder, sheets (full-screen pages with back-button support), toast, confirm.
import { spriteURL } from './pixel/sprites.js';
import { iconURL, heartURL } from './pixel/icons.js';
import { sfx } from './sound.js';

const PROPS = new Set(['value', 'checked', 'disabled', 'selected', 'type', 'min', 'max']);

export function h(tag, props, ...children) {
  if (props instanceof Node || Array.isArray(props) || typeof props === 'string' || typeof props === 'number') { children.unshift(props); props = null; }
  const [t, ...cls] = tag.split('.');
  const el = document.createElement(t || 'div');
  if (cls.length) el.className = cls.join(' ');
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'class') el.className = (el.className + ' ' + v).trim();
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k === 'ref') v(el);
    else if (PROPS.has(k)) el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false || c === '') continue;
    el.append(c instanceof Node ? c : String(c));
  }
  return el;
}

export const app = () => document.getElementById('app');

// Every drawing at the game's one size: 2 CSS pixels per drawn pixel (see js/scale.js).
export const sprite = (look, alt = '') => h('img.px', { src: spriteURL(look, 1, 'full'), width: 48, height: 64, alt, draggable: 'false' });
export const portrait = (look, alt = '') => h('img.px.face', { src: spriteURL(look, 1), width: 48, height: 48, alt, draggable: 'false' });
export const icon = (name, alt = '') => h('img.px', { src: iconURL(name, 1), width: 24, height: 24, alt, draggable: 'false' });
export const heart = (on = true) => h('img.px', { src: heartURL(on, 1), width: 18, height: 16, alt: '' });
// Any other drawing, from its size in drawn pixels.
export const pic = (src, w, ht, alt = '') => h('img.px', { src, width: w * 2, height: ht * 2, alt, draggable: 'false' });

export function hearts(n, { big = false, onSet } = {}) {
  const box = h('span.hearts' + (big ? '.big' : ''), { role: onSet ? 'radiogroup' : 'img', 'aria-label': `${n} de 5 corazones` });
  for (let i = 1; i <= 5; i++) {
    const img = heart(i <= n);
    if (onSet) box.append(h('button', { type: 'button', role: 'radio', 'aria-checked': String(i === n), 'aria-label': `${i} corazones`, onClick: () => onSet(i === n ? 0 : i) }, img));
    else box.append(img);
  }
  return box;
}

// ---------------------------------------------------------------- sheets
// Each sheet is one history entry, so the phone's back button closes it. Entries from an earlier
// page load (after a reload) carry another session id and are treated as "no sheet".
const stack = [];
const SID = Math.random().toString(36).slice(2);
history.replaceState({ sid: SID, sheet: 0 }, '');
const depthOf = (st) => (st && st.sid === SID ? st.sheet || 0 : 0);

export function openSheet({ title, render, foot, onClose, guard = null, className = '', top = false, tema = '' }) {
  const body = h('div.sheet-body');
  const footEl = h('div.sheet-foot');
  const titleEl = h('h2', null, title || '');
  const el = h('section.sheet' + (className ? '.' + className : ''), { role: 'dialog', 'aria-modal': 'true', 'aria-label': title || '', 'data-tema': tema || null },
    h('header.sheet-head',
      h('button.back', { type: 'button', 'aria-label': 'Volver', onClick: () => { sfx('back'); history.back(); } }, '←'),
      titleEl, top ? footEl : null),
    body, top ? null : footEl);
  const s = {
    el, body, footEl,
    setTitle(t) { titleEl.textContent = t; el.setAttribute('aria-label', t); },
    refresh() {
      const top = body.scrollTop;
      body.replaceChildren(...[render(s)].flat(Infinity).filter(Boolean));
      const f = foot ? [foot(s)].flat(Infinity).filter(Boolean) : [];
      footEl.replaceChildren(...f);
      footEl.hidden = !f.length;
      body.scrollTop = top;
    },
    refreshFoot() {
      const f = foot ? [foot(s)].flat(Infinity).filter(Boolean) : [];
      footEl.replaceChildren(...f);
      footEl.hidden = !f.length;
    },
    close() { s.guard = null; if (stack.includes(s)) history.back(); },
    onClose, guard,
  };
  stack.push(s);
  history.pushState({ sid: SID, sheet: stack.length }, '');
  app().append(el);
  s.refresh();
  return s;
}

export function closeAllSheets() {
  const n = stack.length;
  stack.forEach((s) => { s.guard = null; });
  if (n) history.go(-n);
}

window.addEventListener('popstate', () => {
  const depth = depthOf(history.state), top = stack[stack.length - 1];
  if (top && top.guard && stack.length === depth + 1) {   // unsaved work: stay until they decide
    history.pushState({ sid: SID, sheet: stack.length }, '');
    top.guard().then((ok) => { if (ok) top.close(); });
    return;
  }
  while (stack.length > depth) {
    const s = stack.pop();
    s.el.classList.add('closing');
    setTimeout(() => s.el.remove(), 180);
    s.onClose && s.onClose();
  }
});

export const topSheet = () => stack[stack.length - 1] || null;

// ---------------------------------------------------------------- toast & dialogs
let toastTimer;
export function toast(msg, ms = 2600) {
  document.querySelectorAll('.toast').forEach((t) => t.remove());
  const t = h('div.toast', { role: 'status' }, msg);
  app().append(t);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.remove(), ms);
}

export function confirmDialog({ title, text, yes = 'Sí', no = 'Cancelar', danger = false }) {
  return new Promise((resolve) => {
    const done = (v) => { bg.remove(); resolve(v); };
    const bg = h('div.dialog-bg', { onClick: (e) => e.target === bg && done(false) },
      h('div.dialog.panel', { role: 'alertdialog', 'aria-label': title },
        h('h3', null, title),
        text ? h('p', null, text) : h('div', { style: { height: '14px' } }),
        h('div.row',
          h('button.btn.grow', { type: 'button', onClick: () => done(false) }, no),
          h('button.btn.grow' + (danger ? '.primary' : '.yes'), { type: 'button', onClick: () => done(true) }, yes))));
    app().append(bg);
    bg.querySelector('.btn:last-child').focus();
  });
}

// ---------------------------------------------------------------- dates
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export function fmtDate(d, { year = true } = {}) {
  if (!d) return 'Algún día';
  const [y, m, day] = d.split('-').map(Number);
  return `${day} de ${MONTHS[m - 1]}` + (year ? ` de ${y}` : '');
}
export const monthLabel = (d) => { const [y, m] = d.split('-').map(Number); return `${MONTHS[m - 1]} ${y}`; };
export const MOMENTS = [['mañana', 'Mañana'], ['tarde', 'Tarde'], ['noche', 'Noche']];
export const momentName = (k) => (MOMENTS.find((m) => m[0] === k) || ['', ''])[1];
export const fmtNum = (n) => n.toLocaleString('es-ES');

// A soft click on every button that doesn't make its own sound.
document.addEventListener('pointerdown', (e) => { if (e.target.closest?.('button, .toggle')) sfx('step'); }, { passive: true });
