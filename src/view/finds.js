// What was found on each level of the dungeon, stood in the mouth of that level in the hall of trophies (hall.js): fountains,
// shops, graves, whoever lives there, and a flag where the hero was. game/finds.js says what there is. Where the hero's map
// shows a thing it stands in front of its own place, and what a model cannot say is on a label under it.
// Sizes are the block's own (models/bodies/block.js).
import * as THREE from 'three';
import { find } from '../game/atlas.js';
import { abreast, findsOf } from '../game/finds.js';
import { SKY } from '../game/tower.js';
import { FRONT, spot } from '../models/bodies/block.js';
import { BOARD, FLAG } from '../models/props/finds.js';
import { fold, plaque } from './plaque.js';

const LEFT = -3.15, RIGHT = 4, TALL = 1.02, WIDE = 0.95, SIZE = 0.23;      // LEFT: the number of the level is further left than that.
const prop = (name) => ({ kind: 'prop', name }), place = (sym) => ({ kind: 'terrain', sym, color: 7 }), object = (name, cls, color) => ({ kind: 'object', name, cls, color }), who = (name, letter, color) => ({ kind: 'creature', name, letter, color });
export const MODELS = {
  shop: prop('find-stall'), temple: prop('find-temple'), castle: prop('find-castle'), sign: prop('find-sign'), solved: prop('hall-cup'), unsolved: object('boulder', 'rock', 7), oracle: who('Oracle', '@', 12), ghost: who('ghost', ' ', 8),
  altar: place('S_altar'), throne: place('S_throne'), fountain: place('S_fountain'), sink: place('S_sink'), grave: place('S_grave'), tree: place('S_tree'), gateway: place('S_vibrating_square'), portal: place('S_magic_portal'), 'stairs up': place('S_brupstair'), 'stairs down': place('S_brdnstair'),
};
export const WARES = { armor: object('small shield', 'armor', 3), scroll: object('scroll', 'scroll', 15), potion: object('potion', 'potion', 5), weapon: object('long sword', 'weapon', 6), food: object('apple', 'food', 1), ring: object('ring', 'ring', 11), wand: object('wand', 'wand', 6), tool: object('pick-axe', 'tool', 3), spellbook: object('spellbook', 'spellbook', 5), light: object('oil lamp', 'tool', 11), general: object('sack', 'tool', 3) };
const next = (kind) => (/shop|temple|altar/.test(kind) ? 0.86 : 0.56);      // from one of a kind to the next
const TIP = { gateway: 0.8, portal: 0.8, 'stairs down': 0.8 };      // these lie flat, and are tipped up to be seen
const SEEN = { temple: ['altar'], 'stairs up': ['branch up'], 'stairs down': ['branch down'] };      // kinds in game/atlas.js that are called something else here

// Words on two short lines, or three when there are many of them.
function label(words) { const most = words.length > 26 ? 3 : 2; let wide = Math.max(13, Math.ceil(words.length / most)), lines = fold(words, wide); while (lines.length > most) lines = fold(words, ++wide); return lines; }
// What there is to stand on a level, and how much room each takes.
export function gather(floor) {
  return findsOf(floor).map((f) => {
    if (f.kind === 'you' || f.kind === 'sign') return { ...f, lines: [], wide: f.kind === 'you' ? 1.15 : 1.7 };
    const lines = f.words ? label(f.words) : [], broad = lines.length ? Math.max(...lines.map((l) => l.text.length)) * SIZE * 0.56 + 0.16 : 0; return { ...f, lines, broad, wide: Math.max(WIDE + next(f.kind) * (f.many - 1), broad) + 0.1 };
  });
}
export const roomFor = (finds) => (finds.length ? finds.reduce((n, f) => n + f.wide, 0) + 0.3 : 0);

// Stands them on floor i of `view` (tower.js), in `into`. stand and put are the hall's.
export function setOut(view, i, finds, { hero, into, stand, put }) {
  const f = view.plan.floors[i], sky = f.dungeon === SKY, h = view.hollows[i], z = sky ? 0.55 : FRONT - 0.5, edge = sky ? 1.2 : FRONT + 0.13, lo = sky ? LEFT : Math.max(h.l + 0.12, LEFT), hi = sky ? -LEFT : h.r - 0.12, map = view.mapOf(f), mid = (lo + hi) / 2;
  const at = (it) => { if (it.kind === 'you' || it.own) return view.spot && f.here ? view.spot.px : mid; const all = map ? find(map, ...(SEEN[it.kind] || [it.kind])) : []; return all.length ? all.reduce((n, s) => n + spot(s.x, s.y)[0], 0) / all.length : mid; };
  const g = new THREE.Group(), k = Math.min(1, (hi - lo) / finds.reduce((n, it) => n + it.wide, 0)), xs = abreast(finds.map((it) => ({ want: at(it), wide: it.wide * k })), lo, hi); into.add(g); view.poses[i].decompose(g.position, g.quaternion, new THREE.Vector3());
  const write = (lines, x, y, deep, w, tall, how) => { const l = plaque(lines, w * k, tall * k, { size: SIZE * k, align: 'center', bold: true, middle: true, ...how }); l.position.set(x, y, deep); g.add(l); };
  finds.forEach((it, n) => {
    const x = xs[n];
    if (it.kind === 'you') {
      // The cloth flies towards the middle, where there is room for it.
      const way = x > 0.4 ? -1 : 1; if (hero) stand(hero, null, g, x + 0.1 * way * k, 0, z, 0.85 * k, 0.98 * k, 0); put(prop('find-flag'), g, (o) => { o.position.set(x - 0.44 * way * k, 0, edge); o.scale.x = way; }); const l = plaque([{ text: it.words }], FLAG.w, FLAG.h, { size: 0.24, align: 'center', bold: true, middle: true, ink: '#fff6e2', glow: 'rgb(70 10 10 / .5)' }); l.position.set(x - 0.44 * way * k + FLAG.x * way, FLAG.y, edge + 0.06); g.add(l); return;
    }
    if (it.kind === 'sign') { put(MODELS.sign, g, (o) => { o.position.set(x, 0, z + 0.2); o.scale.setScalar(k); }); write(label(it.words), x, BOARD.y * k, z + 0.2 + BOARD.z * k, BOARD.w, BOARD.h); return; }
    for (let c = 0; c < it.many; c++) { const cx = x + (c - (it.many - 1) / 2) * next(it.kind) * k; stand(MODELS[it.kind], null, g, cx, 0, z - (c % 2) * 0.3, WIDE * k, TALL * k, 0.12, TIP[it.kind]); if (it.ware) stand(WARES[it.ware], null, g, cx, 0.37 * k, z + 0.14 * k, 0.6 * k, 0.32 * k, 0.3); }
    if (it.lines.length) { const tall = it.lines.length * SIZE * 1.3 + 0.08; write(it.lines, x, -0.03 - (tall * k) / 2, edge, it.broad, tall, { paper: '#f7ead0', middle: false }); }
  });
}
