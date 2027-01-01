// The sculptor. There is one, always the same, from the first shed to the last, and nobody ever sees them: there is only the peel and the tweezers they work with (carry.js). But no two heroes are made alike. Each has a style of their own,
// which goes for all of that miniature, and for the dungeon that is imagined from it: the shapes are the same in all thirteen, and the hand is not.
//   tool: what it is worked with. It shows along the foot of every wall, where that was joined to the slab (worked.js). finish: how the surface of everything is left (models/form/finish.js)
let who = () => null;
export const hired = (f) => { who = f; };      // f() gives the model of the hero that is played (game/roles.js), or null when there is none: main.js says
export const HABITS = {
  archeologist: { tool: 'brush', finish: 'coiled' }, barbarian: { tool: 'fork', finish: 'hacked' }, 'cave dweller': { tool: 'smooth', finish: 'dragged' }, healer: { tool: 'brush', finish: 'sponged' }, knight: { tool: 'rib', finish: 'paddled' }, monk: { tool: 'smooth', finish: 'burnished' },
  cleric: { tool: 'brush', finish: 'brushed' }, rogue: { tool: 'pinch', finish: 'pinched' }, ranger: { tool: 'rib', finish: 'fletched' }, samurai: { tool: 'brush', finish: 'combed' }, tourist: { tool: 'pinch', finish: 'thumbed' }, valkyrie: { tool: 'fork', finish: 'scored' }, wizard: { tool: 'smooth', finish: 'swirled' },
};
export const toolOf = (by = who()) => HABITS[by]?.tool;
export const finishOf = (by = who()) => HABITS[by]?.finish;
export const handOf = (name, by = who()) => ({ kind: 'prop', name, ...(by && { by }) });
