// Open containers in the real page: const b = await import('/test/browser-box.js'); await b.chest() or b.sack().
// Debug games are never saved.
import * as d from './browser-debug.js';
import { until } from './browser-play.js';
const g = () => window.clayhack, say = async (a) => { await until(() => g().session?.ask); g().session.answer(a); g().dialogs.close(); await until(() => g().session?.ask); };
const THINGS = ['3 potions of healing', '2 scrolls of light', 'ruby', 'helmet', '7 apples', 'long sword', 'spellbook of sleep', 'wand of digging', 'ring of conflict'];
const settled = () => until(() => g().box.el?.isConnected && !g().box.busy, 8000), names = (l) => l.map((i) => i.text);
export const state = () => ({ on: g().loot.on, turn: g().state.status.time, box: g().box.now && names(g().box.now.contents), pack: g().box.now && names(g().box.now.pack), said: d.messages(4) });
export async function act(what) { g().box.go(what(g().box.now)); await until(() => !g().box.busy || !g().loot.on, 8000); return state(); }
async function fill() { for (;;) { const free = (n) => n.pack.find((i) => !/^[a-d]$/.test(i.key) && i.key !== n.letter); if (!g().box.now || !free(g().box.now)) return state(); await act((n) => ({ put: free(n) })); } }
// A container on the floor (chest, large box, ice box), with some things in it.
export async function chest(kind = 'chest', things = THINGS, trap = 'untrapped') {
  await d.start({ role: 'Valkyrie' }); await d.wish(`empty unlocked ${trap} ${kind}`); await d.keys('i'); const it = g().session.ask.items.find((i) => i.thing?.name === kind); await say({ picks: null });
  await say({ key: 'd' }); await say({ key: it.key }); for (const t of things) await d.wish(t); await say({ key: '#' }); g().session.answer({ name: 'loot' }); await settled(); return fill();
}
export async function sack(kind = 'sack', things = THINGS) {
  await d.start({ role: 'Valkyrie' }); await d.wish(`empty ${kind}`); await d.keys('i'); const it = g().session.ask.items.find((i) => /sack|bag/.test(i.thing?.name)); await say({ picks: null });
  for (const t of things) await d.wish(t); await say({ key: 'a' }); g().session.answer({ key: it.key }); await settled(); return fill();
}
