// The short questions on the tablet: what there is to answer, and where it is written. And the font that the words of the page are in.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { bare, decides, describe as about, dies, fateful, lives, offered, plan, spread } from '../src/ui/bench/asking.js';
import { handFont } from '../src/view/hand.js';

const texts = (q) => q.answers.map((a) => a.text), long = (t) => t.length * 0.5, lines = (t, room) => { const out = ['']; for (const w of t.split(' ')) if (long(`${out.at(-1)} ${w}`) > room && out.at(-1)) out.push(w); else out[out.length - 1] = `${out.at(-1)} ${w}`.trim(); return out; };
describe('a question', () => {
  it('reads what NetHack offers', () => { expect(offered('What do you want to wield? [- a-dx or ?*]')).toEqual(['-', 'a', 'b', 'c', 'd', 'x', '?']); expect(offered('Really?')).toEqual([]); expect(bare('Eat it? [ynq] ')).toBe('Eat it?'); });
  it('has words for yes and no, and always a way out', () => {
    const q = about({ kind: 'key', query: 'Really attack?', choices: 'yn', initial: 'n' }); expect(texts(q)).toEqual(['Yes', 'No']); expect(q.first).toBe('n'); expect(q.end).toEqual({ key: '\x1b' }); expect(q.keyed('y')).toEqual({ key: 'y' }); expect(q.keyed('x')).toBe(null);
    expect(texts(about({ kind: 'key', query: 'Which ring-finger, Right or Left?', choices: 'rl' }))).toEqual(['Right', 'Left', 'Never mind']);
    for (const ask of [{ kind: 'key', query: 'What do you want to wield? [ab or ?*]' }, { kind: 'line', query: 'Name it:' }, { kind: 'position' }]) expect(texts(about(ask))).toContain('Never mind');
  });
  it('takes a number where there are many', () => { const { next } = about({ kind: 'key', query: 'Drop them?', choices: 'yn#aq' }).keyed('3'); expect(next.typing.first).toBe('3'); expect(next.typing.say('12')).toEqual({ key: '#', count: 12 }); expect(next.typing.say('0')).toEqual({ key: 'n' }); });
  it('is answered in the dungeon where that is what it is about', () => { expect(about({ kind: 'key', query: 'In what direction?' }).through).toBe(true); expect(about({ kind: 'position' }).keyed('\r')).toEqual({ key: '.' }); expect(about({ kind: 'menu' })).toBe(null); });
  it('says how to point, and offers only the ways that no arrow shows', () => {
    const q = about({ kind: 'key', query: 'In what direction?' }); expect(q.title).toMatch(/^Which way\?.*arrow/); expect(texts(q)).toEqual(['Myself', 'Ceiling', 'Floor', 'Never mind']);
    const dig = about({ kind: 'key', query: 'In what direction do you want to dig? [hl> or .]' }); expect(dig.title).toMatch(/dig/); expect(texts(dig)).not.toContain('Ceiling'); expect(texts(dig)).toContain('Floor');
  });
  it('knows a death, and who goes on living', () => {
    const first = { kind: 'key', query: 'You died.  Keep playing in practice mode?  This game will no longer count for the high scores.' }, again = { kind: 'key', query: 'You died.  Keep playing?' }, debug = { kind: 'key', query: 'Die? [yn]' };
    for (const ask of [first, again]) { expect(fateful(ask)).toBe(true); expect(dies(ask)).toBe(true); expect(lives(ask, { key: 'y' })).toBe(true); expect(lives(ask, { key: 'n' })).toBe(false); expect(lives(ask, { key: '\x1b' })).toBe(false); }
    expect(fateful(debug)).toBe(false); expect(dies(debug)).toBe(true); expect(lives(debug, { key: 'n' })).toBe(true); expect(lives(debug, { key: 'y' })).toBe(false); expect(dies({ kind: 'key', query: 'Really attack?' })).toBe(false); expect(lives({ kind: 'key', query: 'Really attack?' }, { key: 'y' })).toBe(false);
  });
  it('fits on the tablet, and leaves out the letters of the bag before anything else', () => {
    const q = about({ kind: 'key', query: 'What do you want to wield? [a-zA-Z or ?*]' }); for (const room of [9, 14, 22]) { const p = plan(q, { room, rows: 3, long, lines }); for (const a of p.answers) { expect(a.x + a.w).toBeLessThanOrEqual(room + 1e-9); expect(a.letter).toBe(false); } expect(texts(p)).toContain('Never mind'); expect(new Set(p.answers.map((a) => `${a.x} ${a.row}`)).size).toBe(p.answers.length); }
    const short = plan(about({ kind: 'key', query: 'What do you want to read? [ab]' }), { room: 30, rows: 3, long, lines }); expect(texts(short)).toEqual(['a', 'b', 'Never mind']); expect(short.rows).toBeLessThanOrEqual(3);
  });
});
describe('something to decide', () => {
  const yes = (query, choices = 'yn') => about({ kind: 'key', query, choices });
  it('is a question with a few short answers, and not one about a letter of the bag, a place or a name', () => {
    for (const q of [yes('Really attack?'), yes('Drop them?', 'ynaq'), yes('Which ring-finger, Right or Left?', 'rl')]) expect(decides(q)).toBe(true);
    for (const q of [null, about({ kind: 'key', query: 'What do you want to wield? [ab or ?*]' }), about({ kind: 'line', query: 'Name it:' }), about({ kind: 'position' }), about({ kind: 'key', query: 'In what direction?' })]) expect(decides(q)).toBe(false);
  });
  it('fills the tablet: large, all of it on the clay, and nothing over anything else', () => {
    for (const [wide, high] of [[14, 3.6], [20, 3.8], [9, 0]]) for (const q of [yes('Really attack?'), yes('Drop them?', 'ynaq'), yes('There is a rather long and complicated thing here that somebody left behind; do you really want to eat it?')]) {
      const s = spread(q, { wide, high, line: 0.6, long, lines }), low = Math.max(...s.answers.map((a) => a.y + a.h / 2)); if (high) expect(s.high).toBe(high); let end = 0;
      for (const a of s.answers) { expect(a.x).toBeGreaterThan(end); end = a.x + a.w; expect(a.y - a.h / 2).toBeGreaterThan(0); expect(a.h).toBeGreaterThanOrEqual(1.2); expect(long(a.text) * a.size).toBeLessThan(a.w); } expect(end).toBeLessThan(wide);
      expect(s.title.map((t) => t.text).join(' ')).toBe(q.title); s.title.forEach((t, i) => { expect(t.x).toBeGreaterThanOrEqual(0); expect(t.y - 0.3 * t.size).toBeGreaterThan(low - 0.12); expect(t.y).toBeLessThan(i ? s.title[i - 1].y : s.high); });
    }
  });
});
describe('the tablet and the tray', () => {
  it('lie over each other as ever while something is asked: the tray on the tablet, never the tablet on the heart', () => {
    const css = readFileSync(new URL('../src/ui/bench/bench.css', import.meta.url), 'utf8'), page = readFileSync(new URL('../index.html', import.meta.url), 'utf8'), high = (s) => { const at = css.indexOf(`${s} {`); expect(at, s).toBeGreaterThan(-1); return +/z-index: (\d+)/.exec(css.slice(at, css.indexOf('}', at)))[1]; };
    expect(high('[data-asks] #kit')).toBeGreaterThanOrEqual(high('#words[data-asks]')); expect(page.indexOf('id="kit"')).toBeGreaterThan(page.indexOf('id="log"'));      // of two that are as high, the later one is on top; the tablet is put right after the log
  });
});
describe('the font', () => {
  it('is a font, with every table where it says and a letter for all of ASCII', () => {
    for (const o of [{}, { weight: 700, tool: 0.108 }, { fixed: true }]) {
      const b = handFont(o), v = new DataView(b.buffer, b.byteOffset, b.byteLength), n = v.getUint16(4), at = {}; expect(v.getUint32(0)).toBe(0x10000);
      for (let i = 0; i < n; i++) { const p = 12 + i * 16, tag = String.fromCharCode(...b.slice(p, p + 4)); at[tag] = v.getUint32(p + 8); expect(at[tag] + v.getUint32(p + 12), tag).toBeLessThanOrEqual(b.length); }
      expect(Object.keys(at)).toEqual(expect.arrayContaining(['cmap', 'glyf', 'head', 'hhea', 'hmtx', 'loca', 'maxp', 'name', 'OS/2', 'post'])); let sum = 0; for (let i = 0; i < b.length; i += 4) sum = (sum + v.getUint32(i)) >>> 0; expect(sum).toBe(0xb1b0afba);
      const m = at.cmap + 12, s = v.getUint16(m + 6) / 2, has = (c) => { for (let i = 0; i < s; i++) if (c <= v.getUint16(m + 14 + i * 2)) return c >= v.getUint16(m + 16 + (s + i) * 2); return false; }; for (let c = 32; c < 127; c++) expect(has(c), String.fromCharCode(c)).toBe(true);
    }
  });
});
