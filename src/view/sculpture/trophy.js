// The whole trophy: the dungeon as a diorama (cave.js), and in the middle of it the building of the hero's class, with the treasure (room/room.js). It is all made from what a finished game leaves behind, and comes out
// the same wherever that is known: here, or from the link that somebody was sent.
import * as THREE from 'three';
import { useFinish } from '../../models/form/finish.js';
import { earned } from '../../game/earned.js';
import { dungeonOf } from '../../game/whole.js';
import { finishOf } from '../sculptor.js';
import { Cave } from './cave.js';
import { hallOf } from './halls/index.js';
import { layoutOf } from './layout.js';
import { planOf } from './room/plan.js';
import { Room } from './room/room.js';

export class Trophy {
  // m: how NetHack ended the game. atlas: the maps, and what happened on them. who: the hero, if the end does not say. scores: the best games on this computer. alone: only that building.
  constructor({ m, atlas, who = null, scores = [], alone = false, changed = () => {} }) {
    const won = (this.won = earned({ m, atlas, who, scores })), seed = won.seed ?? atlas?.seed ?? 0, plan = (this.plan = planOf(won)); this.root = new THREE.Group();
    if (!alone && atlas?.levels.size) { this.layout = layoutOf(dungeonOf({ m, atlas }), atlas, seed, { who: plan.who, high: plan.tall, wide: plan.wide, front: plan.front, back: plan.back, deeds: plan.deeds, land: hallOf(plan.who).land }); this.cave = new Cave(this.layout, { seed, changed }); this.root.add(this.cave.root); }
    this.room = new Room({ won, plan, land: this.layout?.land, cutters: this.cave?.cutters, changed }); this.root.add(this.room.root); const B = this.layout?.box ?? { x0: -plan.wide, x1: plan.wide, z0: plan.back, z1: plan.front }; this.box = new THREE.Box3(new THREE.Vector3(B.x0, -0.6, B.z0), new THREE.Vector3(B.x1, this.layout?.top ?? plan.tall, B.z1));
  }
  // Everything cut coarse, and all that stands in the room. The room comes first, since that is what one looks at first.
  start() { const room = this.room.start(); this.ready = Promise.all([room, this.cave?.start(this.plan.tall)]).then(() => this); this.first = room; return this.ready; }
  look(camera, high) { useFinish(finishOf(this.plan.who || undefined)); const a = this.cave?.look(camera, high), b = this.room.look(camera, high); return a || b; }
  // How bright the lamps are, on every floor and in the treasure room: they show in the dark (view/daylight.js).
  lamps(much) {
    for (const m of [...Object.values(this.room.skins), ...(this.cave ? [...Object.values(this.cave.skins), this.cave.towns.clay, this.cave.towns.glaze] : [])]) { const { warm } = m.userData; warm.full ||= warm.value.clone(); warm.value.copy(warm.full).multiplyScalar(much); }
    this.room.root.traverse((l) => { if (l.isPointLight) l.intensity = (l.userData.full ??= l.intensity) * (0.55 + 0.45 * much); });
  }
  get fine() { return this.room.fine && (this.cave?.fine ?? true); }
  done() { this.gone = true; this.room.done(); this.cave?.done(); this.root.removeFromParent(); }
}
