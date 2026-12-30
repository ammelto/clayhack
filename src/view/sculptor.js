// Whose hands are at work. Each hero there is to be has a sculptor (models/props/hands.js), and all the hands of a game are theirs: those that build on the slab (crew.js), put the next one on
// the table (journey.js) and see to the hero when it is over (ending.js).
let who = () => null;
export const hired = (f) => { who = f; };      // f() gives the model of the hero that is played (game/roles.js), or null when there is none: main.js says
export const handOf = (name, by = who()) => ({ kind: 'prop', name, ...(by && { by }) });
// Whoever helps at the rack while the hero takes some stairs is somebody else from the class, in a sleeve that is not to be taken for the sculptor's.
const MATES = { archeologist: 'healer', barbarian: 'ranger', 'cave dweller': 'healer', healer: 'monk', knight: 'monk', monk: 'valkyrie', cleric: 'rogue', rogue: 'tourist', ranger: 'knight', samurai: 'monk', tourist: 'rogue', valkyrie: 'ranger', wizard: 'tourist' };
export const mateOf = (by = who()) => MATES[by] || 'ranger';
