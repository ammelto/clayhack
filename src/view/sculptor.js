// Whose hands are at work. Each hero there is to be has a sculptor (models/props/hands.js), and all the hands there are to be seen are theirs. In the dungeon there are none: those are for the real world, where they put the next slab on
// the table (journey.js) and see to the hero when it is over (ending.js).
import { SCULPTORS } from '../models/props/hands.js';
let who = () => null;
export const hired = (f) => { who = f; };      // f() gives the model of the hero that is played (game/roles.js), or null when there is none: main.js says
export const handOf = (name, by = who()) => ({ kind: 'prop', name, ...(by && { by }) });
// Whoever carries the slabs while the hero takes some stairs are two others from the class, one for each end, in sleeves that are not to be taken for the sculptor's, nor for each other's.
const MATES = { archeologist: ['healer', 'ranger'], barbarian: ['ranger', 'monk'], 'cave dweller': ['healer', 'valkyrie'], healer: ['monk', 'rogue'], knight: ['monk', 'valkyrie'], monk: ['valkyrie', 'healer'], cleric: ['rogue', 'ranger'], rogue: ['tourist', 'cleric'], ranger: ['knight', 'samurai'], samurai: ['monk', 'ranger'], tourist: ['rogue', 'ranger'], valkyrie: ['ranger', 'monk'], wizard: ['tourist', 'ranger'] };
export const matesOf = (by = who()) => MATES[by] || ['ranger', 'monk'];
// What the sculptor likes to work with. It shows along the foot of every wall, where it was joined to the slab (worked.js): the shapes of the dungeon are the same for all thirteen, and the hand is not.
export const toolOf = (by = who()) => SCULPTORS[by]?.tool;
// And how they leave the surface of all they make (models/form/finish.js).
export const finishOf = (by = who()) => SCULPTORS[by]?.finish;
