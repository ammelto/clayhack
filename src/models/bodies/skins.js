// What is pressed into a whole body, when it is made of something, or wrapped in it: (x, y, z) => how deep. Each follows the form, and nothing in it is narrower than a fingertip.
import { PI, abs, atan2, floor, max, min, rows, sin, sm } from '../form/shapes.js';

const groove = (d, w) => { const q = max(0, 1 - (d / w) ** 2); return q * q; };
// Strips of cloth, wound round.
export const wraps = (h = 0.085) => (x, y, z) => 0.013 * rows((y + 0.18 * x + 0.05 * sin(z * 9)) / h, 0.2);
// Blocks laid on each other, every row shifted by half a block.
export const blocks = (h = 0.15) => (x, y, z) => { const v = y / h + 0.35, row = floor(v), u = (atan2(x, z) / PI) * 3 + (row % 2) * 0.5; return 0.014 * max(rows(v, 0.13), rows(u, 0.09)); };
// Ribs: drawn down and round from the breastbone.
export const ribs = (x, y, z) => (y < 0.24 || y > 0.47 || abs(x) > 0.2 ? 0 : 0.02 * rows((y + 0.5 * abs(x)) / 0.07, 0.3) * sm(0.24, 0.28, y) * sm(0.47, 0.44, y));
// The long grain of wood, or stalks tied in a bundle.
export const grain = (n = 5, deep = 0.013) => (x, y, z) => deep * rows((atan2(x, z) / PI) * n + 0.35 * sin(y * 9), 0.2);
// One rope, wound up.
export const rope = (x, y, z) => 0.016 * rows((y + 0.022 * (atan2(x, z) / PI)) / 0.062, 0.26);
// Folded flat and unfolded again.
export const creases = (x, y, z) => 0.012 * max(groove(min(abs(((x + y * 0.55 + 5) % 0.19) - 0.095), 1), 0.02), groove(min(abs(((x - y * 0.7 + 5) % 0.23) - 0.115), 1), 0.02));
// A seam sewn shut: a line, and short stitches across it.
export const stitches = (lines) => (x, y, z) => { let d = 0; for (const [a, b, c, e, front = 1] of lines) { if (z * front < 0) continue; const u = c - a, v = e - b, l = Math.sqrt(u * u + v * v), t = ((x - a) * u + (y - b) * v) / l, q = ((x - a) * v - (y - b) * u) / l; if (t < -0.02 || t > l + 0.02) continue; d = max(d, groove(q, 0.0185), abs(q) < 0.05 ? rows(t / 0.06, 0.28) * sm(0.05, 0.035, abs(q)) : 0); } return 0.014 * d; };
