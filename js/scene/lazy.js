// Scene thumbnails drawn one at a time, so long lists open at once and fill in.
import { h } from '../ui.js';
import { hasURL } from '../pixel/core.js';
import { sceneURL, sceneKey } from './stage.js';

const queue = [];
let busy = false;
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
function next() {
  const job = queue.shift();
  if (!job) { busy = false; return; }
  if (job.img.isConnected || job.tries++ > 3) { if (job.img.isConnected) { job.img.src = sceneURL(job.o, 1); job.img.classList.remove('wait'); } setTimeout(next, 0); } else { queue.push(job); setTimeout(next, 30); }
}
// A window onto the scene: the size is always the same, CSS decides how much of it is seen.
export function lazyScene(o, cls = '') {
  if (hasURL(sceneKey(o), 1)) return h('span.crop' + cls, h('img.px', { src: sceneURL(o, 1), alt: '' }));
  const img = h('img.px.wait', { src: BLANK, alt: '' });
  queue.push({ img, o, tries: 0 });
  if (!busy) { busy = true; setTimeout(next, 0); }
  return h('span.crop' + cls, img);
}
