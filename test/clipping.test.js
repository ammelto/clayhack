// Nothing the hero wears comes out through anything else: straight lines are shot at the clay, and what they meet first must be what is on top.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import * as kit from 'claymation/kit';
import tables from '../src/data/tables.json';
import { seen } from '../src/models/bodies/outfit.js';
import { unsculpted } from '../src/models/form/figure.js';
import { build, creatures } from '../src/models/registry.js';
import { CLASS_NAMES } from '../src/protocol.js';
import { clear } from '../src/view/hands.js';

const HEROES = [...['archeologist', 'barbarian', 'cave dweller', 'healer', 'knight', 'monk', 'cleric', 'rogue', 'ranger', 'samurai', 'tourist', 'valkyrie', 'wizard'].flatMap((n) => [n, `${n}:30`]), 'tourist:14'];      // with their level, for those who grow
const HELMETS = ['helmet', 'orcish helm', 'dwarvish iron helm', 'elven leather helm', 'fedora', 'cornuthaum', 'dented pot'], SUITS = [null, 'plate mail', 'dwarvish mithril-coat', 'red dragon scale mail', 'leather armor'];
const HAT = 0x010101, CLOAK = 0x020202, SUIT = 0x030303, GEM = 0x040404, LENSES = 0x050505, SPOTS = 0x9ccb4f, TINTS = { helmet: HAT, cloak: CLOAK, body: SUIT, amulet: GEM, eyes: LENSES };

// The hero's clay before it is sculpted: shapes, where they are and their colours. Every worn thing has a colour of its own, to know it by.
function wearing(who, names) {
  const [role, level = 1] = who.split(':');
  const wears = seen(Object.fromEntries(Object.entries(names).filter(([, name]) => name).map(([slot, name]) => [slot, { name, color: 7, tint: TINTS[slot] }]))), list = [];
  const piece = (f, bounds, color) => { const o = new THREE.Object3D(); o.clay = { f, bounds, color }; return o; }, K = { THREE, kit, sd: kit.sd, op: kit.op, piece, eye: () => new THREE.Object3D(), bead: kit.bead, clay: kit.clay, wears };
  const g = unsculpted(() => creatures.find((d) => [].concat(d.name).includes(role)).make(K, { color: 0xffffff, level: +level })); g.updateMatrixWorld(true);
  g.traverse((o) => { if (!o.clay) return; let limb = false, held = false; for (let p = o; p; p = p.parent) { if (/^(weapon|shield|off)$/.test(p.name)) held = true; if (held || /^arm-(left|right)$/.test(p.name)) limb = true; } list.push({ ...o.clay, limb, held, to: o.matrixWorld.clone().invert(), box: new THREE.Box3(new THREE.Vector3(...o.clay.bounds.slice(0, 3)), new THREE.Vector3(...o.clay.bounds.slice(3))).applyMatrix4(o.matrixWorld) }); });
  return list;
}
// Where a line first meets each piece: [{ color, at }], the nearest first.
const p = new THREE.Vector3(), ray = new THREE.Ray();
function meets(list, from, way, far = 2) {
  const out = []; ray.set(new THREE.Vector3(...from), new THREE.Vector3(...way).normalize());
  for (const c of list) {
    if (!ray.intersectBox(c.box, p) && !c.box.containsPoint(ray.origin)) continue; const b = c.bounds;
    for (let t = c.box.containsPoint(ray.origin) ? 0 : p.distanceTo(ray.origin); t < far;) { ray.at(t, p); if (!c.box.containsPoint(p) && t > 0 && ray.direction.dot(c.box.getCenter(new THREE.Vector3()).sub(p)) < 0) break; p.applyMatrix4(c.to); const d = Math.max(c.f(p.x, p.y, p.z), b[0] - p.x, p.x - b[3], b[1] - p.y, p.y - b[4], b[2] - p.z, p.z - b[5]); if (d < 0.0005) { out.push({ color: c.color, at: t, c }); break; } t += Math.max(0.0015, d * 0.7); }
  }
  return out.sort((a, b) => a.at - b.at);
}
const hex = (m) => m && `0x${m.color.toString(16)}`, rounds = (n, f, from = 0, to = Math.PI * 2) => { for (let i = 0; i < n; i++) f(from + ((i + 0.5) / n) * (to - from)); };
// At `aim` from every side of the back, at each of these heights.
const above = (list, aim, ups, bad) => { const out = []; for (const up of ups) rounds(10, (a) => { const w = [Math.sin(a) * Math.cos(up), Math.sin(up), Math.cos(a) * Math.cos(up)], [m] = meets(list, aim.map((x, i) => x + w[i]), w.map((x) => -x)); if (m && bad(m)) out.push([a.toFixed(1), up, hex(m)]); }, Math.PI * 0.4, Math.PI * 1.6); return out; };
// Round the body at a few heights, arms aside: whatever is just outside the cloth.
function outside(list, cloth, from = 0, to = Math.PI * 2) {
  const out = [], body = list.filter((c) => !c.limb); for (const y of [0.2, 0.26, 0.29, 0.32, 0.36]) rounds(28, (a) => { const w = [Math.sin(a), 0, Math.cos(a)], hits = meets(body, [w[0], y, w[2]], w.map((x) => -x), 0.98), on = hits.find((m) => m.color === cloth); if (on && hits[0].color !== cloth && on.at - hits[0].at > 0.004 && on.at - hits[0].at < 0.08 && hits[0].c.box.max.y < 0.56) out.push([y, a.toFixed(1), hex(hits[0])]); }, from, to); return out;
}

describe('nothing worn comes out through anything else', () => {
  it.each(HEROES)('on the %s: hats and hoods', (role) => {
    const own = new Set(wearing(role, {}).filter((c) => c.box.max.y > 0.72 && !c.limb && c.color !== 0xf6ecd6).map((c) => c.color));
    for (const helmet of HELMETS) for (const eyes of [null, 'lenses']) {
      const list = wearing(role, { helmet, eyes }), hat = list.find((c) => c.color === HAT); expect([role, helmet, above(list, [0, hat.box.min.y + 0.1, -0.02], [0.35, 0.8, 1.2], (m) => own.has(m.color) && m.c.box.min.y < 0.65)]).toEqual([role, helmet, []]);
      if (!eyes) continue; const glass = list.find((c) => c.color === LENSES), hidden = []; for (let i = 0; i < 24; i++) for (let j = 0; j < 8; j++) { const hits = meets(list, [glass.box.min.x + ((i + 0.5) / 24) * (glass.box.max.x - glass.box.min.x), glass.box.min.y + ((j + 0.5) / 8) * (glass.box.max.y - glass.box.min.y), 1], [0, 0, -1]), on = hits.find((m) => m.color === LENSES); if (on && hits[0].color === HAT) hidden.push([i, j]); }
      expect([role, helmet, hidden]).toEqual([role, helmet, []]);
    }
    const hood = wearing(role, { cloak: 'dwarvish cloak' }), size = hood.filter((c) => c.color === CLOAK).sort((a, b) => b.box.max.y - a.box.max.y)[0].box.max.y; if (size > 0.8) expect([role, 'hood', above(hood, [0, size - 0.24, -0.02], [0, 0.4, 0.8, 1.2], (m) => own.has(m.color))]).toEqual([role, 'hood', []]);
  });
  it.each(HEROES)('on the %s: smocks, cloaks and amulets', (role) => {
    const wide = role === 'barbarian' ? 1.2 : 1;
    for (const body of SUITS) {
      const smock = wearing(role, { body, cloak: 'alchemy smock', amulet: 'amulet' }), through = []; for (let x = -0.09; x <= 0.091; x += 0.03) for (let y = 0.17; y < 0.3; y += 0.02) { const [m] = meets(smock, [x * wide, y, 1], [0, 0, -1]); if (![CLOAK, SPOTS, GEM].includes(m?.color)) through.push([x.toFixed(2), y.toFixed(2), hex(m)]); }
      expect([role, body, through]).toEqual([role, body, []]);
      for (const cloak of [null, 'alchemy smock', 'leather cloak', 'robe']) { const list = wearing(role, { body, cloak, amulet: 'amulet' }), at = list.filter((c) => c.color === GEM && c.box.max.z > 0.05).pop().box.getCenter(new THREE.Vector3()); expect([role, body, cloak, 'amulet', ...[[0, 0], [0.02, 0], [-0.02, 0], [0, 0.02], [0, -0.02]].map(([x, y]) => hex(meets(list, [at.x + x, at.y + y, 1], [0, 0, -1])[0]))]).toEqual([role, body, cloak, 'amulet', ...Array(5).fill(`0x${GEM.toString(16)}`)]); }
      expect([role, body, outside(wearing(role, { body, cloak: 'leather cloak' }), CLOAK)]).toEqual([role, body, []]);
    }
  });
  it('on the knight: a cape that hangs behind, not through', () => {
    const cape = wearing('knight', { body: 'plate mail' }).find((c) => c.box.max.z < 0 && c.box.min.y < 0.1 && c.box.max.y > 0.4).color; for (const body of SUITS.slice(1)) expect([body, outside(wearing('knight', { body }), cape, Math.PI * 0.75, Math.PI * 1.25)]).toEqual([body, []]);
  });
  // Everybody else holds what they were made with.
  it('keeps what a monster holds out of its body', () => {
    const through = [], at = new THREE.Vector3(), q = new THREE.Vector3(), STEP = 0.016; let held = 0;
    for (const d of creatures) {
      const name = [].concat(d.name)[0], list = wearing(name, {}), rest = list.filter((c) => !c.limb);
      for (const h of list.filter((c) => c.held)) { held++; for (const r of rest) { const b = h.box.clone().intersect(r.box); if (b.isEmpty()) continue; let n = 0; for (let x = b.min.x; x <= b.max.x; x += STEP) for (let y = b.min.y; y <= b.max.y; y += STEP) for (let z = b.min.z; z <= b.max.z; z += STEP) if (h.f(...q.copy(at.set(x, y, z)).applyMatrix4(h.to)) < 0 && r.f(...q.copy(at).applyMatrix4(r.to)) < -0.006) n++; if (n > 5) through.push([name, hex(h), hex(r)]); } }
    } expect(held).toBeGreaterThan(150); expect(through).toEqual([]);
  }, 60000);
  it('holds every weapon clear of a cloak: never far below the hand', () => {
    const low = [], b = new THREE.Box3(); for (const [name, c, color] of tables.objects) {
      if (CLASS_NAMES[c] !== 'weapon' || /^generic/.test(name)) continue; const m = build({ kind: 'object', name, cls: 'weapon', color }), turned = new THREE.Group(), g = new THREE.Group(); m.rotation.y = -(m.userData.yaw || 0); turned.add(m); if (m.userData.flat) turned.rotation.x = -Math.PI / 2;
      turned.scale.setScalar(0.8); turned.position.y = m.userData.flat ? 0.16 : -0.05; clear(turned); g.add(turned); b.setFromObject(g, true); if (b.min.y < -0.165) low.push([name, b.min.y]);
    } expect(low).toEqual([]);
  }, 60000);
});
