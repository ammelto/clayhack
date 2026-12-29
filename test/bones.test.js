import { describe, expect, it } from 'vitest';
import { play } from './player.mjs';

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
});
