import { describe, expect, it } from 'vitest';
import { Atlas } from '../src/game/atlas.js';
import { Director } from '../src/game/director.js';
import { MOST, open, seal } from '../src/game/run.js';
import { State } from '../src/game/state.js';
import { compare } from './linker.mjs';
import { engine, play } from './player.mjs';

// The seed makes level 6 an ordinary one: some levels never keep bones.
// In debug mode NetHack asks about bones instead of rolling dice, so this can be sure of them.
const options = { playmode: 'debug', role: 'Samurai' }, choices = { bones: true };
function script(steps, answers = {}) {
  let i = 0; const asked = [];
  const f = (ask) => {
    if (ask.kind === 'command') return i < steps.length ? { key: steps[i++][0] } : null;
    const text = ask.query || ask.title || '', now = steps[i - 1]; asked.push(text);
    for (const [re, a] of Object.entries(answers)) if (new RegExp(re, 'i').test(text)) return a;
    if (ask.kind === 'line') return { text: now[1] ?? null }; if (ask.kind === 'key') return { key: now[1] && !ask.choices ? now[now.length - 1] : 'n' }; if (ask.kind === 'menu') return { picks: null }; return { key: '\x1b' };
  };
  return Object.assign(f, { asked });
}
describe('bones', () => {
  it('leaves a ghost for a later game to find', async () => {
    let wand = ''; const first = script([['\x16', '6'], ['\x17', 'wand of death'], ['z', '', '.']], { 'Die\\?': { key: 'y' }, 'Save bones': { key: 'y' }, 'level do you want': { text: '6' } });
    const died = await play((ask, m) => { for (const e of m.events) if (e.t === 'message') wand = /^(\w) - .*wand/.exec(e.text)?.[1] || wand; if (/want to zap/i.test(ask.query || '')) return { key: wand }; if (/direction/i.test(ask.query || '')) return { key: '.' }; return first(ask); }, { options, choices, seed: 2 });
    expect(died.over?.how, first.asked.join(' | ')).toBe('ended'); const bones = Object.keys(died.over.keep).filter((f) => /bon/.test(f)); expect(bones.length).toBe(1);
    const second = script([['\x16', '6'], ['\x06']], { 'Get bones': { key: 'y' }, 'Unlink bones': { key: 'y' }, 'level do you want': { text: '6' } }), log = await play(second, { options, choices, files: died.over.keep, seed: 2 });
    expect(log.crash).toBeNull(); expect(second.asked.join(' | ')).toMatch(/Get bones/);
  }, 60000);
  // Nobody can build such a level again from the number of the game: whoever died there left their things, and their dungeon.
  it('come back whole from the link of the game that found them, though that was saved on the way', async () => {
    let wand = ''; const first = script([['\x16', '6'], ['\x17', 'wand of death'], ['z', '', '.']], { 'Die\\?': { key: 'y' }, 'Save bones': { key: 'y' }, 'level do you want': { text: '6' } });
    const died = await play((ask, m) => { for (const e of m.events) if (e.t === 'message') wand = /^(\w) - .*wand/.exec(e.text)?.[1] || wand; if (/want to zap/i.test(ask.query || '')) return { key: wand }; if (/direction/i.test(ask.query || '')) return { key: '.' }; return first(ask); }, { options, choices, seed: 2 });
    let atlas = new Atlas({ seed: 77 }), d = new Director(new State(), atlas), n = 0, to = '3', found = false; const steps = [['\x16'], ['\x06'], ['\x16'], ['\x06'], ['\x16'], ['\x06'], ['#']];
    const log = await play((ask, m) => {
      d.take(m.events); const text = ask.query || ''; if (/(Get|Unlink) bones/i.test(text)) { found = true; return { key: 'y' }; } if (/level do you want/i.test(text)) { const l = to; to = l === '3' ? '6' : '7'; return { text: l }; }
      if (ask.kind === 'command') { atlas.note(d.state); if (n === 4) { atlas = new Atlas(structuredClone(atlas.save())); d.atlas = atlas; } return { key: steps[n++]?.[0] ?? '#' }; } if (ask.kind === 'extended') return { name: 'quit' }; if (ask.kind === 'key') return { key: /quit/i.test(text) ? 'y' : 'n' }; if (ask.kind === 'menu') return { picks: null }; return { key: '\x1b' };
    }, { options, choices, files: died.over.keep, seed: 2, number: 77 });
    expect(log.crash).toBeNull(); expect(log.over).toBeTruthy(); expect(found).toBe(true); expect(atlas.order.length).toBe(4); const run = { m: log.over, atlas, who: { ...d.state.hero, kind: 'floor', wears: d.state.gear?.worn } };
    const { code, left } = await seal(run, MOST, engine); expect(code[0]).toBe('2'); expect(left).toEqual([]); expect(code.length).toBeLessThan(MOST); expect(compare(run, await open(code, engine))).toEqual({ odd: [], glaze: true, edge: true, land: true, spots: true, firsts: true, floor: true, yellow: true });
  }, 60000);
});
