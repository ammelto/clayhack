// The treasure in the building in the middle of the sculpture (view/sculpture/room): that everything a game won stands there, where it can be seen, and that nothing cuts into anything else.
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { dice, dungeon } from './dungeon.js';
import { earned } from '../src/game/earned.js';
import { arm } from '../src/view/hands.js';
import { PARTS, cutRoom } from '../src/view/sculpture/room/cut.js';
import { furnish, modelsOf } from '../src/view/sculpture/room/furnish.js';
import { HARD, planOf, shapeOf } from '../src/view/sculpture/room/plan.js';
import { settle } from '../src/view/sculpture/room/pose.js';
import { Bench } from '../src/view/sculpture/room/tools.js';
import { looksOf } from '../src/view/sculpture/room/types.js';
import { ROLES } from '../src/game/roles.js';

const kept = vi.hoisted(() => new Map());
vi.mock('../src/models/shelf.js', async () => { const { build, modelKey } = await import('../src/models/registry.js'), get = (spec) => { const k = modelKey(spec); if (!kept.has(k)) kept.set(k, build(spec)); return kept.get(k); }; return { get, want: async (spec) => get(spec), busy: () => 0 }; });
vi.mock('../src/view/plaque.js', () => ({ plaque: (_, w, h) => new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.02), new THREE.MeshBasicMaterial()) }));      // letters are drawn on a canvas first, which there is none of here
const { want } = await import('../src/models/shelf.js');

const page = (...lines) => ({ lines }), thing = (name, cls, color = 7) => ({ kind: 'object', name, cls, color }), item = (text, cls, name = cls) => ({ key: 'a', text, thing: thing(name, cls) });
const SAY = { puzzle: 'You completed Sokoban.', mine: 'You completed the Gnomish Mines.', grotto: 'You defeated Medusa.', heroes: 'You handled the Bell of Opening.', forge: 'You entered Gehennom.', vampire: 'You handled the Candelabrum of Invocation.', library: 'You had the Book of the Dead.', heaven: 'You ascended!' }, VOW = { pacifist: 'You were a pacifist.', vegetarian: 'You were vegetarian.', nudist: 'You were faithfully nudist.', illiterate: 'You were illiterate.' };
const FOES = ['newt', 'jackal', 'gnome', 'dwarf', 'giant ant', 'soldier ant', 'cockatrice', 'troll', 'floating eye', 'giant beetle', 'owlbear', 'vampire', 'red dragon', 'minotaur', 'leprechaun', 'nymph', 'lizard', 'xorn'];
// How a game ended, in NetHack's own words.
function game({ rooms = [], vows = [], how = 'died', xl = 9, foes = 0, seed = 7, gold = 77, main = 6, role = 'Samurai' } = {}) {
  const g = dungeon({ main, seed }), bare = vows.includes('nudist'), bag = [...(bare ? [] : [item('a +0 small shield (being worn)', 'armor', 'small shield')]), item('a blessed long sword (weapon in right hand)', 'weapon', 'long sword'), item('3 rubies', 'gem', 'ruby'), item(`${gold} gold pieces`, 'coin', 'gold piece'), item('a lamp', 'tool', 'oil lamp'), item('2 scrolls', 'scroll', 'scroll of light')];
  const m = { text: [`Goodbye Clay the ${role}...`, '', 'You went with 91234 points,', `and ${gold} pieces of gold, after 4321 moves.`, `You were level ${xl} with a maximum of 61 hit points when you ${how}.`], events: [], pages: [...g.m.pages, { items: bag }, page('Voluntary challenges:', ...vows.map((v) => ` ${VOW[v]}`), '', 'Achievements:', ...rooms.map((r) => ` ${SAY[r]}`), ' You entered a shop.'), ...(foes ? [page('Vanquished creatures:', '', ...FOES.slice(0, foes).map((f, i) => `  ${i + 2} ${f}s`))] : [])] };
  return earned({ m, atlas: g.atlas });
}
async function furnished(won) {
  const plan = planOf(won), shape = shapeOf(plan), looks = looksOf(plan), specs = modelsOf(won, plan), models = {}; for (const [k, s] of specs) models[k] = await want(s); const b = new Bench(new THREE.Group(), models); b.specs = specs; furnish(b, { won, plan, shape, looks }); b.bake(); b.root.updateMatrixWorld(true); return { b, plan, shape, looks };
}
const GAMES = [['a beginner who burst', { xl: 2, foes: 2 }], ['one who cracked', { foes: 12 }], ['one who got away with one deed', { how: 'escaped', foes: 14, rooms: ['mine'] }], ['one who quit', { how: 'quit', foes: 4 }], ['three deeds', { foes: 18, rooms: ['mine', 'puzzle', 'grotto'], gold: 4000 }], ['every deed', { how: 'ascended', xl: 20, foes: 18, rooms: HARD, gold: 90000 }], ['every deed and every vow', { how: 'ascended', xl: 20, rooms: HARD, vows: Object.keys(VOW), gold: 90000 }]];

describe('the treasure', () => {
  it('stands a model of every creature slain on the ledges, never a letter', () => { const won = game({ foes: 18 }), foes = [...modelsOf(won, planOf(won))].filter(([k]) => k.startsWith('foe ')); expect(foes.length).toBe(won.slain.length); for (const [k, s] of foes) expect([s.kind, s.size], k).toEqual(['figure', 'statue']); for (const [k, s] of modelsOf(won, planOf(won))) expect(s.kind, k).toBeTruthy(); });
  const everywhere = async (how) => {
    const won = game(how), { b, plan } = await furnished(won), here = [...b.groups.keys()].filter(Boolean); expect([...won.treasures.keys()].filter((k) => !here.includes(k))).toEqual([]); expect(here.filter((k) => !won.treasures.has(k) && !/^(shield|health|power)$/.test(k))).toEqual([]);      // these made-up games say nothing of those three
    const box = new THREE.Box3(); for (const [k, g] of b.groups) if (k) { box.setFromObject(g); expect(box.isEmpty(), k).toBe(false); expect([box.min.x, box.min.y, box.min.z, box.max.x, box.max.y, box.max.z].every(Number.isFinite), k).toBe(true); expect(box.min.y, k).toBeGreaterThan(-0.08); expect(Math.max(-box.min.x, box.max.x), k).toBeLessThan(plan.wide + 1.7); expect(box.max.y, k).toBeLessThan(plan.tall + 1.3); }
    // Whatever stands on the floor stands beside the others. What is on the ledges and the shelves has been given its place before, and the place before a prize is kept free.
    const own = /^(ledge|view)$/, put = b.taken; for (let i = 0; i < put.length; i++) for (let j = 0; j < i; j++) if (!(own.test(put[i][3]) && own.test(put[j][3])) && !(own.test(put[i][3] + '') && put[j][3] === 'hero') && !(own.test(put[j][3] + '') && put[i][3] === 'hero')) expect(Math.hypot(put[i][0] - put[j][0], put[i][1] - put[j][1]) - put[i][2] - put[j][2], `${put[i][3]} and ${put[j][3]}`).toBeGreaterThan(-0.12);
  };
  it.each(GAMES)('has a place for every treasure of %s, and keeps them apart', (_, how) => everywhere(how), 60000);
  it.each(ROLES.map((r) => [r.role]))('has a place for all that a %s won, a little and everything', async (role) => { await everywhere({ role, foes: 18, rooms: HARD.slice(0, 3) }); await everywhere({ role, how: 'ascended', xl: 20, foes: 18, rooms: HARD, gold: 90000 }); }, 120000);
  it('is seen from the front: no prize stands right behind the hero', () => { for (const { role } of ROLES) for (const n of [1, 4, 8]) { const p = planOf(game({ role, rooms: HARD.slice(0, n), foes: 18 })); expect(p.prizes.length, `${role} ${n}`).toBe(n); for (const [x, y, z] of p.prizes) expect(z < p.hz && Math.abs(x - p.hx) < 0.35 && y + 0.2 < p.F + p.big - 0.25 * (p.hz - z), `${role} ${n}`).toBe(false); } });
  it('looks different for each class', () => { expect(new Set(ROLES.map(({ role }) => { const { wall, trim, metal } = looksOf(planOf(game({ role }))); return [wall, trim, metal].map((c) => (c.getHexString ? c.getHexString() : c)).join(); })).size).toBe(13); });
  it('has more on the floor for every deed', () => {
    const deep = (n) => { const plan = planOf(game({ foes: 10, rooms: HARD.slice(0, n), gold: 9000 })), { field, inside, box: [x0, z0, x1, z1] } = shapeOf(plan); let all = 0, many = 0; for (let x = x0; x < x1; x += 0.1) for (let z = z0; z < z1; z += 0.1) if (inside(x, z) > 0) { all += field(x, z).h; many++; } return all / many; }, had = [1, 2, 4, 6, 8].map(deep); for (let i = 1; i < had.length; i++) expect(had[i]).toBeGreaterThan(had[i - 1]);
  });
  it('shows no floor when everything was won', () => { for (const { role } of ROLES) { const { field, lies, inside, gap, F, box: [x0, z0, x1, z1] } = shapeOf(planOf(game({ role, rooms: HARD, how: 'ascended', gold: 0 }))); let bare = 0; for (let x = x0; x <= x1; x += 0.07) for (let z = z0; z <= z1; z += 0.07) if (lies(x, z) && inside(x, z) > 0.02 && gap(x, F + 0.1, z) > 0 && field(x, z).h < 0.01) bare++; expect(bare, role).toBe(0); } });
  it('is cut without a hole in the numbers, and the same each time', () => {
    for (const [role, n] of [['Wizard', 0], ['Tourist', 1], ['Healer', 5], ['Caveman', 8]]) { const plan = planOf(game({ role, rooms: HARD.slice(0, n), foes: 9 })); for (const part of PARTS) { const out = cutRoom({ part, plan }, 0), again = cutRoom({ part, plan }, 0); for (const [skin, g] of Object.entries(out)) for (const [name, list] of Object.entries(g || {})) if (ArrayBuffer.isView(list)) { let bad = 0; for (let i = 0; i < list.length; i++) if (!Number.isFinite(list[i]) || list[i] !== again[skin][name][i]) bad++; expect(bad, `${role} ${part} ${skin} ${name}`).toBe(0); } } }
  }, 120000);
});

// What everybody starts with, as they would hold and wear it.
const START = { Archeologist: ['bullwhip', null, { body: 'leather jacket', helmet: 'fedora' }], Barbarian: ['two-handed sword', null, { body: 'ring mail' }], Caveman: ['club', null, {}], Healer: ['scalpel', null, { gloves: 'leather gloves' }], Knight: ['long sword', 'small shield', { body: 'ring mail', helmet: 'helmet', gloves: 'leather gloves' }], Monk: [null, null, { gloves: 'leather gloves', cloak: 'robe' }], Priest: ['mace', 'small shield', { cloak: 'robe' }], Rogue: ['short sword', null, { body: 'leather armor' }], Ranger: ['dagger', null, { cloak: 'cloak of displacement' }], Samurai: ['katana', null, { body: 'splint mail' }], Tourist: ['expensive camera', null, { shirt: 'Hawaiian shirt' }], Valkyrie: ['long sword', 'small shield', {}], Wizard: ['quarterstaff', null, { cloak: 'cloak of magic resistance' }] };
describe('the glazed hero', () => {
  it.each(ROLES.map((r) => [r.role, r]))('%s holds what they start with clear of themself', async (role, { model }) => {
    const [weapon, shield, worn] = START[role], wears = Object.fromEntries(Object.entries(worn).map(([slot, name]) => [slot, thing(name, 'armor')])), me = (await want({ kind: 'creature', name: model, letter: '@', color: 15, wears })).clone(), has = { weapon: weapon && thing(weapon, weapon === 'expensive camera' ? 'tool' : 'weapon'), shield: shield && thing(shield, 'armor') };
    arm(me, (slot) => has[slot], false); me.updateMatrixWorld(true); const said = settle(me); expect(said).toBeTruthy(); for (const [side, { after }] of Object.entries(said.gear)) for (const [what, much] of Object.entries(after)) expect(much, `${side} ${what}`).toBeLessThan(0.012);
  }, 60000);
});
