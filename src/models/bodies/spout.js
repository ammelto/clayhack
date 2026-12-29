// The water of a fountain. It wells up in the middle and spills over in tongues of clay, all round, which pinch off into drops as they fall. In one piece
// down to the basin they look like the legs of something. As with flames (flame.js) there are several takes of it, but these are shown in order: in each
// the drops are a little further along, so the water runs while its outline stays where it is.
// view/liquid.js shapes the water in the basin by the same tongues, so that a ring rises wherever and whenever a drop comes down.
import * as THREE from 'three';

export const TAKES = 6, PERIOD = 0.5, LEVEL = 0.222;      // PERIOD: seconds from one drop to the next, all takes once. LEVEL: how high the water in the basin stands
const DROPS = 3, TOP = 0.385, BASIN = 0.34;      // DROPS: how many are on their way down one tongue at a time
// Which way each tongue goes, how far, how much it rises before it falls, how thick it is, how much of it stays whole, and how far its drops are ahead of the others'.
export const TONGUES = [[0.2, 0.235, 0.05, 1.08, 0.5, 0], [0.98, 0.205, 0.03, 0.82, 0.3, 0.45], [1.72, 0.24, 0.055, 1.14, 0.56, 0.8], [2.55, 0.215, 0.035, 0.86, 0.36, 0.25], [3.3, 0.24, 0.05, 1.04, 0.46, 0.62], [4.12, 0.2, 0.06, 0.84, 0.32, 0.1], [4.85, 0.235, 0.035, 1.1, 0.52, 0.52], [5.6, 0.21, 0.052, 0.9, 0.38, 0.86]]
  .map(([turn, reach, rise, fat, whole, ahead]) => ({ turn, reach, x: Math.cos(turn) * reach, z: Math.sin(turn) * reach, rise, fat, whole, ahead }));
const frac = (v) => v - Math.floor(v), bump = (v) => (0.5 + 0.5 * Math.cos(v * Math.PI * 2)) ** 2;

// Which take shows at t seconds.
export const takeAt = (t) => Math.floor(frac(t / PERIOD + 1e-4) * TAKES);

// How thick a tongue is, u of the way along: whole at first, then nothing but drops, blunt in front and drawn out behind. Below 0 there is no clay.
function thick(u, phase, end) {
  const q = frac(DROPS * u - phase + 0.5) - 0.5, whole = 0.034 - 0.05 * Math.max(0, u - end + 0.2) / 0.4 + 0.004 * bump(q);
  return Math.max(whole, 0.027 * (1 - (q > 0 ? q / 0.2 : -q / 0.42) ** 2));
}
// One tongue: thrown up a little and falling, as water does, so its drops get faster on the way down.
function tongue({ turn, reach, rise, fat, whole, ahead }, phase, steps = 14) {
  const drop = TOP - LEVEL + 0.02, b = 2 * rise + Math.sqrt(4 * rise * rise + 4 * rise * drop), c = b + drop, cos = Math.cos(turn), sin = Math.sin(turn);
  const at = Array.from({ length: steps + 1 }, (_, i) => { const u = i / steps; return [reach * (0.1 + 0.9 * u), TOP + b * u - c * u * u]; });
  return (x, y, z) => {
    const along = x * cos + z * sin, side = Math.abs(z * cos - x * sin); if (side > 0.13 || along < -0.13) return Math.max(side, -along) - 0.045;      // not near it
    let best = Infinity;
    for (let i = 0; i < steps; i++) {
      const [ax, ay] = at[i], [bx, by] = at[i + 1], dx = bx - ax, dy = by - ay, k = Math.min(1, Math.max(0, ((along - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
      best = Math.min(best, Math.hypot(side, along - ax - dx * k, y - ay - dy * k) - fat * thick((i + k) / steps, phase + ahead, whole));
    }
    return best;
  };
}
// Wet clay: smooth, with small sharp lights on it.
export function wet(material) { material.roughness = 0.2; material.sheen = 0; material.clearcoat = 0.9; material.clearcoatRoughness = 0.14; return material; }
const FINISH = { shine: 1, prints: 0.08, tint: 0.3, boil: 0 };

export function spout({ sd, op, piece, clay }) {
  const g = new THREE.Group(), water = new THREE.Mesh(disc(), wet(clay(0x2f8fd0, FINISH))); water.name = 'basin'; water.userData.liquid = 'basin'; g.add(water);
  for (let take = 0; take < TAKES; take++) {
    const phase = take / TAKES, stem = (x, y, z) => Math.max(Math.hypot(x, z) - 0.05 - 0.03 * Math.max(0, 1 - (y - LEVEL) / 0.07) ** 2 - 0.008 * bump((y - LEVEL) / 0.1 - phase), y - TOP, LEVEL - 0.04 - y) * 0.8;
    const jet = piece(op.blend(0.03, stem, sd.ellipsoid(0, TOP, 0, 0.085, 0.06, 0.085), ...TONGUES.map((r) => tongue(r, phase))), [-0.32, LEVEL - 0.03, -0.32, 0.32, 0.53, 0.32], 0x74c4f6, { detail: 54, lumps: 0.15, dents: 0, floor: null, ao: 0.25, material: FINISH });
    wet(jet.material); jet.name = `jet${take}`; jet.visible = take === 0; g.add(jet);
  }
  return g;
}

// The water in the basin: flat, with enough points for the rings to lift.
function disc(rings = 18, round = 56) {
  const at = [0, LEVEL, 0], index = [], g = new THREE.BufferGeometry();
  for (let r = 1; r <= rings; r++) for (let i = 0; i < round; i++) { const a = (i / round) * Math.PI * 2, d = (r / rings) * BASIN; at.push(Math.cos(a) * d, LEVEL, Math.sin(a) * d); }
  for (let i = 0; i < round; i++) { const j = (i + 1) % round; index.push(0, 1 + j, 1 + i); for (let r = 0; r < rings - 1; r++) { const a = 1 + r * round, b = a + round; index.push(a + i, a + j, b + i, a + j, b + j, b + i); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(index); g.computeVertexNormals(); return g;
}
