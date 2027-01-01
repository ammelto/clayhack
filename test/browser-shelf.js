// Finished pieces of made-up games, for trying the stand and the storeroom in the real page: const s = await import('/test/browser-shelf.js'); await s.fill();
// puts all of MADE there, for as long as the page is open. Nothing that is kept in the browser is touched.
import { dungeon } from './dungeon.js';
import { Trophy } from '../src/view/sculpture/trophy.js';
import { keepsake } from '../src/view/keepsake.js';
import { fresh } from '../src/view/keeps.js';

const line = new MessageChannel(), turn = () => new Promise((r) => { line.port1.onmessage = r; line.port2.postMessage(0); });      // a page that nobody looks at has its timers held back
// [the class, as NetHack says it, how it ended, the game]. The oldest first.
export const MADE = [['Valkyrie', 'burst', { main: 1 }], ['Wizard', 'glazed', { main: 50, mines: 8, sokoban: 4, quest: 7, fort: 1, vlad: 3, planes: 5, seed: 21 }], ['Tourist', 'burst', { main: 2, seed: 5 }], ['Samurai', 'cracked', { main: 12, mines: 4, sokoban: 4, seed: 11 }], ['Healer', 'burst', { main: 1, seed: 20 }], ['Priest', 'burst', { main: 3, seed: 3 }], ['Ranger', 'cracked', { main: 7, seed: 8 }], ['Rogue', 'burst', { main: 2, seed: 30 }], ['Knight', 'glazed', { main: 4, mines: 3, seed: 12 }]];
const MASSIVE = /[?&]shelf=massive/.test(globalThis.location?.search), MANY = /[?&]shelf=many/.test(globalThis.location?.search);      // massive: the largest game there is was the last one. many: seven times as many, for a long storeroom
const labelled = (fate, n) => ({ name: NAMES[n % NAMES.length], points: 37 * (n % 9 + 3) ** 2 * (fate === 'glazed' ? 90 : 4), end: fate === 'glazed' ? 'ascended' : ['killed by a newt', 'killed by a falling rock trap', 'petrified by a cockatrice corpse'][n % 3] });
const NAMES = ['Clay', 'Wilma', 'Tumble', 'Ash', 'Kilner'], MODEL = { Valkyrie: 'valkyrie', Wizard: 'wizard', Tourist: 'tourist', Samurai: 'samurai', Healer: 'healer', Priest: 'priest', Ranger: 'ranger', Rogue: 'rogue', Knight: 'knight' };
export async function make([role, fate, game], n) {
  const { m, atlas } = dungeon({ seed: n + 2, ...game }); m.pages.unshift({ title: '', lines: ["Wiz's attributes:", '', 'Background:', ` You were a Beginner, a level ${fate === 'burst' ? 2 : 14} female human ${role}.`, ` You were level ${fate === 'burst' ? 2 : 14} with a maximum of 26 hit points when you ${fate === 'glazed' ? 'ascended' : 'died'}.`] }); if (fate === 'glazed') m.pages.push({ title: '', lines: ['Achievements:', '', 'You ascended.'] });
  const t = new Trophy({ m, atlas }); await t.start(); const until = performance.now() + 20000; while (!t.cave.built && performance.now() < until) await turn(); let out; for (const go = keepsake(t); !out;) { const { done, value } = go.next(); if (done) out = value; else await turn(); } t.done(); return { id: `sample-${n}`, piece: out, about: { id: `sample-${n}`, who: MODEL[role], kin: { race: 'human', gender: 'female', align: 'neutral' }, xl: fate === 'burst' ? 2 : 14, fate, step: 1, floors: game.main, size: out.size } };
}
// Made once, they are in a store of their own ('clayhack-samples'), so that the next look does not have to wait for them. again: make them anew.
const store = async (mode, f) => { const db = await new Promise((ok, no) => { const r = indexedDB.open('clayhack-samples', 1); r.onupgradeneeded = () => r.result.createObjectStore('made'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); return new Promise((ok) => { const t = db.transaction('made', mode), q = f(t.objectStore('made')); t.oncomplete = () => { db.close(); ok(q.result); }; }); };
export async function fill({ list = MADE, told = () => {}, again = false, times = MANY ? 7 : 1 } = {}) {
  const set = window.clayhack.titleSet, made = []; for (const [n, one] of list.entries()) { const key = JSON.stringify(one); let p = again ? null : await store('readonly', (s) => s.get(key)); if (!p) { p = await make(one, n); await store('readwrite', (s) => s.put(p, key)); } made.push(p); told(p); }
  if (MASSIVE) made.push(...made.splice(1, 1)); const all = []; for (let t = 0; t < times; t++) for (const [n, p] of made.entries()) { const id = `${p.id}-${t}`; fresh(id, p.piece); all.push({ ...p.about, ...labelled(p.about.fate, t * made.length + n), id }); }
  const real = set.pieces; set.pieces = () => [...all, ...real()]; if (document.body.dataset.screen === 'title' && !set.seat) { set.hide(); set.show(); } return all.length;
}
