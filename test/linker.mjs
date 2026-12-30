// Packs made-up games (madeup.mjs) and opens them again, on threads of its own so that many can be tried in little time.
//   links([{ seed, levels, style, most }]) gives, for each of them, what `check` says about the link
import { createHash } from 'node:crypto';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { pack, unpack } from '../src/game/run.js';

const pair = (o) => `${o.x},${o.y}`, sorted = (l) => [...l].sort(), alike = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
// What there is of each kind of mark, as words that can be compared.
export const marks = (deeds, order) => {
  const all = order.flatMap((l) => { const d = deeds.get(l); return d ? [[l, d]] : []; }), of = (f) => sorted(all.flatMap(([l, d]) => f(d).map((s) => `${l}:${s}`)));
  return { glaze: of((d) => d.glaze.map(String)), red: of((d) => d.scars.filter((s) => s.how === 'red').map(pair)), yellow: of((d) => d.scars.filter((s) => s.how === 'yellow').map(pair)), firsts: of((d) => d.firsts.map((f) => `${f.name} ${f.letter} ${f.color}`)), fell: of((d) => d.firsts.map((f) => `${f.name} ${pair(f)}`)), taken: of((d) => d.taken.map((t) => `${pair(t)} ${t.item}`)) };
};
// The words of a run as the first way of packing keeps them, which has none of the stone's margins, nor the names of others in the list of high scores.
const words = (run) => { const { m, who } = unpack(pack({ ...run, atlas: null }, 99999).code); return JSON.stringify([m, who]); };
// What came back as it was, by the names that lost() goes by. `odd`: things that must never happen.
export function compare(run, back) {
  const a = run.atlas, b = back.atlas, A = marks(a.deeds, a.order), B = marks(b.deeds, b.order), level = (f) => a.order.every((l) => b.get(l) && f(a.get(l), b.get(l))), odd = [], within = (few, many) => few.every((v) => many.includes(v));
  if (!alike(a.order, b.order) || a.seed !== b.seed) odd.push('other levels'); if (!level((p, q) => p.name === q.name && p.style === q.style)) odd.push('other names'); if (!alike(A.red, B.red)) odd.push('red scars'); if (!within(B.glaze, A.glaze) || !within(B.yellow, A.yellow) || !within(B.firsts, A.firsts)) odd.push('marks that never were');
  if (words(run) !== JSON.stringify([back.m, back.who])) odd.push('words');
  return { odd, glaze: alike(A.glaze, B.glaze), edge: level((p, q) => p.squares.every((k, i) => !k === !q.squares[i])), land: level((p, q) => alike(p.squares, q.squares)), spots: alike(A.fell, B.fell), firsts: alike(A.firsts, B.firsts), floor: level((p, q) => alike(p.items, q.items)) && alike(A.taken, B.taken), yellow: alike(A.yellow, B.yellow) };
}
// All that there is in a run, in a few letters.
export const print = (run) => { const { atlas: a, m, who } = run; return createHash('sha256').update(JSON.stringify([m.text, m.pages, who, a.seed, a.order.map((l) => { const { name, style, squares, items } = a.get(l); return [l, name, style, [...squares].join(), [...items].join()]; }), marks(a.deeds, a.order)])).digest('hex'); };
export function links(jobs) {
  const todo = jobs.map((j, i) => [i, j]), out = [];
  return Promise.all(Array.from({ length: Math.min(6, jobs.length) }, () => new Promise((done, fail) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: { linker: true } }), next = () => { const j = todo.shift(); if (j) w.postMessage(j); else { w.terminate(); done(); } }; w.on('message', ([i, o]) => { out[i] = o; next(); }); w.on('error', fail); next(); }))).then(() => out);
}

if (!isMainThread && workerData?.linker) {
  const { madeUp } = await import('./madeup.mjs'), { engine } = await import('./player.mjs'), { open, seal } = await import('../src/game/run.js'), { facts } = await import('../src/game/facts.js'), made = new Map();
  parentPort.on('message', async ([i, { seed, most, ...how }]) => {
    try {
      const key = JSON.stringify([seed, how]); if (!made.has(key)) { made.clear(); made.set(key, (await madeUp(seed, how)).run); } const run = made.get(key), at = performance.now(), { code, left } = await seal(run, most, engine), took = performance.now() - at, back = await open(code, engine);
      parentPort.postMessage([i, { seed, levels: run.atlas.order.length, code, left, back: back.left, took, ...compare(run, back), card: JSON.stringify(facts(unpack(code, { maps: false }))) === JSON.stringify(facts(back)) }]);
    } catch (e) { parentPort.postMessage([i, { seed, error: e.stack }]); }
  });
}
