// Paste into the page (or import from the dev server) to let the explorer play by pressing real keys.
import { Explorer } from './explorer.mjs';
const NAME = { '\x1b': 'Escape', '\r': 'Enter' };
export const key = (k) => { const ctrl = k.charCodeAt(0) < 27 && k !== '\r'; dispatchEvent(new KeyboardEvent('keydown', { key: ctrl ? String.fromCharCode(k.charCodeAt(0) + 96) : NAME[k] || k, ctrlKey: ctrl, bubbles: true, cancelable: true })); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export async function until(f, ms = 5000) { const t = performance.now(); while (!f()) { if (performance.now() - t > ms) return false; await sleep(8); } return true; }
export async function run(turns, { delay = 60, stop = () => false, bot = new Explorer() } = {}) {
  const g = window.clayhack; let n = 0; g.settings.set('controls', 'classic'); g.settings.set('view', 'third');      // the explorer knows NetHack's keys
  while (n < turns && !stop(g.state)) {
    if (!(await until(() => g.session?.ask || !g.session))) return { stuck: true, n };
    if (!g.session) return { over: true, n, screen: document.body.dataset.screen };
    const ask = g.session.ask;
    if (g.dialogs.open) key(ask.kind === 'menu' || ask.kind === 'line' || ask.kind === 'extended' ? '\x1b' : bot.reply(ask)); else { const k = bot.next(g.state); for (const c of k) { await until(() => g.session?.ask, 500); key(c); } n++; }
    await sleep(delay);
  }
  return { n, place: g.state.place, status: g.state.status, dialog: g.session?.ask?.kind };
}
