// The clouds that the Planes hang over (view/slab.js). Nothing here lies on a floor: patterns are part of the tile itself (bodies/marks.js).
import { figure } from '../form/figure.js';
import { ball, join } from '../form/shapes.js';
export default [
  // A couple of squares across, its top at about y = 0: balls of clay pressed together.
  { name: 'puffs', bed: true, make: () => figure((P) => P.add(0xffffff, [-1.5, -1, -0.85, 1.45, 0.12, 1.2], join(0.15, ball(0, -0.4, 0, 0.9, 0.5, 0.75), ball(0.75, -0.5, 0.2, 0.6, 0.38, 0.55), ball(-0.75, -0.5, -0.1, 0.65, 0.4, 0.55), ball(0.1, -0.5, 0.65, 0.6, 0.35, 0.5)), { detail: 7, melt: 0 })) },
];
