import { describe, expect, it } from 'vitest';
import { FIELD, holds, pageOf, Pile, spread, tileRoom } from '../src/game/pile.js';
import { play } from './player.mjs';

// Plays through the real engine with things on the floor. `before` are answers to give first; `acts` are done one at a time to the spread pile.
async function lie(before, acts, { seed = 7, choices, can, idle = true, after = 2 } = {}) {
  const pile = new Pile({ can }), seen = [], said = [], shown = []; let turn = 0, left = after, messages = [];
  const log = await play((ask, m) => {
    for (const e of m.events) { if (e.t === 'message') { said.push(e.text); messages.push(e.text); } if (e.t === 'status' && e.field === 'time') turn = +e.value; }
    const s = pile.step(ask, { hp: 99, idle, messages }); messages = []; if (s?.answer) { said.push(...(s.said || [])); return s.answer; }
    if (s?.hold) { const now = pile.now; seen.push({ turn, asked: now.asked, names: now.items.map((i) => i.text) }); const act = acts.shift(); return act ? act(pile, now) : pile.leave(); }
    if (ask.kind === 'command' && !before.length && left-- <= 0) return null;
    const b = before[0], a = typeof b === 'function' ? b(ask) : b; if (a) { before.shift(); return a; }
    shown.push(ask); return ask.kind === 'command' ? { key: '\x1b' } : ask.kind === 'menu' ? { picks: null } : ask.kind === 'extended' ? { name: null } : { key: '\x1b' };
  }, { seed, choices, options: { playmode: 'debug', role: 'Valkyrie', race: 'human', align: 'neutral', pettype: 'none' } });
  expect(log.crash).toBeNull(); return { seen, said, shown, turn, pile };
}
const wish = (text) => [{ key: '\x17' }, { text }], drop = (...letters) => [{ key: 'd' }, { key: letters[0] }, ...(letters.length > 1 ? drop(...letters.slice(1)) : [])], away = [{ key: 'l' }, { key: 'h' }];
const every = (p, now) => p.take(new Map(now.items.map((i) => [i.index, -1]))), has = (list, re) => list.some((t) => re.test(t));

describe('a pile on the floor', () => {
  it('knows NetHack’s page of what is here from other pages', () => {
    const page = (...lines) => pageOf({ kind: 'text', lines });
    expect(page('There is a fountain here.', '', 'Things that are here:', 'a dagger', 'an apple')).toEqual({ head: 'Things that are here:', before: ['There is a fountain here.'], names: ['a dagger', 'an apple'] });
    expect(page('Things that you feel here:', 'a dagger', 'an apple')).toBeNull(); expect(page('Discoveries', '', 'a dagger')).toBeNull(); expect(pageOf({ kind: 'command' })).toBeNull();
  });
  it('comes up by itself on walking onto it, with no page to put away, and leaving it takes no time', async () => {
    const { seen, shown } = await lie([...drop('a', 'b'), ...away], []);
    expect(shown.filter((a) => a.kind !== 'command')).toEqual([]); expect(seen.length).toBe(1); expect(seen[0].asked).toBe(false); expect(seen[0].names.length).toBe(2); expect(has(seen[0].names, /spear/)).toBe(true); expect(has(seen[0].names, /dagger/)).toBe(true);
  });
  it('takes everything, or some of it, in a single turn', async () => {
    const all = await lie([...drop('a', 'b'), ...away], [every, null]); expect(all.seen.length).toBe(1); expect(has(all.said, /spear/)).toBe(true); expect(all.turn - all.seen[0].turn).toBeLessThanOrEqual(1);
    const some = await lie([...wish('7 apples'), ...drop('a', 'b', 'e'), ...away, null].filter(Boolean), [(p, now) => p.take(new Map([[now.items.find((i) => /apples/.test(i.text)).index, 3]]))]);
    expect(has(some.said, /3 .*apples/)).toBe(true); expect(some.turn - some.seen[0].turn).toBeLessThanOrEqual(1);
  });
  it('is spread out when the player asks to pick things up', async () => {
    const { seen } = await lie([...drop('a', 'b'), { key: ',' }], []); expect(seen.map((s) => s.asked)).toEqual([true]);
  });
  // NetHack only says "There are several objects here." then, with no page of them.
  it('comes up as well with five things and more', async () => {
    const { seen, shown } = await lie([...wish('3 apples'), ...wish('2 pears'), ...wish('whistle'), ...drop('a', 'b', 'e', 'f', 'g'), ...away], [every, null], { after: 3 }); expect(shown.filter((a) => a.kind !== 'command')).toEqual([]); expect(seen.length).toBe(1); expect(seen[0].names.length).toBe(5);
  });
  it('is not in the way of somebody who types ahead: they are only told', async () => {
    const { seen, said, shown } = await lie([...drop('a', 'b'), ...away], [], { idle: false }); expect(seen).toEqual([]); expect(shown.filter((a) => a.kind !== 'command')).toEqual([]); expect(has(said, /^Things that are here: .*dagger.*, .*spear/)).toBe(true);
  });
  it('leaves NetHack’s page and list as they are when it cannot be shown', async () => {
    const { seen, shown } = await lie([...drop('a', 'b'), ...away, (a) => a.kind === 'command' && { key: ',' }], [], { can: () => false }); expect(seen).toEqual([]); expect(shown.filter((a) => a.kind !== 'command').map((a) => a.kind)).toEqual(['text', 'menu']);
  });
  it('opens a chest that lies in it, also the second of two that look the same', async () => {
    const { seen, shown } = await lie([...wish('empty unlocked chest'), ...wish('empty unlocked chest named box'), ...drop('e', 'f'), ...away], [(p, now) => { expect(now.items.every(holds)).toBe(true); return p.open(now.items.find((i) => /named box/.test(i.text))); }]);
    expect(seen.length).toBe(1); const asked = shown.filter((a) => a.kind !== 'command'); expect(asked.length).toBeGreaterThan(0); expect(asked[0].title).toMatch(/Do what with/); expect(has([asked[0].title], /box/)).toBe(true);
  });
});

describe('the room on a tile', () => {
  it('has a place for each thing, on the tile, and none on top of another', () => {
    for (const narrow of [false, true]) for (const front of [false, true]) for (let n = 1; n <= 40; n++) {
      const { cells } = spread(n, { narrow, front }); expect(cells.length).toBe(n);
      for (const [i, c] of cells.entries()) { expect(c.x - c.w / 2).toBeGreaterThanOrEqual(FIELD.x0 - 1e-6); expect(c.x + c.w / 2).toBeLessThanOrEqual(FIELD.x1 + 1e-6); expect(c.z - c.d / 2).toBeGreaterThanOrEqual(FIELD.z0 - 1e-6); expect(c.z + c.d / 2).toBeLessThanOrEqual(FIELD.z1 + 1e-6); for (const o of cells.slice(0, i)) expect(Math.abs(o.x - c.x) >= c.w - 1e-6 || Math.abs(o.z - c.z) >= c.d - 1e-6).toBe(true); }
    }
  });
  it('leaves the hero in the middle of the window in sight, and has room for the buttons', () => {
    // [width, height, what is free above, at the right and below, the top of the hero's card, and the left, when something is in the way at the right]
    for (const [w, h, top, right, bottom, hud, left] of [[1024, 768, 155, 14, 155, 607], [1440, 900, 176, 14, 120, 740], [1920, 1080, 176, 14, 120, 920], [768, 1024, 176, 14, 170, 870], [375, 812, 190, 8, 190, 683], [320, 568, 190, 8, 190, 440], [812, 375, 176, 14, 170, 215], [1280, 800, 176, 0, 170, 640, 14]]) {
      const r = tileRoom({ w, h, top, right, bottom, hud, left }), name = `${w}x${h}`, box = { x0: r.left, x1: r.left + r.side, y0: r.top, y1: r.top + r.side }; expect(r.side, name).toBeGreaterThanOrEqual(90);
      expect(box.x0, name).toBeGreaterThanOrEqual(0); expect(box.x1, name).toBeLessThanOrEqual(w); expect(box.y1, name).toBeLessThanOrEqual(h); expect(box.x0 < w / 2 && box.x1 > w / 2 && box.y0 < h / 2 && box.y1 > h / 2, name).toBe(false);
      if (r.foot.beside) { expect(r.foot.left + r.foot.width, name).toBeLessThanOrEqual(r.left); expect(box.y1, name).toBeLessThanOrEqual(hud); } else expect(r.foot.top + 80, name).toBeLessThanOrEqual(h); expect(r.foot.left, name).toBeGreaterThanOrEqual(0); expect(r.foot.left + r.foot.width, name).toBeLessThanOrEqual(w);
      expect(left == null ? r.left + r.off : r.left + r.side + r.off, name)[left == null ? 'toBeGreaterThanOrEqual' : 'toBeLessThanOrEqual'](left == null ? w : 0);      // it comes from outside the window
    }
  });
});
