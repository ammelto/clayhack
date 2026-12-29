import { bench } from '../bodies/tools.js';
import { crumb, falls } from './snares.js';
export default [
  { sym: ['trap'], tint: true, make({ THREE, sd, op, piece }, { color }) {      // a tinted ring of teeth
    const g = new THREE.Group(), teeth = Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; return op.move(sd.cone(0, 0, 0, 0.055, 0.008, 0.15), Math.cos(a) * 0.27, 0.05, Math.sin(a) * 0.27); });
    g.add(piece(sd.torus(0, 0.045, 0, 0.27, 0.05), [-0.36, 0, -0.36, 0.36, 0.12, 0.36], color, { detail: 32 }), piece(op.union(...teeth), [-0.36, 0.03, -0.36, 0.36, 0.23, 0.36], 0xf6f0e4, { detail: 38 }), piece(sd.ellipsoid(0, 0.01, 0, 0.23, 0.03, 0.23), [-0.27, 0, -0.27, 0.27, 0.07, 0.27], 0x43364a, { detail: 32 })); return g;
  } },
  { sym: ['S_pit'], make(K) { const F = bench(K); F.put(0xb98d63, [F.ring(0, 0.03, 0, 0.36, 0.06)], { d: 28 }); F.put(0x2a2230, [F.ball(0, 0, 0, 0.34, 0.03, 0.34)], { d: 28 }); crumb(F); return F.g; }, move: falls },
  { sym: ['S_web'], make(K) { const F = bench(K); F.part('web', [0, 0.05, 0], () => { F.put(0xf6f0e4, [...F.round(6, (c, s) => F.rod([0, 0.05, 0], [c * 0.44, 0.05, s * 0.44], 0.02)), F.ring(0, 0.05, 0, 0.17, 0.018), F.ring(0, 0.05, 0, 0.33, 0.018)], { k: 0.004, d: 44 }); }); return F.g; }, move(part, t, go) { const o = part('web'), k = 0.02 * Math.sin(t * 1.4) + 0.16 * Math.sin(go * Math.PI) * Math.sin(go * 30); o.rotation.set(k, 0, k * 0.7); const s = 1 + 0.02 * Math.sin(t * 1.9) + k * 0.6; o.scale.set(s, 1, s); } },
  // Anything without a model of its own is a plain question mark until someone makes one.
  { sym: ['symbol'], tint: true, make({ THREE, piece, letter }, { color }) { const g = new THREE.Group(), { f, bounds } = letter('?', 0.6, 0.08); const m = piece(f, bounds, color, { detail: 30 }); m.position.x = -(bounds[0] + bounds[3]) / 2; g.add(m); return g; } },
];
