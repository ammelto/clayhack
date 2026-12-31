// What the rooms of a level are called, as far as the hero knows: what NetHack says on the way into one ("Welcome to Asidonhopo's general store!"), a shopkeeper
// seen among the wares or a priest by the altar, and the stairs. The map has a flag in each of them (view/flags.js). It never says more than the player has been told or shown. No page and
// no three.js here.
import { COLS } from '../protocol.js';
import { roomTrims } from '../view/rooms.js';

const SHOPS = { 'general store': 'General store', 'used armor dealership': 'Armour shop', 'second-hand bookstore': 'Scroll shop', 'liquor emporium': 'Potion shop', 'antique weapons outlet': 'Weapon shop', delicatessen: 'Food shop', jewelers: 'Ring shop', 'quality apparel and accessories': 'Wand shop', 'hardware store': 'Tool shop', 'rare books': 'Book shop', 'health food store': 'Health food', 'lighting store': 'Lamp shop' };
const SHOP = new RegExp(`^(?:"?[^"]*(?:Welcome(?: again)? to|you dare return to) |You enter |The atmosphere at |.* over your return to ).*\\b(${Object.keys(SHOPS).join('|')})\\b`);
const RULES = [
  [/^This shop (seems to be|is) (deserted|untended)\.|^"?Invisible customers are not welcome/, 'Shop'], [/^"?Pilgrim, you enter a (sacred|desecrated) place|^You have a( strange)? forbidding feeling|^You experience an? (unusual )?sense of peace|you have entered Moloch's Sanctum/, 'Temple'],
  [/^Welcome to David's treasure zoo/, 'Zoo'], [/^It (looks|feels) rather (muddy|humid) down here/, 'Swamp'], [/^You enter an opulent( throne)? room/, 'Throne room'], [/^You enter a leprechaun hall/, 'Leprechaun hall'], [/^You have an uncanny feeling/, 'Graveyard'], [/^You enter a giant beehive/, 'Beehive'],
  [/^You enter a disgusting nest/, 'Nest'], [/^You enter an anthole/, 'Anthole'], [/^You enter an? (military|abandoned) barracks/, 'Barracks'], [/welcome to Delphi!|^"?You're in Delphi/, 'Oracle'], [/^Suddenly one of the Vault's|^Someone else has entered the Vault/, 'Vault'],
];
// What a message says the room is that the hero has just come into, or null.
export function calledIn(text) { const m = SHOP.exec(text); return m ? SHOPS[m[1]] : RULES.find(([re]) => re.test(text))?.[1] ?? null; }

const spot = (x, y) => y * COLS + x, SEEN = { shopkeeper: 'shop', 'aligned cleric': 'temple', 'high cleric': 'temple' }, KNOWN = { shop: 'Shop', temple: 'Temple' }, WAYS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const door = (sym) => /door$/.test(sym || ''), inside = (sym) => !!sym && !/^S_stone$|corr$|door$|wall$|corn$|bars$/.test(sym);

export class Rooms {
  // `saved` is what save() gave: [[level, [{ name, x, y }]]].
  constructor(saved) { this.levels = new Map((saved || []).map(([level, l]) => [level, l.map((r) => ({ ...r }))])); this.said = null; }
  save() { return [...this.levels].map(([level, l]) => [level, l.map((r) => ({ ...r }))]); }
  get(level) { return this.levels.get(level) || []; }
  // One event.
  hear(e) {
    if (e.t === 'clear') this.said = null; else if (e.t === 'message') this.said = calledIn(e.text) || this.said;
  }
  // The game waits for the hero, who is on this level.
  settle(level, state) {
    const { hero } = state, name = this.said; this.said = null;
    if (name && hero) this.add(level, name, this.within(hero, state));
    if (state.conditions.includes('hallu')) return;      // then anybody may look like a shopkeeper
    for (const c of state.creatures.values()) {
      const what = c.detected ? null : SEEN[c.name]; if (!what) continue; const seed = { what, x: c.x, y: c.y }, at = (x, y) => { const q = state.cell(x, y); return q && q.terrain ? { sym: q.terrain.sym, thing: q.thing } : null; };
      if (!this.get(level).some((r) => r.keeper === c.key)) { roomTrims(at, [seed]); if (seed.sure) this.add(level, KNOWN[what], c, c.key); }
    }
  }
  // A shop greets whoever is still in its doorway. The room is on the side of it that is shut in: on the other there is a hallway, or a whole town.
  within(hero, state) {
    const sym = (x, y) => state.cell(x, y)?.terrain?.sym; if (!door(sym(hero.x, hero.y))) return hero;
    const size = ({ x, y }) => { const all = new Set([spot(x, y)]), todo = [[x, y]]; while (todo.length && all.size < 420) { const [a, b] = todo.pop(); for (const [i, j] of WAYS) if (!all.has(spot(a + i, b + j)) && inside(sym(a + i, b + j))) { all.add(spot(a + i, b + j)); todo.push([a + i, b + j]); } } return all.size; };
    const sides = WAYS.map(([a, b]) => ({ x: hero.x + a, y: hero.y + b })).filter((p) => inside(sym(p.x, p.y))).map((p) => [size(p), p]).sort((a, b) => a[0] - b[0]); return sides[0]?.[1] || hero;
  }
  add(level, name, { x, y }, keeper) { if (!this.levels.has(level)) this.levels.set(level, []); const l = this.levels.get(level); if (!l.some((r) => r.name === name && r.x === x && r.y === y)) l.push({ name, x, y, ...(keeper !== undefined && { keeper }) }); }
}

// ---- all the names on one level ----
const SHORT = { 'The Dungeons of Doom': 'Dungeons', 'The Gnomish Mines': 'Mines', 'The Quest': 'Quest', 'Fort Ludios': 'Fort', "Vlad's Tower": 'Tower' }, UPWARDS = new Set(['Sokoban', "Vlad's Tower"]);
// [{ name, x, y, stairs }], the ones that matter most first. level: as the atlas has it. known: what Rooms has of it. roomAt, kinds: of atlas.js. floor: its place in the tower (tower.js), and ways what joins that to other parts of the dungeon: [{ kind, name, home }], home if this is the way the hero came in.
export function namesOf(level, known, { roomAt, kinds, floor = null, ways = [] }) {
  // top: the stairs up from the first level of all lead out of the dungeon.
  const stairs = [], out = [], rooms = new Map(), top = floor?.dungeon === 'The Dungeons of Doom' && floor.n === 1, up = UPWARDS.has(floor?.dungeon), other = (kind) => { const w = ways.find((j) => j.kind === kind); return w && (w.home ? 'Entrance' : SHORT[w.name] || w.name); }, thrones = [];
  level.squares.forEach((k, i) => {
    const kind = kinds[k], x = i % COLS, y = (i - x) / COLS, name = kind === 'up' ? (up ? 'Exit' : 'Entrance') : kind === 'down' ? (up ? 'Entrance' : 'Exit') : /^branch/.test(kind) ? (kind === 'branch up' && top ? 'Entrance' : other('stairs') || 'Side stairs') : kind === 'portal' ? other('portal') : null;
    if (name) stairs.push({ name, x, y, stairs: true }); if (kind === 'throne') thrones.push({ name: 'Throne room', x, y });
  });
  // Two names for one room: the one that says more is the right one.
  for (const r of [...known, ...thrones]) {
    const all = roomAt(level, r.x, r.y), key = all ? Math.min(...all) : spot(r.x, r.y) + 0.5, was = rooms.get(key); if (was && (was.name !== 'Shop' || r.name === 'Shop')) continue;
    rooms.set(key, { name: r.name, ...(all ? middle(all, level, kinds) : { x: r.x, y: r.y }) });
  }
  const order = { Entrance: 0, Exit: 1 }; out.push(...stairs.sort((a, b) => (order[a.name] ?? 2) - (order[b.name] ?? 2)), ...rooms.values()); return out;
}
// The square of a room nearest to the middle of its floor.
function middle(all, level, kinds) {
  const on = [...all].filter((i) => !/wall|door|bars/.test(kinds[level.squares[i]])).map((i) => ({ x: i % COLS, y: Math.floor(i / COLS) })), x = on.reduce((s, p) => s + p.x, 0) / on.length, y = on.reduce((s, p) => s + p.y, 0) / on.length;
  return on.reduce((a, b) => (Math.hypot(b.x - x, b.y - y) < Math.hypot(a.x - x, a.y - y) ? b : a));
}
