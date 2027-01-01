// The clay is sculpted in steps of the same size everywhere, so a flat side has as many points as the edge of a leaf. Once a model is done, the points that nobody can tell from their neighbours are taken out again:
// the sides that are left are as large as they can be without the shape, the way it takes the light or its colours being any different. That is worked out by meshoptimizer, in the sculptor's worker (sculptor.js).
//   at most: how far any of it may be off, in squares. A square is some 135 dots wide in play, and 25 to 40 on the way to another level.
//   less:    what is drawn from further off (terrain.js). It is only another list of triangles between the same points, or fewer of them.
// What a hand reshapes later keeps all its points: scenery as it is kneaded (grip.js), and whoever is alive and may be dented (dented.js). So does what flows, as its waves are made of its points.
import { MeshoptSimplifier as simplifier } from 'meshoptimizer/simplifier';

const FINE = 0.001, LESS = [0.002, 0.006], WEIGH = [0.5, 0.5, 0.5, 0.5, 0.5, 0.5];      // WEIGH: how much the way it faces and its colours count, next to where it is
const TROD = [1 / 32, 1 / 20, 0];      // what is trodden on is pushed in at its points (worked.js), so there one is left in every cell of a grid this fine: up close, in play, and from far off, where nobody can see how deep a step is
export const ready = simplifier.supported ? simplifier.ready : Promise.resolve();

// One point of the ground for every cell, the nearest to its middle.
function held(at, normal, cell) {
  if (!cell) return null; const lock = new Uint8Array(at.length / 3), best = new Map();
  for (let i = 0; i < lock.length; i++) { const x = at[i * 3] / cell, y = at[i * 3 + 1], z = at[i * 3 + 2] / cell; if (y < 0.03 || normal[i * 3 + 1] < 0.35) continue; const key = Math.floor(x) * 4096 + Math.floor(z), d = (x - Math.floor(x) - 0.5) ** 2 + (z - Math.floor(z) - 0.5) ** 2, had = best.get(key); if (!had || d < had[1]) best.set(key, [i, d]); }
  for (const [i] of best.values()) lock[i] = 1; return lock;
}
function fewer(index, at, normal, color, most, cell) {
  const n = at.length / 3, by = new Float32Array(n * 6); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { by[i * 6 + k] = normal[i * 3 + k]; by[i * 6 + 3 + k] = color[i * 3 + k]; }
  return simplifier.simplifyWithAttributes(index, at, 3, by, 6, WEIGH, held(at, normal, cell), 0, most, ['ErrorAbsolute'])[0];
}
const kept = (a, to, n) => { const out = new a.constructor(n * 3); for (let i = 0; i < to.length; i++) if (to[i] !== 0xffffffff) for (let k = 0; k < 3; k++) out[to[i] * 3 + k] = a[i * 3 + k]; return out; };

// pieces, tones: what the kit and figure.js wrote down of a model as it was made, one for one. They are changed. fine: whether the model itself is thinned too. floor: whether it is trodden on.
// Returns the lists for further off, for each piece, or null if nothing was done.
export function thinned(pieces, tones, { fine = false, floor = false } = {}) {
  if (!simplifier.supported || pieces.length !== tones.length) return null;
  return pieces.map((p, i) => {
    let { position: at, normal } = p.attributes, color = tones[i], index = new Uint32Array(p.index); if (color.length !== at.length) return null; const cell = (k) => (floor ? TROD[k] : 0);
    if (fine) { index = fewer(index, at, normal, color, FINE, cell(0)).slice(); const [to, n] = simplifier.compactMesh(index); for (const [name, a] of Object.entries(p.attributes)) p.attributes[name] = kept(a, to, n); color = tones[i] = kept(color, to, n); ({ position: at, normal } = p.attributes); const Small = n < 65536 ? Uint16Array : Uint32Array; p.index = new Small(index); }
    const Small = at.length / 3 < 65536 ? Uint16Array : Uint32Array; return LESS.map((most, k) => new Small(fewer(index, at, normal, color, most, cell(k + 1))));
  });
}
