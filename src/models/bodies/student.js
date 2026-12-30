// Somebody who takes the clay class: they sit at a table and lean over what they are making. Sizes are those of the workshop (props/shop.js). They sit on a
// stool whose seat is SEAT high, with the floor at y = 0 and their own middle at x = 0, z = 0, and look at +z, where the edge of the table is EDGE away.
// What they work on stands on the table at z = WORK, and their hands are on either side of it.
//
//   skin, hair: [style, colour, second colour], top: [pattern, colour, second colour], legs    what they look like
//   apron, specs, beard: colours, sleeves: 'long' | 'short', tool: what is in their right hand
//
// Joints for the view to move (view/classroom.js): 'head', and 'hand-left' and 'hand-right', which turn about the elbow.
export const SEAT = 2.86, EDGE = 1.7, WORK = 4.2;
const H = 7.35, Z = 1.25, R = 0.95;      // the middle of the head, and its size

const PATTERNS = {
  plain: (a) => () => a,
  pinstripe: (a, b) => (x, _, z) => (Math.abs((((Math.atan2(x, z - 0.4) * 1.05) % 0.24) + 0.24) % 0.24 - 0.12) < 0.036 ? b : a),
  bands: (a, b) => (_, y) => ((((y % 0.62) + 0.62) % 0.62) < 0.27 ? b : a),
  check: (a, b) => (x, y, z) => (((((y % 0.5) + 0.5) % 0.5) < 0.13) !== ((((Math.atan2(x, z - 0.4) % 0.42) + 0.42) % 0.42) < 0.12) ? b : a),
  dots: (a, b) => (x, y, z) => { const v = y / 0.44, n = Math.floor(v), u = Math.atan2(x, z - 0.4) / 0.4 + (n % 2) / 2; return Math.hypot(u - Math.floor(u) - 0.5, v - n - 0.5) < 0.24 ? b : a; },
};

function hairdo(F, [style, color, second]) {
  const { ball, box, rod, coil, cut, both, many, round, put } = F, streak = second === undefined ? null : (x, y, z) => (x > 0.06 && x < 0.62 && z > Z - 0.35 ? second : color);
  const shell = (low = 0) => cut(ball(0, H + 0.1, Z - 0.13, R * 1.12, R * 1.08, R * 1.07), box(0, H - 0.4 - low, Z + 0.95, 0.76, 0.86, 0.74, 0.34), 0.14), o = { k: 0.13, d: 13, lumps: 1.6, paint: streak };
  const curl = (n, r, big) => round(n, (c, s, i) => (s > 0.62 ? null : ball(c * r, H - 0.1 + 0.34 * Math.sin(i * 2.4), Z - 0.12 + s * r, big, big * 1.1, big)));
  const parts = {
    curls: () => [shell(), ...curl(13, 0.98, 0.3), ...round(7, (c, s, i) => ball(c * 0.55, H + 0.92 + 0.08 * (i % 2), Z - 0.1 + s * 0.5, 0.31)), ...round(9, (c, s, i) => (s > 0.35 ? null : ball(c * 0.95, H - 0.55 - 0.12 * (i % 2), Z - 0.15 + s * 0.9, 0.3)))],
    crop: () => [shell(-0.12), ...round(11, (c, s, i) => ball(c * 0.74, H + 0.72 + 0.1 * (i % 2), Z - 0.16 + s * 0.68, 0.33)), ball(0, H + 1.05, Z - 0.15, 0.5, 0.32, 0.5)],
    waves: () => [shell(), ...both((s) => [coil([[s * 0.82, H + 0.45, Z + 0.1], [s * 1.08, H - 0.4, Z + 0.02], [s * 0.94, H - 1.1, Z - 0.02], [s * 1.12, H - 1.75, Z - 0.05]], 0.3, 0.19), coil([[s * 0.55, H + 0.2, Z - 0.75], [s * 0.72, H - 0.8, Z - 0.92], [s * 0.6, H - 1.8, Z - 1.1]], 0.42, 0.26)]), rod([0, H, Z - 0.8], [0, H - 1.75, Z - 1.18], 0.48, 0.3)],
    bun: () => [shell(), ball(0, H + 1.18, Z - 0.42, 0.42, 0.38, 0.42), rod([0, H + 0.8, Z - 0.35], [0, H + 1.05, Z - 0.4], 0.28)],
    pony: () => [shell(), coil([[0, H + 0.45, Z - 0.95], [0, H + 0.4, Z - 1.5], [0.05, H - 0.4, Z - 1.72], [0.12, H - 1.15, Z - 1.6]], 0.3, 0.12)],
    bob: () => [shell(), ...both((s) => rod([s * 0.86, H + 0.2, Z - 0.05], [s * 0.93, H - 0.62, Z + 0.02], 0.27, 0.24)), rod([-0.5, H - 0.3, Z - 0.78], [0.5, H - 0.3, Z - 0.78], 0.42), rod([-0.5, H + 0.66, Z + 0.66], [0.5, H + 0.66, Z + 0.66], 0.2)],
    short: () => [shell(-0.05), coil([[-0.55, H + 0.75, Z + 0.52], [0.05, H + 0.95, Z + 0.62], [0.6, H + 0.72, Z + 0.5]], 0.24, 0.17)],
    spikes: () => [shell(-0.1), ...round(9, (c, s, i) => F.cone(c * 0.5, H + 0.72, Z - 0.1 + s * 0.5, 0.27, 0.04, 0.62 + 0.1 * (i % 3), 0.04)), F.cone(0, H + 0.85, Z - 0.1, 0.3, 0.05, 0.75, 0.04)],
    fringe: () => [cut(ball(0, H - 0.05, Z - 0.16, R * 1.08, R * 0.7, R * 1.03), box(0, H, Z + 0.75, 1.3, 1.2, 0.72, 0.2), 0.1)],
    braids: () => [shell(), ...both((s) => many(5, (i) => ball(s * (0.98 + 0.03 * i), H - 0.35 - i * 0.36, Z + 0.12 + 0.05 * i, 0.24 - i * 0.012, 0.23, 0.22)))],
  };
  if (parts[style]) put(color, parts[style](), o);
  if (style === 'braids') put(second ?? 0xd8604c, both((s) => ball(s * 1.12, H - 2.12, Z + 0.35, 0.16)), { d: 20 });
  if (style === 'scarf') {      // a scarf round the head and the neck
    put(color, [cut(ball(0, H + 0.06, Z - 0.1, R * 1.17, R * 1.17, R * 1.12), ball(0, H - 0.08, Z + 0.95, R * 0.82, R * 0.88, R * 0.82), 0.1), coil([[-0.7, H - 0.85, Z + 0.35], [0, H - 1.12, Z + 0.6], [0.7, H - 0.85, Z + 0.35]], 0.32), ball(0, H - 1.2, Z - 0.3, 1.0, 0.45, 0.8)], { k: 0.2, d: 13, lumps: 1.8, paint: second === undefined ? null : (x, y, z) => (Math.sin(x * 7 + 1) * Math.sin(y * 7) * Math.sin(z * 7 + 2) > 0.42 ? second : color) });
  }
  if (style === 'cap') {      // a woollen one, with hair coming out from under it
    put(second ?? 0x5a3a2a, [cut(ball(0, H - 0.02, Z - 0.14, R * 1.07, R * 0.86, R * 1.03), box(0, H - 0.4, Z + 0.95, 0.76, 1.1, 0.8, 0.3), 0.1)], { d: 13 });
    put(color, [F.keep(ball(0, H + 0.2, Z - 0.08, R * 1.16, R * 1.16, R * 1.12), box(0, H + 1.3, Z, 2, 0.94, 2, 0.05)), F.ring(0, H + 0.4, Z - 0.08, R * 1.1, 0.17), ball(0, H + 1.4, Z - 0.1, 0.24)], { k: 0.08, d: 13, lumps: 1.4, paint: (x, y, z) => (y < H + 0.6 && Math.sin(Math.atan2(x, z - Z) * 26) > 0.55 ? 0xf2e6cf : color) });
  }
}

// There are a lot of them, and nobody comes very close: THIN takes some of the detail away from everything.
const THIN = 0.76;
export function student(bench, { skin, hair, top: [pattern, color, second], legs = 0x5f7fa8, apron, specs, beard, sleeves = 'short', tool }) {
  const F = { ...bench, put: (c, parts, o = {}) => bench.put(c, parts, { ...o, d: (o.d ?? 14) * THIN }) }, { ball, box, rod, coil, ring, at, both, many, put, part } = F, cloth = PATTERNS[pattern](color, second), blush = 0xe58a78;
  put(legs, both((s) => coil([[s * 0.5, 3.2, 0.1], [s * 0.6, 3.3, 1.9], [s * 0.62, 2.7, 2.35], [s * 0.62, 0.55, 2.2]], 0.5, 0.33)), { k: 0.12, d: 8 }); put(0x4a3a40, both((s) => ball(s * 0.64, 0.27, 2.5, 0.36, 0.27, 0.62)), { d: 10 });
  put(color, [ball(0, 3.55, 0.05, 1.08, 0.78, 0.92), ball(0, 4.9, 0.36, 1.1, 1.25, 0.86), rod([-0.86, 5.72, 0.62], [0.86, 5.72, 0.62], 0.46), ...both((s) => rod([s * 1.05, 5.7, 0.66], [s * (sleeves === 'long' ? 1.62 : 1.45), sleeves === 'long' ? 5.0 : 5.28, sleeves === 'long' ? 1.86 : 1.4], 0.44, 0.38))], { k: 0.32, d: 10, lumps: 1.8, paint: (x, y, z) => (apron !== undefined && Math.abs(x) < 0.74 && z > 0.5 && y < 5.55 ? apron : cloth(x, y, z)) });
  if (apron !== undefined) put(apron, both((s) => coil([[s * 0.62, 5.5, 1.12], [s * 0.56, 6.05, 0.92], [s * 0.4, 6.26, 0.45]], 0.09)), { d: 18 });
  if (sleeves !== 'long') put(skin, both((s) => rod([s * 1.4, 5.32, 1.32], [s * 1.62, 5.0, 1.86], 0.31, 0.3)), { d: 14 });
  put(skin, [rod([0, 5.9, 0.7], [0, 6.75, 1.05], 0.38, 0.36)], { d: 14 });
  // From the elbow on.
  for (const s of [-1, 1]) part(s < 0 ? 'hand-left' : 'hand-right', [s * 1.62, 5.0, 1.86], () => {
    if (sleeves === 'long') { put(color, [rod([s * 1.62, 5.0, 1.86], [s * 1.3, 5.02, 2.72], 0.37, 0.31)], { d: 13, paint: cloth }); put(skin, [rod([s * 1.34, 5.02, 2.6], [s * 1.12, 5.04, 3.12], 0.24, 0.21)], { d: 16 }); } else put(skin, [rod([s * 1.62, 5.0, 1.86], [s * 1.12, 5.04, 3.12], 0.3, 0.21)], { d: 14 });
    put(skin, [ball(s * 1.02, 5.06, 3.36, 0.27, 0.27, 0.33), ...many(3, (i) => coil([[s * 0.99, 5.24 - i * 0.17, 3.5], [s * 0.9, 5.25 - i * 0.18, 3.84], [s * 0.7, 5.22 - i * 0.18, 4.0 - i * 0.04]], 0.125, 0.105)), coil([[s * 0.92, 5.26, 3.26], [s * 0.74, 5.34, 3.46], [s * 0.6, 5.28, 3.62]], 0.13, 0.11)], { k: 0.06, d: 18 });
    if (tool !== undefined && s > 0) put(tool, [rod([0.62, 5.12, 3.92], [1.3, 6.1, 3.5], 0.055, 0.075)], { d: 26 });
  });
  part('head', [0, 6.6, 1.0], () => {
    put(skin, [ball(0, H, Z, R, R * 0.98, R * 0.94), ball(0, H - 0.42, Z + 0.22, R * 0.74, R * 0.6, R * 0.68), ball(0, H - 0.16, Z + 0.98, 0.19, 0.17, 0.19), ...(/scarf/.test(hair[0]) ? [] : both((s) => ball(s * 0.95, H - 0.08, Z - 0.05, 0.17, 0.25, 0.15)))], { k: 0.09, d: 14, lumps: 0.8, paint: (x, y, z) => (z > Z + 0.4 && Math.hypot(Math.abs(x) - 0.55, y - H + 0.32) < 0.19 ? mix(skin, blush, 0.45) : skin) });
    F.eyes(0.36, H + 0.13, Z + 0.78, 0.2, { up: -0.5, size: 0.6, out: 0.1 });
    put(mix(skin, 0x7a2e2a, 0.6), [coil([[-0.2, H - 0.5, Z + 0.86], [0, H - 0.56, Z + 0.89], [0.2, H - 0.5, Z + 0.86]], 0.04)], { d: 24 });
    if (!/scarf|cap|bald/.test(hair[0])) put(hair[1], both((s) => coil([[s * 0.2, H + 0.42, Z + 0.86], [s * 0.38, H + 0.48, Z + 0.82], [s * 0.54, H + 0.41, Z + 0.72]], 0.055)), { d: 24 });
    if (beard !== undefined) put(beard, [F.cut(ball(0, H - 0.5, Z + 0.2, R * 0.86, R * 0.68, R * 0.86), box(0, H + 0.12, Z + 0.75, 0.9, 0.38, 0.6, 0.1), 0.08), coil([[-0.3, H - 0.36, Z + 0.86], [0, H - 0.32, Z + 0.98], [0.3, H - 0.36, Z + 0.86]], 0.1)], { k: 0.05, d: 14, lumps: 2.2 });
    if (specs !== undefined) put(specs, [...both((s) => [at(ring(0, 0, 0, 0.3, 0.05), [s * 0.37, H + 0.12, Z + 0.98], { x: Math.PI / 2 }), rod([s * 0.66, H + 0.16, Z + 0.92], [s * 0.96, H + 0.1, Z + 0.05], 0.045)]), rod([-0.09, H + 0.14, Z + 1.02], [0.09, H + 0.14, Z + 1.02], 0.045)], { k: 0.02, d: 20, shine: 0.9 });
    hairdo(F, hair);
  }).parent.rotation.x = 0.2;
}
const mix = (a, b, t) => [16, 8, 0].reduce((c, k) => c | (Math.round(((a >> k) & 255) * (1 - t) + ((b >> k) & 255) * t) << k), 0);
