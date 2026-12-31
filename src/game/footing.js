// Where a thumb takes the hero (ui/controls/thumb.js). A thumb is not as exact as a key: one that points a little beside a doorway means the doorway. And one that is held must not walk the hero into trouble.
// It goes only by what the player can see. No page here, so it can be tested.
import { DELTA } from '../ui/controls/schemes.js';
import { TRAP } from './state.js';

const SOLID = /^S_stone$|wall$|corn$|^S_(tree|bars)$|cdbridge$/, DOOR = /^S_[vh][oc]door$/, WET = /^S_(pool|water|lava|air|cloud)$/;
const next = (state, way) => { const me = state.cursor || state.hero; return me && { x: me.x + DELTA[way][0], y: me.y + DELTA[way][1] }; };

// 'no': nobody gets through there. 'yes': a floor with nothing on it to think about. null: anything else, which only the player can decide on.
export function footing(state, way) {
  const to = next(state, way); if (!to) return null; const c = state.cell(to.x, to.y), sym = c?.terrain.sym || 'S_stone', me = state.cell(to.x - DELTA[way][0], to.y - DELTA[way][1])?.terrain.sym || '', who = state.creatureAt(to.x, to.y);
  if (who && !who.pet) return null; if (SOLID.test(sym) || (way % 2 && (DOOR.test(sym) || DOOR.test(me)))) return 'no';      // nobody goes through a door aslant
  return c.terrain.unknown || WET.test(sym) || TRAP.test(sym) || /cdoor$/.test(sym) || c.thing?.name === 'boulder' || c.thing?.kind === 'statue' || c.thing?.kind === 'effect' || c.thing?.kind === 'unseen' ? null : 'yes';
}
// The way to go for a thumb that points `way`, and a little to one side of it: `lean` is under 0 for anticlockwise. Along a wall, and through a doorway, but never round a corner.
export function bend(state, way, lean) {
  if (state.here?.hidden || state.conditions.includes('blind') || footing(state, way) !== 'no') return way; const side = lean < 0 ? -1 : 1;
  return [side, -side].map((d) => (way + d + 8) % 8).find((w) => footing(state, w) === 'yes') ?? way;
}

const strangers = (state) => [...state.creatures.values()].filter((c) => !c.hero && !c.pet && state.creatureAt(c.x, c.y) === c), close = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) <= 1;
// What there is to be careful about before a step, for stops().
export function watch(state, way) {
  const me = state.cursor || { x: 0, y: 0 }, to = next(state, way) || me, all = strangers(state);
  return { x: me.x, y: me.y, to, sym: state.cell(to.x, to.y)?.terrain.sym, hp: +state.status.hp || 0, seen: new Set(all.map((c) => c.key)), near: new Set(all.filter((c) => close(c, me)).map((c) => c.key)) };
}
// Whether that step should be the last one, for now. 'danger': something hurt, or somebody has turned up, or has come right up to the hero. 'bump': the hero did not get anywhere, except that a door may have opened.
export function stops(was, state) {
  const me = state.cursor; if (!me) return 'danger'; if ((+state.status.hp || 0) < was.hp || strangers(state).some((c) => !was.seen.has(c.key) || (!was.near.has(c.key) && close(c, me)))) return 'danger';
  return me.x === was.x && me.y === was.y && state.cell(was.to.x, was.to.y)?.terrain.sym === was.sym ? 'bump' : null;
}
