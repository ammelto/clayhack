// The sculptor's own worker: it does the slow carving (carve.js), so a new monster never makes the game stutter.
import { carve } from './carve.js';

let last = Promise.resolve();      // one after the other
self.onmessage = ({ data: { key, spec } }) => { last = last.then(async () => {
  try {
    const m = await carve(spec), move = m.pieces.flatMap((p) => [...Object.values(p.attributes).map((a) => a.buffer), p.index.buffer]).concat(m.tones.map((t) => t.buffer), (m.less || []).flatMap((l) => (l || []).map((a) => a.buffer)));
    self.postMessage({ key, ...m }, [...new Set(move)]);
  } catch (e) { self.postMessage({ key, error: String(e) }); }
}); };
