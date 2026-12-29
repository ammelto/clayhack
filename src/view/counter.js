// The counter in a shop with what the hero owes for on it, each thing with its price on a slip of clay. It is drawn the way the hero's sack is
// (view/sack.js). ui/counter.js decides what is where.
import * as THREE from 'three';
import * as shelf from '../models/shelf.js';
import { PLACE, counterShape } from '../game/bill.js';
import { plaque, wipe } from './plaque.js';
import { SackView } from './sack.js';

export class CounterView extends SackView {
  constructor() { super(); this.slots = {}; this.tags = new THREE.Group(); this.root.add(this.tags); this.canvas.classList.add('counterview'); }
  shapeOf(cols, rows) { return counterShape(cols, rows); }
  static warm() { for (const cols of [2, 3]) shelf.get({ kind: 'prop', name: 'shop-counter', cols, rows: 1 }); }
  // Where the i-th thing lies, and with it its price: `all` is the whole place.
  cell(i, all) { const n = this.bill?.length ?? 0, row = Math.floor(i / this.cols), many = Math.min(this.cols, n - row * this.cols), x = (i % this.cols + (this.cols - many) / 2) * PLACE.w; return all ? { x: x + 0.05, y: row * PLACE.h + 0.02, w: PLACE.w - 0.1, h: PLACE.h - 0.08 } : { x: x + 0.12, y: row * PLACE.h + 0.05, w: PLACE.w - 0.24, h: PLACE.thing }; }
  lay() { const size = `${this.cols}x${this.rows}`; if (size === this.size) return; this.size = size; const put = (m) => { if (this.size !== size) return; this.cloth.clear(); this.cloth.add(m.clone()); this.dirty = true; }, m = shelf.get({ kind: 'prop', name: 'shop-counter', cols: this.cols, rows: this.rows }, put); if (m) put(m); }
  // bill: from game/bill.js. What is used up already lies there pale and flat: it is only there to be paid for.
  lineup(bill, still) {
    this.bill = bill; const loose = bill.map((it, i) => ({ item: { key: it.index, thing: { ...(it.thing || { kind: 'object', name: 'x', cls: 'tool', color: 7 }), ...(it.used && { tint: 0x8c8578 }) } }, ...this.cell(i) })); super.show({ worn: new Map(), loose }, null, still, false);
    wipe(this.tags); this.tags.clear(); bill.forEach((it, i) => { const c = this.cell(i, true), w = PLACE.w - 0.5, p = plaque([{ text: `${it.cost} zm`, head: true }], w, PLACE.tag, { size: 0.36, align: 'center', middle: true, paper: it.used ? '#d9c9b0' : '#f8ecd8' }); p.position.set(this.shape.left + c.x + c.w / 2, -this.shape.grid - c.y - c.h + PLACE.tag / 2 + 0.02, 0.09); p.rotation.z = Math.sin(it.cost * 3.7) * 0.05; this.tags.add(p); });
  }
  want(i, on) { const it = this.items.get(i); if (it) { it.up = on; this.dirty = true; } }
}
