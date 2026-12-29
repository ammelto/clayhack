// The grass on the slab at the top of the tower (view/rack.js): a sheet that lies on it and hangs a little way over its edges, with the hills, the path
// and the stream of game/meadow.js in it. b: the top of the slab, { x0, x1, y1, z0, z1 }.
import * as THREE from 'three';
import { noise3 } from 'claymation/kit';
import { sheet } from './sheet.js';

const BLUE = new THREE.Color(0x4f9fe0), SAND = new THREE.Color(0xe6c88c), ROLL = 0.08, LIP = 0.03, HANG = 6;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), soft = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export function turf(b, land) {
  const w = Math.round((b.x1 - b.x0) / 0.08), h = Math.round((b.z1 - b.z0) / 0.08), [one, two] = land.look.grass.map((c) => new THREE.Color(c)), deep = one.clone().multiplyScalar(0.8), px = (i) => b.x0 + LIP + ((b.x1 - b.x0 - 2 * LIP) * clamp(i, 0, w)) / w, pz = (k) => b.z1 - LIP - ((b.z1 - b.z0 - 2 * LIP) * clamp(k, 0, h)) / h;
  return sheet(w + 2 * HANG, h + 2 * HANG, (i, j) => {
    i -= HANG; j -= HANG; const x = px(i), z = pz(j), ox = i < 0 ? i : i > w ? i - w : 0, oz = j < 0 ? -j : j > h ? h - j : 0, y = b.y1 + land.height(x, z), most = Math.max(Math.abs(ox), Math.abs(oz)); if (!most) return [x, y, z];
    const run = x * 1.0 + z * 0.9, long = 0.12 + 0.03 * Math.sin(run * 3.6 + Math.sin(run * 1.3)) + 0.025 * noise3(x * 2, z * 2, 0, 61), d = (Math.min(most, HANG) / HANG) * long, a = Math.min(Math.PI / 2, d / ROLL), out = ROLL * Math.sin(a) - (most >= HANG ? 0.1 : 0), l = Math.hypot(ox, oz); return [x + (ox / l) * out, y - ROLL * (1 - Math.cos(a)) - Math.max(0, d - (ROLL * Math.PI) / 2), z + (oz / l) * out];
  }, (x, y, z, c, i, j) => {
    const hang = i < HANG || j < HANG || i > w + HANG || j > h + HANG, tile = (Math.floor(x / 0.5) + Math.floor(z / 0.5)) & 1; c.copy(tile ? one : two).multiplyScalar(1 + 0.06 * noise3(x * 1.5, z * 1.5, 2, 62) + 0.12 * Math.max(0, y - b.y1)); if (hang) c.lerp(deep, 0.6);
    const ex = clamp(x, b.x0 + LIP, b.x1 - LIP), ez = clamp(z, b.z0 + LIP, b.z1 - LIP), path = land.trod(ex, ez), wet = land.wet(ex, ez); if (path < 0.04) c.lerp(SAND, soft((0.04 - path) / 0.08) * (hang ? 0.5 : 1)); if (wet < 0.05) c.lerp(BLUE, soft((0.05 - wet) / 0.07));
  });
}
