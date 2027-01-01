// The class as shadows on the wall behind the title (title.js). arrivals.js says who is there and how they hold themselves. Here that is a body for the light to fall on: it is not in the picture, but the lamp knows of it,
// so its shadow goes over the wall and all that hangs there, just as a real one would. Each of them is made only once.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CAST, CLASS, LIMBS, MUG, WISP, arrivals, figure, steam } from './arrivals.js';

const DARK = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), UP = new THREE.Vector3(0, 1, 0), D = new THREE.Vector3(), SUNK = 4.5, ACROSS = 0.36, THIN = 0.4, SIDE = 0.02;      // SUNK: how far below the foot of the wall their feet are, as they are nearer to us and the sun is over them: so heads and shoulders go by above the bench. ACROSS: how far they get for each step that arrivals.js has them take. One is so close to the bench that there is little of the wall to see, and they are in no hurry. THIN: how thick they are from shoulder to shoulder, since the light comes at a slant and would make them stout. SIDE: how far an arm or a leg is to its side. Any more, and that same light would part a hand from what is in it
const ball = (x, y, z, a, b = a, c = a) => new THREE.SphereGeometry(1, 14, 10).scale(a, b, c).translate(x, y, z), box = (x, y, z, a, b, c) => new THREE.BoxGeometry(a, b, c).toNonIndexed().translate(x, y, z);
const all = (...parts) => mergeGeometries(parts.map((g) => { const o = g.index ? g.toNonIndexed() : g; for (const n of Object.keys(o.attributes)) if (n !== 'position') o.deleteAttribute(n); return o; }));
// From y = 0 up to `long`, as thick as r0 below and r1 above, round at both ends.
const limb = (long, r0, r1) => all(new THREE.CylinderGeometry(r1, r0, long, 12, 1).translate(0, long / 2, 0), ball(0, 0, 0, r0), ball(0, long, 0, r1));
// Turned about the y axis, and flat from front to back or from side to side: [[radius, y]].
const turned = (list, x = 1, z = 1) => new THREE.LatheGeometry(list.map(([r, y]) => new THREE.Vector2(r, y)), 18).scale(x, 1, z);

// The hair, round a head whose middle is at 0. +x is where they look.
const HAIR = {
  beanie: () => [ball(-0.008, 0.03, 0, 0.06, 0.052, 0.058), ball(-0.016, 0.092, 0, 0.018), ball(-0.022, -0.028, 0, 0.05, 0.05, 0.052)],
  bun: () => [ball(-0.012, 0.012, 0, 0.056, 0.06, 0.056), ball(-0.05, 0.075, 0, 0.03, 0.028, 0.03)],
  curls: () => [...[[0.018, 0.058], [-0.022, 0.068], [-0.058, 0.044], [-0.074, 0.004], [-0.066, -0.036], [-0.044, -0.062]].map(([x, y]) => ball(x, y, 0, 0.036, 0.036, 0.055))],
  tail: () => [ball(-0.01, 0.014, 0, 0.056, 0.058, 0.055), ball(-0.07, 0.022, 0, 0.018), limbAt([-0.074, 0.02], [-0.1, -0.09], 0.024, 0.01)],
  short: () => [ball(-0.014, 0.016, 0, 0.057, 0.058, 0.056), ball(0.022, 0.056, 0, 0.034, 0.022, 0.04), ball(-0.012, 0.064, 0, 0.036, 0.018, 0.04)],
  brim: () => [ball(-0.006, 0.034, 0, 0.056, 0.046, 0.056), ball(0, 0.026, 0, 0.115, 0.009, 0.1), ball(-0.034, -0.03, 0, 0.042, 0.05, 0.05)],
};
function limbAt([x0, y0], [x1, y1], r0, r1) { const d = D.set(x1 - x0, y1 - y0, 0), long = d.length(); return limb(long, r0, r1).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize())).translate(x0, y0, 0); }
// What they wear, on a body that stands on its hip at y = 0 and has its neck at 0.345.
const WEARS = {
  coat: () => turned([[0.06, 0.345], [0.082, 0.3], [0.086, 0.18], [0.09, 0.02], [0.108, -0.2], [0, -0.2]], 0.9, 1.3), skirt: () => turned([[0.03, 0.1], [0.07, 0.04], [0.13, -0.24], [0, -0.24]], 1, 1.1),
  apron: () => all(turned([[0.055, 0.27], [0.078, 0.2], [0.076, 0.09], [0.09, 0], [0.106, -0.2], [0, -0.2]], 0.95, 1.2), ball(-0.088, 0.105, 0, 0.024, 0.017, 0.02), ball(-0.09, 0.075, 0, 0.024, 0.017, 0.02), limbAt([-0.08, 0.085], [-0.112, 0.01], 0.009, 0.006)), shirt: () => turned([[0.05, 0.1], [0.078, 0.06], [0.086, -0.05], [0, -0.05]], 1, 1.2),
};
const HAS = {
  // A loop tool, as they carve with: from the hand, up.
  tool: () => all(limb(0.085, 0.0085, 0.0075).translate(0, -0.03, 0), new THREE.TorusGeometry(0.019, 0.0048, 8, 18).translate(0, 0.078, 0)),
  backpack: () => all(box(0, 0.01, 0, 0.1, 0.2, 0.17), ball(0, 0.1, 0, 0.05, 0.035, 0.085), box(-0.045, -0.03, 0, 0.05, 0.1, 0.12)), tote: () => all(box(0, -0.16, 0.1, 0.17, 0.17, 0.03), limbAt([-0.06, -0.08], [0.02, 0.27], 0.006, 0.006), limbAt([0.06, -0.08], [0.03, 0.27], 0.006, 0.006), limbAt([0.02, -0.075], [0.09, -0.03], 0.017, 0.012)),
  mug: () => all(new THREE.CylinderGeometry(MUG.r, MUG.r * 0.92, 2 * MUG.up, 16), new THREE.TorusGeometry(0.021, 0.008, 8, 16).translate(MUG.r + 0.006, 0.004, 0)), clay: () => all(ball(0, 0, 0, 0.11, 0.075, 0.12), ball(-0.03, 0.02, 0, 0.09, 0.07, 0.1), ball(0.07, 0.05, 0, 0.03, 0.05, 0.05)),
};

// A thread of steam: rings of points, one above the other, which are put anew each time (wind), as the steam goes up all the while.
const RING = 6, ringed = () => { const g = new THREE.BufferGeometry(), at = []; for (let i = 0; i < WISP; i++) for (let j = 0; j < RING; j++) { const a = i * RING + j, b = i * RING + ((j + 1) % RING); at.push(a, a + RING, b, b, a + RING, b + RING); } g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((WISP + 1) * RING * 3), 3)); g.setIndex(at); return g; };
const wind = ({ geometry: { attributes: { position: p } } }, row) => { row.forEach(([x, y, r], i) => { for (let j = 0; j < RING; j++) { const a = (j / RING) * 2 * Math.PI; p.setXYZ(i * RING + j, x + r * Math.cos(a), y, r * Math.sin(a)); } }); p.needsUpdate = true; };

// One of them. has: what they carry, if not what they came with. dark: what else to say about each part of them.
export class Shadow {
  constructor(who, has = CLASS[who].has, dark = null) {
    const { hair, wears, broad: b } = CLASS[who]; const put = (geo, into = this.g) => { const m = new THREE.Mesh(geo, DARK); m.castShadow = true; m.frustumCulled = false; if (dark) m.customDepthMaterial = dark; into.add(m); return m; }; this.g = new THREE.Group(); this.g.visible = false;
    this.body = new THREE.Group(); this.g.add(this.body); put(turned([[0, -0.05], [0.06, -0.045], [0.072, 0], [0.062, 0.09], [0.074, 0.22], [0.066, 0.3], [0.03, 0.34], [0.027, 0.37], [0, 0.37]], b, 1.35 * b), this.body); put(WEARS[wears]().scale(b, 1, b), this.body); this.cloth = this.body.children.map((m) => [m.geometry.attributes.position, m.geometry.attributes.position.array.slice()]);
    this.head = put(all(ball(0, 0, 0, 0.05, 0.062, 0.046), ball(0.022, -0.036, 0, 0.026, 0.024, 0.026), ball(0.053, -0.008, 0, 0.012, 0.012, 0.01), ...HAIR[hair]())); this.limbs = { thigh: [0, 1].map(() => put(limb(LIMBS.thigh, 0.052 * b, 0.036 * b))), shin: [0, 1].map(() => put(limb(LIMBS.shin, 0.036 * b, 0.023))), foot: [0, 1].map(() => put(all(limbAt([-0.02, -0.008], [0.085, -0.014], 0.024, 0.017)))), upper: [0, 1].map(() => put(limb(LIMBS.upper, 0.036 * b, 0.031 * b))), fore: [0, 1].map(() => put(all(limb(LIMBS.fore, 0.031, 0.021), ball(0, LIMBS.fore + 0.02, 0, 0.024, 0.036, 0.016)))) };
    this.has = has ? put(HAS[has]()) : null; this.steam = has === 'mug' ? [0, 1].map(() => put(ringed())) : null; this.head.scale.setScalar(1.12);
  }
  lay(m, [x0, y0], [x1, y1], z) { m.position.set(x0, y0, z); m.quaternion.setFromUnitVectors(UP, D.set(x1 - x0, y1 - y0, 0).normalize()); }
  clear() { this.g.removeFromParent(); this.g.traverse((o) => o.geometry?.dispose()); }
  // The back, and what is worn on it, is bent as a back is: not at all at the hip, and the more the higher up.
  bend(much) { if (much === this.bent) return; this.bent = much; for (const [p, was] of this.cloth) { for (let i = 0; i < p.count; i++) { const x = was[3 * i], y = was[3 * i + 1], a = (much * Math.max(0, y)) / 0.345; p.setXY(i, x * Math.cos(a) + y * Math.sin(a / 2), y * Math.cos(a / 2) - x * Math.sin(a)); } p.needsUpdate = true; } }
  // t: seconds, for what goes on by itself.
  pose(f, t) {
    const { limbs: L } = this; this.body.position.set(f.hip[0], f.hip[1], 0); this.body.rotation.z = -f.lean; this.bend(f.bend); this.head.position.set(f.head[0], f.head[1], 0); this.head.rotation.z = -f.nod;
    f.legs.forEach((l, i) => { const z = i ? -SIDE : SIDE; this.lay(L.thigh[i], l.hip, l.knee, z); this.lay(L.shin[i], l.knee, l.ankle, z); L.foot[i].position.set(l.ankle[0], l.ankle[1], z); L.foot[i].rotation.z = Math.atan2(l.toe[1] - l.ankle[1] + 0.02, l.toe[0] - l.ankle[0]); });
    f.arms.forEach((a, i) => { const z = i ? -SIDE : SIDE; this.lay(L.upper[i], a.shoulder, a.elbow, z); this.lay(L.fore[i], a.elbow, a.hand, z); }); if (this.has && f.held) { this.has.position.set(f.held[0], f.held[1], 0); this.has.rotation.z = f.turn; }
    if (this.steam) steam(f, t).forEach((row, i) => wind(this.steam[i], row));
  }
}

export class Shadows {
  // sun: the way to where the light comes from. off: how far they walk from the wall: they are behind the bench, and no shadow falls on that.
  constructor(into, sun, off = 4) { this.g = new THREE.Group(); into.add(this.g); this.people = new Map(); this.sun = sun; this.off = off; }
  // Everybody as they are t seconds after somebody began to look. Says how many there are. The shadow of whoever walks at x is there on the wall. big: how much bigger than that they are, with longer steps, so that they get along as fast. narrow: from 0 to 1, how much the picture is too narrow for what is beside the rack.
  show(t, big = 1, narrow = 0) {
    const now = arrivals(t, narrow); for (const p of this.people.values()) p.g.visible = false; const [sx, sy, sz] = this.sun, k = this.off / sz;
    for (const s of now) { const key = s.trip; let p = this.people.get(key); if (!p) { p = new Shadow(s.who); this.people.set(key, p); this.g.add(p.g); } p.g.visible = true; const size = CLASS[s.who].tall * big; p.g.scale.set(size, size, size * THIN); p.g.rotation.y = s.way > 0 ? 0 : Math.PI; p.g.position.set(s.x * ACROSS - (1 - narrow) + sx * k, sy * k - SUNK, this.off); p.pose(figure({ ...s, gone: (s.gone * ACROSS * CAST) / big }), t); }
    return now.length;
  }
}
