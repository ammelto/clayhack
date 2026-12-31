// What flies about when something breaks. They are sculpted once, in plain clay, and take the colour of whatever it was (view/missiles.js).
//
// It was a pot that somebody made, so the bits of it are bits of a pot: curved, as thick as its wall, with the lines on them that the fingers left as it turned, and torn at the edges.
import { sized } from '../form/prop.js';

const { cos, sin } = Math, one = sized(1), PLAIN = 0xa8a29a;
// A bit of the side of it, standing in the xy plane and curved about z: a ball that is hollow, with all but one corner cut away. `pts` is its outline as it is seen from outside.
const R = 0.165, THICK = 0.034, shard = (F, pts, turn) => { const wall = F.scored(F.cut(F.ball(0, 0, 0, R), F.ball(0, 0, 0, R - THICK), 0.004), (x, y) => x * sin(turn) + y * cos(turn), 0.034, 0.006, 0.3); return F.at(F.keep(wall, F.sheet(pts, { z: R, t: R * 0.6, bevel: 0.006, soft: 0.006 }), 0.008), [0, 0, -R + THICK / 2]); };
const SHAPES = [[[-0.07, -0.05], [0.0, -0.034], [0.075, -0.03], [0.036, 0.024], [0.01, 0.085], [-0.022, 0.018]], [[-0.05, -0.065], [0.045, -0.055], [0.042, -0.012], [0.07, 0.03], [0.01, 0.042], [-0.03, 0.07]], [[-0.028, -0.085], [0.035, -0.06], [0.022, 0.01], [0.012, 0.09], [-0.012, 0.02]], [[-0.055, -0.035], [0.0, -0.028], [0.05, -0.04], [0.03, 0.045], [-0.008, 0.026]]];

export default [
  // The bits hang from joints with names, for each to go its own way.
  one('shards', (F) => {
    SHAPES.forEach((pts, i) => F.part(`shard${i}`, [0, 0, 0], () => F.put(PLAIN, [shard(F, pts, i * 0.5)], { d: 110, k: 0.004, shine: 0.7 })));
    F.part('neck', [0, 0, 0], () => F.put(PLAIN, [F.ring(0, 0, 0, 0.058, 0.026), F.point([0.05, 0.01, 0], [0.062, 0.062, 0.01], 0.022), F.point([-0.03, 0.01, 0.045], [-0.036, 0.047, 0.05], 0.022)], { k: 0.014, d: 90, shine: 0.7 }));
    F.part('cork', [0, 0, 0], () => F.put(0xb98a5a, [F.thumbs(F.cone(0, -0.05, 0, 0.042, 0.054, 0.1, 0.014), [[0, 0.055, 0, 0.034, 0.009]])], { d: 90 }));
    F.part('drop', [0, 0, 0], () => F.put(PLAIN, [F.string([[0, -0.008, 0, 0.042], [0, 0.034, 0, 0.026], [0.006, 0.074, 0, 0.008]], 10)], { d: 90, shine: 0.9 }));
    F.part('crumb', [0, 0, 0], () => F.put(PLAIN, [F.ball(0, 0, 0, 0.036, 0.028, 0.03), F.ball(0.022, 0.012, 0.01, 0.02)], { k: 0.01, d: 80 }));
  }, { hung: true }),
  // What was in it as it hits the clay: a low pool with a ragged rim of tongues, leaning out, each with a drop on its end.
  one('splat', (F) => F.put(PLAIN, [F.ball(0, 0.02, 0, 0.21, 0.045, 0.21), ...F.many(9, (i) => { const a = i * 0.698 + 0.12 * (i % 2), r = 0.16 + 0.03 * (i % 3), h = 0.1 + 0.05 * ((i * 5) % 3), p = (d, y, w) => [cos(a) * d, y, sin(a) * d, w]; return [F.string([p(r - 0.03, 0.02, 0.044), p(r + 0.04, h * 0.5, 0.03), p(r + 0.075, h * 0.92, 0.017)], 12), F.ball(cos(a) * (r + 0.09), h + 0.012, sin(a) * (r + 0.09), 0.03)]; })], { k: 0.03, d: 60, shine: 0.9 }), { hung: true }),
];
