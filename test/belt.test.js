import { describe, expect, it } from 'vitest';
import { Belt, FINGER, FIRST, LOOP, about, beltShape, clearRow, fit, fitRow, inPouch, isChoice, plain, placeOf, slideOf, useless } from '../src/game/belt.js';
import { FEET, HAT } from '../src/game/spells.js';
import { play } from './player.mjs';

// Plays with the belt open. `acts` are done one at a time when NetHack waits for a command: an answer, or a function of the belt. A string is wished for.
async function fire(acts, { choices, role = 'Ranger', race = 'human', align = 'neutral', reply = () => null } = {}) {
  const belt = new Belt(), said = [], shown = [], lists = [], status = {}, times = []; let done = 0, shots = [], wish = null; belt.open = true;
  const log = await play((ask, m) => {
    said.push(...m.events.filter((e) => e.t === 'message').map((e) => e.text)); for (const e of m.events) if (e.t === 'shots') shots = e.items; else if (e.t === 'status') status[e.field] = e.value;
    const s = belt.step(ask, shots); if (s) return s.answer; const own = reply(ask, belt); if (own) return own;
    if (ask.kind === 'command') { lists.push(shots); times.push(+status.time); const a = acts[done++]; if (a === undefined) return null; if (typeof a === 'string') { wish = a; return { key: '\x17' }; } return typeof a === 'function' ? a(belt) : a; }
    if (ask.kind === 'line' && wish) { const text = wish; wish = null; return { text }; }
    shown.push(ask); return ask.kind === 'key' ? { key: /direction/i.test(ask.query) ? 'l' : '\x1b' } : ask.kind === 'menu' ? { picks: null } : ask.kind === 'line' ? { text: null } : ask.kind === 'extended' ? { name: null } : {};
  }, { seed: 7, choices, options: { playmode: 'debug', role, race, align } });
  expect(log.crash).toBeNull(); expect(said.join(' ')).not.toMatch(/Unknown command|disorder/i); return { belt, said, shown, lists, times, last: lists.at(-1) };
}
const named = (list, re) => list.find((s) => re.test(s.text)), of = (re) => (b) => b.fire(named(b.list, re)), ways = (shown) => shown.filter((a) => /direction/i.test(a.query || '')).length;
const many = (list) => list.reduce((n, s) => n + s.count, 0);

describe('what is on the belt', () => {
  it('is what a ranger would shoot or throw, and says what each needs', async () => {
    const { last } = await fire([]); const arrows = last.filter((s) => /arrow/.test(s.text)), dagger = named(last, /dagger/);
    expect(arrows).toHaveLength(2); expect(arrows.filter((s) => s.readied)).toHaveLength(1); expect(arrows.every((s) => s.ammo && !useless(s) && s.count > 20)).toBe(true); expect(dagger).toMatchObject({ wielded: true, ammo: false, count: 1 });
    expect(last.some((s) => /cloak|bow \(|cram/.test(s.text))).toBe(false); expect(about(arrows.find((s) => s.readied))).toBe('Readied. Takes out your bow first'); expect(about(dagger)).toBe('In your hand');
  });
  it('leaves out what nobody means to throw, and greys what nothing shoots', async () => {
    const { last } = await fire(['3 crossbow bolts', 'long sword', 'ruby', '5 rocks', 'potion of water', 'boomerang', '4 darts', '2 javelins'], { role: 'Valkyrie' });
    expect(last.map((s) => s.thing.name).sort()).toEqual(['boomerang', 'crossbow bolt', 'dagger', 'dart', 'javelin', 'rock', 'spear']);
    expect(last.filter(useless).map((s) => s.thing.name).sort()).toEqual(['crossbow bolt', 'rock']); expect(about(named(last, /bolt/))).toBe('No crossbow to shoot it'); expect(about(named(last, /rock/))).toBe('No sling to shoot it');
  });
  it('is not told what the hero does not know', async () => { const { last } = await fire(['3 worthless pieces of red glass', 'flint stone'], { role: 'Valkyrie' }); expect(last.some((s) => /gem|glass|stone/.test(s.text))).toBe(false); });
});

describe('firing from it', () => {
  it('shoots what is readied, with the bow taken out by NetHack', async () => {
    const { last, lists, shown, said } = await fire([(b) => b.fire(b.readied), { key: '\x1b' }]); expect(ways(shown)).toBe(1); expect(many(last)).toBeLessThan(many(lists[0])); expect(said.join(' ')).toMatch(/bow/); expect(last.find((s) => s.readied).launcher).toBe(true);
  });
  it('readies something else first, and then asks the way', async () => {
    const { last, lists, shown } = await fire(['9 darts', of(/dart/), { key: '\x1b' }]); expect(ways(shown)).toBe(1); expect(shown).toHaveLength(1);
    expect(named(last, /dart/)).toMatchObject({ readied: true }); expect(named(last, /dart/).count).toBeLessThan(9); expect(named(lists[0], /arrow/)).toBeTruthy();
  });
  it('costs no time when the player thinks better of it', async () => {
    const { times, last } = await fire(['9 darts', of(/dart/), { key: '\x1b' }], { reply: (ask) => (ask.kind === 'key' && /direction/i.test(ask.query) ? { key: '\x1b' } : null) }); expect(times.at(-1)).toBe(times[0]); expect(named(last, /dart/)).toMatchObject({ readied: true, count: 9 });
  });
  it('throws what is in hand from there', async () => { const { last, shown } = await fire([of(/dagger/), { key: '\x1b' }]); expect(ways(shown)).toBe(1); expect(shown).toHaveLength(1); expect(named(last, /dagger/)).toBeUndefined(); expect(last.find((s) => s.readied)).toBeTruthy(); });
  it('throws what was clicked although #fire would throw the aklys in hand', async () => {
    const wield = (ask) => (ask.kind === 'key' && /wield/.test(ask.query) ? { key: letter } : null); let letter = 'a';
    const { last, lists, shown } = await fire(['aklys', (b) => { letter = b.list.find((s) => s.thing.name === 'aklys').key; return { key: 'w' }; }, (b) => { expect(b.readied.waits).toBe(true); return b.fire(b.readied); }, { key: '\x1b' }], { reply: wield });
    expect(ways(shown)).toBe(1); expect(last.find((s) => s.thing.name === 'aklys')).toMatchObject({ wielded: true }); expect(last.find((s) => s.readied).count).toBeLessThan(lists[0].find((s) => s.readied).count);
  });
  it('throws ammunition that is not readied, and not the aklys', async () => {
    const at = (l, n) => l.find((s) => s.thing.name === n); let letter;
    const { last, shown, said } = await fire(['aklys', 'crossbow', '6 crossbow bolts', (b) => { letter = at(b.list, 'aklys').key; return { key: 'w' }; }, (b) => { const s = at(b.list, 'crossbow bolt'); expect(about(s)).toBe('Wield your crossbow to shoot it'); expect(useless(s)).toBe(true); return b.fire(s); }, { key: '\x1b' }], { role: 'Valkyrie', reply: (ask) => (ask.kind === 'key' && /wield/.test(ask.query) ? { key: letter } : null) });
    expect(ways(shown)).toBe(1); expect(at(last, 'crossbow bolt').count).toBeLessThan(6); expect(at(last, 'aklys').wielded).toBe(true); expect(said.join(' ')).not.toMatch(/aklys returns/);
  });
  it('works for those who have menus for everything', async () => { const { last, shown } = await fire(['9 darts', of(/dart/), { key: '\x1b' }], { choices: { force_invmenu: true } }); expect(ways(shown)).toBe(1); expect(named(last, /dart/)).toMatchObject({ readied: true }); expect(named(last, /dart/).count).toBeLessThan(9); });
  it('gives up when NetHack will not have it', async () => {
    const b = new Belt(); expect(b.fire({ key: 'c' })).toEqual({ key: '#' }); expect(b.step({ kind: 'extended' }, [])).toEqual({ answer: { name: 'quiver' } }); expect(b.step({ kind: 'command' }, [{ key: 'c', readied: false }])).toBeNull(); expect(b.job).toBeNull();
  });
  describe('from the pouch', () => {
    // Opens it, picks what matches `re` (or nothing), and tells what was in it.
    const toss = async (re, count = -1, more = {}, wishes = ['3 apples', 'potion of water', '9 darts']) => {
      let inside = null; const out = await fire([...wishes, (b) => b.other(), { key: '\x1b' }], { role: 'Valkyrie', ...more, reply: (ask, b) => {
        if (ask !== b.wants) return null; inside = inPouch(ask.items, b.list); const it = re && inside.find((i) => re.test(i.text)); return { picks: it ? [{ index: it.index, count }] : null };
      } }); return { ...out, inside: inside?.map((i) => i.text) };
    };
    it('has everything else in it, but not what is on the belt or worn', async () => {
      const { inside, shown, times, belt } = await toss(null); expect(inside).toEqual(expect.arrayContaining([expect.stringMatching(/food ration/), '3 apples', expect.stringMatching(/potion/)])); expect(inside.join()).not.toMatch(/dart|spear|dagger|shield/);
      expect(shown).toEqual([]); expect(times.at(-1)).toBe(times[0]); expect(belt.job).toBeNull();      // no letters to choose from, and looking takes no time
    });
    it('throws what was picked, and asks only the way', async () => { const { shown, said } = await toss(/apples/); expect(shown).toHaveLength(1); expect(ways(shown)).toBe(1); expect(said.join(' ')).not.toMatch(/Never mind/); });
    it('works for those who have menus for everything', async () => { const { inside, shown } = await toss(/apples/, -1, { choices: { force_invmenu: true } }); expect(inside).toEqual(expect.arrayContaining(['3 apples'])); expect(inside.join()).not.toMatch(/list everything/); expect(ways(shown)).toBe(1); expect(shown).toHaveLength(1); });
    it('throws as much gold as it is told', async () => { const { inside, shown, said } = await toss(/gold/, 5, { role: 'Tourist' }); expect(inside.some((t) => /gold pieces/.test(t))).toBe(true); expect(ways(shown)).toBe(1); expect(said.join(' ')).not.toMatch(/only throw one/); });
    it('gives way when there is nothing to throw at all', () => { const b = new Belt(); b.other(); b.step({ kind: 'extended' }, []); expect(b.step({ kind: 'command' }, [])).toBeNull(); expect(b.job).toBeNull(); });
  });
  it('knows NetHack’s question when nothing is readied', async () => {
    const { shown, belt } = await fire(['9 darts', { key: 'f' }], { role: 'Valkyrie' }); const ask = shown.find(isChoice); expect(ask.query).toContain(named(belt.list, /dart/).key); expect(isChoice({ kind: 'key', query: 'What do you want to throw? [a]' })).toBe(false);
  });
});

describe('how it is laid out', () => {
  it('calls things what NetHack does, without where they are', () => { expect(plain('24 +2 arrows (in quiver pouch)')).toBe('24 +2 arrows'); expect(plain('a +1 dagger (alternate weapon; not wielded)')).toBe('a +1 dagger'); expect(plain('a +0 dagger (weapon in right hand)')).toBe('a +0 dagger'); expect(plain('4 darts (at the ready) (unpaid, 8 zorkmids)')).toBe('4 darts (unpaid, 8 zorkmids)'); });
  it('is one row on a phone, that slides when it is too long, and covers no more for it', () => {
    for (const room of [{ width: 382, height: 180 }, { width: 367, height: 112 }, { width: 312, height: 90 }, { width: 352, height: 150 }]) {
      const tall = []; for (let n = 1; n <= 40; n++) {
        const s = fitRow(n, room, 53), edge = s.width - s.left, gone = slideOf(n, s); expect(s.rows).toBe(1); expect(s.unit).toBeGreaterThanOrEqual(FINGER); expect(placeOf(n - 1, s.cols).row).toBe(0); expect(s.width * s.unit).toBeLessThanOrEqual(room.width + 0.01); tall.push(s.height * s.unit);
        if (!s.slides) { expect(gone).toBe(0); continue; } expect(s.strap).toBeGreaterThan(edge); expect(placeOf(n - 1, n).x - gone + 0.57).toBeLessThanOrEqual(edge);      // the last one can be reached
        if (gone > LOOP) { const k = (edge - FIRST) / LOOP; expect(k).toBeCloseTo(Math.round(k)); }      // half of one shows at the edge
      } expect(Math.max(...tall)).toBeLessThan(Math.max(room.height, 6.15 * FINGER) * 1.25);
    }
  });
  it('never lies over the hero on an upright phone, and stays on its side however much is carried', () => {
    for (const tall of [580, 667, 740, 844, 932]) for (const wide of [320, 360, 375, 382, 390, 412, 430]) {
      const sides = new Set(); for (let n = 1; n <= 40; n++) {
        const s = clearRow(n, { tall, width: wide - 8, over: 8, bottom: 183 }, 33), high = s.height * s.unit, from = s.over ?? tall - 183 - high, to = from + high; sides.add(s.over); expect(s.unit).toBeGreaterThanOrEqual(FINGER); expect(s.width * s.unit).toBeLessThanOrEqual(wide - 8 + 0.01);
        expect(to <= tall / 2 - HAT + 0.01 || from >= tall / 2 + FEET - 0.01).toBe(true); expect(from).toBeGreaterThanOrEqual(8); expect(to).toBeLessThanOrEqual(tall - 183 + 0.01);
      } expect(sides.size).toBe(1);
    }
  });
  it('fits in the room there is, however much is carried', () => {
    for (const room of [{ width: 640, height: 560 }, { width: 460, height: 420 }, { width: 344, height: 300 }]) for (let n = 1; n <= 30; n++) {
      const s = fit(n, room, 53); expect(s.width * s.unit).toBeLessThanOrEqual(room.width + 0.01); expect(s.height * s.unit).toBeLessThanOrEqual(room.height + 0.01); expect(s.cols * s.rows).toBeGreaterThanOrEqual(n); const last = placeOf(n - 1, s.cols); expect(last.x).toBeLessThan(s.strap); expect(last.row).toBeLessThan(s.rows);
    }
    expect(beltShape(5, 1).width * 53).toBeLessThan(650);
  });
});
