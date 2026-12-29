// A lump of clay with square sides and round corners, patted flat by hand: posts, bars, boards and legs. Made at once, wherever it is needed, and as big as it has to be.
import * as THREE from 'three';
import { noise3 } from 'claymation/kit';

// r: how round the edges are. step: how far apart its points are. flat: the top is dead level, for something to lie on.
export function lump(x0, x1, y0, y1, z0, z1, r = 0.07, { step = 0.1, flat = false } = {}) {
  const w = x1 - x0, h = y1 - y0, d = z1 - z0, n = (v) => Math.max(3, Math.min(60, Math.round(v / step))), g = new THREE.BoxGeometry(w, h, d, n(w), n(h), n(d)), p = g.attributes.position, near = (v, half) => Math.max(-half, Math.min(half, v));
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = near(x, w / 2 - r), b = near(y, h / 2 - r), c = near(z, d / 2 - r), l = Math.hypot(x - a, y - b, z - c) || 1, k = (r + 0.018 * noise3(x + x0 * 3, y * 1.3, z, 41)) / l, up = b + (y - b) * k;
    p.setXYZ(i, a + (x - a) * k + (x0 + x1) / 2, (flat && y > h / 2 - 1e-6 && a === x && c === z ? h / 2 : flat ? Math.min(h / 2, up) : up) + (y0 + y1) / 2, c + (z - c) * k + (z0 + z1) / 2);
  }
  g.computeVertexNormals(); return g;
}
