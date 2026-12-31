// For test/fired-*.test.js, which share all the creatures among them. Creatures as the sculptor really made them, for the finished diorama (form/figure.js, inKiln): less in them than in play, and still the same creature.
import * as THREE from 'three';
import { expect, it } from 'vitest';
import { IDENTITY } from '../src/models/identity.js';
import { build } from '../src/models/registry.js';

const who = Object.keys(IDENTITY).map((n) => ({ name: n.replace(/@$/, ''), letter: n.endsWith('@') ? '@' : 'x', color: 1, key: n })), eyes = (o) => { const l = []; o.traverse((q) => { if (q.userData.pupil) l.push(q); }); return l; };
const points = (o) => { let n = 0; o.traverse((q) => { if (q.isMesh && !q.userData.pupil) n += q.geometry.attributes.position.count; }); return n; };
// What it covers, seen from the front and from the side, in dots of a fortieth of a square: every triangle, filled.
const DOT = 1 / 40, N = 96;
function outline(o, side) {
  const out = new Uint8Array(N * N), v = [0, 1, 2].map(() => new THREE.Vector3()); o.updateMatrixWorld(true);
  o.traverse((m) => { if (!m.isMesh || !m.visible) return; const p = m.geometry.attributes.position, ix = m.geometry.index; for (let i = 0; i < (ix ? ix.count : p.count); i += 3) {
    const [a, b, c] = v.map((q, k) => { q.fromBufferAttribute(p, ix ? ix.getX(i + k) : i + k).applyMatrix4(m.matrixWorld); return [(side ? q.z : q.x) / DOT + N / 2, q.y / DOT + 8]; }), d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(d) < 1e-9) continue;
    for (let x = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]))); x <= Math.min(N - 1, Math.max(a[0], b[0], c[0])); x++) for (let y = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]))); y <= Math.min(N - 1, Math.max(a[1], b[1], c[1])); y++) { const s = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / d, t = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / d; if (s >= 0 && t >= 0 && s + t <= 1) out[y * N + x] = 1; }
  } }); return out;
}
const same = (a, b) => { let both = 0, any = 0; for (let i = 0; i < a.length; i++) { both += a[i] & b[i]; any += a[i] | b[i]; } return both / any; };
export const compare = (s) => { const play = build({ kind: 'creature', ...s }), views = [0, 1].map((side) => outline(play, side)), out = { key: s.key, play: points(play), eyes: eyes(play).length }; for (const size of ['statue', 'small']) { const o = build({ kind: 'figure', size, ...s }); out[size] = { same: Math.min(...views.map((v, side) => same(v, outline(o, side)))), points: points(o), eyes: eyes(o).length, o }; } return out; };

// A share of all creatures by itself, so that several workers can go through them.
export function everyone(part, of) {
  it(`keep their outline and lose the rest, part ${part + 1} of ${of}`, () => {
    for (const s of who.filter((_, i) => i % of === part)) {
      const c = compare(s), face = IDENTITY[s.key]?.signature.kind === 'face'; expect(c.statue.same, `${s.key}, statue`).toBeGreaterThan(0.93); expect(c.small.same, `${s.key}, small`).toBeGreaterThan(0.9); expect(c.small.points, s.key).toBeLessThan(c.play * 0.85);
      expect(c.small.eyes, `${s.key}, small`).toBe(face ? c.eyes : 0); expect(c.statue.eyes, `${s.key}, statue`).toBe(c.eyes);
    }
  }, 240000);
}
