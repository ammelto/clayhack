// An open chest, box or bag with its contents in clay. It is drawn the way the hero's sack is (view/sack.js), without places to
// wear things, and with a lid that swings open. ui/box.js decides what is where.
import * as THREE from 'three';
import * as shelf from '../models/shelf.js';
import { boxShape } from '../game/loot.js';
import { SackView } from './sack.js';
import { FPS } from './stage.js';

const POCKET = { chest: 'pocket-wood', box: 'pocket-wood', 'ice-box': 'pocket-ice' }, POUCH = 'pouch';
// How far the lid is turned, a pose at a time, as if by hand between pictures: shut, a peep, over it goes, too far, and back.
const SWING = [[0.12, Math.PI], [0.2, Math.PI * 0.94], [0.28, Math.PI * 0.72], [0.36, Math.PI * 0.4], [0.44, 0], [0.52, -1.42], [0.62, -1.2]], OPEN = -1.32;
const LOOSEN = [[0.1, 0.42, 1.25], [0.2, 0.6, 1.16], [0.3, 1.08, 0.92], [0.4, 0.97, 1.04]];      // a neck: how wide, how tall

export class BoxView extends SackView {
  constructor() { super(); this.slots = {}; this.kind = 'bag'; this.lid = new THREE.Group(); this.root.add(this.lid); this.canvas.classList.add('boxview'); }
  shapeOf(cols, rows) { return boxShape(this.kind, cols, rows); }
  // Have the usual ones ready before they are wanted.
  static warm(cols) { for (const kind of ['chest', 'box', 'bag']) for (const part of ['', '-lid']) shelf.get({ kind: 'prop', name: `open-${kind}${part}`, cols, rows: 4 }); shelf.get({ kind: 'prop', name: 'pocket-wood' }); }
  get hinged() { return this.kind in POCKET; }
  // In the pouch on the belt nothing has a place of its own: things lie in it as they fell. What is pointed at gives one twitch, and then it is still.
  point(key) { this.hover = key; this.since = this.time; }
  wag(t) { return this.kind === POUCH ? [0.1, -0.07, 0.03][Math.max(0, Math.floor((t - this.since) * FPS))] ?? 0 : super.wag(t); }
  // The first thing waits for the lid.
  show(packed, still) { this.late = this.hinged ? 0.46 : 0.28; super.show({ ...packed, worn: new Map() }, null, still, false); if (this.kind === POUCH) packed.loose.forEach((l, i) => { const it = this.items.get(l.item.key); it.lean = Math.sin(i * 2.4 + 0.7) * (l.w === l.h ? 0.5 : 0.17); it.x += Math.sin(i * 3.7) * 0.07; it.y += Math.cos(i * 2.9) * 0.07; }); }
  lay() {
    const size = `${this.kind}:${this.cols}x${this.rows}`; if (size === this.size) return; this.size = size;
    const put = (group, part) => { const add = (m) => { if (this.size !== size) return; group.clear(); group.add(m.clone()); this.dirty = true; }, m = shelf.get({ kind: 'prop', name: `open-${this.kind}${part}`, cols: this.cols, rows: this.rows }, add); if (m) add(m); };
    this.lid.position.set(0, this.hinged ? -0.02 : -0.1, this.hinged ? 0.42 : 0); put(this.cloth, ''); put(this.lid, '-lid');
    if (this.kind === POUCH) { this.lining.clear(); return; }
    const tiles = (m) => { if (this.size !== size) return; this.lining.clear(); for (let y = 0; y < this.rows; y++) for (let x = 0; x < this.cols; x++) { const o = m.clone(); o.position.set(this.shape.left + x + 0.5, -this.shape.grid - y - 0.5, 0.05); o.rotation.z = ((x * 5 + y * 3) & 3) * Math.PI / 2; this.lining.add(o); } this.dirty = true; };
    const t = shelf.get({ kind: 'prop', name: POCKET[this.kind] || 'pocket' }, tiles); if (t) tiles(t);
  }
  swing(t) {
    if (this.hinged) { this.lid.scale.set(1, 1, 1); const r = this.lid.rotation.x = SWING.find(([end]) => t < end)?.[1] ?? OPEN; this.lid.position.z = r > 0 ? 0.42 : -0.95; }      // open, it rests behind the box
    else { const [, w, h] = LOOSEN.find(([end]) => t < end) || [0, 1, 1]; this.lid.rotation.x = 0; this.lid.scale.set(w, h, 1); }
  }
}
