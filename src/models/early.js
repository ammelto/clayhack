// The sculptors, and what they are given to do before the game is there. All of the page has to be fetched, read and begun first, which takes longer than most of the title does to sculpt: so the first thing that runs (start.js) has them
// begin at once, and the shelf (shelf.js) takes them over with whatever they have done by then. Nothing big may be imported here.
export const hire = () => new Worker(new URL('./sculptor.js', import.meta.url), { type: 'module' });
// How many sculpt at a time. In play the page and the game need their share; on the title nothing else is going on.
export const most = (all) => { const cores = globalThis.navigator?.hardwareConcurrency || 2; return Math.max(1, all ? Math.min(cores > 8 ? 8 : 6, cores - 1) : Math.min(3, cores - 2)); };

const AHEAD = 3;      // how many each has at hand: the page has no time to say what is next while it begins
const crew = { hands: [], left: [], given: [], done: [], broken: false };
function give() { for (const hand of [...crew.hands].sort((a, b) => a.has - b.has)) if (hand.has < AHEAD && crew.left.length) { const spec = crew.left.shift(); crew.given.push(spec); hand.has++; hand.w.postMessage({ spec }); } }
// The first in the list are the first to be made. told(part): how much of it there is, whenever something more is done.
export function begin(specs, told = () => {}) {
  if (!globalThis.Worker) return; crew.left.push(...specs); let made = 0;
  for (let n = Math.min(most(true), specs.length); n > 0; n--) { const w = hire(), hand = { w, has: 0 }; w.onmessage = ({ data }) => { hand.has--; crew.done.push(data); told(++made / specs.length); give(); }; w.onerror = () => { crew.broken = true; }; crew.hands.push(hand); }
  for (let i = 0; i < AHEAD; i++) give();
}
// Whoever takes them over gets everything, once: what is being made (given), what has come of it (done), and what nobody has begun (left).
export const handOver = () => ({ broken: crew.broken, ...Object.fromEntries(['hands', 'left', 'given', 'done'].map((k) => [k, crew[k].splice(0)])) });
