// What shines in the finished diorama. All of it is fired clay and matt; glaze means one of two things: it was a liquid (water, lava, spilled blood), or it is the hero who got away, who is
// a statue now. Glaze is made nowhere else, and each piece says which of the two it is, so that a test can go through all there is (test/glaze.test.js).
export const WHY = ['liquid', 'survivor'], isWet = (m) => (m.clearcoat ?? 0) >= 0.5;

// Out of the kiln: no polish, and nothing glows by itself.
export function bisque(m) { m.roughness = Math.max(m.roughness, 0.72); m.clearcoat = 0; m.emissiveIntensity = 0; return m; }
// Dipped in glaze: it shines like glass.
export function dip(m, why) { if (!WHY.includes(why)) throw new Error(`Glaze is for a liquid or the survivor, not for ${why}.`); m.roughness = 0.2; m.clearcoat = 1; m.clearcoatRoughness = 0.07; m.userData.glaze = why; return m; }
// The clay of something from the game, as it is when it has been fired. What was wet there is glaze.
export function kiln(from) { const m = from.clone(); m.onBeforeCompile = from.onBeforeCompile; m.customProgramCacheKey = from.customProgramCacheKey; return isWet(from) ? dip(m, 'liquid') : bisque(m); }
