// NetHack's achievements, in its own order (include/you.h), and how we announce them.
const FEATS = [null, 'Took the Bell of Opening', 'Entered Gehennom', 'Took the Candelabrum of Invocation', 'Took the Book of the Dead', 'Opened the way to the Sanctum', 'Took the Amulet of Yendor', 'Reached the Elemental Planes', 'Reached the Astral Plane', 'Ascended',
  'Found the luckstone at Mines’ End', 'Finished Sokoban', 'Killed Medusa', 'Never saw a thing', 'Never wore armour', 'Entered the Gnomish Mines', 'Reached Minetown', 'Went into a shop', 'Went into a temple', 'Consulted the Oracle', 'Read from a novel', 'Entered Sokoban', 'Found the Big Room',
  ...Array(8).fill('A new rank'), 'Learned the castle’s tune'];
// Ranks are negative for women. Returns null when there is nothing to announce.
export const feat = ({ id, moment, again }) => (id && !again ? FEATS[Math.abs(id)] || 'An achievement' : moment === 4 ? 'You grow stronger' : null);
export const count = FEATS.length;
