// Records tunes away from the main thread.
import { record } from './band.js';
onmessage = (e) => { try { const out = record(e.data); postMessage({ id: e.data, out }, out.map((x) => x.buffer)); } catch (err) { postMessage({ id: e.data, error: String(err) }); } };
