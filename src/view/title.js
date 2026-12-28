// The title: a clay sign with some of the residents, on its own bit of floor off to the side of the dungeon.
import * as THREE from 'three';
import { hop, squash } from 'claymation/kit';
import * as shelf from '../models/shelf.js';

const X = -60, SIGN = [...'CLAYHACK'], COLORS = [1, 9, 11, 10, 6, 12, 5, 13];
const CAST = [['valkyrie', -0.5, 1.75, 0.15], ['kitten', 0.7, 2.0, -0.35], ['newt', -2.5, 1.9, 0.5], ['gnome', 2.4, 1.65, -0.4], ['floating eye', 3.7, 0.95, -0.35], ['grid bug', -3.8, 1.25, 0.6]];

export class TitleSet {
  constructor(stage) {
    this.stage = stage; this.root = new THREE.Group(); this.root.position.x = X; stage.scene.add(this.root); this.movers = [];
    for (let x = -6; x <= 6; x++) for (let z = -2; z <= 3; z++) this.put({ kind: 'terrain', sym: 'S_room', color: 7, variant: Math.abs(x * 7 + z * 3) % 3 }, (o) => { o.position.set(x, -0.25, z); o.rotation.y = ((x * 5 + z * 11) & 3) * Math.PI / 2; });
    SIGN.forEach((letter, i) => this.put({ kind: 'sign', letter, color: COLORS[i] }, (o) => { const g = new THREE.Group(); o.position.x = -(o.userData.left + o.userData.width / 2); g.add(o); g.position.set((i - 3.5) * 1.13, 0.02, -0.15); g.rotation.x = -0.42; g.rotation.z = Math.sin(i * 2.3) * 0.06; this.movers.push({ o: g, at: i * 0.19, y: 0.02, every: 7, height: 0.35 }); return g; }));
    CAST.forEach(([name, x, z, turn], i) => this.put({ kind: 'creature', name, letter: '@', color: 7 }, (o) => { const g = new THREE.Group(); g.add(o); g.position.set(x, 0, z); g.rotation.y = turn; this.movers.push({ o: g, at: 2.4 + i * 0.7, y: 0, every: 6.5, height: 0.25 }); return g; }));
    stage.onPose.push((t) => { this.now = t; if (this.root.visible || this.stand?.visible) for (const m of this.movers) { const p = (t - m.at) % m.every, h = p >= 0 && p < 0.8 ? hop(p, 0.8, m.height) : { y: 0, s: 1 }; m.o.position.y = m.y + h.y; squash(m.o, h.s); } });
  }
  // One hero on a stand of their own, for choosing who to be.
  choose(name) {
    if (!this.stand) { this.stand = new THREE.Group(); this.stand.position.x = X * 1.5; this.stage.scene.add(this.stand); for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) this.put({ kind: 'terrain', sym: 'S_room', color: 7, variant: Math.abs(x * 7 + z * 3) % 3 }, (o) => { o.position.set(x, -0.25, z); o.rotation.y = ((x * 5 + z * 11) & 3) * Math.PI / 2; }, this.stand); this.who = new THREE.Group(); this.stand.add(this.who); this.turner = { o: this.who, at: 0, y: 0, every: 5, height: 0.3 }; this.movers.push(this.turner); }
    this.root.visible = false; this.stand.visible = true; this.chosen = name; this.stage.wide = 0.75; this.stage.zoom = 0.62; this.stage.look(X * 1.5, 0.1, true); this.stage.torch.position.set(X * 1.5, 2.2, 1.6);
    const dress = (m) => { if (this.chosen !== name) return; this.who.clear(); const o = m.clone(); o.scale.multiplyScalar(1.7); this.who.add(o); this.who.rotation.y = -0.25; this.turner.at = this.now ?? 0; this.stage.dirty = true; }, m = shelf.get({ kind: 'creature', name, letter: '@', color: 7 }, dress); if (m) dress(m);
  }
  async put(spec, place, root = this.root) { const o = (await shelf.want(spec)).clone(); root.add(place(o) || o); this.stage.dirty = true; }
  show() { this.root.visible = true; if (this.stand) this.stand.visible = false; this.stage.zoom = 1; this.stage.aside(0); this.stage.wide = 1.33; this.stage.look(X, 1.1, true); this.stage.torch.position.set(X, 2.6, 3); }
  hide() { this.root.visible = false; if (this.stand) this.stand.visible = false; this.stage.zoom = 1; this.stage.aside(0); this.stage.wide = 1.05; this.stage.dirty = true; }
}
