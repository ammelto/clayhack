import { describe, expect, it } from 'vitest';
import tables from '../src/data/tables.json';
import { CLASS_NAMES } from '../src/protocol.js';
import { SLOTS, fits, handFor, inTheWay, intent, pack, slotBox, slotOf, swapFor, taken, wornOn } from '../src/game/pack.js';
import { play } from './player.mjs';

const thing = (name, cls) => ({ kind: 'object', name, cls, color: 7 }), item = (key, text, name, cls) => ({ index: key.charCodeAt(0), key, text, thing: thing(name, cls) });
const KEYS = [...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'];
const all = tables.objects.map(([name, c]) => thing(name, CLASS_NAMES[c])).filter((t) => !['illegal', 'random'].includes(t.cls));
const tidy = (p) => { const seen = new Set(); for (const l of p.loose) for (let y = 0; y < l.h; y++) for (let x = 0; x < l.w; x++) { const k = `${l.x + x},${l.y + y}`; expect(seen.has(k)).toBe(false); expect(l.x >= 0 && l.x + l.w <= p.cols && l.y >= 0 && l.y + l.h <= p.rows).toBe(true); seen.add(k); } };

describe('the sack', () => {
  it('always has room for everything, however odd the load', () => {
    for (let n = 0; n < 200; n++) { const items = KEYS.map((k, i) => ({ index: i, key: k, text: 'a thing', thing: all[(n * 97 + i * (n % 13 + 1)) % all.length] })), p = pack(items, n % 2 ? 7 : 10); expect(p.loose.length).toBe(52); tidy(p); }
  });
  it('hangs worn things in their places, by NetHack’s own words', () => {
    const slot = (text, name, cls) => slotOf({ text, thing: thing(name, cls) });
    expect(slot('a +1 spear (weapon in left hand)', 'spear', 'weapon')).toBe('weapon'); expect(slot('a +1 long sword (wielded in right hand)', 'long sword', 'weapon')).toBe('weapon'); expect(slot('5 darts (wielded)', 'dart', 'weapon')).toBe('weapon');
    expect(slot('a +0 dagger (alternate weapon; not wielded)', 'dagger', 'weapon')).toBe('alt'); expect(slot('a +0 dagger (wielded in left hand)', 'dagger', 'weapon')).toBe('alt'); expect(slot('9 +2 arrows (in quiver)', 'arrow', 'weapon')).toBe('quiver');
    expect(slot('a small shield (being worn)', 'small shield', 'armor')).toBe('shield'); expect(slot('a silver ring (on right hand)', 'x', 'ring')).toBe('ring2'); expect(slot('a blindfold (being worn)', 'blindfold', 'tool')).toBe('eyes'); expect(slot('an apple', 'apple', 'food')).toBe(null);
    for (const t of all.filter((t) => t.cls === 'armor')) expect(SLOTS[wornOn(t)]).toBeTruthy();
    expect(['cloak of protection', 'shield of reflection', 'helm of telepathy', 'gauntlets of power', 'speed boots', 'T-shirt', 'plate mail', 'robe'].map((n) => wornOn(thing(n, 'armor')))).toEqual(['cloak', 'shield', 'helmet', 'gloves', 'boots', 'shirt', 'body', 'cloak']);
  });
  it('never hides an item, even when two claim one place', () => { const p = pack([item('a', 'x (being worn)', 'helmet', 'armor'), item('b', 'y (being worn)', 'fedora', 'armor')], 10); expect(p.worn.size).toBe(1); expect(p.loose.length).toBe(1); });
  it('gives no two slots the same square', () => { for (const cols of [7, 10]) { const seen = new Set(); for (const id of Object.keys(SLOTS)) { const b = slotBox(id, cols); for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) { const k = `${b.x + x},${b.y + y}`; expect(seen.has(k)).toBe(false); seen.add(k); } } } });
  it('keeps things where the player put them, and moves whatever was there', () => {
    const items = KEYS.slice(0, 5).map((k) => item(k, 'a potion', 'x', 'potion')), places = new Map(); pack(items, 10, places); places.delete('d'); places.set('d', { x: 0, y: 0 });
    const p = pack(items, 10, places), at = (k) => { const l = p.loose.find((q) => q.item.key === k); return [l.x, l.y]; }; tidy(p); expect(at('d')).toEqual([0, 0]); expect(at('a')).not.toEqual([0, 0]); expect(at('e')).toEqual([4, 0]);
    pack(items.slice(1), 10, places); expect(places.has('a')).toBe(false); expect(places.get('d')).toEqual({ x: 0, y: 0 });
  });

  it('lights the slots a thing can go to', () => {
    const on = (worn) => new Map(Object.entries(worn).map(([s, text]) => [s, { text }])), lit = (from, t, worn = {}) => fits(from, t, on(worn)).sort().join(' '), full = (from, t, worn = {}) => taken(from, t, on(worn)).join(' '), ring = thing('x', 'ring'), shield = thing('small shield', 'armor');
    expect(lit('sack', ring)).toBe('ring1 ring2'); expect(lit('sack', ring, { ring1: 'a ring (on left hand)' })).toBe('ring2'); expect(lit('ring1', ring, { ring1: 'a ring (on left hand)' })).toBe('ring1');
    expect(lit('sack', thing('dagger', 'weapon'))).toBe('quiver weapon'); expect(lit('weapon', thing('dagger', 'weapon'))).toBe('alt quiver'); expect(lit('sack', thing('apple', 'food'))).toBe('weapon'); expect(lit('sack', { kind: 'corpse', name: 'newt' })).toBe('weapon');
    expect(lit('sack', thing('plate mail', 'armor'))).toBe('body'); expect(lit('sack', thing('plate mail', 'armor'), { cloak: 'a cloak (being worn)' })).toBe(''); expect(lit('sack', thing('T-shirt', 'armor'), { body: 'a mail (being worn)' })).toBe('');
    expect(lit('sack', shield, { weapon: 'a spear (weapon in right hand)' })).toBe('shield'); expect(lit('sack', shield, { weapon: 'a two-handed sword (weapon in hands)' })).toBe(''); expect(lit('sack', shield, { alt: 'a dagger (wielded in left hand)' })).toBe('');
    expect(lit('sack', thing('blindfold', 'tool'))).toBe('eyes weapon'); expect(lit('sack', thing('x', 'amulet'))).toBe('amulet');
    // Armour always shows its own place, and nowhere else, even when something has to come off first.
    for (const t of all.filter((t) => t.cls === 'armor')) { const own = wornOn(t); expect(lit('sack', t)).toBe(own); expect(full('sack', t)).toBe(''); expect(lit('sack', t, { [own]: 'a thing (being worn)' })).toBe(''); expect(full('sack', t, { [own]: 'a thing (being worn)' })).toBe(own); expect(lit(own, t, { [own]: 'a thing (being worn)', cloak: 'a cloak (being worn)' })).toBe(own); expect(full(own, t, { [own]: 'a thing (being worn)' })).toBe(''); expect(intent(own, own, t)).toBe(null); }
    expect(full('sack', thing('T-shirt', 'armor'), { cloak: 'a cloak (being worn)' })).toBe('shirt'); expect(inTheWay('shirt', on({ cloak: 'a cloak (being worn)', body: 'a mail (being worn)' }))).toEqual(['cloak', 'body']);
    expect(full('sack', shield, { weapon: 'a two-handed sword (weapon in hands)' })).toBe('shield'); expect(inTheWay('shield', on({ weapon: 'a spear (weapon in right hand)', alt: 'a dagger (wielded in left hand)' }))).toEqual(['alt']);
    expect(full('sack', ring, { ring1: 'a ring (on left hand)' })).toBe('ring1'); expect(full('helmet', thing('helmet', 'armor'), { helmet: 'a helmet (being worn)' })).toBe(''); expect(full('sack', thing('dagger', 'weapon'), { weapon: 'a spear (weapon in right hand)' })).toBe('');
  });
  it('puts a ring on the hand it was dropped on', async () => {
    for (const slot of ['ring1', 'ring2']) {
      const ring = thing('x', 'ring'); let did = 0, asked = null, worn = null;
      const log = await play((ask) => {
        if (ask.kind === 'command') return [{ key: '\x17' }, { key: 'i' }, { key: 'i' }][did++] || null;
        if (ask.kind === 'line') return { text: 'blessed ring of adornment' };
        if (ask.bag) { const it = ask.items.find((i) => i.thing?.cls === 'ring'); if (did > 2) { worn = slotOf(it); return null; } return { picks: [{ index: it.index }] }; }
        if (ask.kind === 'menu') { const keys = intent('sack', slot, ring); return { picks: [{ index: ask.items.find((i) => keys.includes(i.key)).index }] }; }
        if (ask.kind === 'key' && ask.choices === 'rl') { asked = ask.query; return { key: handFor(slot, ring) }; }
        return { key: '\x1b' };
      }, { seed: 7, options: { playmode: 'debug', role: 'Valkyrie' } });
      expect(log.crash).toBeNull(); expect(asked).toMatch(/Right or Left/); expect(worn).toBe(slot);
    }
  });

  // The whole way through the real engine, as the sack does it: pick a thing, then the action the drag stands for.
  it('takes off, puts on, wields and drops by NetHack’s own menus', async () => {
    const drags = [['c', 'shield', 'sack'], ['c', 'sack', 'hero'], ['b', 'alt', 'weapon'], ['d', 'sack', 'out']], seen = []; let now = null, look = true;
    const log = await play((ask) => {
      if (ask.kind === 'command') { if (look) { look = false; return { key: 'i' }; } return null; }
      if (ask.bag) { const p = pack(ask.items, 10), worn = Object.fromEntries([...p.worn].map(([s, i]) => [s, i.key])); seen.push({ worn, loose: p.loose.map((l) => l.item.key) }); now = drags.shift(); if (!now) return { picks: null }; look = true; return { picks: [{ index: ask.items.find((i) => i.key === now[0]).index }] }; }
      if (ask.kind === 'menu') { expect(ask.title).toMatch(/^Do what with/); expect(ask.bag).toBe(false); const [key, from, to] = now, t = seen.at(-1), keys = intent(from, to, key === 'c' ? thing('small shield', 'armor') : key === 'b' ? thing('dagger', 'weapon') : thing('food ration', 'food')); expect(t).toBeTruthy(); return { picks: [{ index: ask.items.find((i) => keys.includes(i.key)).index }] }; }
      return { key: '\x1b' };
    }, { seed: 7 });
    expect(log.crash).toBeNull(); expect(seen.map((s) => [s.worn.weapon, s.worn.shield, s.loose.join('')])).toEqual([['a', 'c', 'd'], ['a', undefined, 'cd'], ['a', 'c', 'd'], ['b', 'c', expect.stringMatching(/^a?d$/)], ['b', 'c', expect.not.stringMatching(/d/)]]);
  });
  // Wishes for things (they come as e, f, g...), puts the first ones on, then lets go of the last on a place that is taken, as the sack does it.
  const swapped = async (wishes, slot) => {
    const did = [], left = [...wishes]; let on = 0, job = null, now = null, start = null, end = null;
    const log = await play((ask) => {
      if (ask.kind === 'command') return left.length ? { key: '\x17' } : { key: 'i' };
      if (ask.kind === 'line') return { text: left.shift() };
      if (ask.bag) {
        const p = pack(ask.items, 10), nth = (n) => ask.items.find((i) => i.key === 'efgh'[n]);
        if (on < wishes.length - 1) { const it = nth(on++); now = { item: it, keys: intent('sack', wornOn(it.thing), it.thing), hand: null }; } else {
          const wornNow = Object.fromEntries([...p.worn].map(([s, i]) => [s, i.key]));
          if (!start) { start = wornNow; job = swapFor('sack', slot, nth(wishes.length - 1), p.worn); expect(job).toBeTruthy(); }
          now = job.next(p); if (!now) { end = wornNow; return null; } did.push(now.item.key); if (did.length > 9) return null;
        }
        return { picks: [{ index: now.item.index }] };
      }
      if (ask.kind === 'menu' && /^Do what with/.test(ask.title)) return { picks: [{ index: now.keys.map((k) => ask.items.find((i) => i.key === k)).find(Boolean).index }] };
      if (ask.kind === 'key' && ask.choices === 'rl') return { key: now.hand || 'l' };
      return { key: '\x1b' };
    }, { seed: 7, options: { playmode: 'debug', role: 'Valkyrie' } });
    expect(log.crash).toBeNull(); expect(end).toBeTruthy(); return { start, end, steps: did.length };
  };
  it('swaps what is worn for what is dropped on it', async () => {
    const mails = ['uncursed ring mail', 'uncursed plate mail'], rings = ['uncursed ring of adornment', 'uncursed ring of protection'];
    for (const [wishes, to, slot] of [[mails, 'body', 'body'], [mails, 'hero', 'body'], [rings, 'ring1', 'ring1'], [['uncursed amulet of ESP', 'uncursed amulet of life saving'], 'amulet', 'amulet'], [['uncursed blindfold', 'uncursed lenses'], 'eyes', 'eyes']]) {
      const r = await swapped(wishes, to); expect([r.start[slot], r.end[slot], r.steps]).toEqual(['e', 'f', 2]); expect(r.end.ring2).toBe(undefined); expect(r.end.shield).toBe('c');
    }
  }, 60000);
  it('takes off what covers the place first, and puts it back after', async () => {
    const r = await swapped(['uncursed Hawaiian shirt', 'uncursed ring mail', 'uncursed leather cloak', 'uncursed T-shirt'], 'shirt');
    expect(r.start).toMatchObject({ shirt: 'e', body: 'f', cloak: 'g' }); expect(r.end).toMatchObject({ shirt: 'h', body: 'f', cloak: 'g' }); expect(r.steps).toBe(6);
  }, 60000);
  it('puts a two-handed weapon away for a shield', () => {
    const sword = item('a', 'a two-handed sword (weapon in hands)', 'two-handed sword', 'weapon'), shield = item('b', 'a small shield', 'small shield', 'armor'), job = swapFor('sack', 'shield', shield, pack([sword, shield], 10).worn);
    expect(job.next(pack([sword, shield], 10))).toMatchObject({ item: sword, keys: ['-', 'T', 'R'] }); const bare = pack([{ ...sword, text: 'a two-handed sword' }, shield], 10); expect(job.next(bare)).toMatchObject({ item: shield, keys: ['W'] });
    expect(job.next(pack([{ ...sword, text: 'a two-handed sword' }, { ...shield, text: 'a small shield (being worn)' }], 10))).toBe(null);
  });
  it('gives up on a swap when something cursed stays on, and leaves the hero dressed', async () => {
    const r = await swapped(['cursed ring mail', 'uncursed leather cloak', 'uncursed plate mail'], 'body'); expect(r.end).toMatchObject({ body: 'e', cloak: 'f' }); expect(r.steps).toBe(3);
    const c = await swapped(['uncursed ring mail', 'cursed leather cloak', 'uncursed plate mail'], 'body'); expect(c.end).toMatchObject({ body: 'e', cloak: 'f' }); expect(c.steps).toBe(1);
  }, 60000);
  it('leaves the rest to plain drags', () => {
    const on = new Map([['body', item('a', 'a ring mail (being worn)', 'ring mail', 'armor')]]), mail = item('b', 'a plate mail', 'plate mail', 'armor');
    for (const to of ['out', 'sack', 'weapon', 'quiver']) expect(swapFor('sack', to, mail, on)).toBe(null); expect(swapFor('sack', 'body', mail, new Map())).toBe(null); expect(swapFor('body', 'hero', mail, on)).toBe(null); expect(swapFor('sack', 'helmet', item('c', 'a helmet', 'helmet', 'armor'), on)).toBe(null);
  });
  it('is only for what the hero carries, not for piles on the floor', async () => {
    const menus = [], keys = ['D', ',', 'i']; await play((ask) => { if (ask.kind === 'command') return keys.length ? { key: keys.shift() } : null; if (ask.kind !== 'menu') return { key: '\x1b' }; menus.push([ask.title, ask.bag]); if (/what type/i.test(ask.title)) return { picks: [{ index: ask.items.find((i) => /All types/.test(i.text)).index }] }; return { picks: /drop/i.test(ask.title) ? ask.items.filter((i) => /dagger|food/.test(i.text)).map((i) => ({ index: i.index })) : null }; }, { seed: 7 });
    expect(menus.length).toBeGreaterThan(3); expect(menus.filter(([, bag]) => bag).length).toBe(1); expect(menus.at(-1)[1]).toBe(true); expect(menus.find(([t]) => /pick up/i.test(t))[1]).toBe(false);
  });
});
