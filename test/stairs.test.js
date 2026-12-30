import { describe, expect, it } from 'vitest';
import { Atlas, find } from '../src/game/atlas.js';
import { Stairs } from '../src/game/stairs.js';
import { play } from './player.mjs';
import { Director } from '../src/game/director.js';

// Plays as the page does: Stairs is asked at every command, and notes the level down itself. '_>' walks to the stairs down.
async function trips(keys) {
  const d = new Director(), atlas = new Atlas(), s = new Stairs(), out = []; let i = 0, where = null;
  const log = await play((ask, turn) => {
    d.take(turn.events);
    if (ask.kind === 'command') { const t = s.step(d.state, atlas); if (t) out.push(t); const k = keys[i++]; if (k === undefined) return null; if (k.go) { where = find(atlas.get(d.state.here.level), k.go)[0]; return { key: '_' }; } if (k.to) { where = k.to; return { key: '\x16' }; } return { key: k }; }
    if (ask.kind === 'position') return { x: where.x, y: where.y }; if (ask.kind === 'line') return { text: where === null ? null : '?' };
    if (ask.kind === 'menu') { const it = typeof where === 'string' && ask.items.find((o) => o.pick && o.text.replace(/^[\s*]+/, '').startsWith(where)); return { picks: it ? [{ index: it.index, count: -1 }] : null }; } return ask.kind === 'key' ? { key: '\x1b' } : ask.kind === 'extended' ? { name: null } : {};
  }, { seed: 2, options: { playmode: 'debug' } });
  return { out, log, atlas, state: d.state };
}
describe('taking the stairs', () => {
  it('is noticed, with where from, and whether it is the first time', async () => {
    const { out, log } = await trips(['\x06', { go: 'down' }, '>', '<', '>']); expect(log.crash).toBeNull();
    expect(out.map((t) => [t.first, t.was.kind])).toEqual([[true, 'down'], [false, 'up'], [false, 'down']]); expect(out[0].from).not.toBe(out[0].to); expect([out[1].from, out[1].to]).toEqual([out[0].to, out[0].from]);
  });
  it('is not mistaken for magic', async () => { const { out, log, atlas } = await trips(['\x06', { go: 'down' }, { to: 'oracle' }, 's']); expect(log.crash).toBeNull(); expect(atlas.levels.size).toBe(2); expect(out).toEqual([]); });
});
