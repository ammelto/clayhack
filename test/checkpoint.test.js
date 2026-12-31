import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import old from './old-game.json';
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
describe('a game that outlives the page again and again, as when ClayHack is updated', () => {
  const is = (log) => { const { hp, time, place } = status(log); return { hp, time, place }; };
  // Waits some turns, then asks for the game so far (or saves it), and gives all that a browser would keep of it.
  const sitting = async (files, turns, how = 'checkpoint') => {
    let n = 0, asked = false, kept = null, first = null;
    const log = await play((ask, m, l) => { if (ask.kind !== 'command') return ask.kind === 'text' || ask.kind === 'pause' ? {} : { key: '\x1b' }; first ||= is(l); if (n++ < turns) return { key: 's' }; if (asked) return null; asked = true; return { type: how }; }, { seed: 7 + turns, files, timeout: 10000, onOther: (m) => { kept = m; } });
    kept ||= log.over; return { log, first, last: is(log), files: { ...kept?.keep, ...kept?.files } };
  };
  it('goes on every time, not only the first', async () => {
    let was = await sitting({}, 20);
    for (const how of ['checkpoint', 'checkpoint', 'save', 'checkpoint', 'checkpoint']) { const now = await sitting(was.files, 6, how); expect(now.log.crash).toBeNull(); expect(now.first).toEqual(was.last); was = now; }
    expect(+was.last.time).toBeGreaterThan(45);
  });
  it('goes on with a game that an earlier build kept', async () => {
    const files = Object.fromEntries(Object.entries(old.files).map(([f, b]) => [f, new Uint8Array(gunzipSync(Buffer.from(b, 'base64')))])), now = await sitting(files, 3);
    expect(now.log.crash).toBeNull(); expect(now.first).toEqual(old.status);
  });
  it('is not a death when there is nothing to go back to, or NetHack will not have it', async () => {
    const { files } = await sitting({}, 20), kept = await sitting({}, 20, 'save'), lost = async (f) => { const said = []; await play(() => null, { files: f, timeout: 10000, onMessage: (m) => said.push(m) }); return said; };
    const empty = await lost({ ...files, '/0Clay.0': files['/0Clay.0'].slice(0, 4) }); expect(empty.map((m) => [m.type, m.lost])).toEqual([['crash', 'empty']]);
    const save = kept.files['/save/0Clay'].slice(); save.fill(1, 0, 200); const unread = await lost({ ...kept.files, '/save/0Clay': save }); expect(unread.map((m) => [m.type, m.lost])).toEqual([['crash', 'unread']]);
  });
});
