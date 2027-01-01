// What can be done with what lies at the hero's feet, for the buttons under a thumb (quick.js). No page here, so it can be tested. It goes only by what the player can already see, and never says what a
// thing is: only NetHack's own words know what has been identified.

const BOX = /^(chest|large box|ice box)$/, WET = /^S_(fountain|sink)$/;
const up = (s) => /^S_(br)?up(stair|ladder)$/.test(s), down = (s) => /^S_(br)?dn(stair|ladder)$/.test(s), things = (t) => ['object', 'corpse', 'statue'].includes(t?.kind);

export const LOOT = '#loot';
// What can be done with what is at the hero's feet: [{ key, what, thing }].
function atFeet(state) {
  const me = state.cursor; if (!me || state.here?.hidden) return { list: [] }; const feet = state.cell(me.x, me.y), thing = feet?.thing?.kind === 'effect' ? feet.under : feet?.thing, sym = feet?.terrain.sym || '', list = [];
  if (things(thing)) { if (thing.kind !== 'statue' && thing.name !== 'boulder') list.push({ key: ',', what: 'Pick up', thing }); if (thing.kind === 'corpse' || thing.cls === 'food') list.push({ key: 'e', what: 'Eat' }); }
  if (up(sym)) list.push({ key: '<', what: 'Go up' }); if (down(sym)) list.push({ key: '>', what: 'Go down' }); if (WET.test(sym)) list.push({ key: 'q', what: 'Drink' }); return { list, thing, sym };
}
// The likeliest first. No key: a click on the hero's own square does it. But on stairs NetHack takes that for the stairs, whatever lies there, so a chest is asked for by the name of the command (LOOT). When there is nothing, one can always search. The way out of the first level is the way out of the game, so that is not offered.
export function quick(state) {
  const { list, thing, sym } = atFeet(state), out = list.filter((l) => l.key !== '<' || state.place !== 'Dlvl:1').slice(0, 3); if (things(thing) && BOX.test(thing.name)) out.unshift({ key: LOOT, what: 'Open', thing }); else if (sym === 'S_throne' && !list.length) out.push({ key: null, what: 'Sit' });
  return out.length ? out.slice(0, 3) : [{ key: 's', what: 'Search' }];
}
