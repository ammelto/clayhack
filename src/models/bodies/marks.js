// Patterns worked into a floor tile itself: pressed in with a tool, or mixed into its clay. Nothing is ever laid on top of a tile,
// so whatever does lie on a floor is really there.
//
// Each has d(x, z), how far a point is from the pattern's edge (less than 0 is inside), how it is made (`cut`: pressed in,
// `line`: only its outline is, neither: other clay mixed in), and `mix`, how much of its colour there is. No colour means the floor's own, darker.
const seg = (x, z, [ax, az], [bx, bz], w) => { const ux = bx - ax, uz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz))); return Math.hypot(x - ax - ux * t, z - az - uz * t) - w; };
const path = (x, z, pts, w) => Math.min(...pts.slice(1).map((p, i) => seg(x, z, pts[i], p, w))), box = (x, z, hx, hz) => Math.max(Math.abs(x) - hx, Math.abs(z) - hz);
const crack = (x, z) => Math.min(path(x, z, [[-0.5, -0.1], [-0.22, 0.05], [0.02, -0.04], [0.2, 0.14], [0.5, 0.08]], 0.017), path(x, z, [[0.02, -0.04], [0.1, -0.22], [0.05, -0.5]], 0.014), path(x, z, [[-0.22, 0.05], [-0.26, 0.26]], 0.011));
export const MARKS = {
  cracks: { d: crack, cut: true, mix: 0.45 },
  embers: { d: (x, z) => crack(x, z) - 0.016, cut: true, mix: 1, color: 0xff6a24 },
  moss: { d: (x, z) => 0.14 - 0.2 * (Math.sin(x * 7 + 1.2 * Math.sin(z * 6)) + Math.sin(z * 8 + 1.6 * Math.sin(x * 5 + 1))), mix: 0.6, soft: 0.12, color: 0x7fa658 },
  ripple: { d: (x, z) => { const r = Math.hypot(x + 0.45, z + 0.45); return Math.min(...[0.24, 0.45, 0.66, 0.87].map((R) => Math.abs(r - R))) - 0.02; }, cut: true, mix: 0.25 },
  flower: { d: (x, z) => { let d = Math.hypot(x, z) - 0.05; for (let i = 0; i < 5; i++) { const a = 0.3 + i * Math.PI * 0.4; d = Math.min(d, Math.hypot(x - Math.cos(a) * 0.19, z - Math.sin(a) * 0.19) - 0.088); } return d; }, cut: true, mix: 0.45, accent: true },
  lozenge: { d: (x, z) => { const r = (Math.abs(x) + Math.abs(z)) * 0.707; return Math.min(Math.abs(r - 0.21) - 0.04, r - 0.07); }, line: true, mix: 0.6, accent: true },
  corners: { d: (x, z) => { const a = Math.abs(x) - 0.27, b = Math.abs(z) - 0.27; return Math.max(Math.min(box(a, b - 0.09, 0.12, 0.03), box(a - 0.09, b, 0.03, 0.12)), -0.5); }, line: true, mix: 0.6, accent: true },
  checker: { d: () => -1, mix: 0.4, accent: true },
};
const TOP = 0.25;
// The tile `f`, of clay coloured `base`, with a pattern in it: what to carve, and what to paint.
export function marked({ THREE, op }, f, base, name, accent) {
  const m = MARKS[name], plain = new THREE.Color(base), other = new THREE.Color(m.accent ? accent : m.color ?? 0x3a2a2a), c = new THREE.Color(), soft = m.soft || 0.02;
  const dent = m.line ? (x, y, z) => Math.max(Math.abs(m.d(x, z)) - 0.012, TOP - 0.03 - y) : m.cut ? (x, y, z) => Math.max(m.d(x, z), TOP - 0.035 - y) : null;
  return { f: dent ? op.carve(0.014, f, dent) : f, paint: (x, y, z) => { const in_ = y < 0.12 ? 0 : 1 - THREE.MathUtils.smoothstep(m.d(x, z), -soft, soft); return c.copy(plain).lerp(other, in_ * m.mix).getHex(); } };
}
