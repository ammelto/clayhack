// Piles, bills and things to read, in the real page: const p = await import('/test/browser-pile.js'); await p.pile(); or p.dust(), p.grave(), p.shop().
// Debug games are never saved.
import * as d from './browser-debug.js';
import { until } from './browser-play.js';
const g = () => window.clayhack, nap = (ms) => new Promise((r) => setTimeout(r, ms));
export const say = async (a) => { await until(() => g().session?.ask); g().session.answer(a); await nap(40); await until(() => g().session?.ask); };
const THINGS = ['long sword', '3 potions of healing', '2 scrolls of light', '7 apples'];
export const state = () => ({ ask: g().session?.ask?.kind, turn: g().state.status.time, pile: g().pile.now?.items.map((i) => i.text), said: d.messages(5) });
// Drops these things next to the stairs, steps off, and back on.
export async function pile(things = THINGS, { on = null, options } = {}) {
  await d.start({ role: 'Valkyrie', pettype: 'none', ...options }); if (!on) await say({ key: 'h' }); else if (on !== 'stairs') { await say({ key: 'h' }); await d.wish(on); }
  for (const t of things) { const had = new Set((await pack()).map((i) => i.key)); await d.wish(t); const it = (await pack()).find((i) => !had.has(i.key)); if (it) { await say({ key: 'd' }); await say({ key: it.key }); g().dialogs.close(); } }
  await say({ key: 'l' }); await say({ key: 'h' }); if (things.length > 4) await say({ key: ',' }); await until(() => g().pile.now, 3000); await nap(900); return state();
}
async function pack() { await until(() => g().session?.ask?.kind === 'command'); g().session.answer({ key: 'i' }); await until(() => g().session?.ask?.bag); const items = g().session.ask.items.filter((i) => i.key); g().session.answer({ picks: null }); g().dialogs.close(); await until(() => g().session?.ask?.kind === 'command'); return items; }
// Goes shopping in Minetown, picks up two things, and asks to pay. See test/bill.test.js.
export async function shop(count = 2) {
  await d.start({ role: 'Valkyrie', pettype: 'none' }); const menu = async () => { await until(() => g().session?.ask?.kind === 'menu'); const it = g().session.ask.items.find((i) => i.pick && i.text.replace(/^[\s*]+/, '').startsWith('minetn')); await say({ picks: [{ index: it.index, count: -1 }] }); };
  g().session.answer({ key: '\x16' }); await until(() => g().session?.ask?.kind === 'line'); g().session.answer({ text: '?' }); await menu(); g().dialogs.close(); await say({ key: '\x06' }); await d.wish('3 cursed potions of object detection'); await d.wish('4000 gold pieces'); await say({ key: 'q' }); await say({ key: 'e' }); while (g().session.ask.kind !== 'command') await say({ key: '\x1b' });
  const c = [...g().state.cells.values()].filter((o) => o.thing), by = (x, y) => c.some((o) => o.x === x && o.y === y), spots = c.filter((o) => by(o.x + 1, o.y) && by(o.x - 1, o.y) && by(o.x, o.y + 1)); const first = spots[0], near = spots.filter((o) => Math.abs(o.x - first.x) + Math.abs(o.y - first.y) < 7).slice(0, count);
  for (const { x, y } of near) { await say({ key: '\x14' }); for (let i = 0; i < 5 && g().session.ask.kind !== 'position'; i++) await say(g().session.ask.kind === 'menu' ? { picks: null } : {}); await say({ x, y }); while (g().session.ask.kind !== 'command') await say({}); await say({ key: ',' }); }
  g().session.answer({ key: 'p' }); await until(() => g().session?.ask); await nap(600); return state();
}
// Things to read: a grave with a stone, and words in the dust, on the square east of the stairs.
export async function grave() { await d.start({ role: 'Valkyrie', pettype: 'none' }); await say({ key: 'h' }); await d.wish('grave'); await say({ key: 'l' }); await say({ key: 'h' }); await nap(1500); return state(); }
export async function dust(text = 'Elbereth', off = ['h', 'l', 'j', 'k']) {
  await d.start({ role: 'Valkyrie', pettype: 'none' }); const was = { ...g().state.hero }; for (const key of off) { await say({ key }); if (g().state.hero.x !== was.x || g().state.hero.y !== was.y) break; } await write(text); await nap(1500); return state();
}
export async function write(text, tool = '-') { await say({ key: 'E' }); await say({ key: tool }); for (let i = 0; i < 9 && g().session.ask.kind !== 'command'; i++) { const a = g().session.ask; await say(a.kind === 'line' ? { text } : a.kind === 'menu' ? { picks: null } : a.kind === 'key' ? { key: a.choices?.includes('n') ? 'n' : ' ' } : {}); } }
