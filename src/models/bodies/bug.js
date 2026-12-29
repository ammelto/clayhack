// Six legs, eight legs, or far too many.
import { bench } from './tools.js';
import { wings } from './biped.js';

// { coat, head, legs, stripes, wings, stinger, shell, jaws, kind: 'ant' | 'spider' | 'scorpion' | 'centipede' }
export function bug(K, { kind = 'ant', coat, head = coat, legs = coat, back = coat, stripe, wing, stinger, jaws, feelers = legs, crown, fuzz, eye = {}, shine = 0.9, plump = 1, more }) {
  const F = bench(K), { ball, rod, coil, cone, at, put, both, ring } = F, P = plump;
  const leg = (n, spread, y, zs, thick = 0.026) => put(legs, both((s) => F.many(n, (i) => { const z = zs(i), a = (i - (n - 1) / 2) * 0.32; return coil([[s * 0.08, y, z], [s * spread * 0.62, y + 0.12, z - a * 0.35], [s * spread, 0.02, z - a * 0.7]], thick * 1.1, thick * 0.85); })), { k: 0.01, d: 58 });
  if (kind === 'spider' || kind === 'scorpion') {
    put(coat, [ball(0, 0.2, 0.08, 0.16 * P, 0.115 * P, 0.15 * P), kind === 'spider' ? null : ball(0, 0.17, -0.14, 0.14 * P, 0.095, 0.2)], { k: 0.03, shine, lumps: fuzz ? 2.4 : undefined });
    if (kind === 'spider') put(back, [ball(0, 0.26, -0.21, 0.21 * P, 0.19 * P, 0.215 * P)], { shine, lumps: fuzz ? 2.4 : undefined, paint: stripe && ((x, y, z) => (Math.abs(x) < 0.055 + 0.03 * Math.sin(z * 38) && y > 0.28 ? stripe : back)) });
    leg(4, 0.42, 0.2, (i) => 0.13 - i * 0.085, 0.028 * Math.max(1, P * 0.9));
    if (kind === 'scorpion') { F.part('tail', [0, 0.17, -0.3], () => { put(coat, F.many(5, (i) => ball(0, 0.2 + i * 0.085, -0.33 - Math.sin(i * 0.8) * 0.09, 0.062 - i * 0.004)), { k: 0.012, shine }); put(stinger ?? 0x3a2430, [coil([[0, 0.57, -0.33], [0, 0.63, -0.24], [0, 0.55, -0.17]], 0.045, 0.008)], { shine }); }); put(coat, [...both((s) => [coil([[s * 0.12, 0.17, 0.16], [s * 0.27, 0.19, 0.24], [s * 0.24, 0.18, 0.36]], 0.032), at(ball(0, 0, 0, 0.058, 0.036, 0.075), [s * 0.23, 0.18, 0.4], { y: -s * 0.3 }), rod([s * 0.2, 0.18, 0.45], [s * 0.155, 0.18, 0.52], 0.026, 0.01), rod([s * 0.26, 0.18, 0.45], [s * 0.235, 0.18, 0.54], 0.028, 0.01)])], { k: 0.012, shine }); }
    const n = kind === 'spider' ? 3 : 1; F.eyes(0.058 * P, 0.255 * P, 0.2 * P, 0.045 * P, eye); if (n > 1) for (const s of [-1, 1]) F.eye(s * 0.125 * P, 0.24 * P, 0.155 * P, 0.026 * P, { ...eye, out: s * 0.6 });
    if (jaws) put(jaws, both((s) => at(cone(0, 0, 0, 0.022, 0.004, 0.085, 0.006), [s * 0.04 * P, 0.155 * P, 0.215 * P], { x: Math.PI - 0.25 })), { k: 0.004, shine });
  } else if (kind === 'centipede') {
    const at_ = (t) => [Math.sin(t * 6.2) * 0.14, 0.1 + (t > 0.8 ? (t - 0.8) * 0.8 : 0), -0.42 + t * 0.74];
    put(coat, F.many(10, (i) => { const [x, y, z] = at_(i / 9.4); return ball(x, y, z, 0.09, 0.066, 0.062); }), { k: 0.008, shine, paint: stripe && ((x, y, z) => (Math.sin(z * 45) > 0.3 ? stripe : coat)) });
    put(legs, F.many(9, (i) => { const [x, y, z] = at_(i / 9.4); return both((s) => coil([[x + s * 0.07, 0.09, z], [x + s * 0.15, 0.12, z], [x + s * 0.19, 0.025, z + 0.01]], 0.026, 0.022)); }), { k: 0.006, d: 60 });
    put(head, [ball(0.02, 0.28, 0.33, 0.095, 0.08, 0.09)], { shine }); put(feelers, both((s) => coil([[0.02 + s * 0.04, 0.34, 0.37], [0.02 + s * 0.1, 0.46, 0.42], [0.02 + s * 0.17, 0.48, 0.5]], 0.022, 0.018)), { k: 0.004, d: 66 }); for (const s of [-1, 1]) F.eye(0.02 + s * 0.045, 0.315, 0.4, 0.034, { ...eye, out: s * 0.2 });
  } else {
    put(coat, [ball(0, 0.21, 0.02, 0.11 * P, 0.1 * P, 0.12 * P)], { shine, lumps: fuzz ? 2.4 : undefined });
    put(back, [ball(0, 0.23, -0.21, 0.155 * P, 0.15 * P, 0.2 * P)], { shine, lumps: fuzz ? 2.4 : undefined, paint: stripe && ((x, y, z) => (Math.sin(z * 42 + 1) > 0.05 ? stripe : back)) });
    leg(3, 0.33, 0.19, (i) => 0.1 - i * 0.1, 0.026 * Math.max(1, P * 0.85));
    F.part('head', [0, 0.22, 0.12], () => {
    put(head, [ball(0, 0.25, 0.22, 0.135 * P, 0.12 * P, 0.12 * P)], { shine });
    put(feelers, both((s) => coil([[s * 0.05, 0.34 * P, 0.27], [s * 0.09, 0.45 * P, 0.3], [s * 0.15, 0.46 * P, 0.38]], 0.022, 0.019)), { k: 0.004, d: 66 });
    F.eyes(0.066 * P, 0.29 * P, 0.3 * P, 0.052 * P, { out: 0.25, ...eye });
    if (jaws) put(jaws, both((s) => coil([[s * 0.05 * P, 0.18, 0.31 * P], [s * 0.085 * P, 0.165, 0.39 * P], [s * 0.02, 0.16, 0.44 * P]], 0.028, 0.017)), { k: 0.004, shine, d: 62 });
    });
    if (stinger) put(stinger, [rod([0, 0.21, -0.38 * P], [0, 0.17, -0.5 * P], 0.03, 0.006)], { shine });
    if (wing) wings(F, ['bug', wing, 1.05], 0.3, -0.03);
    if (crown) put(0xf2c23c, [ring(0, 0.36 * P, 0.2, 0.07, 0.018), ...F.round(5, (c, s) => cone(c * 0.07, 0.365 * P, 0.2 + s * 0.07, 0.021, 0.004, 0.07, 0.006))], { k: 0.01, shine: 1 });
  }
  if (more) more(F); return F.g;
}
