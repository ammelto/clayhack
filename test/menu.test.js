// The right mouse button: NetHack's own list of what can be done somewhere, or just a look.
import { describe, expect, it } from 'vitest';
import { play } from './player.mjs';

// Plays `steps`, each given where the hero stands, and returns what came of each: the ask that followed and the messages.
async function follow(steps, extra = {}) {
  let hero = null, n = 0; const out = [];
  const log = await play((ask, m) => {
    for (const e of m.events) if (e.t === 'cursor' && e.hero) hero = { x: e.x, y: e.y };
    out.push({ kind: ask.kind, items: ask.items?.map((i) => i.text), said: m.events.filter((e) => e.t === 'message').map((e) => e.text) });
    const s = steps[n++]; return s ? s(hero, ask) : null;
  }, { seed: 7, options: { legacy: false }, ...extra });
  expect(log.crash).toBeNull(); return out.slice(1);
}
const right = (dx, menu) => (h) => ({ x: h.x + dx, y: h.y, [menu ? 'menu' : 'look']: true }), leave = () => ({ picks: null });

describe('the right mouse button', () => {
  it('lists what can be done there, or looks, and can change its mind in the middle of a game', async () => {
    const [near, , look, far, , me, , again] = await follow([right(1, true), leave, right(1), right(3, true), leave, right(0, true), leave, right(1)]);
    expect(near.kind).toBe('menu'); expect(near.items).toEqual(['Move here', 'Look at map symbol']);
    expect(look).toMatchObject({ kind: 'command', said: ['floor of a room'] });
    expect(far.items).toEqual(['Throw something', 'Travel here', 'Look at map symbol']);
    expect(me.items).toEqual(expect.arrayContaining(['Go up the stairs', 'Drop items', 'Search around you']));
    expect(again).toMatchObject({ kind: 'command', said: ['floor of a room'] });
  });
  it('does what is picked', async () => {
    const pick = (what) => (h, ask) => ({ picks: [{ index: ask.items.find((i) => i.text === what).index, count: -1 }] });
    const out = await follow([right(1, true), pick('Look at map symbol'), right(1, true), pick('Move here')]);
    expect(out[1].said).toEqual(['floor of a room']); expect(out[3].kind).toBe('command');
  });
  it('works with options kept from before there was a menu', async () => {
    const files = { '/.nethackrc': new TextEncoder().encode('OPTIONS=!perm_invent\nBIND=mouse1:mouseaction\nBIND=mouse2:clicklook\n') };
    const [menu, , look] = await follow([right(1, true), leave, right(1)], { files });
    expect(menu.kind).toBe('menu'); expect(look.said).toEqual(['floor of a room']);
  });
});
