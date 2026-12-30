// Stairs and ladders, made as the place they are in is built (models/form/way.js). `hole`: what the floor tile leaves open for those that go down.
import * as THREE from 'three';
import { figure } from '../form/figure.js';
import { ladder, lookOf, stairs } from '../form/way.js';
// Without a `form` they stand on something that is no floor, like the small slabs of the tower. Nothing can go down into that, so there they are drawn up out of it.
const LIFT = 0.17, FLAT = 0.3;
const made = (what, up) => (K, { sym, form }) => { const g = figure((P) => what(P, lookOf(form), { up, branch: /^S_br/.test(sym) })); if (up || form) return g; const o = new THREE.Group(); g.scale.y = FLAT; g.position.y = LIFT; o.add(g); return o; };
export default [
  { sym: ['S_upstair', 'S_brupstair'], sides: true, way: true, make: made(stairs, true) }, { sym: ['S_dnstair', 'S_brdnstair'], sides: true, way: true, hole: 'well', make: made(stairs, false) },
  { sym: ['S_upladder', 'S_brupladder'], sides: true, way: true, make: made(ladder, true) }, { sym: ['S_dnladder', 'S_brdnladder'], sides: true, way: true, hole: 'hatch', make: made(ladder, false) },
];
