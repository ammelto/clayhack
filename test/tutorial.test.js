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
  it('has a second level, with stairs both ways and a portal out', async () => {
    const d = new Director(), places = [], signs = []; let aim = null, n = 0;
    const plan = ['\x16', '_sign', ':', '_stairs', '<', '>', '_portal', 'step', 's'];
    const log = await play((ask, m) => {
      d.take(m.events); if (places.at(-1) !== d.state.place) places.push(d.state.place); for (const e of m.events) if (e.t === 'message' && /^You read/.test(e.text)) signs.push(e.text);
      if (ask.kind === 'position') { const at = aim; aim = null; return at ? { x: at.x, y: at.y } : { key: '\x1b' }; }
      if (ask.kind === 'command') { const k = plan[n++]; if (!k) return null; if (k === 'step') { const me = [...d.state.creatures.values()].find((c) => c.hero), p = [...d.state.cells.values()].find((c) => /portal/.test(c.terrain.sym)); return { key: { '-1,0': 'h', '1,0': 'l', '0,-1': 'k', '0,1': 'j', '-1,-1': 'y', '1,-1': 'u', '-1,1': 'b', '1,1': 'n' }[`${p.x - me.x},${p.y - me.y}`] || 's' }; } if (k[1]) { const want = { _sign: /engr/, _stairs: /upstair/, _portal: /portal/ }[k]; aim = [...d.state.cells.values()].find((c) => want.test(c.terrain.sym)); } return { key: k[0] }; }
      return ask.kind === 'line' ? { text: '2' } : ask.kind === 'menu' ? { picks: null } : { key: /tutorial/i.test(ask.query || '') || ask.choices?.includes('y') ? 'y' : '\x1b' };
    }, { options: { role: 'Samurai', tutorial: true, playmode: 'debug' }, seed: 6 });
    expect(log.crash).toBeNull(); expect(signs.join()).toMatch(/go up the stairs/); expect(places.filter(Boolean).join(' '), d.state.messages.slice(-6).join(' / ')).toMatch(/Tutorial:2 Tutorial:1 Tutorial:2 Dlvl:1/);
  });
});
