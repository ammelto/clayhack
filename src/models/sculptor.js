// The sculptor's own worker: it does the slow carving (carve.js), so a new monster never makes the game stutter. What it made on an earlier visit it only has to fetch (larder.js).
import { carve } from './carve.js';
import { larder } from './larder.js';
import { modelKey } from './registry.js';

const kept = larder(self.location.href);
async function make(key, spec) { const had = await kept.get(key); if (had) return had; const m = await carve(spec); kept.put(key, m); return m; }
let last = Promise.resolve();      // one after the other
self.onmessage = ({ data: { spec, key = modelKey(spec) } }) => {      // whoever asks before the page is there does not know yet what it is called (early.js)
  last = last.then(async () => {
  try {
    const m = await make(key, spec), move = m.pieces.flatMap((p) => [...Object.values(p.attributes).map((a) => a.buffer), p.index.buffer]).concat(m.tones.map((t) => t.buffer), (m.less || []).flatMap((l) => (l || []).map((a) => a.buffer)));
    self.postMessage({ key, ...m }, [...new Set(move)]);
  } catch (e) { self.postMessage({ key, error: String(e) }); }
}); };
