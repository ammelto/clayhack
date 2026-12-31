// Finished models, made once and copied. get() answers at once with a model, or null while it is being sculpted.
import { sculpted } from 'claymation/kit';
import { toned } from './form/figure.js';
import { build, modelKey } from './registry.js';
export { modelKey as keyOf };

const done = new Map(), waiting = new Map(), hands = [];
let next = 0;
function finish(key, { pieces, tones, made, less } = {}) {
  const w = waiting.get(key); if (!w) return;
  waiting.delete(key);
  const model = pieces ? sculpted({ from: pieces }, () => toned({ from: tones, made, less }, () => build(w.spec))) : build(w.spec);
  done.set(key, model);
  for (const f of w.then) f(model);
}
function worker() {
  if (!hands.length) for (let i = 0; i < Math.min(3, Math.max(1, (navigator.hardwareConcurrency || 2) - 2)); i++) {
    const w = new Worker(new URL('./sculptor.js', import.meta.url), { type: 'module' });
    w.onmessage = ({ data }) => finish(data.key, data);
    w.onerror = () => { for (const key of [...waiting.keys()]) finish(key); };     // no workers: sculpt here
    hands.push(w);
  }
  return hands[next++ % hands.length];
}
// ready(model) is called later, only if get() returned null.
export function get(spec, ready) {
  const key = modelKey(spec), have = done.get(key);
  if (have) return have;
  const w = waiting.get(key);
  if (w) { if (ready) w.then.push(ready); return null; }
  waiting.set(key, { spec, then: ready ? [ready] : [] });
  worker().postMessage({ key, spec });
  return null;
}
export const want = (spec) => new Promise((ok) => { const m = get(spec, ok); if (m) ok(m); });
export const busy = () => waiting.size;
