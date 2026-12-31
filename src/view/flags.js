// The names of the rooms, on the map: paper flags on skewers, stuck in the clay, as a potter puts one by a piece to say what it is. They stand on one slab at a time (tower.js).
import * as THREE from 'three';
import * as shelf from '../models/shelf.js';
import { plaque } from './plaque.js';
import { wideOf } from './strokes.js';
import { SQUARE, flat } from './tablet.js';

const BIG = SQUARE * 3, SIZE = 0.44, CAP = 0.7, LINE = 0.57, TOP = 1.93, GAP = 0.025, BY = [0.085, -0.045], READ = 9.5, MOST = 2.1, CLEAR = 0.02;      // BIG: how large a flag is as a rule. LINE: how high a line of its paper is. BY: where it stands beside the middle of its square. READ: how high a letter has to be, in pixels, to be read, and MOST how much larger a flag may get for that
const LEAN = 0.35, V = new THREE.Vector3(), LIT = 0xffc48a;
// A long name goes on two lines.
export const linesOf = (name) => (name.length > 8 && name.includes(' ') ? name.split(/ (?=\S+$)/) : [name]);
export const paperOf = (name) => { const lines = linesOf(name); return { lines, w: Math.max(...lines.map(wideOf)) * SIZE * CAP + 0.3, h: LINE * lines.length + 0.05 }; };

export class Flags {
  // changed(): something more has been put in.
  constructor(changed) { this.g = new THREE.Group(); this.changed = changed; this.all = []; this.papers = new Map(); this.key = ''; this.lit = null; }
  // names: [{ name, x, y }] (game/rooms.js), the ones that matter most first. high(x, y): how high the clay is there.
  show(names, high) {
    const key = names.map((n) => `${n.name} ${n.x} ${n.y}`).join('|'); if (key === this.key) return; this.key = key; for (const f of this.all) f.paper?.material.dispose(); this.g.clear(); this.placed = ''; this.lit = null;
    this.all = names.map((n) => { const g = new THREE.Group(), [x, z] = flat(n.x, n.y), put = (m) => { const o = m.clone(); o.traverse((c) => { c.castShadow = false; }); g.add(o); }, stick = shelf.get({ kind: 'prop', name: 'skewer' }, (m) => { put(m); this.changed(); }); if (stick) put(stick);      // its shadow would look like a crack in the clay
      const f = { ...n, ...paperOf(n.name), g, at: new THREE.Vector3(x + BY[0], high(n.x, n.y), z + BY[1]), paper: this.paper(n.name) }; g.position.copy(f.at); if (f.paper) g.add(f.paper); this.g.add(g); return f; });
  }
  paper(name) {
    if (typeof document === 'undefined') return null; let m = this.papers.get(name);
    if (!m) { const { lines, w, h } = paperOf(name); m = plaque(lines.map((text) => ({ text, head: true })), w, h, { paper: '#fff3c4', size: SIZE, align: 'center', middle: true, fine: 150 }); this.papers.set(name, m); } const o = m.clone(); o.material = m.material.clone(); o.rotation.set(-LEAN, 0, 0.05); return o;
  }
  // Where the flags are in a picture so wide and high: [{ name, x, y, left, top, right, bottom }], the last three and `left` in pixels, for those that can be seen.
  spots(camera, w, h) {
    return this.all.filter((f) => f.g.visible && f.paper).map((f) => { f.paper.updateWorldMatrix(true, false); const xs = [], ys = []; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { V.set((i * f.w) / 2, (j * f.h) / 2, 0).applyMatrix4(f.paper.matrixWorld).project(camera); xs.push(((V.x + 1) / 2) * w); ys.push(((1 - V.y) / 2) * h); } return { name: f.name, x: f.x, y: f.y, left: Math.min(...xs), top: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys) }; });
  }
  // The one that is pointed at is a warmer paper. Says whether that is news.
  light(spot) { const f = spot ? this.all.find((a) => a.x === spot.x && a.y === spot.y && a.name === spot.name) : null; if (f === this.lit) return false; this.lit?.paper?.material.color.set(0xffffff); this.lit = f; f?.paper?.material.color.set(LIT); return true; }
  // unit: how many pixels there are to one of the slab's own lengths. yaw, tilt: where it is looked at from. ends: how far the picture goes to each side, [from, to] along the slab. hero: where they stand, so that nothing hides them.
  // From far off a flag is larger, so that it can be read. A flag that would hide another one, or the hero, flies the other way, or the other one does, and if that is no better it is left out until there is room.
  lay({ unit, yaw, tilt, ends, hero = null }) {
    const big = Math.max(1, Math.min(MOST, READ / (SIZE * CAP * BIG * unit))), key = [big, yaw, tilt, ...ends, hero?.x, hero?.z].map((v) => (v ?? 0).toFixed(2)).join(); if (key === this.placed) return; this.placed = key;
    const r = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)), u = new THREE.Vector3(-Math.sin(yaw) * Math.sin(tilt), Math.cos(tilt), -Math.cos(yaw) * Math.sin(tilt)), taken = new Map(), k = BIG * big;
    if (hero) { const x = hero.dot(r), y = hero.dot(u); taken.set(null, { box: [x - 0.06, x + 0.06, y - 0.05, y + 0.12] }); }
    const boxOf = (f, side) => { const a = f.at.dot(r) + side * GAP * k, b = a + side * f.w * k, mid = f.at.dot(u) + (TOP - f.h / 2) * k * Math.cos(tilt), half = (f.h / 2) * k * Math.max(0.3, Math.cos(tilt - LEAN)); return [Math.min(a, b) - CLEAR, Math.max(a, b) + CLEAR, mid - half - CLEAR, mid + half + CLEAR]; };
    const over = (a, b) => a[0] < b[1] && a[1] > b[0] && a[2] < b[3] && a[3] > b[2], put = (f, side, box) => taken.set(f, { side, box });
    // What is in the way of a flag that flies to that side: null if the picture ends there.
    const against = (f, box) => (box[0] < ends[0] || box[1] > ends[1] ? null : [...taken].filter(([o, t]) => o !== f && over(box, t.box)).map(([o]) => o));
    for (const f of this.all) {
      const ways = [1, -1].map((side) => { const box = boxOf(f, side); return { side, box, by: against(f, box) }; }).filter((w) => w.by), free = ways.find((w) => !w.by.length); if (free) { put(f, free.side, free.box); continue; }
      for (const { side, box, by: [o, more] } of ways) { if (!o || more !== undefined) continue; const turned = boxOf(o, -taken.get(o).side); if (over(turned, box) || against(o, turned)?.length !== 0) continue; put(o, -taken.get(o).side, turned); put(f, side, box); break; }
    }
    for (const f of this.all) { const side = taken.get(f)?.side; f.g.visible = !!side; if (!side) continue; f.g.scale.setScalar(k); f.g.rotation.y = yaw; if (f.paper) { f.paper.position.set(side * (f.w / 2 + GAP), TOP - f.h / 2, 0.02); f.paper.rotation.z = side * 0.05; } }
  }
}
