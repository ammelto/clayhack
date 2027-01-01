import { describe, expect, it } from 'vitest';
import { Loot, arrived, kindOf, nameOf } from '../src/game/loot.js';
import { Pile } from '../src/game/pile.js';
import { State } from '../src/game/state.js';
import { LOOT, quick } from '../src/ui/prompts.js';
import { play } from './player.mjs';

// Plays with a container through the real engine. `before` are answers to give first; `acts` are done one at a time to the open picture.
async function open(before, acts, { choices, seed = 3, also = () => null } = {}) {
  const loot = new Loot(), seen = [], said = [], shown = []; let turn = 0, after = 0;
  const log = await play((ask, m) => {
    for (const e of m.events) { if (e.t === 'message') said.push(e.text); if (e.t === 'status' && e.field === 'time') turn = +e.value; }
    const say = (a) => { if (a) loot.sent(ask, a); return a; }, s = loot.step(ask, { hp: 99, messages: m.events.filter((e) => e.t === 'message').map((e) => e.text) });
    if (s?.answer) return say(s.answer);
    if (s?.hold) { const now = loot.now; seen.push({ turn, title: now.title, kind: now.kind, side: now.side, contents: now.contents.map((i) => i.text), pack: now.pack.map((i) => i.text) }); const act = acts.shift(); return say(loot.do(act ? act(now) : { close: true })); }
    const mine = also(s?.show || ask, loot); if (mine) return say(mine);
    if (ask.kind === 'command' && !before.length) { if (seen.length || after++ > 1) return null; }
    const b = before[0]; if (b && (typeof b === 'function' ? b(ask) : true)) { before.shift(); return say(typeof b === 'function' ? b(ask) : b); }
    shown.push(ask); return say(ask.kind === 'command' ? { key: '\x1b' } : ask.kind === 'menu' ? { picks: null } : ask.kind === 'extended' ? { name: null } : { key: '\x1b' });
  }, { seed, choices, options: { playmode: 'debug', role: 'Valkyrie' } });
  expect(log.crash).toBeNull(); return { seen, said, shown, turn, loot };
}
const wish = (text) => [{ key: '\x17' }, { text }], drop = (re) => [{ key: 'i' }, (ask) => ask.bag && { picks: [{ index: ask.items.find((i) => re.test(i.text)).index }] }, (ask) => /^Do what with/.test(ask.title) && { picks: [{ index: ask.items.find((i) => i.key === 'd').index }] }];
const use = (re) => [{ key: 'i' }, (ask) => ask.bag && { picks: [{ index: ask.items.find((i) => re.test(i.text)).index }] }, (ask) => /^Do what with/.test(ask.title) && { picks: [{ index: ask.items.find((i) => i.key === 'a').index }] }];
const find = (list, re) => list.find((i) => re.test(i.text)), has = (list, re) => list.some((t) => re.test(t));

describe('a chest or a sack', () => {
  it('is called what NetHack calls it, and looks like no more than that', () => {
    expect([nameOf('Do what with your sack?'), nameOf('The chest is empty.  Do what with it?'), nameOf('Your bag is now empty.  Do what with it?'), nameOf('Do what with it?')]).toEqual(['Your sack', 'The chest', 'Your bag', 'The container']);
    expect(['The chest', 'The large box', 'The ice box', 'Your bag called chest', 'Your sack', 'The container'].map(kindOf)).toEqual(['chest', 'box', 'ice-box', 'bag', 'bag', 'bag']);
    expect(arrived(['You hear a door.', 'k - 2 daggers (5 in total).'])).toEqual({ key: 'k', count: 2 }); expect(arrived(['You have a little trouble removing c - an anvil.'])).toEqual({ key: 'c', count: 0 }); expect(arrived(['$ - 12 gold pieces.'])).toEqual({ key: '$', count: 12 }); expect(arrived(['The chest is empty.'])).toBeNull();
  });
  it('shows what is in it and what the hero has, puts in, takes out, and drops on the floor', async () => {
    const { seen, said, shown } = await open([...wish('sack'), ...wish('7 apples'), ...use(/ bag$/)], [
      (n) => ({ put: find(n.pack, /apples/) }), (n) => ({ put: find(n.pack, /food ration/) }), (n) => ({ take: find(n.contents, /apples/), count: 3 }), (n) => ({ drop: find(n.contents, /apples/), count: 2 }), (n) => ({ drop: find(n.contents, /food ration/) }), (n) => ({ drop: find(n.pack, /dagger/) }), () => ({ all: true }),
    ]);
    expect(shown).toEqual([]); expect(seen[0]).toMatchObject({ kind: 'bag', side: 'in', contents: [] }); expect(has(seen[0].pack, /7 .*apples/)).toBe(true);
    expect(seen.map((s) => s.contents.map((t) => t.replace(/^an? | \(.*|uncursed |blessed |cursed /g, '')).sort().join(', '))).toEqual(['', '7 apples', '7 apples, food ration', '4 apples, food ration', '2 apples, food ration', '2 apples', '2 apples', '']);
    expect(has(seen[4].pack, /^3 .*apples/)).toBe(true); expect(has(seen[5].pack, /food ration/)).toBe(false); expect(has(seen[6].pack, /dagger/)).toBe(false); expect(has(seen[7].pack, /^5 .*apples/)).toBe(true);
    expect(said.filter((t) => /^You drop /.test(t)).map((t) => t.replace(/an? (uncursed|blessed|cursed) |uncursed /, 'a '))).toEqual([expect.stringMatching(/2 (.* )?apples/), expect.stringMatching(/food ration/), expect.stringMatching(/dagger/)]);
  });
  it('takes the time NetHack takes: one turn to move something, two to throw it out, none to look', async () => {
    const { seen } = await open([...wish('sack'), ...use(/ bag$/)], [(n) => ({ put: find(n.pack, /food ration/) }), (n) => ({ put: find(n.pack, /dagger/) }), (n) => ({ drop: find(n.contents, /food ration/) }), () => ({ close: true })]);
    const t = seen.map((s) => s.turn); expect(seen.length).toBe(4); expect(t[1] - t[0]).toBeLessThanOrEqual(1); expect(t[2] - t[1]).toBeLessThanOrEqual(1); expect(t[3] - t[2]).toBeLessThanOrEqual(2); expect(t[3] - t[0]).toBeGreaterThan(1);
  });
  it('opens a chest on the floor again after each thing, also one of two', async () => {
    const chest = [...wish('empty unlocked chest'), ...drop(/chest/)], loot = [{ key: '#' }, { name: 'loot' }];
    const a = await open([...chest, ...loot], [(n) => ({ put: find(n.pack, /food ration/) }), (n) => ({ take: n.contents[0] })]);
    expect(a.seen.map((s) => [s.title, s.kind, s.contents.length])).toEqual([['The chest', 'chest', 0], ['The chest', 'chest', 1], ['The chest', 'chest', 0]]);
    let asked = null; const b = await open([...chest, ...wish('empty unlocked large box'), ...drop(/large box/), ...loot], [(n) => ({ put: find(n.pack, /food ration/) }), (n) => ({ drop: find(n.pack, /dagger/) }), (n) => ({ take: n.contents[0] })], { also: (ask) => (/Open which/.test(ask.title) ? ((asked = ask), { picks: [{ index: ask.items.find((i) => /chest/.test(i.text)).index }] }) : null) });
    expect(asked.how).toBe('one'); expect(b.seen.map((s) => [s.kind, s.contents.length])).toEqual([['chest', 0], ['chest', 1], ['chest', 1], ['chest', 0]]);
  });
  // What the button at the hero's feet sends, as in main.js. Every game begins on the stairs up, and on the first level they lead out of the game.
  it('is opened by the button also on the stairs, where a click on the hero would climb them', async () => {
    const before = [...wish('empty unlocked chest'), ...drop(/chest/)], state = new State(), pile = new Pile(), loot = new Loot(), asked = []; let offer = null, under = '', shown = null;
    const log = await play((ask, m) => {
      for (const e of m.events) state.apply(e); const say = (a) => { loot.sent(ask, a); return a; }, p = pile.step(ask); if (p?.answer) return say(p.answer); const l = loot.step(ask, { hp: 99 }); if (l?.answer) return say(l.answer); if (l?.hold) { shown = loot.now; return null; }
      const b = before[0]; if (b) { const a = typeof b === 'function' ? b(ask) : b; if (a) { before.shift(); return say(a); } }
      if (ask.kind === 'command' && !before.length && !offer) { [offer] = quick(state); const { x, y } = state.cursor; under = state.cell(x, y).terrain.sym; return say(offer.key === LOOT ? pile.reach() : offer.key ? { key: offer.key } : { x, y }); }
      if (offer) { asked.push(ask.query || ask.kind); return null; } return say(ask.kind === 'command' ? { key: '\x1b' } : ask.kind === 'menu' ? { picks: null } : { key: '\x1b' });
    }, { seed: 3, options: { playmode: 'debug', role: 'Valkyrie' } });
    expect(log.crash).toBeNull(); expect(offer.what).toBe('Open'); expect(under).toMatch(/up(stair|ladder)$/); expect(asked).toEqual([]); expect(shown).toMatchObject({ title: 'The chest', kind: 'chest', contents: [] });
  });
  it('hands over to NetHack’s own menus when asked, and leaves them alone', async () => {
    const { seen, shown } = await open([...wish('sack'), ...use(/ bag$/)], [() => ({ list: true })]); expect(seen.length).toBe(1); expect(shown.map((a) => a.title)).toEqual([expect.stringMatching(/bag/)]);
  });
  it('lists what can be done with a thing the hero has, with the container on top, and comes back to it', async () => {
    const lists = [], picks = [null, /^Put one in your bag$/, /^Put them in your bag$/, null, /^Drop /]; const pick = (ask, loot) => { if (!/^Do what with/.test(ask.title) || !loot.menu) return null; lists.push(ask); const re = picks.shift(), it = re && find(ask.items, re); return loot.chosen({ picks: it ? [{ index: it.index, count: -1 }] : null }); };
    const { seen, said, loot } = await open([...wish('sack'), ...wish('7 apples'), ...use(/ bag$/)], [(n) => ({ menu: find(n.pack, /apples/) }), (n) => ({ menu: find(n.pack, /apples/) }), (n) => ({ menu: find(n.pack, /apples/) }), (n) => ({ menu: find(n.pack, /being worn/) }), (n) => ({ menu: find(n.pack, /dagger/) })], { also: pick });
    expect(lists[0].items.slice(0, 2).map((i) => i.text)).toEqual(['Put them in your bag', 'Put one in your bag']); expect(has(lists[0].items.map((i) => i.text), /^Eat /)).toBe(true); expect(new Set(lists[0].items.map((i) => i.key)).size).toBe(lists[0].items.length);
    expect(has(lists[3].items.map((i) => i.text), /^Put /)).toBe(false); expect(has(lists[3].items.map((i) => i.text), /^Take off/)).toBe(true);
    expect(seen.map((s) => s.contents.map((t) => +/^\d+/.exec(t)?.[0] || 1))).toEqual([[], [], [1], [7], [7]]); expect(seen[1].turn).toBe(seen[0].turn); expect(seen[4].turn).toBe(seen[3].turn);
    expect(has(said, /^You drop .*dagger/)).toBe(true); expect(loot.on).toBe(false);
  });
  it('opens another bag from such a list, and stays with that one', async () => {
    const { seen } = await open([...wish('empty unlocked chest'), ...drop(/chest/), ...wish('empty sack'), { key: '#' }, { name: 'loot' }], [(n) => ({ menu: find(n.pack, /bag$/) }), (n) => ({ put: find(n.pack, /food ration/) })], { also: (ask, loot) => (loot.menu ? loot.chosen({ picks: [{ index: ask.items.find((i) => i.key === 'a').index }] }) : null) });
    expect(seen.map((s) => [s.kind, s.contents.length])).toEqual([['chest', 0], ['bag', 0], ['bag', 1]]);
  });
  it('lists what can be done with a thing in the container', async () => {
    const l = new Loot(), text = (t) => l.inside({ text: t }).items.map((i) => i.text); expect(text('a spear')).toEqual(['Take it out', 'Drop it on the floor']); expect(text('7 apples')).toEqual(['Take them out', 'Take one out', 'Drop them on the floor']);
    const { seen } = await open([...wish('sack'), ...wish('7 apples'), ...use(/ bag$/)], [(n) => ({ put: find(n.pack, /apples/) }), (n) => l.inside(n.contents[0]).items[1].what]); expect(seen.at(-1).contents).toEqual([expect.stringMatching(/^6 .*apples/)]);
  });
  it('stops when the letters of things move about', async () => {
    const { seen } = await open([...wish('sack'), ...use(/ bag$/)], [(n) => ({ put: find(n.pack, /food ration/) })], { choices: { fixinv: false } }); expect(seen.length).toBe(1);
  });
  it('knows what will not go in', () => {
    const l = new Loot(), now = { letter: 'f', sure: true }, t = (key, text, name, cls) => l.refuses({ key, text, thing: { kind: 'object', name, cls } }, now);
    expect(t('f', 'a sack', 'sack', 'tool')).toMatch(/itself/); expect(t('g', 'a sack', 'sack', 'tool')).toBeNull(); expect(t('c', 'a small shield (being worn)', 'small shield', 'armor')).toMatch(/off first/); expect(t('a', 'a spear (weapon in right hand)', 'spear', 'weapon')).toBeNull();
  });
});
