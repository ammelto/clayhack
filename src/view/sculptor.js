// Whose hands are at work. Each hero there is to be has a sculptor (models/props/hands.js), and all the hands of a game are theirs: those that build on the slab (crew.js), put the next one on
// the table (journey.js) and see to the hero when it is over (ending.js).
let who = () => null;
export const hired = (f) => { who = f; };      // f() gives the model of the hero that is played (game/roles.js), or null when there is none: main.js says
export const handOf = (name, by = who()) => ({ kind: 'prop', name, ...(by && { by }) });
