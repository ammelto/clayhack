// "In what direction?" While that is asked, eight arrows of clay come up round the hero, each with the key for it cut into it. They hang a little over the floor, so that they are nobody's to pick up, and are gone once it is answered.
// The arrow that a mouse, a stick or a thumb points at is another colour and stands out. They keep to the eight ways of the map, but the keys on them go by the picture, as the keys themselves do (controls/schemes.js).
import * as THREE from 'three';
import { COLS } from '../protocol.js';
import * as shelf from '../models/shelf.js';
import { DELTA, ahead } from '../ui/controls/schemes.js';
import { TOP } from './dig.js';
import { plaque, wipe } from './plaque.js';

const OUT = 0.92, HIGH = 0.2, THICK = 0.092, UNIT = 0.27, COMES = [0.35, 0.8, 1.12, 1], SLANT = 0.9, PICKED = 1.2, CUT = 0.27, HEAD = 1.9, OVER = 0.14, NEARER = 0.75, MOST = 2.6, LONG = 0.35;      // OUT: how far from the hero. HIGH: over the floor. THICK: how thick one is. UNIT: how big a unit of the model is here. COMES: how big it is in its first poses. SLANT: the slanting ones are smaller. CUT: how big the letter is. HEAD: how high a hero is with a hat on, and what hides an arrow behind them. OVER: how far over clay, or the head of whoever stands behind the hero. NEARER, MOST: how far towards the eye. LONG: how far its ends are from its middle

export class Ways {
  // tall(x, y): how high whoever stands there is, or 0.
  // asked(): { ways, keys }, or null while nothing is asked. ways: which of the eight there are, on the map; keys: the letter for each step, from straight on, or null where there is no keyboard.
  constructor(stage, terrain) {
    Object.assign(this, { stage, terrain }); this.asked = () => null; this.tall = () => 0; this.on = false; this.over = null; this.root = new THREE.Group(); this.root.visible = false; stage.scene.add(this.root); this.signs = '';
    this.arrows = DELTA.map(([x, y], way) => { const all = new THREE.Group(), body = new THREE.Group(), plain = new THREE.Group(), picked = new THREE.Group(), word = new THREE.Group(); all.add(body, word); body.add(plain, picked); body.rotation.y = -way * Math.PI / 4; body.scale.setScalar(UNIT); word.position.y = THICK; this.root.add(all); const far = Math.hypot(x, y); return { way, x: (x / far) * OUT * (far > 1 ? 1.22 : 1), y: (y / far) * OUT * (far > 1 ? 1.22 : 1), all, body, plain, picked, word, made: false }; });
    for (const name of ['aim-arrow', 'aim-arrow-picked']) shelf.get({ kind: 'prop', name });      // so that they are there when they are first needed
  }
  make(a) { if (a.made) return; a.made = true; for (const [into, name] of [[a.plain, 'aim-arrow'], [a.picked, 'aim-arrow-picked']]) { const add = (m) => { into.add(m.clone()); this.stage.dirty = true; }, m = shelf.get({ kind: 'prop', name }, add); if (m) add(m); } }
  // The letters. The camera may have gone round since, and then they are on other arrows.
  sign(keys, facing) {
    const sign = keys ? `${keys.join(' ')} ${facing || 0}` : ''; if (sign === this.signs) return; this.signs = sign;
    for (const a of this.arrows) { wipe(a.word); a.word.clear(); } if (!keys) return;
    keys.forEach((k, step) => { const m = plaque([{ text: k, head: true }], 0.3, 0.3, { size: CUT, align: 'center', middle: true, fine: 260, ink: '#1d0f0a', rim: '#ffd9b0' }); m.rotation.x = -Math.PI / 2; this.arrows[ahead(step, facing)].word.add(m); });
  }
  // Twelve times a second. at: where the hero stands. pointed: the way on the map that a stick or a thumb points to, or null.
  pose(at, pointed) {
    const q = this.asked(); if (!q) { if (this.on) { this.on = this.root.visible = false; this.over = null; this.stage.dirty = true; } return; }
    if (!this.on) { this.on = this.root.visible = true; this.age = 0; } const { stage } = this, back = HEAD - OUT * Math.tan(stage.slope), big = stage.calm ? 1 : COMES[Math.min(this.age++, COMES.length - 1)], lit = pointed ?? this.over; this.sign(q.keys, stage.facing); this.root.position.set(at.x, 0, at.y); this.lit = lit;
    // Each is brought nearer along the line that one sees it by, until it is clear of whoever stands there and of the clay in front, so that it is always in the same place in the picture. Only the one behind the hero
    // would be in the hero's face like that: it goes up over their head. behind: how much it is that one, 0 to 1. far: how far off the eye is. What is nearer is made smaller, to look as big as the rest.
    const { slope, angle } = stage, up = Math.sin(slope), sx = Math.sin(angle) * Math.cos(slope), sz = Math.cos(angle) * Math.cos(slope), eye = stage.camera.position, far = Math.hypot(eye.x - at.x, eye.y, eye.z - at.y);
    for (const a of this.arrows) {
      a.all.visible = q.ways.includes(a.way); if (!a.all.visible) continue; this.make(a); const picked = a.way === lit, [dx, dy] = DELTA[a.way], behind = Math.max(0, Math.min(1, -(a.x * Math.sin(angle) + a.y * Math.cos(angle)) / Math.hypot(a.x, a.y) / 0.15 - 5.4)); a.plain.visible = !picked; a.picked.visible = picked;
      const top = (t) => Math.max(...[-LONG, 0, LONG].map((l) => this.floor(at.x + a.x + sx * t + Math.sin(angle) * l, at.y + a.y + sz * t + Math.cos(angle) * l))); let t = NEARER, y = HIGH + up * t;
      if (behind) { const who = this.tall(at.x + dx, at.y + dy); y = Math.max(y, top(t) + OVER, (back + up * t) * behind, who && (who + OVER) * behind); } else while (t < MOST && y < top(t) + OVER) { t += 0.15; y = HIGH + up * t; }
      a.all.position.set(a.x + sx * t, y + (picked ? 0.05 : 0), a.y + sz * t); a.all.scale.setScalar(big * (a.way % 2 ? SLANT : 1) * (picked ? PICKED : 1) * Math.min(1, (far - t) / (far - NEARER))); a.word.rotation.y = angle;
    }
    stage.dirty = true;
  }
  // How high it is there: the floor, the top of a wall, or the clay that has not been dug. On the near side of a room that is drawn up over the wall, which is cut low (dig.js).
  floor(x, y) { const { terrain: t } = this, X = Math.round(x), Y = Math.round(y), wall = t.raised(Y * COLS + X), high = t.height(X, Y); return wall ? (t.low(X, Y) ? TOP : 0.88 + t.course(X, Y)) : t.clay(X, Y) > 0 ? TOP : Math.max(0, high); }
  // The arrow under a point of the window, or null.
  hit(x, y) { if (!this.on) return null; const ray = this.stage.rayAt(x, y); let best = null, near = Infinity; for (const a of this.arrows) if (a.all.visible) for (const h of ray.intersectObject(a.body, true)) if (h.distance < near) { near = h.distance; best = a.way; } return best; }
  // The square that this arrow points to.
  square(x, y) { const way = this.hit(x, y); return way === null ? null : { x: this.root.position.x + DELTA[way][0], y: this.root.position.z + DELTA[way][1] }; }
  hover(x, y) { const way = this.hit(x, y); if (way !== this.over) { this.over = way; this.stage.dirty = true; } return way !== null; }
}
