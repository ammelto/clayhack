import { describe, expect, it } from 'vitest';
import { play } from './player.mjs';

const status = (log) => Object.fromEntries(log.events.filter((e) => e.t === 'status').map((e) => [e.field, e.value]));
describe('a tab closed in the middle of a game', () => {
  it('is picked up where it was last checked', async () => {
    let n = 0, asked = false, kept = null;
    const first = await play((ask, m, log) => {
      if (ask.kind !== 'command') return ask.kind === 'text' || ask.kind === 'pause' ? {} : { key: '\x1b' };
      if (++n < 40) return { key: 's' };
      if (!asked) { asked = true; return { type: 'checkpoint' }; }
      return null;
    }, { seed: 7, onOther: (m) => { kept = m; } });
    expect(first.crash).toBeNull(); expect(kept.files).toBeTruthy(); expect(Object.keys(kept.files).length).toBeGreaterThan(1); expect(kept.keep['/.nethackrc']).toBeTruthy();
    const again = await play((ask) => (ask.kind === 'command' ? null : { key: '\x1b' }), { seed: 9, files: { ...kept.keep, ...kept.files } });
    expect(again.crash).toBeNull(); expect(status(again)).toMatchObject({ hp: status(first).hp, time: status(first).time, place: status(first).place });
    expect(again.events.some((e) => /Restoring save/.test(e.text || ''))).toBe(true);
  });
  it('still remembers what was said', async () => {
    const said = ['The newt bites!', 'You kill the newt!']; let n = 0, lines = null;
    await play((ask) => { if (ask.kind === 'text') { lines = ask.lines; return {}; } return ask.kind === 'command' ? (n++ ? null : { key: '\x10' }) : { key: '\x1b' }; }, { seed: 9, said });
    expect(lines.slice(0, 2)).toEqual(said); expect(lines.length).toBeGreaterThan(2);
  });
  it('knows what the hero wears', async () => {
    const log = await play((ask) => (ask.kind === 'command' ? null : {}), { seed: 7 }), g = log.events.find((e) => e.t === 'gear');
    expect(g.worn.weapon.name).toBe('spear'); expect(g.worn.shield.name).toBe('small shield'); expect(g.shape.name).toBe('valkyrie'); expect(g.steed).toBeNull(); expect(g.flags).toEqual([]);
  });
  it('hears NetHack’s own sounds', async () => {
    const keys = ['\x17', 'a'], log = await play((ask) => (ask.kind === 'command' ? (keys.length ? { key: keys.shift() } : null) : ask.kind === 'line' ? { text: 'blessed magic whistle' } : ask.kind === 'key' ? { key: 'e' } : { picks: null }), { seed: 7, options: { playmode: 'debug' } });
    expect(log.crash).toBeNull(); expect(log.events.find((e) => e.t === 'sound')).toMatchObject({ name: 'shrill_whistle', volume: 80 });
  });
});
