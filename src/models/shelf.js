// Finished models, made once and copied. get() answers at once with a model, or null while it is being sculpted.
import { sculpted } from 'claymation/kit';
import { toned } from './form/figure.js';
import { build, modelKey } from './registry.js';
export { modelKey as keyOf };

const AHEAD = 2;      // a sculptor has the next one at hand, or would stand idle until the page has time to say what it is
const done = new Map(), waiting = new Map(), hands = [];
let first = [], later = [], all = false, broken = false, hushed = false;
function finish(key, { pieces, tones, made, less } = {}) {
  const w = waiting.get(key); if (!w) return;
  waiting.delete(key);
  const model = pieces ? sculpted({ from: pieces }, () => toned({ from: tones, made, less }, () => build(w.spec))) : build(w.spec);
  done.set(key, model);
  for (const f of w.then) f(model);
}
// How many sculpt at a time. In play the page and the game need their share; on the title nothing else is going on (busier).
const most = () => { const cores = navigator.hardwareConcurrency || 2; return Math.max(1, all ? Math.min(6, cores - 1) : Math.min(3, cores - 2)); };
function hire() {
  const w = new Worker(new URL('./sculptor.js', import.meta.url), { type: 'module' }), hand = { w, has: 0 };
  w.onmessage = ({ data }) => { hand.has--; give(); finish(data.key, data); };
  w.onerror = () => { broken = true; first = []; later = []; for (const key of [...waiting.keys()]) finish(key); };     // no workers: sculpt here
  hands.push(hand);
}
// Whoever has the least to do gets the next one.
function give() {
  if (broken) { const keys = [...first, ...later]; first = []; later = []; setTimeout(() => keys.forEach((key) => finish(key))); return; }
  const n = most(); while (hands.length > n) { const i = hands.findIndex((h) => !h.has); if (i < 0) break; hands.splice(i, 1)[0].w.terminate(); }
  for (;;) {
    const key = first[0] ?? later[0]; if (key === undefined) return; let hand = hands.slice(0, n).reduce((a, b) => (a && a.has <= b.has ? a : b), null);
    if ((!hand || hand.has) && hands.length < n) { hire(); hand = hands[hands.length - 1]; } if (hand.has >= AHEAD) return;
    (first.length ? first : later).shift(); const { spec } = waiting.get(key); hand.has++; hand.w.postMessage({ key, spec });
  }
}
// ready(model) is called later, only if get() returned null. What somebody is waiting for is made first: whoever says what to do with it, or asks a second time. The rest is only made ahead of time.
export function get(spec, ready) {
  const key = modelKey(spec), have = done.get(key);
  if (have) return have;
  const w = waiting.get(key);
  if (w) { if (ready) w.then.push(ready); const i = hushed ? -1 : later.indexOf(key); if (i >= 0) { later.splice(i, 1); first.push(key); } return null; }
  waiting.set(key, { spec, then: ready ? [ready] : [] }); (ready && !hushed ? first : later).push(key); give();
  return null;
}
// What is asked for in here is not to be seen yet, and can wait until the rest is there. Whoever asks for it again when it is has it made next.
export function ahead(f) { const was = hushed; hushed = true; try { return f(); } finally { hushed = was; } }
export const want = (spec) => new Promise((ok) => { const m = get(spec, ok); if (m) ok(m); });
export const busy = () => waiting.size;
// On the title, more of them are at work.
export function busier(on) { if (all === on) return; all = on; give(); }
