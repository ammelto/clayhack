// Four legs and a head at the front. Horses, cattle, big cats, crocodiles, and whatever a leocrotta is.
//
//   coat, belly, hoof (or paw), mane, paint
//   leg: 0.2 length, thick: 1, plump: 1, long: 1       proportions
//   neck: 0.2 how high the head is carried, reach: 0.12 how far forward
//   head: 1 size, muzzle: 0.1 length, snout: 0.06 width, ears, horns, eye
//   tail: 'hair' | 'tuft' | 'stub' | 'thin' | 'thick', hump, spikes, wings, trunk, tusks, low (legs out to the sides)
import { bench } from './tools.js';
import { horns, wings } from './biped.js';

export function beast(K, o) {
  const F = bench(K), { ball, rod, coil, cone, at, put, both, sheet } = F;
  const { coat, belly = coat, leg = 0.2, thick = 1, plump: P = 1, long: L = 1, neck = 0.2, reach = 0.12, head: hs = 1, muzzle = 0.1, snout = 0.06, low, paint, shine } = o;
  const by = leg + 0.13 * P, zf = 0.15 * L, zb = -0.17 * L, hy = by + neck, hz = zf + 0.1 + reach, look = { paint, shine };
  const legs = [[-1, zf], [1, zf], [-1, zb], [1, zb]].flatMap(([s, z]) => (low ? [rod([s * 0.1 * P, by - 0.03, z], [s * 0.25 * P, 0.05, z + 0.05], 0.055 * thick, 0.042 * thick), ball(s * 0.26 * P, 0.03, z + 0.09, 0.06 * thick, 0.032, 0.07 * thick)] : [rod([s * 0.085 * P, by - 0.03, z], [s * 0.095 * P, 0.05, z + 0.01], 0.066 * thick, 0.05 * thick)]));
  put(coat, [ball(0, by + 0.01, zf - 0.02, 0.15 * P, 0.16 * P, 0.19 * L), ball(0, by, zb + 0.02, 0.15 * P, 0.155 * P, 0.19 * L), o.hump && ball(0, by + 0.13 * P, zf - 0.06, 0.11 * P, 0.12 * P, 0.14), ...legs, rod([0, by + 0.04, zf + 0.08], [0, hy - 0.02, hz - 0.05], 0.098 * Math.min(P, 1.2), 0.078 * hs),
    o.tail === 'thin' && coil([[0, by + 0.05, zb - 0.13 * L], [0.02, by + 0.09, zb - 0.27], [0.06, by + 0.22, zb - 0.3]], 0.04, 0.022), o.tail === 'stub' && ball(0, by + 0.07, zb - 0.17 * L, 0.05), o.tail === 'thick' && coil([[0, by, zb - 0.1], [0.05, by - 0.06, zb - 0.27], [0.17, 0.06, zb - 0.35], [0.28, 0.05, zb - 0.3]], 0.09, 0.018)], { k: 0.07, ...look, ...(!paint && belly !== coat && { paint: (x, y, z) => (y < by - 0.05 && Math.abs(x) < 0.1 && y > leg * 0.6 ? belly : coat) }) });
  if (o.hoof) put(o.hoof, [[-1, zf], [1, zf], [-1, zb], [1, zb]].map(([s, z]) => cone(s * 0.095 * P, 0, z + 0.012, 0.068 * thick, 0.054 * thick, 0.075, 0.016)), { k: 0.004 });
  else if (!low) put(o.paw ?? coat, [[-1, zf], [1, zf], [-1, zb], [1, zb]].map(([s, z]) => ball(s * 0.095 * P, 0.035, z + 0.035, 0.066 * thick, 0.038, 0.085 * thick)), { k: 0.004 });
  if (o.toes) put(o.toes, [[-1, zf], [1, zf], [-1, zb], [1, zb]].flatMap(([s, z]) => [-1, 0, 1].map((i) => ball((low ? s * 0.26 : s * 0.095) * P + i * 0.032 * thick, 0.022, z + (low ? 0.155 : 0.085) * thick, 0.017))), { k: 0.002 });

  // Head.
  const mz = hz + 0.05 * hs, headColor = o.face ?? coat, mu = muzzle * hs;
  const E = { fox: (s) => at(cone(0, 0, 0, 0.05 * hs, 0.01, 0.13 * hs, 0.014), [s * 0.075 * hs, hy + 0.07 * hs, hz - 0.03], { z: -s * 0.25 }), round: (s) => ball(s * 0.1 * hs, hy + 0.09 * hs, hz - 0.03, 0.042 * hs, 0.045 * hs, 0.022), side: (s) => rod([s * 0.09 * hs, hy + 0.05, hz - 0.04], [s * 0.2 * hs, hy + 0.06, hz - 0.06], 0.04 * hs, 0.016), big: (s) => at(ball(0, 0, 0, 0.13 * hs, 0.15 * hs, 0.028), [s * 0.2 * hs, hy, hz - 0.06], { y: s * 0.5 }), floppy: (s) => ball(s * 0.12 * hs, hy - 0.02, hz - 0.03, 0.028 * hs, 0.08 * hs, 0.045 * hs), none: () => [] }[o.ears ?? 'fox'];
  F.part('head', [0, by + 0.05, zf + 0.06], () => {
  put(headColor, [ball(0, hy, hz, 0.115 * hs, 0.108 * hs, 0.115 * hs), mu > 0 && rod([0, hy - 0.025 * hs, mz], [0, hy - 0.05 * hs, mz + mu], (snout + 0.02) * hs, snout * hs), E(-1)], { k: 0.035, paint: o.facePaint ?? paint, shine });
  if ([].concat(E(1)).length) F.part('ear', [0.08 * hs, hy + 0.06 * hs, hz - 0.03], () => put(headColor, [E(1)], { k: 0.035, paint: o.facePaint ?? paint, shine }));      // this one can twitch
  if (o.nose !== null && mu > 0) put(o.nose ?? 0x2a1d1a, o.nostrils ? both((s) => ball(s * snout * 0.45 * hs, hy - 0.035 * hs, mz + mu + snout * 0.85 * hs, 0.014 * hs)) : [ball(0, hy - 0.035 * hs, mz + mu + snout * 0.8 * hs, 0.026 * hs, 0.02 * hs, 0.02)], { k: 0.002, d: 60 });
  const e = o.eye || {}, er = (e.r ?? 0.042) * hs; if (e.n === 1) F.eye(0, hy + 0.05 * hs, hz + 0.08 * hs, er * 1.4, e); else F.eyes((e.x ?? 0.068) * hs, hy + 0.045 * hs, hz + (e.z ?? 0.075) * hs, er, { out: 0.35, up: 0.15, ...e });
  if (e.brow) put(e.brow, both((s) => rod([s * 0.02 * hs, hy + 0.085 * hs, hz + 0.115 * hs], [s * 0.115 * hs, hy + 0.115 * hs, hz + 0.075 * hs], 0.016 * hs, 0.011)), { k: 0.004, d: 60 });
  if (o.horns) { const [kind, c = 0xf6ecd6] = o.horns; if (kind === 'uni') put(c, [at(cone(0, 0, 0, 0.034, 0.004, 0.27, 0.01), [0, hy + 0.08 * hs, hz + 0.05], { x: 0.5 })], { shine: 1 }); else if (kind === 'nose') put(c, [at(cone(0, 0, 0, 0.045, 0.008, 0.15, 0.012), [0, hy + 0.0 * hs, mz + mu * 0.9], { x: 0.25 }), o.horns[2] && at(cone(0, 0, 0, 0.035, 0.008, 0.09, 0.012), [0, hy + 0.06, mz + mu * 0.35], { x: 0.15 })]); else if (kind === 'y') put(c, both((s) => rod([s * 0.03, hy - 0.01, mz + mu], [s * 0.09, hy + 0.14, mz + mu + 0.05], 0.036, 0.026)), { k: 0.02 }); else { const G = F.group(0, 0, hz - 0.02); horns(F, [kind, c], hy - 0.02, 0.12 * hs, G); } }
  if (o.ruff) put(o.ruff, F.round(10, (c, s) => ball(c * 0.13 * hs, hy + s * 0.13 * hs, hz - 0.05, 0.055 * hs)), { k: 0.03 });
  if (o.trunk) put(coat, [coil([[0, hy - 0.02, mz + 0.02], [0, hy - 0.13, mz + 0.12], [0, hy - 0.27, mz + 0.12], [0.03, hy - 0.33, mz + 0.19]], 0.055 * hs, 0.026)], look);
  if (o.tusks) put(o.tusks === true ? 0xfdf6e8 : o.tusks, both((s) => coil([[s * 0.06 * hs, hy - 0.07 * hs, mz], [s * 0.1 * hs, hy - 0.14 * hs, mz + 0.1], [s * 0.09 * hs, hy - 0.08 * hs, mz + 0.2]], 0.026 * hs, 0.008)), { k: 0.004 });
  if (o.teeth) put(0xfdf6e8, both((s) => F.many(4, (i) => at(cone(0, 0, 0, 0.013, 0.003, 0.035, 0.004), [s * snout * 0.85 * hs, hy - 0.065 * hs, mz + mu * (0.1 + i * 0.3)], { x: Math.PI }))), { k: 0.002, d: 66, lumps: 0.3 });
  if (o.fangs) put(0xfdf6e8, both((s) => at(cone(0, 0, 0, 0.016, 0.003, o.fangs, 0.005), [s * snout * 0.5 * hs, hy - 0.075 * hs, mz + mu + 0.02], { x: Math.PI })), { k: 0.002, d: 66, lumps: 0.3 });
  });
  if (o.mane) put(o.mane, [...F.many(6, (i, t) => ball(0, by + 0.12 + (hy - by) * t * 1.02, zf + 0.02 + (hz - zf - 0.1) * t, 0.035, 0.065, 0.06)), ball(0, hy + 0.105 * hs, hz + 0.02, 0.035, 0.035, 0.055)], { k: 0.03 });
  if (o.tail === 'hair') put(o.mane ?? 0x3a2a26, [coil([[0, by + 0.07, zb - 0.14 * L], [0, by + 0.05, zb - 0.24], [0.03, by - 0.12, zb - 0.27]], 0.045, 0.026)]);
  if (o.tail === 'tuft') put(o.tuft ?? coat, [coil([[0, by + 0.05, zb - 0.13 * L], [0.03, by + 0.03, zb - 0.25], [0.07, by - 0.08, zb - 0.26]], 0.018), ball(0.075, by - 0.12, zb - 0.26, 0.036, 0.05, 0.036)], { k: 0.02 });
  if (o.tail === 'brush') put(o.brush ?? coat, [coil([[0, by + 0.03, zb - 0.13 * L], [0.02, by + 0.03, zb - 0.25], [0.05, by + 0.08, zb - 0.36], [0.06, by + 0.15, zb - 0.41]], 0.055, 0.03), ball(0.03, by + 0.05, zb - 0.29, 0.065, 0.06, 0.09)], { k: 0.04 });
  if (o.spikes) put(o.spikes, F.many(6, (i, t) => at(cone(0, 0, 0, 0.034, 0.006, 0.08, 0.01), [0, by + 0.135 * P, zf + 0.05 - t * 0.42 * L], { x: -0.3 })), { k: 0.004 });
  if (o.wings) wings(F, o.wings, by + 0.08, zf - 0.04);
  if (o.saddle) put(o.saddle, [ball(0, by + 0.13 * P, 0, 0.13 * P, 0.06, 0.12)]);
  if (o.more) o.more(F, { by, hy, hz, mz: mz + mu, zf, zb, hs });
  return F.g;
}
