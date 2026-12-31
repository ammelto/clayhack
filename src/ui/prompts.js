// What can be done with what the hero looks at, and with what lies at their feet, each with its key. Shown under the middle of the
// screen in first person. No page here, so it can be tested. It goes only by what the player can already see, and never says what a
// thing is: only NetHack's own words know what has been identified.
import { TRAP } from '../game/state.js';
import { hotkey } from './controls/schemes.js';

const CLICK = 'Click', BOX = /^(chest|large box|ice box)$/, FURNITURE = /^S_(altar|throne|grave)$/, WET = /^S_(fountain|sink)$/;
const up = (s) => /^S_(br)?up(stair|ladder)$/.test(s), down = (s) => /^S_(br)?dn(stair|ladder)$/.test(s), things = (t) => ['object', 'corpse', 'statue'].includes(t?.kind);

// What can be done with what is at the hero's feet: [{ key, what, thing }].
function atFeet(state) {
  const me = state.cursor; if (!me || state.here?.hidden) return { list: [] }; const feet = state.cell(me.x, me.y), thing = feet?.thing?.kind === 'effect' ? feet.under : feet?.thing, sym = feet?.terrain.sym || '', list = [];
  if (things(thing)) { if (thing.kind !== 'statue' && thing.name !== 'boulder') list.push({ key: ',', what: 'Pick up', thing }); if (thing.kind === 'corpse' || thing.cls === 'food') list.push({ key: 'e', what: 'Eat' }); }
  if (up(sym)) list.push({ key: '<', what: 'Go up' }); if (down(sym)) list.push({ key: '>', what: 'Go down' }); if (WET.test(sym)) list.push({ key: 'q', what: 'Drink' }); return { list, thing, sym };
}
// The same for the buttons under a thumb (quick.js), the likeliest first. No key: a click on the hero's own square does it. When there is nothing, one can always search. The way out of the first level is the way out of the game, so that is not offered.
export function quick(state) {
  const { list, thing, sym } = atFeet(state), out = list.filter((l) => l.key !== '<' || state.place !== 'Dlvl:1').slice(0, 3); if (things(thing) && BOX.test(thing.name)) out.unshift({ key: null, what: 'Open', thing }); else if (sym === 'S_throne' && !list.length) out.push({ key: null, what: 'Sit' });
  return out.length ? out.slice(0, 3) : [{ key: 's', what: 'Search' }];
}

// { there: [[key, what]], here: [[key, what]] }. `to` is the square in the middle of the screen, or null.
export function prompts(state, to, scheme) {
  const out = { there: [], here: [] }, me = state.cursor; if (!me || state.here?.hidden) return out; const key = (k) => hotkey(k, scheme), modern = scheme === 'clayhack';
  const { list, thing: under, sym } = atFeet(state), here = (k, what) => out.here.push([key(k), what]); for (const l of list) here(l.key, l.what);
  if (out.here.length || things(under) || FURNITURE.test(sym) || TRAP.test(sym)) { here(':', 'Look'); if (modern) here('\r', things(under) && BOX.test(under.name) ? 'Open, and more' : 'More'); }

  if (!to || (to.x === me.x && to.y === me.y)) return out; const cell = state.cell(to.x, to.y), who = state.creatureAt(to.x, to.y); if (!cell || (cell.terrain.unknown && !who)) return out;
  const dx = Math.abs(to.x - me.x), dy = Math.abs(to.y - me.y), near = Math.max(dx, dy) === 1, straight = dx + dy === 1, s = cell.terrain.sym, there = (k, what) => out.there.push([k, what]);
  if (who) { if (near) there(CLICK, who.pet ? 'Swap places' : 'Attack'); }
  else if (/cdoor$/.test(s)) { if (straight) { there(CLICK, 'Open'); there(key('\x04'), 'Kick'); } else there(CLICK, 'Go there'); }
  else if (/^S_[vh]odoor$/.test(s)) { if (straight) there(key('c'), 'Close'); else there(CLICK, 'Go there'); }
  else if (cell.thing?.name === 'boulder') { if (near) there(CLICK, 'Push'); }
  else if (things(cell.thing) || up(s) || down(s) || WET.test(s) || FURNITURE.test(s)) there(CLICK, 'Go there');
  else if (cell.thing?.kind === 'unseen') { if (near) there(CLICK, 'Attack'); }
  else if (!TRAP.test(s) && !cell.thing) return out;
  there(key(';'), 'Look'); if (modern) there('Right-click', 'More'); return out;
}
