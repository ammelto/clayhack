// How high the ground of a level would be at any place if all of it were worked, from what is under it up or down: slow swells, or benches in rock. It is the same for whoever looks, in
// the game and in the finished sculpture (sculpture/land.js), and says nothing about what is under it. Plain numbers only.
import { hash } from './themes.js';

export const slope = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const BENCHES = new Set(['mines', 'deep', 'Earth', 'gehennom', 'sokoban']), HIGH = 0.62, DEEP = 0.34;
const waves = (x, z, s) => { const i = Math.floor(x), j = Math.floor(z), u = slope(x - i), v = slope(z - j), h = (a, b) => hash(i + a + 400, j + b + 400, s); return ((h(0, 0) * (1 - u) + h(1, 0) * u) * (1 - v) + (h(0, 1) * (1 - u) + h(1, 1) * u) * v) * 2 - 1; };
export function rise(x, z, theme) { const s = theme.seed + 71, n = Math.max(-1, Math.min(1, 1.25 * waves(x / 5.2, z / 4.4, s) + 0.35 * waves(x / 2.1, z / 2.1, s + 1))); let h = n > 0 ? n * HIGH : n * DEEP; if (BENCHES.has(theme.kind)) { const q = h / 0.21, k = Math.floor(q); h = 0.21 * (k + slope((q - k - 0.3) / 0.4)); } return h; }
