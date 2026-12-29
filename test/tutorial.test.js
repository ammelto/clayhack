import { describe, expect, it, vi } from 'vitest';
import { play } from './player.mjs';
import { Explorer } from './explorer.mjs';
import { Director } from '../src/game/director.js';

describe('the tutorial', () => {
  it('can be played from its first sign to its portal, and leads into the real game', async () => {
    let r = 1; const dice = vi.spyOn(Math, 'random').mockImplementation(() => (r = (r * 16807) % 2147483647) / 2147483647);
    const d = new Director(), bot = new Explorer(), signs = new Set(), places = []; let n = 0, q = [], aim = null, learned = 0;
    const log = await play((ask, m) => {
      d.take(m.events); if (places.at(-1) !== d.state.place) places.push(d.state.place); for (const e of m.events) if (e.t === 'message' && /^You read/.test(e.text)) signs.add(e.text);
      if (ask.kind === 'position') { const at = aim; aim = null; return at ? { x: at.x, y: at.y } : { key: '\x1b' }; }
      if (ask.kind === 'command') {
        if (++n > 6000 || (places.length > 1 && /Dlvl/.test(d.state.place) && signs.size)) return null; if (q.length) return { key: q.shift() };
        const portal = [...d.state.cells.values()].find((c) => c.terrain.sym === 'S_magic_portal');
        if (portal && [...signs].some((s) => /leave the tutorial/.test(s)) && learned++ < 60) { aim = portal; return { key: '_' }; }
        const k = bot.next(d.state); q = [...k.slice(1)]; return { key: k[0] };
      }
      if (ask.kind === 'line') return { text: null }; if (ask.kind === 'menu') { const y = ask.items.find((i) => i.pick); return { picks: y ? [{ index: y.index, count: -1 }] : null }; }
      return { key: q.length ? q.shift() : bot.reply(ask) };
    }, { options: { role: 'Samurai', tutorial: true, playmode: 'explore' }, seed: 6, timeout: 100000 });
    dice.mockRestore(); expect(log.crash).toBeNull(); expect(signs.size).toBeGreaterThan(12); expect(places).toContain('Tutorial:1'); expect(places.at(-1), `${places} ${d.state.messages.slice(-5)}`).toMatch(/Dlvl:1/);
  }, 120000);
});
