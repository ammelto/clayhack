import { describe, expect, it } from 'vitest';
import { Satchel, signOf } from '../src/game/satchel.js';
import { rolledUp } from '../src/game/belt.js';
import { hides, placeAt, spotOf } from '../src/ui/carry.js';
import { settings } from '../src/settings.js';
import { props } from '../src/models/registry.js';
import { play } from './player.mjs';

// Plays with the bag lying open. `acts` are done one at a time when NetHack waits for a command and the bag has nothing to ask: an answer, or a function of the bag.
async function carry(acts, { open = true, seed = 7, role = 'Samurai', reply = () => null } = {}) {
  const bag = new Satchel(), shown = [], times = [], seen = [], status = {}; let gear = null, shots = null, done = 0, looks = 0; bag.open = open;
  const log = await play((ask, m) => {
    const messages = m.events.filter((e) => e.t === 'message').map((e) => e.text); for (const e of m.events) if (e.t === 'status') status[e.field] = e.value; else if (e.t === 'gear') gear = e; else if (e.t === 'shots') shots = e.list;
    const s = bag.step(ask, { sign: signOf({ gear, shots, status }), messages }); if (s) { if (s.answer.key === 'i') looks++; return s.answer; }
    let a = reply(ask); if (!a && ask.kind === 'command') { times.push(+status.time); seen.push(bag.list.filter((i) => i.pick).map((i) => i.text)); const act = acts[done++]; if (!act) return null; a = typeof act === 'function' ? act(bag) : act; }
    if (!a) { shown.push(ask); a = ask.kind === 'key' ? { key: '\x1b' } : ask.kind === 'menu' ? { picks: null } : ask.kind === 'line' ? { text: null } : ask.kind === 'extended' ? { name: null } : {}; }
    bag.sent(ask); return a;
  }, { seed, options: { playmode: 'debug', role, race: 'human', align: 'lawful' } });
  expect(log.crash).toBeNull(); return { bag, shown, times, seen, looks: () => looks };
}
const has = (list, what) => list.some((t) => what.test(t));

describe('the bag that lies open', () => {
  it('knows what the hero has before anything is done, which takes no time', async () => {
    const { seen, times, shown } = await carry([{ key: '\x1b' }]); expect(has(seen[0], /katana/)).toBe(true); expect(times[1] ?? times[0]).toBe(times[0]); expect(shown).toEqual([]);      // the player sees nothing of it
  });
  it('does not ask for what nobody looks at', async () => { const { looks, seen } = await carry([{ key: 's' }, { key: 's' }], { open: false }); expect(looks()).toBe(0); expect(seen[0]).toEqual([]); });
  it('does not look again while nothing has changed', async () => { const { looks } = await carry([{ key: '\x1b' }, { key: '\x1b' }, { key: '\x1b' }]); expect(looks()).toBe(1); });
  it('picks a thing from NetHack’s menu, and NetHack asks what to do with it', async () => {
    const { shown } = await carry([(b) => b.pick(b.list.find((i) => /katana/.test(i.text)).key)]); expect(shown.length).toBe(1); expect(shown[0].kind).toBe('menu'); expect(shown[0].title).toMatch(/katana/);
  });
  it('sees at once what has been dropped, and what has been picked up again', async () => {
    let key; const { seen } = await carry([(b) => { key = b.list.find((i) => /short sword|wakizashi/.test(i.text)).key; return { key: 'd' }; }, { key: ',' }, { key: '\x1b' }], { reply: (ask) => (ask.kind === 'key' && /drop/.test(ask.query || '') ? { key } : null) });
    expect(has(seen[0], /short sword|wakizashi/)).toBe(true); expect(has(seen[1], /short sword|wakizashi/)).toBe(false); expect(has(seen[2], /short sword|wakizashi/)).toBe(true);
  });
  it('leaves the picking alone when the thing is gone', () => {
    const b = new Satchel(); b.open = true; expect(b.pick('q')).toEqual({ key: 'i' }); expect(b.step({ kind: 'menu', bag: true, items: [{ pick: true, key: 'a', index: 1, text: 'a dagger' }] })).toEqual({ answer: { picks: null } });
  });
  it('does not go on asking when there is nothing in it', () => {
    const b = new Satchel(), ask = { kind: 'command' }; b.open = true; expect(b.step(ask, { sign: '1' })).toEqual({ answer: { key: 'i' } }); expect(b.step(ask, { sign: '1', messages: ['Not carrying anything.'] })).toBeNull();
    expect(b.step(ask, { sign: '2', messages: ['It is hot here.'] })).toBeNull(); expect(b.step(ask, { sign: '2', messages: ['a - a dagger.'] })).toEqual({ answer: { key: 'i' } });
  });
});

describe('the picture of the bag', () => {
  // A chest is put away after each turn, open or not, and the picture of the bag used to stand still from then on.
  // Nor may it stop a bag that is being put away just then (view/work.js). where: what has the picture.
  const stops = async (where) => {
    globalThis.matchMedia ??= () => ({ matches: false }); const { Bag } = await import('../src/ui/bag.js'), { Box } = await import('../src/ui/box.js'); let n = 0; const dock = {}, el = {}, bag = Object.create(Bag.prototype, { satchel: { value: { open: true } }, dock: { value: dock }, view: { value: { canvas: { parentNode: { dock, el, going: {} }[where] }, stop: () => n++ } } }); Box.prototype.stop.call({ bag, el }); return n;
  };
  it('goes on when a chest is put away that had not borrowed it', async () => { expect(await stops('dock')).toBe(0); expect(await stops('going')).toBe(0); });
  it('stops when the chest had it', async () => { expect(await stops('el')).toBe(1); });
  // The bar finds its place only after the window has changed, and the bag stood where the bar had been.
  it('is laid out anew when there is other room above the bar, and not each time somebody looks', async () => {
    const { Bag } = await import('../src/ui/bag.js'), room = { wide: 1180, high: 660 }; let n = 0; const bag = Object.create(Bag.prototype, { home: { value: true }, carry: { value: { room } }, draw: { value() { n++; this.within = JSON.stringify(room); } } });
    bag.settle(); bag.settle(); expect(n).toBe(1); room.high = 640; bag.settle(); expect(n).toBe(2); bag.held = true; room.high = 600; bag.settle(); expect(n).toBe(2);
  });
});

describe('what is carried about the screen', () => {
  const room = { wide: 1440, high: 780 };
  it('stands where it was put', () => { const s = spotOf(300, 120, 240, 260, room); expect(placeAt(s, 240, 260, room)).toEqual({ left: 300, top: 120 }); });
  it('stays in its corner in another window, and whole', () => {
    const s = spotOf(1440 - 240 - 8, 780 - 260 - 8, 240, 260, room), small = { wide: 900, high: 560 }; expect(placeAt(s, 240, 260, small)).toEqual({ left: 900 - 240 - 8, top: 560 - 260 - 8 });
    const out = spotOf(-90, 2000, 240, 260, room), at = placeAt(out, 240, 260, small); expect(at.left).toBe(8); expect(at.top).toBe(560 - 260 - 8);
  });
  it('gets out of the way of whoever takes aim when it lies over them, and not when it is beside them', () => {
    const hero = { left: 700, top: 300, right: 760, bottom: 420 }, box = (left, top, right, bottom) => ({ left, top, right, bottom }); expect(hides(box(500, 340, 1000, 380), hero)).toBe(true); expect(hides(box(600, 200, 900, 500), hero)).toBe(true);
    expect(hides(box(300, 200, 690, 500), hero)).toBe(false); expect(hides(box(500, 100, 1000, 320), hero)).toBe(false); expect(hides(box(0, 0, 0, 0), hero)).toBe(false);      // beside them, over the tip of their hat, and shut
  });
  it('opens where it always did until it has been put somewhere', () => { expect(settings.get('spots')).toEqual({}); expect(settings.get('rolled')).toBe(false); });
  it('is a good deal smaller as a rolled up belt, and fits what room there is', () => {
    const s = rolledUp({ width: 600, height: 500 }, 36); expect(s.rolled).toBe(true); expect(s.width * s.unit).toBeLessThan(150); expect(s.height * s.unit).toBeLessThan(240);
    const tight = rolledUp({ width: 70, height: 120 }, 36); expect(tight.width * tight.unit).toBeLessThanOrEqual(70.5); expect(tight.height * tight.unit).toBeLessThanOrEqual(120.5);
  });
  it('has a shape of its own on the bar for when it is open', () => { const all = props.map((d) => d.name); for (const n of ['sack', 'arrow', 'book']) expect(all).toEqual(expect.arrayContaining([`carried-${n}`, `carried-${n}-open`])); });
});
