// What flies about when something breaks. They are sculpted once, in plain clay, and take the colour of whatever it was (view/missiles.js).
import { bench } from '../bodies/tools.js';
const one = (name, make) => ({ name, make(K) { const F = bench(K); make(F); return F.g; } }), PLAIN = 0xa8a29a;
// A bit of the side of a bottle: a hollow ball with all but one corner cut away, its thick broken edges showing. `pts` is the shape of it, seen from outside.
const shard = (F, R, thick, pts) => { const wall = F.cut(F.ball(0, 0, 0, R), F.ball(0, 0, 0, R - thick), 0.004), corner = F.at(F.sheet(pts, R * 0.5, 0.004), [0, 0, R]); return F.at(F.keep(wall, corner), [0, 0, -R + thick / 2], {}); };
const SHAPES = [[[-0.07, -0.05], [0.075, -0.03], [0.01, 0.085]], [[-0.05, -0.065], [0.045, -0.055], [0.07, 0.03], [-0.03, 0.07]], [[-0.028, -0.085], [0.035, -0.06], [0.012, 0.09]], [[-0.055, -0.035], [0.05, -0.04], [0.03, 0.045]]];

export default [
  // The bits hang from joints with names, for each to go its own way. They lie in the xy plane, curved about z.
  one('shards', (F) => {
    SHAPES.forEach((pts, i) => F.part(`shard${i}`, [0, 0, 0], () => F.put(PLAIN, [shard(F, 0.165, 0.034, pts)], { shine: 1, lumps: 0.3, d: 80, seed: i + 1 })));
    F.part('neck', [0, 0, 0], () => F.put(PLAIN, [F.ring(0, 0, 0, 0.058, 0.026), F.rod([0.05, 0.01, 0], [0.06, 0.06, 0.01], 0.02, 0.01), F.rod([-0.03, 0.01, 0.045], [-0.035, 0.045, 0.05], 0.02, 0.01)], { k: 0.012, shine: 1, lumps: 0.3 }));
    F.part('cork', [0, 0, 0], () => F.put(0xb98a5a, [F.cone(0, -0.05, 0, 0.042, 0.052, 0.1, 0.015)], { lumps: 1 }));
    F.part('drop', [0, 0, 0], () => F.put(PLAIN, [F.ball(0, 0, 0, 0.042), F.rod([0, 0, 0], [0, 0.07, 0], 0.03, 0.01)], { k: 0.03, shine: 1 }));
    F.part('crumb', [0, 0, 0], () => F.put(PLAIN, [F.ball(0, 0, 0, 0.036, 0.028, 0.03), F.ball(0.022, 0.012, 0.01, 0.02)], { k: 0.012, lumps: 2 }));
  }),
  // What was in it as it hits the clay: a low pool with a ragged rim of tongues, leaning out, each with a drop on its end.
  one('splat', (F) => F.put(PLAIN, [F.ball(0, 0.02, 0, 0.2, 0.045, 0.2), ...F.round(9, (c, s, i) => { const r = 0.16 + 0.03 * (i % 3), h = 0.1 + 0.05 * ((i * 5) % 3); return [F.rod([c * r, 0.02, s * r], [c * (r + 0.08), h, s * (r + 0.08)], 0.042, 0.02), F.ball(c * (r + 0.09), h + 0.012, s * (r + 0.09), 0.03)]; })], { k: 0.04, shine: 1 })),
];
