// Makes src/data/shadow-motion.json: how real people walk and drink coffee, for the shadows on the title (src/view/arrivals.js), and how they sit and think, for those over the map (src/view/students.js). It was recorded at Carnegie Mellon: see public/licenses/cmu-mocap.txt.
//   node scripts/shadow-motion.mjs <folder with 07_04.bvh, 08_04.bvh, 79_41.bvh, 13_05.bvh, 13_06.bvh and 74_12.bvh>
// The recordings are not kept here. They are in https://github.com/una-dinosauria/cmu-mocap, under data/. Only what can be seen from the side is taken from them, in heights of a body, as in arrivals.js.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const LEG = 0.49, ANKLE = 0.04, FPS = 24, ROWS = 32, { hypot, atan2, min, max, floor, PI } = Math;      // LEG, ANKLE: as in arrivals.js. ROWS: how many poses there are in two steps

// Where every joint is, in each frame: [{ name: [x, y, z] }]. The first frame is no part of the motion, but somebody with their arms held out.
function read(file) {
  const lines = readFileSync(file, 'utf8').split(/\r?\n/), joints = [], open = []; let i = 0, n = 0;
  for (; !lines[i].startsWith('MOTION'); i++) {
    const [word, ...rest] = lines[i].trim().split(/\s+/);
    if (word === 'ROOT' || word === 'JOINT' || word === 'End') { joints.push({ name: word === 'End' ? `${open.at(-1).name}End` : rest[0], up: open.at(-1), channels: [] }); open.push(joints.at(-1)); }
    else if (word === 'OFFSET') open.at(-1).offset = rest.map(Number); else if (word === 'CHANNELS') { Object.assign(open.at(-1), { channels: rest.slice(1), from: n }); n += rest.length - 1; } else if (word === '}') open.pop();
  }
  const count = +lines[i + 1].split(':')[1], dt = +lines[i + 2].split(':')[1], turn = (m, axis, a) => { const c = Math.cos(a), s = Math.sin(a), [p, q] = { X: [1, 2], Y: [2, 0], Z: [0, 1] }[axis]; return m.map((r) => { const o = [...r]; o[p] = r[p] * c + r[q] * s; o[q] = r[q] * c - r[p] * s; return o; }); };
  const frames = lines.slice(i + 4, i + 3 + count).map((line) => {
    const v = line.trim().split(/\s+/).map(Number), at = {}, way = new Map();
    for (const j of joints) {
      const m = j.up ? way.get(j.up) : [[1, 0, 0], [0, 1, 0], [0, 0, 1]], p = j.up ? at[j.up.name] : [0, 0, 0], o = [...j.offset]; let own = m;
      j.channels.forEach((c, k) => { const x = v[j.from + k]; if (c.endsWith('position')) o['XYZ'.indexOf(c[0])] += x; else own = turn(own, c[0], (x * PI) / 180); }); at[j.name] = p.map((x, a) => x + m[a][0] * o[0] + m[a][1] * o[1] + m[a][2] * o[2]); way.set(j, own);
    } return at;
  }); return { frames, dt };
}
const apart = (a, b) => hypot(...a.map((x, i) => x - b[i])), round = (x) => +x.toFixed(4) || 0, mean = (l) => l.reduce((a, b) => a + b, 0) / l.length;
// The body from the side: every joint as [x, y], where x is how far along `way` it is, in heights of a body.
const flat = (f, way, k) => Object.fromEntries(Object.entries(f).map(([n, [x, y, z]]) => [n, [(x * way[0] + z * way[1]) * k, y * k]])), sizeOf = (f) => LEG / (apart(f.LeftUpLeg, f.LeftLeg) + apart(f.LeftLeg, f.LeftFoot));
const fall = (a, b) => atan2(b[0] - a[0], b[1] - a[1]), hang = (a, b) => atan2(b[0] - a[0], a[1] - b[1]), between = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];      // fall: how far something that stands has gone forwards. hang: the same for something that hangs
// How the back is held: how much it leans at the hip, and how much more at the neck than there.
function back(f) { const hip = between(f.LeftUpLeg, f.RightUpLeg), low = fall(hip, f.Spine1), all = fall(hip, f.Neck1), part = hypot(f.Spine1[0] - hip[0], f.Spine1[1] - hip[1]) / hypot(f.Neck1[0] - hip[0], f.Neck1[1] - hip[1]), bend = (2 * (all - low)) / (1 - part); return { lean: all - bend / 2, bend, nod: fall(f.Neck1, f.HeadEnd) }; }
const sample = (list, i) => { const a = floor(i), k = i - a, p = list[a], q = list[min(a + 1, list.length - 1)]; return p.map((x, n) => x + (q[n] - x) * k); };

// Two steps, from one time the left foot goes past the other to the next. It ends as it began, so that it can go on and on. What there is in a row: see WALK in arrivals.js.
function walk(file) {
  const { frames, dt } = read(file), k = sizeOf(frames[0]), a = frames[0].Hips, b = frames.at(-1).Hips, far = hypot(b[0] - a[0], b[2] - a[2]), list = frames.map((f) => flat(f, [(b[0] - a[0]) / far, (b[2] - a[2]) / far], k));
  const ahead = (f) => f.LeftFoot[0] - f.RightFoot[0], past = list.flatMap((f, i) => (i && ahead(list[i - 1]) < 0 && ahead(f) >= 0 ? [i] : [])), [from, to] = past, x0 = list[from].Hips[0], stride = list[to].Hips[0] - x0, own = list.slice(from, to + 1), floors = ['LeftFoot', 'RightFoot'].map((n) => min(...own.map((f) => f[n][1])));
  const rows = own.map((f, i) => {
    const mid = between(f.LeftUpLeg, f.RightUpLeg), x = x0 + (stride * i) / (own.length - 1), { lean, bend, nod } = back(f), chest = between(f.LeftArm, f.RightArm);
    return [mid[0] - x, mid[1] - mean(floors) + ANKLE, f.LeftUpLeg[0] - mid[0], lean, bend, nod, f.LeftArm[0] - chest[0], ...['Left', 'Right'].flatMap((s, n) => [f[`${s}Foot`][0] - x, ANKLE + f[`${s}Foot`][1] - floors[n], hang(f[`${s}Foot`], f[`${s}ToeBase`]), hang(f[`${s}Arm`], f[`${s}ForeArm`]), hang(f[`${s}ForeArm`], f[`${s}Hand`])])];
  });
  const flatFoot = [0, 1].map((n) => { const c = 7 + 5 * n, down = rows.filter((r) => r[c + 1] < ANKLE + 0.012).map((r) => r[c + 2]).sort((p, q) => p - q); return down[down.length >> 1]; }), drift = rows.at(-1).map((v, c) => v - rows[0][c]), closed = rows.slice(0, -1).map((r, i) => r.map((v, c) => v - drift[c] * (i / (rows.length - 1) - 0.5)));
  for (const r of closed) flatFoot.forEach((v, n) => { r[9 + 5 * n] = v - r[9 + 5 * n]; r[8 + 5 * n] = ANKLE + max(0, r[8 + 5 * n] - ANKLE - 0.012); });      // a foot that is flat on the floor stays flat
  for (const c of [0, 3, 4, 5]) { const m = mean(closed.map((r) => r[c])); if (!c) for (const r of closed) { r[7] -= m; r[12] -= m; } for (const r of closed) r[c] -= m; }
  return { stride: round(stride), long: round((to - from) * dt), rows: Array.from({ length: ROWS }, (_, i) => sample([...closed, closed[0]], (i / ROWS) * closed.length).map(round)) };
}
// Three sips, from when the cup is at the chest until it is there again: [how near it is to the lips, how far the hip has gone, lean, bend, nod, how far the cup is tilted, from 0 to 1], FPS of them a second. All of it begins and ends at 0.
function drink(file, from, to) {
  const { frames, dt } = read(file), k = sizeOf(frames[0]), f0 = frames[0], side = f0.LeftUpLeg.map((x, i) => x - f0.RightUpLeg[i]), w = hypot(side[0], side[2]), way = [-side[2] / w, side[0] / w]; if ((f0.LeftToeBase[0] - f0.LeftFoot[0]) * way[0] + (f0.LeftToeBase[2] - f0.LeftFoot[2]) * way[1] < 0) way.forEach((x, i) => { way[i] = -x; });
  const near = frames.map((f) => apart(f.RightHandIndex1, f.Head) * k), least = [...near].sort((a, b) => a - b)[floor(near.length * 0.1)], far = near[floor(from / dt)], list = frames.map((f, i) => { const p = flat(f, way, k), { lean, bend, nod } = back(p); return [min(1, max(0, (far - near[i]) / (far - least))), between(p.LeftUpLeg, p.RightUpLeg)[0], lean, bend, nod]; });
  const count = Math.round((to - from) * FPS), rows = Array.from({ length: count + 1 }, (_, i) => { const near = [-2, -1, 0, 1, 2].map((n) => sample(list, (from + (i + n) / FPS) / dt)); return near[0].map((_, c) => mean(near.map((r) => r[c]))); }), [first, last] = [rows[0], rows.at(-1)]; const out = rows.map((r, i) => r.map((v, c) => v - first[c] - ((last[c] - first[c]) * i) / count)); for (const r of out) r[0] = min(1, max(0, r[0] / 0.88));
  // It is only tilted near the lips, and slower than it gets there.
  const tilt = out.map(([near]) => { const u = min(1, max(0, (near - 0.45) / 0.45)); return u * u * (3 - 2 * u); }), SLOW = 4; return { fps: FPS, rows: out.map((r, i) => [...r, mean(tilt.slice(max(0, i - SLOW), i + SLOW + 1)) * min(1, i / SLOW, (count - i) / SLOW)].map(round)) };
}
// Somebody who sits and thinks, twelve poses a second: [lean, bend, nod, and for the right hand and the left one how far ahead of the chin they are, and how far up]. All of it is measured from
// how they sit with their chin in their right hand (BASE), so that pose is only noughts. chin: when the right hand is at the chin in that recording, since not everybody's hand is as big.
const THINK = {
  both: { of: '13_06', at: [17.1, 19.2], chin: 19.7 }, fold: { of: '13_05', at: [17.6, 19.6], chin: 7.7 }, gaze: { of: '13_05', at: [19.6, 23.1], chin: 7.7 }, muse: { of: '74_12', at: [0.8, 1.8], chin: 2.2 },
}, BASE = ['13_06', 9.6];
function think(dir) {
  const files = new Map(), sit = (of, t) => {
    if (!files.has(of)) { const r = read(join(dir, `${of}.bvh`)); files.set(of, { ...r, k: sizeOf(r.frames[0]) }); } const { frames, dt, k } = files.get(of), f = frames[Math.round(t / dt)], side = f.LeftUpLeg.map((x, i) => x - f.RightUpLeg[i]), w = hypot(side[0], side[2]); let way = [-side[2] / w, side[0] / w];
    if ((f.LeftLeg[0] + f.RightLeg[0] - 2 * f.Hips[0]) * way[0] + (f.LeftLeg[2] + f.RightLeg[2] - 2 * f.Hips[2]) * way[1] < 0) way = way.map((x) => -x); const p = flat(f, way, k), off = (a, b) => [a[0] - b[0], a[1] - b[1]], { lean, bend, nod } = back(p);
    return [lean, bend, nod, ...off(p.RightHandIndex1, p.Head), ...off(p.LeftHandIndex1, p.Head)];
  }, soft = (of, t) => { const l = [-0.08, -0.04, 0, 0.04, 0.08].map((d) => sit(of, t + d)); return l[0].map((_, c) => mean(l.map((r) => r[c]))); }, base = soft(...BASE);
  console.log("as they sit:", base.slice(0, 7).map((v) => v.toFixed(2)).join("/"));
  return Object.fromEntries(Object.entries(THINK).map(([name, { of, at: [a, b], chin }]) => {
    const touch = soft(of, chin), count = Math.round(Math.abs(b - a) * 12), rows = Array.from({ length: count + 1 }, (_, i) => soft(of, a + ((b - a) * i) / count).map((v, c) => (c < 3 ? v - base[c] : v - touch[3 + ((c - 3) % 2)] - (c > 4 ? base[c] - base[c - 2] : 0))));
    return [name, rows.map((r) => r.map(round))];
  }));
}
const dir = process.argv[2], out = { walks: ['07_04', '08_04'].map((n) => walk(join(dir, `${n}.bvh`))), sip: drink(join(dir, '79_41.bvh'), 1.6, 8.25), think: think(dir) };
writeFileSync(new URL('../src/data/shadow-motion.json', import.meta.url), `${JSON.stringify(out)}\n`);
for (const w of out.walks) console.log('stride', w.stride, 'seconds', w.long, 'range', w.rows[0].map((_, c) => `${c}:${min(...w.rows.map((r) => r[c])).toFixed(2)}..${max(...w.rows.map((r) => r[c])).toFixed(2)}`).join(' ')); for (const [n, rows] of Object.entries(out.think)) console.log(n, rows.length, [rows[0], rows[rows.length >> 1], rows.at(-1)].map((r) => r.map((v) => v.toFixed(2)).join('/')).join('  ')); console.log('sip', (out.sip.rows.length - 1) / FPS, 's', out.sip.rows.filter((_, i) => i % 6 === 0).map((r) => r.map((v) => v.toFixed(2)).join('/')).join('  '));
