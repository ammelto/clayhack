// What all the decor is made with. It is the same clay and the same hands as everything else (form/), and as with everything else, what belongs to the first places is thick and made of a few
// pieces, and what belongs far down is slim and made of many.
import { figure } from './figure.js';
import { hypot, max, min } from './shapes.js';
export const IRON = 0x55505e, WOOD = 0x8a5a36, BONE = 0xf0e6d2, GOLD = 0xe8b84a;
// tint: the first piece takes the level's colour. glow: which pieces shine by their own light. overhead: it hangs over the hero's head.
export const one = (name, make, more) => ({ name, ...more, make: () => figure((P) => { const add = P.add; P.add = (color, bounds, f, o) => add(color, bounds, f, { detail: 40, ...o }); make(P); }) });
export const box = (x, y, z, w, h, d, r = 0.02) => (a, b, c) => { const p = Math.abs(a - x) - w + r, q = Math.abs(b - y) - h + r, s = Math.abs(c - z) - d + r; return hypot(max(p, 0), max(q, 0), max(s, 0)) + min(0, max(p, q, s)) - r; };
