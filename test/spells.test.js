import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { FACE, REST, Spells, FEET, HAT, bookShape, clearOf, colsFor, isChoice, rowsFor, seat, signOf, spellOf, trouble } from '../src/game/spells.js';
import { build, props } from '../src/models/registry.js';
import tables from '../src/data/tables.json';
import { CLASS_NAMES } from '../src/protocol.js';
import { play } from './player.mjs';

const item = (text, more) => ({ index: 1, key: 'a', pick: true, text, ...more });

// Plays a wizard with the book open. `acts` are done one at a time when NetHack waits for a command: an answer, or a function of the book.
async function cast(acts, { choices, seed = 7, role = 'Wizard', reply = () => null } = {}) {
  const book = new Spells(), said = [], shown = [], times = [], status = {}; let gear = null, done = 0; book.open = true;
  const log = await play((ask, m) => {
    const messages = m.events.filter((e) => e.t === 'message').map((e) => e.text); said.push(...messages); for (const e of m.events) if (e.t === 'status') status[e.field] = e.value; else if (e.t === 'gear') gear = e;
    const s = book.step(ask, { sign: signOf({ gear, status }), messages }); if (s) return s.answer;
    const own = reply(ask, book); if (own) return own;
    if (ask.kind === 'command') { times.push(+status.time); const a = acts[done++]; if (!a) return null; return typeof a === 'function' ? a(book, status) : a; }
    shown.push(ask); return ask.kind === 'key' ? { key: /direction/i.test(ask.query) ? 'l' : '\x1b' } : ask.kind === 'menu' ? { picks: null } : ask.kind === 'line' ? { text: null } : ask.kind === 'extended' ? { name: null } : {};
  }, { seed, choices, options: { playmode: 'debug', role, race: 'human', align: 'neutral' } });
  expect(log.crash).toBeNull(); return { book, said, shown, times, status };
}

describe('the spell book', () => {
  it('reads NetHack’s lines, however they are laid out', () => {
    expect(spellOf(item('force bolt             1   attack         0%      100%'))).toMatchObject({ name: 'force bolt', level: 1, school: 'attack', fail: 0, kept: '100%', cost: 5 });
    expect(spellOf(item('finger of death        7   attack       100%   51%-75%  12345'))).toMatchObject({ name: 'finger of death', level: 7, fail: 100, kept: '75%', cost: 35 });
    expect(spellOf(item('sleep\t3\tenchantment\t12%\t(gone)'))).toMatchObject({ name: 'sleep', school: 'enchantment', fail: 12, kept: null });
    expect(spellOf(item('Name                 Level Category     Fail Retention', { pick: false }))).toBeNull(); expect(spellOf(item('[sort spells]'))).toBeNull();
    expect(isChoice({ kind: 'menu', title: 'Choose which spell to cast', items: [item('sleep\t3\tenchantment\t12%\t100%')] })).toBe(true); expect(isChoice({ kind: 'menu', title: 'Pick one', items: [item('sleep\t3\tenchantment\t12%\t100%')] })).toBe(false);
  });
  it('says when it is no use trying', () => { const s = { kept: '100%', cost: 10 }; expect(trouble(s, 10)).toBeNull(); expect(trouble(s, 9)).toMatch(/power/); expect(trouble({ ...s, kept: null }, 50)).toBe('Forgotten'); });
  it('casts what is asked for, by name, from NetHack’s own menu', async () => {
    const { book, said, shown, status } = await cast([{ key: 'Z' }, (b) => b.cast('force bolt'), { key: '\x1b' }]);
    expect(book.list.map((s) => s.name)).toContain('force bolt'); expect(shown.filter(isChoice).length).toBe(1);      // only when the player asks for it themselves
    expect(shown.some((a) => /direction/i.test(a.query || ''))).toBe(true); expect(+status.power).toBeLessThan(+status.powermax); expect(said.join(' ')).not.toMatch(/Unknown command/);
  });
  it('works for those who have NetHack ask for a letter', async () => {
    const { shown, status } = await cast([(b) => b.cast('force bolt'), { key: '\x1b' }], { choices: { menustyle: 'traditional' } });
    expect(shown.some((a) => /direction/i.test(a.query || ''))).toBe(true); expect(+status.power).toBeLessThan(+status.powermax);
  });
  it('keeps up with what is worn, and takes no time for it', async () => {
    const wear = (ask) => (ask.bag || /wear/.test(ask.title || '') ? { picks: [{ index: ask.items.find((i) => /plate mail/.test(i.text)).index }] } : ask.kind === 'key' && /wear/.test(ask.query || '') ? { key: /\[(.)/.exec(ask.query)[1] === '*' ? '?' : /([a-zA-Z]) or/.exec(ask.query)?.[1] || '*' } : ask.kind === 'line' && /wish/i.test(ask.query) ? { text: 'blessed plate mail' } : null);
    const fails = []; const note = (b) => { fails.push(b.list.find((s) => s.name === 'force bolt').fail); return { key: '\x1b' }; };
    const { times } = await cast([{ key: 'Z' }, note, { key: '\x17' }, note, note, { key: 'T' }, { key: 'W' }, note, note], { reply: wear });
    expect(fails[0]).toBeLessThan(20); expect(fails.at(-1)).toBeGreaterThan(fails[0]); expect(times[1]).toBe(times[0]); expect(times[4]).toBe(times[3]);
  });
  it('gives up when NetHack will not have it', async () => {
    const { book, shown } = await cast([(b) => b.cast('force bolt'), { key: '\x1b' }], { role: 'Valkyrie' }); expect(shown).toEqual([]); expect(book.wanted).toBeNull(); expect(book.list).toEqual([]);
  });
  it('never lies over the hero on a phone, who stands in the middle', () => {
    for (const tall of [580, 667, 740, 844, 932]) for (const n of [1, 12, 20, 30, 43]) {
      const c = colsFor(n), s = bookShape(c, rowsFor(n, c)), high = (206 / s.width) * s.height, bottom = 183, at = clearOf(high, { tall, top: 8, bottom }), from = at.top ?? tall - at.bottom - at.high, to = from + at.high;
      expect(to <= tall / 2 - HAT + 0.01 || from >= tall / 2 + FEET - 0.01).toBe(true); expect(from).toBeGreaterThanOrEqual(8); expect(to).toBeLessThanOrEqual(tall - bottom + 0.01); expect(at.high).toBeGreaterThan(high * 0.68); if (n <= 12) expect(at.high).toBeGreaterThanOrEqual(high * 0.85);
    }
  });
  it('has room for every spell there is', () => { for (const n of [0, 1, 12, 13, 20, 21, 30, 31, 42, 43, 52]) { const c = colsFor(n), r = rowsFor(n, c), s = bookShape(c, r); expect(c * r).toBeGreaterThanOrEqual(n); expect(s.height / s.width).toBeLessThan(1.65); } });
});

describe('the pictures in it', () => {
  const spells = tables.objects.filter(([n, c]) => CLASS_NAMES[c] === 'spellbook' && n && !/^(blank paper|novel|Book of the Dead|generic.*)$/.test(n)).map(([n]) => n);
  it('has one for every spell NetHack has, and for no other', () => { expect(props.filter((d) => /^spell:/.test(d.name)).map((d) => d.name.slice(6)).sort()).toEqual([...spells].sort()); expect(spells.length).toBe(41); });
  // Pressed flat, as it is when it cannot be cast or while it is clicked, a picture must not go down into the clay of its square.
  it.each(spells)('%s stays on top of its square when it is pressed flat', (name) => {
    const seen = (flat) => { let n = 0; model.traverse((m) => { const p = m.isMesh && m.geometry.attributes.position; for (let i = 0; i < (p ? p.count : 0); i++) if (V.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).z * 0.86 * flat + seat(flat) > FACE) n++; }); return n; };
    const V = new THREE.Vector3(), model = build({ kind: 'prop', name: `spell:${name}` }); model.updateMatrixWorld(true); const whole = seen(1); expect(seat(1)).toBeCloseTo(REST); expect(whole).toBeGreaterThan(0); for (const flat of [0.55, 0.45, 0.55 * 0.45]) expect(seen(flat)).toBeGreaterThanOrEqual(whole);
  });
  it.each(spells)('%s fits its square', (name) => { const b = new THREE.Box3().setFromObject(build({ kind: 'prop', name: `spell:${name}` })); expect(b.min.x).toBeGreaterThan(-0.47); expect(b.max.x).toBeLessThan(0.47); expect(b.min.y).toBeGreaterThan(-0.47); expect(b.max.y).toBeLessThan(0.47); expect(b.max.z).toBeLessThan(0.4); expect(Math.max(b.max.x - b.min.x, b.max.y - b.min.y)).toBeGreaterThan(0.5); });
});
