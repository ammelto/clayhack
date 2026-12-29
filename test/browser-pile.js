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
