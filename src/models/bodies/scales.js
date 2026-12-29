// Dragons, snakes and nagas, and worms.
import { bench, paint } from './tools.js';
import { biped, wings, horns } from './biped.js';

// A dragon sitting up like a cat that is very pleased with itself. o.young makes it a hatchling.
export function dragon(K, { coat, belly, wing = coat, crest = belly, eye = {}, young, heads = 1, crown, paint: how, shine }) {
  const F = bench(K), { ball, rod, coil, cone, at, put, both, sheet } = F, b = young ? 1.12 : 1, look = { shine, paint: how };
  const neck = young ? 0.5 : 0.62, hy = neck + 0.1, hz = 0.23, xs = heads === 3 ? [-0.25, 0, 0.25] : [0];
  put(coat, [ball(0, 0.21, -0.05, 0.19 * b, 0.2, 0.21), ball(0, 0.34, 0.03, 0.13 * b, 0.15, 0.13), ...both((s) => [ball(s * 0.17, 0.13, -0.05, 0.09, 0.125, 0.14), ball(s * 0.19, 0.035, 0.08, 0.07, 0.038, 0.1), rod([s * 0.1, 0.3, 0.09], [s * 0.12, 0.05, 0.2], 0.05, 0.042), ball(s * 0.12, 0.032, 0.23, 0.058, 0.034, 0.066)]), coil([[0, 0.13, -0.2], [-0.1, 0.09, -0.33], [-0.28, 0.07, -0.32], [-0.38, 0.06, -0.18], [-0.38, 0.09, -0.04]], 0.1, 0.02)], { k: 0.06, ...look });
  put(belly, [at(ball(0, 0, 0, 0.12 * b, 0.19, 0.06), [0, 0.27, 0.115], { x: -0.12 })]);
  xs.forEach((x, i) => {
    const y = hy - Math.abs(x) * 0.3, z = hz - Math.abs(x) * 0.1, hs = heads === 3 ? 0.82 : young ? 1.2 : 1, c = how ? ({ 0: 0xd1483f, 1: 0x4fa05a, 2: 0x4b83e0 }[i]) : coat;
    F.part(i ? `head-${i}` : 'head', [x * 0.2, 0.38, 0], () => {
    put(c, [coil([[x * 0.2, 0.4, 0], [x * 0.7, (y + 0.4) / 2 + 0.03, -0.045], [x, y - 0.05, 0.1]], 0.095, 0.07), ball(x, y, z - 0.03, 0.105 * hs, 0.1 * hs, 0.115 * hs), rod([x, y - 0.02, z + 0.04], [x, y - 0.04, z + 0.15 * hs], 0.076 * hs, 0.062 * hs), ...both((s) => ball(x + s * 0.034 * hs, y + 0.015, z + 0.19 * hs, 0.03 * hs))], { k: 0.04, shine });
    put(0x3a2430, both((s) => ball(x + s * 0.034 * hs, y + 0.03, z + 0.212 * hs, 0.011)), { k: 0.002, d: 70 });
    const G = F.group(x, 0, z - 0.05); if (!young) horns(F, ['long', crest], y - 0.03, 0.125 * hs, G); else put(crest, both((s) => at(cone(0, 0, 0, 0.03, 0.006, 0.08, 0.01), [x + s * 0.06, y + 0.08, z - 0.06], { x: -0.5 })), { k: 0.004 });
    for (const s of [-1, 1]) F.eye(x + s * 0.066 * hs, y + 0.055 * hs, z + 0.03 * hs, (young ? 0.05 : 0.042) * hs, { out: s * 0.35, white: 0xfff0b0, ...eye });
    if (crown) put(0xf2c23c, [F.ring(x, y + 0.1, z - 0.04, 0.066, 0.018), ...F.round(5, (cc, ss) => cone(x + cc * 0.066, y + 0.105, z - 0.04 + ss * 0.066, 0.02, 0.004, 0.065, 0.006))], { k: 0.01, shine: 0.9 });
    });
  });
  put(crest, F.many(young ? 4 : 7, (i, t) => { const y = 0.13 + t * (neck - 0.08), z = -0.26 + Math.sin(t * 2.6) * 0.06 + t * 0.12; return at(cone(0, 0, 0, 0.036, 0.006, 0.085, 0.01), [0, y + 0.03, z], { x: -0.9 + t * 0.5 }); }), { k: 0.004 });
  wings(F, ['bat', wing, young ? 0.62 : 1.12], 0.38, -0.09);
  return F.g;
}

// Coiled on the floor with the front end up. o.hood spreads a cobra's neck; o.person makes a naga.
export function serpent(K, { coat, belly = coat, thin = 1, high = 0.42, hood, person, head = 1, eye = {}, rattle, paint: how, wings: w, crest, tongue = 0xd1483f, shine = 0.8, more }) {
  const F = bench(K), { ball, rod, coil, cone, at, put, both, sheet } = F, r = 0.072 * thin, pts = [], n = 26;
  for (let i = 0; i <= n; i++) { const t = i / n, a = t * Math.PI * 3.4 + 0.5, R = 0.31 - t * 0.17; pts.push([Math.cos(a) * R, r + 0.02 + t * 0.12, Math.sin(a) * R - 0.03]); }
  const last = pts.at(-1), H = high + 0.12; pts.push([last[0] * 0.5, 0.24, -0.1], [0, high * 0.72, -0.05], [0, high, 0.03]);
  put(coat, [coil(pts.slice(0, 14), r * 0.35, r), coil(pts.slice(13), r * 1.0, r * 0.95)], { k: 0.012, paint: how, shine, d: 42 });
  put(belly, [at(ball(0, 0, 0, r * 0.75, high * 0.32, r * 0.5), [0, high * 0.74, 0.005 + r * 0.45], { x: 0.25 })]);
  if (hood) put(hood, [at(ball(0, 0, 0, 0.155, 0.17, 0.035), [0, high - 0.02, -0.03], { x: 0.15 })]);
  if (rattle) put(rattle, F.many(4, (i) => ball(pts[0][0] + 0.01 * i, r + 0.03 + i * 0.045, pts[0][2], 0.034 - i * 0.004)), { k: 0.004 });
  if (w) wings(F, w, high * 0.72, -0.08);
  if (person) { const { H: ph = high + 0.1 } = {}; put(person.skin, [ball(0, ph, 0.05, 0.135 * head, 0.13 * head, 0.13 * head), ball(0, ph - 0.015, 0.05 + 0.128 * head, 0.026), rod([0, high - 0.05, 0.01], [0, ph - 0.05, 0.03], 0.07)], { k: 0.03 }); if (person.hair) put(person.hair, [F.cut(ball(0, ph + 0.015, 0.03, 0.156 * head, 0.148 * head, 0.148 * head), F.box(0, ph - 0.06, 0.19, 0.105 * head, 0.12 * head, 0.1, 0.05)), rod([0, ph, -0.06], [0, ph - 0.2, -0.09], 0.1, 0.07), crest && ball(0, ph + 0.13 * head, 0.02, 0.04, 0.06, 0.09)], { k: 0.03 });
    F.eyes(0.055 * head, ph + 0.02, 0.05 + 0.115 * head, 0.036 * head, eye); return F.g; }
  F.part('head', [0, high - 0.04, 0.01], () => {
  put(coat, [ball(0, H - 0.05, 0.09, 0.1 * head, 0.078 * head, 0.13 * head), rod([0, high - 0.03, 0.02], [0, H - 0.06, 0.06], r)], { k: 0.04, shine, paint: how });
  F.eyes(0.062 * head, H - 0.005, 0.115, 0.036 * head, { out: 0.4, white: 0xfff0a8, ...eye });
  F.part('tongue', [0, H - 0.075, 0.2], () => put(tongue, [rod([0, H - 0.075, 0.2], [0, H - 0.085, 0.27], 0.011), ...both((s) => rod([0, H - 0.085, 0.27], [s * 0.028, H - 0.075, 0.31], 0.009))], { k: 0.004, d: 70, lumps: 0.2 }));
  });
  if (more) more(F, { H, high });
  return F.g;
}

// Up out of the floor in a hoop, ring by ring.
export function worm(K, { coat, band, mouth = 0xa02a4a, big, eye = {} }) {
  const F = bench(K), { ball, rod, cone, at, put, both, disc, cut } = F, R = big ? 0.15 : 0.1, path = (t) => { const a = -0.35 + t * 2.75; return [0.02 * Math.sin(t * 9), (big ? 0.42 : 0.26) * Math.max(0, Math.sin(a * 0.98 + 0.36)) + 0.02, -0.4 + t * (big ? 0.72 : 0.66)]; };
  const n = big ? 11 : 9; put(coat, F.many(n, (i) => { const [x, y, z] = path(i / n); return ball(x, Math.max(y, 0.06), z, R * (0.72 + 0.34 * (i / n)), R * (0.72 + 0.34 * (i / n)), R * 0.72); }), { k: 0.012, d: 40, shine: 0.8, paint: band && ((x, y, z) => (Math.sin(z * 40) > 0.55 ? band : coat)) });
  const [, y, z] = path(1), hy = Math.max(big ? 0.3 : 0.2, y + 0.06), hz = z - 0.02;
  put(coat, [ball(0, hy, hz, R * 1.22, R * 1.15, R * 1.1)], { shine: 0.8 });
  if (big) { put(mouth, [ball(0, hy - 0.03, hz + R * 0.72, R * 0.78, R * 0.7, R * 0.42)]); put(0xfdf6e8, F.round(9, (c, s) => at(cone(0, 0, 0, 0.02, 0.004, 0.055, 0.006), [c * R * 0.76, hy - 0.03 + s * R * 0.68, hz + R * 0.95], { x: Math.PI / 2 })), { k: 0.002, d: 56 }); }
  F.eyes(R * 0.62, hy + R * (big ? 0.92 : 0.5), hz + R * (big ? 0.45 : 0.85), R * 0.4, { up: big ? 0 : 0.1, ...eye });
  return F.g;
}
export { biped, paint };
