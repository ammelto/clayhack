// Finds what is thrown, shot and kicked in the cues of a turn, and tells each of them as one flight. NetHack shows a thing in the air by putting it on
// one square after another. No three.js here, so it can be tested alone.
//
// A flight is one cue, where it begins: { do: 'throw', thing, by, shot, path, hit, lands, on }
//   by      the creature that lets go of it, or null: something was kicked, or came out of a trap. shot: with a bow or the like
//   path    the squares it is seen on, in order. There may be none, if it only goes to the next square or nobody sees it fly
//   hit     null or { x, y, target, broke }   target: the creature it hits, or null. broke: there it comes apart
//   lands   null or { x, y }                  where it comes down whole
//   on      where it goes on from, for what turns round in the air, or null
// The cells it passes stay in their steps, with `fly`, and the one it comes to lie on has `ends`. Beats while it is in the air are marked `air`.
import { HERO } from '../protocol.js';

const near = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)), way = (a, b) => ({ dx: Math.sign(b.x - a.x), dy: Math.sign(b.y - a.y) }), same = (a, b) => a.dx === b.dx && a.dy === b.dy;
// NetHack's own noises for what the view does by itself, a moment later and in the right place. An arrow in somebody makes the sound of an egg.
const NOISE = /^(potion_crash_and_break|glass_|splat_egg|egg_)/;

// Whether a cell event is only something in the air on its way past: which of the events are, as a Set of their places in the list. Somebody who stands on
// that square is still there, though NetHack does not show them for a moment. A boulder is another matter: it goes over them, not past.
export function passing(events, occupied) {
  const out = new Set(), sq = (e) => `${e.x},${e.y}`;
  events.forEach((e, i) => {
    if (e.t !== 'cell' || e.thing?.kind !== 'object' || e.thing.name === 'boulder' || e.who || !occupied(e.x, e.y)) return; let beats = 0;
    for (let j = i + 1; j < events.length && beats < 3; j++) { const n = events[j]; if (n.t === 'beat') beats++; else if (n.t === 'cell' && sq(n) === sq(e)) { if (beats && n.who) out.add(i); return; } }
  });
  return out;
}

// Rewrites the steps in place. `at(x, y)` is a square as it is once all of this has happened, and who(key) a creature.
export function flights(steps, at, who) {
  let open = null, quiet = false; const all = [];
  const begin = (cue) => { open = Object.assign(cue, { do: 'throw', thing: null, by: null, shot: false, path: [], hit: null, lands: null, on: null, ...cue }); open.beats = []; all.push(open); return open; };
  const hero = who(HERO), from = () => (open.by === null ? null : who(open.by)), last = () => open.path.at(-1), ends = () => (open.hit ? open.hit : last());
  const goes = () => (open.path.length > 1 ? way(open.path.at(-2), last()) : null), fits = (t) => !open.thing || !t || open.thing.name === t.name;
  for (const step of steps) for (let i = 0; i < step.length; i++) {
    const c = step[i];
    if (c.do === 'throw') { begin(c); quiet = false; }
    else if (c.do === 'reset') { open = null; quiet = false; }
    else if (c.do === 'attack') { if (open) open.over = true; quiet = false; }      // that is the next thing to happen, but what was thrown may only be told to lie there after it
    else if (c.do === 'cell' && c.fly && c.cell.thing?.name !== 'boulder') {
      const p = { x: c.cell.x, y: c.cell.y }, t = c.cell.thing;
      if (open && fits(t) && open.hit?.x === p.x && open.hit.y === p.y) { c.gone = true; continue; }      // NetHack shows it once more where it has just hit
      if (open && fits(t) && last()?.x === p.x && last().y === p.y) continue;
      const on = open && !open.over && !open.hit && !open.lands && fits(t) && (!open.path.length || !goes() || same(goes(), way(last(), p))) && (!last() || near(last(), p) <= 3);
      if (!on) { const turned = open && !open.over && fits(t) && open.path.length && near(ends(), p) <= 1 ? { x: ends().x, y: ends().y } : null; step.splice(i++, 0, begin({ do: 'throw', on: turned })); }
      open.thing = t; open.path.push(p);
    } else if (c.do === 'missile') {
      const { x, y, thing, broke } = c, target = c.target ?? null, on = open && !open.over && fits(thing) && !open.lands && (!open.hit || (open.hit.x === x && open.hit.y === y)) && (open.by !== null || (last() && near(last(), { x, y }) <= 1)); step.splice(i--, 1);
      if (!on) { begin({ do: 'throw' }); step.splice(++i, 0, open); }
      open.thing ||= thing; open.hit = { x, y, target: target ?? open.hit?.target ?? null, broke: broke || !!open.hit?.broke }; quiet = true;
    } else if (c.do === 'sound') { if (quiet && NOISE.test(c.name)) step.splice(i--, 1); }
    else if (c.do === 'beat') { if (open && !open.lands && !open.hit) open.beats.push(c); }
    else if (c.do === 'hurt' && c.key === HERO && open && !open.over && !open.hit && last() && hero && near(last(), hero) === 0) open.hit = { ...last(), target: HERO, broke: false };
    else if (c.do === 'cell' && open?.thing && !open.lands && !open.hit?.broke && c.cell.thing?.kind === 'object' && c.cell.thing.name === open.thing.name && ends() && near(ends(), c.cell) <= 1) {
      if (!c.landed && !open.hit) continue; open.lands = { x: c.cell.x, y: c.cell.y }; c.ends = true; if (!c.landed) c.landed = way(from() || open.path[0] || ends(), ends());
    } else if (c.do === 'cell' && !c.fly && open && !open.thing && from() && c.cell.thing?.kind === 'object' && near(from(), c.cell) <= 1) {      // it went no further than the next square, or down
      open.thing = c.cell.thing; open.lands = { x: c.cell.x, y: c.cell.y }; c.ends = true; c.landed = way(from(), c.cell);
    }
  }
  for (const f of all) {
    // On top of others that look just like it, it lands without a word: the square goes on showing what it did.
    if (f.path.length && !f.hit && !f.lands) { const p = f.path.at(-1), a = f.path.at(-2) || (f.by !== null && who(f.by)) || p, { dx, dy } = way(a, p), there = [{ x: p.x + dx, y: p.y + dy }, p].find((q) => at(q.x, q.y)?.thing?.name === f.thing.name); if (there) f.lands = there; }
    if (f.path.length) for (const b of f.beats) b.air = true; delete f.beats; delete f.over;
  }
  // Nobody sees what came of it, nor who it was.
  for (let i = steps.length - 1; i >= 0; i--) { steps[i] = steps[i].filter((c) => c.do !== 'throw' || c.thing || c.by !== null); if (!steps[i].length) steps.splice(i, 1); }
}
