// Where the sculptor works. They begin in a leaky shed, and what their heroes do in the dungeon takes them on from there, to a clay class and further. Nobody is ever told: no number of this, no name and no
// announcement is shown anywhere. All there is to see is that the place has changed by the next game. No three.js and no page in here, and little else, as the very first thing that runs (start.js) may want to know the step. What a game did for them is in progress.js.
//
//   Place { step, score, firsts, entries, pieces }      kept in this browser (storage.js)
//      step: how far they have come, from 1 to LAST. score: what they have made since they came there. firsts: which of the small firsts they have had. entries: which of the pieces they have that open a door (DOORS)
//      pieces: what came out of the kiln, the oldest first, for the shelf: [{ who, id, kin, xl, fate, step, floors, size }]. who: the model of their class. kin: { race, gender, align }. fate: 'burst', 'cracked' or 'glazed'. step: where it was made. floors: how many they saw, which the first pieces do not say. name, points, end: for its label. id, size: of the piece itself, if it is still there (storage.js), and only then it is out (view/whoops.js, view/store.js)
//
// A piece remembers the step it was made at (run.place), and so does its link (ui/share.js).
import { readScores } from './scores.js';

export const CLASS = 6, LAST = 30, SHELF = 100;      // SHELF: how many finished pieces are kept, at most: the last ones
// Where somebody begins who has finished games here from before there was any of this. Somebody new always begins at 1.
export const VETERAN = 1;

// What it takes to get from each step to the next, counted from when they came there.
export const NEEDS = [40, 80, 120, 180, 250, 350, 450, 600, 750, 900, 1100, 1300, 1600, 1900, 2300, 2700, 3200, 3800, 4500, 5300, 6200, 7200, 8400, 9800, 11500, 13500, 15500, 18000, 21000];
// The big moves are not for a score alone: there has to be a piece that opens the door, from any game so far. An art fair, a gallery, a museum, and the top of them all.
export const DOORS = { 11: 'seasoned', 16: 'branch', 21: 'gehennom', 26: 'ascended' };

export const FATES = ['burst', 'cracked', 'glazed'];
const whole = (n, least, most) => (Number.isFinite(n) ? Math.max(least, Math.min(most, Math.floor(n))) : least), names = (l) => (Array.isArray(l) ? l.filter((n) => typeof n === 'string') : []);
// Whatever was kept, as a place one can count on. What a later version may have added to it stays.
export const mended = (p) => ({ ...p, step: whole(p?.step, 1, LAST), score: whole(p?.score, 0, Infinity), firsts: names(p?.firsts), entries: names(p?.entries), pieces: Array.isArray(p?.pieces) ? p.pieces.filter((q) => q && typeof q.who === 'string' && FATES.includes(q.fate)) : [] });
// Somebody of whom nothing is kept yet. played: whether they have finished games here before.
export const begun = (played = false) => mended({ step: played ? VETERAN : 1 });
// Where they are, from what this browser has kept: `keep` with the high scores, and the place itself (storage.js).
export const placeFrom = (keep, kept) => (kept ? mended(kept) : begun(readScores(keep?.['/record']).length > 0));

// ---- for whoever builds the place ----
const isStep = (n) => Number.isInteger(n) && n >= 1 && n <= LAST;
// Which step something was made at. Pieces from before there were any steps were made in the class.
export const venueOf = (step) => (isStep(step) ? step : CLASS);
// What kind of place that is. In each of them a few things change with every step. The last one is the first one again: whoever could be anywhere by then goes back to the shed, as they would rather make things than sell them.
const PLACES = [[LAST, 'home'], [26, 'hall'], [21, 'museum'], [16, 'gallery'], [11, 'fair'], [CLASS, 'class'], [1, 'shed']];
export const kindOf = (step) => (isStep(step) ? PLACES.find(([from]) => step >= from)[1] : 'class'), isShed = (step) => /shed|home/.test(kindOf(step));
// Where this player is now, or null until the saved games have been read. It only changes between two games, when the title comes up or the next hero is chosen. known: the same, as soon as it is known for the first time.
// piecesNow() is what stands on their shelf by then, the oldest first (`pieces` above), and changes together with it.
let now = null, shelf = [], tell; export const known = new Promise((ok) => { tell = ok; });
// venueHere() is for whoever has to build something all the same, as the page of a link does, where there is no player.
export const venueNow = () => now, venueHere = () => now ?? CLASS, piecesNow = () => shelf;
export function settle(place) { now = venueOf(place.step); shelf = place.pieces || []; tell(now); return now; }

// ---- in an address ----
const asked = (search, key) => { const v = new URLSearchParams(search).get(key); return /^\d{1,2}$/.test(v || '') && isStep(+v) ? +v : null; };
// The step that a shared piece was made at, for its link, and back again. A link without one is from before there were any.
export const inLink = (step) => (isStep(step) ? `&at=${step}` : ''), fromLink = (search) => asked(search, 'at');
// ?place=1 to 30, to try a place. Any game that is finished there leads on to the next one. Only for development, where `tried` is that place, and nothing is kept of it.
export function trying(search) { const step = asked(search, 'place'); return step ? mended({ step, score: NEEDS[step - 1] ?? 0 }) : null; }
export const tried = import.meta.env.DEV ? trying(globalThis.location?.search) : null;
// The place to show, for whoever cannot wait until the game is there to settle it (storage.js).
export const firstVenue = (keep, kept) => venueOf((tried || placeFrom(keep, kept)).step);
