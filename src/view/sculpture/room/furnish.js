// Everything that stands in the building of the treasure, each treasure by itself, so that it can be lifted and read (room.js). Where it all goes comes from the plan (plan.js): what the hero slew
// stands on the ledges of the building and round its court, their deeds on its shelves, the hero in the middle of the court, and the rest on the floor on either side, where it hides nothing.
import * as T from 'three';
import { noise3 as n3 } from 'claymation/kit';
import { sizeNamed } from '../../../engine/glyphs.js';
import { arm } from '../../hands.js';
import { plaque } from '../../plaque.js';
import { bigOf } from '../../size.js';
import { SIGN } from '../halls/index.js';
import { hoard } from './hoard.js';
import { piece } from './pieces.js';
import { HARD, PRIZE, dice } from './plan.js';
import { settle } from './pose.js';
import { remains } from './remains.js';
import { dress, wantsOf } from './vows.js';

const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), log = (v) => Math.log10(Math.max(1, v)), prop = (name) => ({ kind: 'prop', name }), obj = (name, cls, color = 7) => ({ kind: 'object', name, cls, color }), foe = (name, color = 7, letter = 'x') => ({ kind: 'figure', size: 'statue', name, letter, color });
const URNS = [0xc84b36, 0x3f8f5a, 0xd98a2b, 0x3a6fc4, 0x8a58b8, 0xd8628a], PETALS = [0xe8506a, 0xf0b030, 0xf4f0ff, 0x8a5fd0, 0xf08a3c, 0x4f9ae0], CLAYS = { main: 0xb0764c, mines: 0x7c5a3c, sokoban: 0x5c94ba, quest: 0xb7a878, ludios: 0xd8b04a, gehennom: 0x9c3a2c, tower: 0x6a5a78, planes: 0xc8d8f0 };
const URN = [[0.52, 0], [0.56, 0.04], [0.5, 0.08], [0.86, 0.34], [1, 0.56], [0.9, 0.74], [0.5, 0.87], [0.46, 0.93], [0.66, 1], [0.56, 1], [0.38, 0.92], [0, 0.86]], JAR = [[0.6, 0], [0.66, 0.05], [0.95, 0.3], [1, 0.6], [0.8, 0.82], [0.6, 0.88], [0.66, 0.96], [0.72, 1], [0.6, 1], [0, 0.95]];

// Every model it takes, by the name the bench knows it by.
export function modelsOf(won, plan) {
  const bare = plan.vows.includes('nudist'), hero = won.hero && (bare ? { ...won.hero, wears: { ...won.hero.wears, helmet: { name: 'nothing', cls: 'nothing', color: 7 } } } : won.hero), out = new Map([['cup', prop('prize-cup')], ...HARD.filter((d) => won.prizes.includes(d)).map((d) => [`prize ${d}`, prop(`prize-${d}`)]), ['rosette', prop('prize-rosette')], ['chest', obj('chest', 'tool', 3)], ['box', obj('large box', 'tool', 3)], ['scroll', obj('scroll', 'scroll', 15)], ['book', obj('spellbook', 'spellbook', 5)], ...won.finds.map((f) => [f.kind, { kind: 'terrain', sym: `S_${f.kind}`, color: 7 }]), ...won.items.map((s, i) => [`item ${i}`, s]), ...won.slain.map((s) => [`foe ${s.name}`, foe(s.name, s.color, s.letter)])]);
  if (plan.stands && hero) out.set('hero', hero); if (plan.stands === 'glazed') { if (won.weapon && !plan.vows.includes('pacifist')) out.set('weapon', won.weapon); if (won.shield && !bare) out.set('shield', won.shield); } if (plan.rainbow) { out.set('unicorn', foe('white unicorn', 15, 'u')); for (const [k, s] of wantsOf(plan.kept)) out.set(k, s); } return out;
}

// b: the bench (tools.js), with every model on it. shape: what shapeOf gives. looks: what looksOf gives.
export function furnish(b, about) { for (const _ of furnishing(b, about)); }
// The same, but it stops after every few things, so that whoever asks can let the page draw in between.
export function* furnishing(b, { won, plan: p, shape, looks }) {
  const { F, hx, hz, R0, rich, sign, size, spots, prizes, small, stands, burst, big } = p, { raise, inside, gap, box: [x0, z0, x1, z1] } = shape, mix = (u, v) => u + (v - u) * rich, r = dice(p.seed * 31 + 77), trim = b.plain(looks.metal), stone = (t) => b.plain(looks.wall.clone().lerp(looks.trim, t)), has = (vow) => p.vows.includes(vow);
  const at = (key, f) => { const was = b.now; b.now = key; const out = f(); b.now = was; return out; }, w = (x1 - x0) / 2, d = (z1 - z0) / 2, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
  // Whether a thing so wide has room on the floor of the court, or on the ground beside it.
  const floor = (x, z, q) => inside(x, z) > q * 0.8 + 0.06 && Math.hypot(x - hx, z - hz) > R0 + q && gap(x, F + 0.12 + q, z) > q * 0.85, beside = (x, z, q) => inside(x, z) < -0.32 - q && z < p.front - 0.3 && gap(x, 0.12 + q, z) > q * 0.85 && (z < sign.z - 0.6 || Math.abs(x - sign.x) > sign.wide / 2 + 0.25 + q);

  // ---- on the ledges, whatever they slew, each as big next to the others as it was; and an empty base for what there is no more of ----
  const many = won.slain.length + won.gone.length; for (const [x, y, z] of [...spots, ...small, ...prizes]) if (y < F + 0.05) b.take(x, z, 0.13, 'ledge'); for (const [x, y, z] of prizes) if (y < F + 0.3) for (const k of [0.4, 0.75, 1.1]) b.take(x, z + k, 0.13, 'view');      // and nothing before a prize
  const each = has('pacifist') ? 1 : Math.min(1, ...won.slain.slice(0, spots.length).map(({ name }) => b.room(`foe ${name}`, size) / bigOf(sizeNamed(name))));
  const slain = ([x, y, z, turn], i) => {
    const last = i - (spots.length - won.gone.length); if (last >= 0) return at(`gone ${last}`, () => { const geo = new T.CylinderGeometry(0.085, 0.1, 0.11, 24, 4), q = geo.attributes.position; for (let j = 0; j < q.count; j++) if (q.getY(j) > 0.05) q.setY(j, 0.03 + 0.05 * n3(q.getX(j) * 22, q.getZ(j) * 22, x, 1)); geo.computeVertexNormals(); b.add(geo, b.plain(0x6f6470), x, y + 0.05, z); });
    if (!has('pacifist')) return won.slain[i] && at(`statue ${i}`, () => b.statue(`foe ${won.slain[i].name}`, looks.statue, x, y - 0.006, z, each * bigOf(sizeNamed(won.slain[i].name)), turn));
    at(won.slain[i] ? `statue ${i}` : null, () => { const h = piece(b, 'bloom', size * (0.98 + 0.25 * r()), p.kept.all ? 0xffffff : PETALS[Math.floor(r() * 6)], b.gold, p.kept.all ? b.gold : undefined); h.position.set(x, y - 0.004, z); h.rotation.y = (r() - 0.5) * 0.9; b.g.add(h); });
  }; for (const [i, spot] of spots.entries()) { slain(spot, i); yield; }
  // On the shelves a prize for every great deed, each on a base of the clay of this class; a cup for everything else they achieved; and a little stack of clay from every place they went.
  const on = (y) => (y < F + 0.05 ? y : y - 0.005), few = [...small]; let great = 0; won.cups.forEach((_, i) => {
    const deed = won.prizes[i], q = deed && prizes[great]; if (q) { great++; at(`cup ${i}`, () => { const [x, y, z] = q; b.spin([[0, -0.02], [0.19, -0.02], [0.2, 0.02], [0.17, 0.055], [0, 0.06]], stone(0.15), x, on(y), z, 40); b.stand(`prize ${deed}`, x, on(y) + 0.055, z, PRIZE - 0.05, cl((hx - x) * 0.06, -0.35, 0.35)); }); return; }
    const c = few.shift(); if (c) at(`cup ${i}`, () => b.cast('cup', b.gold, c[0], on(c[1]), c[2], 0.21));
  });
  won.clays.forEach((c, i) => { const q = few.shift(); if (q) at(`clay ${i}`, () => { const m = b.plain(colorOf(c)); for (let y = 0; y < 2; y++) for (let k = 0; k < 2 - y; k++) { const e = (k - (1 - y) / 2) * 0.115; b.box(q[0] + e - 0.052, q[0] + e + 0.052, on(q[1]) + y * 0.075 - 0.004, on(q[1]) + y * 0.075 + 0.073, q[2] - 0.07, q[2] + 0.07, m, 0.016); } }); });

  yield;
  // ---- in the middle, the hero ----
  b.take(hx, hz, R0 + (burst ? 0.12 : 0), 'hero'); if (stands && b.models.hero) at('hero', () => {
    const top = p.rings * 0.085, me = b.models.hero.clone(), box = new T.Box3().setFromObject(b.models.hero), k = big;
    if (stands !== 'glazed') { const ledge = R0 - 0.085 * (p.rings - 1), o = remains(me, stands, k, { ring: burst ? [0.52, 0.86] : [R0 * 0.62, R0], seed: p.seed, ground: (x, z) => (burst ? (Math.abs(x) < R0 - 0.02 && Math.abs(z) < R0 * 0.75 - 0.02 ? top : 0) : Math.hypot(x, z) < ledge ? top : top - 0.085 * Math.min(p.rings, Math.ceil((Math.hypot(x, z) - ledge) / 0.085))) }); o.position.set(hx, F, hz); b.fire(o); b.g.add(o); return; }
    const body = new T.Group(); body.add(me); for (const s of ['weapon', 'shield']) if (b.models[s]) arm(me, (slot) => (slot === s ? b.specs.get(s) : null), false); if (has('nudist')) me.getObjectByName('shield')?.clear(); if (has('pacifist')) flower(b, me.getObjectByName('weapon')); me.updateMatrixWorld(true); settle(me); if (has('nudist')) wreath(b, me);
    body.scale.setScalar(k); body.position.set(hx, F + top - box.min.y * k - 0.004, hz); body.traverse((q) => { if (!q.isMesh) return; q.castShadow = q.receiveShadow = true; const m = q.material; if (m?.color) q.material = b.glaze(m.color.getHex(), 'survivor', { vertexColors: m.vertexColors, side: m.side }); }); b.g.add(body);
  });
  yield;
  // Who it was, cut in the stone at the front. Whoever never read a word has left a thumb print there.
  const words = [won.name, won.fate].filter(Boolean).join(', '), mid = SIGN / 2 + 0.03, high = SIGN * 0.66; if (words) at('plate', () => {
    if (!has('illiterate')) { const pale = looks.wall.getHSL({}).l < 0.24, q = plaque([{ text: words }], sign.wide - 0.1, high, { size: high * 0.95, align: 'center', middle: true, bold: true, fine: 260, ink: pale ? '#f3dfb4' : '#3a2018' }); q.position.set(sign.x, mid, sign.z + 0.012); q.traverse((o) => { o.userData.alone = true; }); b.g.add(q); return; }
    const h = high * 1.1, geo = new T.PlaneGeometry(h * 0.9, h * 1.1, 120, 140), q = geo.attributes.position, col = new Float32Array(q.count * 3), c = new T.Color(); for (let j = 0; j < q.count; j++) { const x = q.getX(j) / (h * 0.36), y = q.getY(j) / (h * 0.48), e = Math.hypot(x, y), line = Math.sin(Math.hypot(x * 1.2, y + 0.35 + 0.2 * x * x) * 26), k = cl((1 - e) / 0.15); q.setZ(j, e < 1 ? 0.012 + 0.012 * line * k * k * (3 - 2 * k) : -0.03); c.copy(looks.wall).multiplyScalar(e < 1 ? 0.62 + (line > 0 ? 0.3 : 0) : 1).toArray(col, j * 3); } geo.setAttribute('color', new T.BufferAttribute(col, 3)); geo.computeVertexNormals(); b.add(geo, b.clay('print', () => { return b.plain(0xffffff, { vertexColors: true }); }), sign.x, mid, sign.z + 0.01);
  });
  yield;
  // Along the top of that stone, from both ends, a rosette for every vow they kept.
  won.rosettes.forEach((_, k) => at(`rosette ${k}`, () => { const s = k % 2 ? 1 : -1, o = b.models.rosette.clone(), h = new T.Group(); h.add(o); h.scale.setScalar(0.72); h.rotation.x = -0.12; h.position.set(sign.x + s * (sign.wide / 2 - 0.02 - Math.floor(k / 2) * 0.27), SIGN + 0.155, sign.z - 0.17); b.fire(h); b.g.add(h); }));

  yield;
  // ---- on the floor. What has its own place first, and then the rest, as near as it can come to where it would like to be ----
  const rest = (name, x, z, q, make, want = won.treasures.has(name)) => { if (!want) return; at(name, () => { let c = b.near(x, z, q, (u, v) => floor(u, v, q)); if (c) { make(c[0], F + raise(...c, 0.85), c[1]); return; } const s = x < mx ? -1 : 1; for (const [u, v] of [[mx + s * (w + 0.9), mz + 0.8], [mx - s * (w + 0.9), mz + 0.8], [mx + s * (w + 1.2), mz - d]]) if ((c = b.near(u, v, q, (e, f) => beside(e, f, q), 900))) { make(c[0], -0.01, c[1]); return; } }); };
  const pot = (h, q, m, line) => (x, y, z) => { const c = new T.SplineCurve(line.map(([u, v]) => new T.Vector2(u * q, v * h))); b.spin(c.getPoints(40).map((o) => [o.x, o.y]), m, x, y, z, 44); };
  const JR = mix(0.36, 0.62), jar = JR * 0.36, xj = R0 + jar + (burst ? 0.34 : 0.12); for (const [s, v, c, name] of [[-1, won.hp, 0xb8283a, 'health'], [1, won.power, 0x2d5fc0, 'power']]) { const h = JR * (0.4 + 0.6 * Math.sqrt(cl(v / 320))); const q = h * 0.36, jar = pot(h, q, b.plain(new T.Color(c).lerp(looks.wall, 0.25)), JAR); rest(name, hx + s * xj, hz + 0.05, q, (x, y, z) => { jar(x, y, z); b.spin([[q * 0.59, h * 0.955], [q * 0.4, h * 0.985], [0, h * 0.995]], b.glaze(c, 'liquid'), x, y, z, 32); }, true); }
  { const many = won.items.length, z = z1 - 0.3, wide = Math.min(mix(2, 3.6), many * 0.36, 2 * (w - 0.5)); won.items.forEach((_, i) => rest(`item ${i}`, mx + ((i + 0.5) / many - 0.5) * wide, z - Math.abs((i + 0.5) / many - 0.5) * 0.9, 0.12, (x, y, v) => b.stand(`item ${i}`, x, y, v, mix(0.19, 0.24), (r() - 0.5) * 0.4), true)); }
  yield; const front = hoard(b, p, shape, won, { floor, r });
  yield;
  // What they found standing about, on a low step of its own.
  won.finds.slice(0, 4).forEach((f, i) => { const s = i % 2 ? 1 : -1; rest(`find ${i}`, mx + s * w * 0.72, mz + (i < 2 ? -0.35 : 0.45) * d, 0.26, (x, y, z) => { b.box(x - 0.25, x + 0.25, y - 0.12, y + 0.05, z - 0.24, z + 0.24, stone(0.4)); b.stand(f.kind, x, y + 0.045, z, f.kind === 'throne' ? 0.46 : 0.33, -s * 0.35); }, true); });
  yield; const urns = won.six.length; won.six.forEach((v, i) => { const s = i < urns / 2 ? -1 : 1, k = s < 0 ? i : urns - 1 - i, q = mix(0.1, 0.13); rest(`urn ${i}`, mx + s * (w - 0.3 - k * 0.08), mz + d * 0.15 + k * 0.32, q, pot((0.1 + 0.36 * Math.min(1.2, v / 25)) * mix(0.8, 1.1), q, b.plain(new T.Color(URNS[i % 6]).lerp(looks.wall, p.grade ? 0 : 0.35)), URN), true); });
  rest('shield', hx - R0 - 0.3, hz + 0.45, 0.2, armour, won.treasures.has('shield') || won.six.length > 0 || has('nudist')); rest('seats', mx - w * 0.8, front - 0.3, 0.2, tally, won.treasures.has('seats') || many > spots.length);
  for (let k = 0; k < won.chests; k++) { const s = mix(0.21, 0.28); rest(`chest ${k}`, hx + R0 + 0.5 + (k % 3) * s * 1.6, front + 0.1 - Math.floor(k / 3) * 0.4, s * 0.72, (x, y, z) => b.stand('chest', x, y, z, s, -0.12 - 0.1 * r())); }
  yield;
  rest('hourglass', hx - R0 - 0.5, front + 0.1, mix(0.12, 0.16), (x, y, z) => { const h = (0.16 + 0.055 * log(won.turns)) * mix(0.85, 1.1), q = h * 0.3; for (const v of [0, h * 0.91]) b.spin([[0, 0], [q * 1.25, 0], [q * 1.25, h * 0.09], [0, h * 0.09]], trim, x, y + v, z, 32); const c = new T.SplineCurve([[q * 0.95, 0.09], [q, 0.24], [q * 0.55, 0.42], [q * 0.16, 0.5], [q * 0.55, 0.58], [q, 0.76], [q * 0.95, 0.91]].map(([u, v]) => new T.Vector2(u, v * h))); b.spin(c.getPoints(30).map((o) => [o.x, o.y]), b.plain(0xe8d3a0), x, y, z, 32); for (let k = 0; k < 3; k++) { const t = k * 2.094 + 0.5; b.add(new T.CylinderGeometry(q * 0.09, q * 0.09, h * 0.84, 10), trim, x + Math.cos(t) * q * 1.08, y + h / 2, z + Math.sin(t) * q * 1.08); } });
  yield;
  rest('score', hx - R0 - 1, front, mix(0.2, 0.26), (x, y, z) => abacus(b, won.points, x, y, z, mix(0.34, 0.46), trim, 0.14));
  rest('words', hx + R0 + 0.2, z1 - 0.7, 0.13, (x, y, z) => b.stand('scroll', x, y, z, mix(0.16, 0.2), -0.3)); rest('scores', hx - R0 - 0.2, z1 - 0.7, 0.14, (x, y, z) => b.stand('book', x, y, z, mix(0.17, 0.21), 0.3)); rest('odds', hx - R0 - 1.3, front - 0.4, mix(0.17, 0.21), (x, y, z) => b.stand('box', x, y, z, mix(0.23, 0.29), 0.2));
  yield; if (p.rainbow) dress(b, { won, p, shape, looks, r, at, beside, floor });

  // Their armour, propped against a block; and for whoever wore none, a leaf.
  function armour(x, y, z) {
    const s = 0.17 + 0.006 * cl(10 - won.ac, 0, 25), h = new T.Group(); b.box(x - 0.11, x + 0.11, y - 0.02, y + s * 1.1, z - 0.16, z - 0.03, stone(0.5));
    if (has('nudist')) { const S = new T.Shape(); for (let j = 0; j <= 120; j++) { const t = (j / 120) * 2 * Math.PI, q = s * 1.1 * (0.55 + 0.45 * Math.pow(Math.abs(Math.cos(2.5 * (t - Math.PI / 2))), 0.8)); S[j ? 'lineTo' : 'moveTo'](Math.cos(t) * q, Math.sin(t) * q); } b.add(new T.ExtrudeGeometry(S, { depth: 0.04, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3 }), b.plain(0x3f8f4a), 0, 0, 0, h); b.add(new T.CylinderGeometry(0.018, 0.026, s * 0.9, 10), b.plain(0x6b4026), 0, -s * 0.6, 0.02, h); }
    else { b.spin([[0, 0.09], [s * 0.16, 0.085], [s * 0.2, 0.05], [s * 0.72, 0.035], [s * 0.78, 0.055], [s * 0.95, 0.05], [s, 0.02], [s, -0.02], [0, -0.02]].reverse(), won.ac < 0 ? b.plain(0x3f6fb0) : b.plain(0x8c7f74), 0, 0, 0, 72, h).rotation.x = Math.PI / 2; for (let k = 0; k < 8; k++) { const t = (k / 8) * 2 * Math.PI; b.add(new T.SphereGeometry(s * 0.055, 12, 10), trim, Math.cos(t) * s * 0.86, Math.sin(t) * s * 0.86, 0.05, h); } }
    h.position.set(x, y + s * 0.97, z + 0.045); h.rotation.x = -0.24; b.g.add(h);
  }
  // How many they slew in all, scored on a slab in fives, for those there was no place for.
  function tally(x, y, z) { const h = new T.Group(), m = b.plain(0x4a2e24); b.add(b.block(0.36, 0.34, 0.07), stone(0.75), 0, 0.17, 0, h); for (let k = 0; k < 6; k++) for (let i = 0; i < 5; i++) { const u = -0.1 + (k % 2) * 0.17, v = 0.26 - Math.floor(k / 2) * 0.09, e = b.add(new T.CapsuleGeometry(0.007, 0.05, 3, 6), m, u + (i < 4 ? i * 0.022 - 0.035 : 0), v, 0.036, h); if (i === 4) { e.rotation.z = 1.15; e.scale.y = 1.4; } } h.position.set(x, y - 0.01, z); h.rotation.set(-0.16, 0.25, 0); b.g.add(h); }
}
function colorOf({ style, name }) { return CLAYS[/Mines/.test(name) ? 'mines' : /Sokoban/.test(name) ? 'sokoban' : /Quest/.test(name) ? 'quest' : /Ludios/.test(name) ? 'ludios' : /Gehennom/.test(name) ? 'gehennom' : /Tower/.test(name) ? 'tower' : /Plane/.test(name) ? 'planes' : style] || CLAYS.main; }
// The score, as a clerk would keep it: a rod for each figure, with as many beads pushed up on it.
function abacus(b, points, x, y, z, high, m, turn) { const figures = [...String(Math.max(0, Math.floor(points)))].map(Number), n = Math.max(4, figures.length), h = new T.Group(), gap = high * 0.17, w = (n + 0.6) * gap, wood = b.plain(0x7a4a2c), beads = [b.plain(0xc8402f), b.plain(0xe8b83a)], e = high * 0.05; for (const v of [e, high - e]) b.add(new T.BoxGeometry(w + e * 2, e * 2, e * 3), wood, 0, v, 0, h); for (const s of [-1, 1]) b.add(new T.BoxGeometry(e * 2, high, e * 3), wood, (s * w) / 2, high / 2, 0, h); for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * gap, v = figures[i - (n - figures.length)] ?? 0; b.add(new T.CylinderGeometry(e * 0.3, e * 0.3, high - e * 2, 6), m, u, high / 2, 0, h); for (let k = 0; k < 9; k++) b.add(new T.SphereGeometry(gap * 0.42, 12, 8), beads[(n - i - 1) % 6 < 3 ? 0 : 1], u, k < v ? high - e * 2 - (k + 0.5) * high * 0.068 : e * 2 + (8 - k + 0.5) * high * 0.068, 0, h).scale.y = (high * 0.034) / (gap * 0.42); } h.position.set(x, y, z); h.rotation.set(-0.12, turn, 0); b.g.add(h); }
// Whoever killed nobody holds up a flower where others have their weapon.
function flower(b, hand) { if (!hand) return; hand.clear(); const h = new T.Group(), y = 0.44, green = b.glaze(0x3f9a4c, 'survivor'); b.add(new T.CylinderGeometry(0.016, 0.02, 0.56, 10), green, 0, 0.16, 0, h); for (const s of [-1, 1]) { const l = b.add(new T.SphereGeometry(1, 14, 10), green, s * 0.06, 0.16 + s * 0.03, 0, h); l.scale.set(0.065, 0.016, 0.03); l.rotation.z = s * 0.6; } for (let j = 0; j < 6; j++) { const t = (j / 6) * 2 * Math.PI, o = b.add(new T.SphereGeometry(1, 18, 12), b.glaze(0xfff4fa, 'survivor'), Math.cos(t) * 0.085, y + Math.sin(t) * 0.085, 0.01, h); o.scale.set(0.068, 0.045, 0.03); o.rotation.z = t; } b.add(new T.SphereGeometry(0.05, 18, 12), b.glaze(0xf3c63a, 'survivor'), 0, y, 0.025, h).scale.z = 0.7; hand.add(h); }
// Bare of any armour, with a wreath of leaves and pearls just over the brow.
function wreath(b, me) { const eyes = []; me.traverse((q) => { if (q.userData.pupil) eyes.push(q.getWorldPosition(new T.Vector3()).y); }); if (!eyes.length) return; const y = eyes.reduce((s, v) => s + v, 0) / eyes.length, h = new T.Group(), leaf = new T.SphereGeometry(1, 12, 8), green = b.glaze(0x3f9a4c, 'survivor'), pearl = b.glaze(0xffffff, 'survivor'); for (let j = 0; j < 26; j++) { const t = (j / 26) * 2 * Math.PI, o = b.add(leaf, green, Math.sin(t) * 0.2, j % 2 ? 0.012 : -0.012, Math.cos(t) * 0.2, h); o.scale.set(0.046, 0.014, 0.026); o.rotation.set(0, t, j % 2 ? 0.7 : -0.5); if (j % 4 === 1) b.add(new T.SphereGeometry(0.017, 12, 8), pearl, Math.sin(t) * 0.225, 0.002, Math.cos(t) * 0.225, h); } b.add(new T.TorusGeometry(0.196, 0.011, 8, 48), green, 0, 0, 0, h).rotation.x = Math.PI / 2; h.position.set(0, y + 0.112, -0.008); h.rotation.x = -0.17; me.add(h); }
