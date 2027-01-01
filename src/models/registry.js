// Finds or makes the clay model for anything on the map, by name. To add a model, add a file:
//
//   src/models/creatures/jackal.js
//     export default { name: 'jackal', make: (K, spec) => anObject3D };
//
// It faces +z, stands on y = 0, and fits one square (about 1 wide, up to 1.2 tall). name can be a list.
// Creatures are built with src/models/form (figure.js), on one of the bodies in src/models/bodies. For the rest K has THREE and the claymation kit's sd, op, piece and eye.
// Objects can match one item (`name`) or a whole class (`cls`). Terrain matches NetHack's symbol names (`sym`).
// An object that lies on the ground is `flat`, and `yaw` is how far it was turned: the sack shows those from above.
import * as THREE from 'three';
import * as kit from 'claymation/kit';
import { textShape } from 'claymation/text';
import { letterMonster, letterShape } from './letters.js';
import { rankOf } from './late.js';
import { laid, pale } from './bodies/laid.js';
import { kinKey } from './bodies/kin.js';
import { seen } from './bodies/outfit.js';
import { STONE, clayColor } from './palette.js';
import { inKiln } from './form/figure.js';
import { bespoke } from './form/bespoke.js';
import { landmark } from './form/landmark.js';
import { identityOf } from './identity.js';

const load = (files) => Object.entries(files).flatMap(([path, d]) => [].concat(d).map((x) => ({ file: path.replace(/^.*\/|\.js$/g, ''), ...x })));
export const creatures = load(import.meta.glob('./creatures/*.js', { eager: true, import: 'default' }));
export const objects = load(import.meta.glob('./objects/*.js', { eager: true, import: 'default' }));
export const props = load(import.meta.glob('./props/*.js', { eager: true, import: 'default' }));
export const effects = load(import.meta.glob('./effects/*.js', { eager: true, import: 'default' }));
export const decor = load(import.meta.glob('./decor/*.js', { eager: true, import: 'default' }));
export const scenery = load(import.meta.glob('./scenery/*.js', { eager: true, import: 'default' }));
export const terrain = load(import.meta.glob('./terrain/*.js', { eager: true, import: 'default' }));

const byKey = (defs, field) => new Map(defs.flatMap((d) => [].concat(d[field] ?? []).map((k) => [k, d])));
const creatureNames = byKey(creatures, 'name'), propNames = byKey(props, 'name'), decorNames = byKey(decor, 'name'), sceneryNames = byKey(scenery, 'name'), effectNames = byKey(effects, 'name'), objectNames = byKey(objects, 'name'), objectClasses = byKey(objects, 'cls'), terrainSyms = byKey(terrain, 'sym');
export const decorNamed = (name) => decorNames.get(name), propNamed = (name) => propNames.get(name), sceneryNamed = (name) => sceneryNames.get(name) || bespoke(name) || landmark(name);
export const terrainFor = (sym) => terrainSyms.get(sym) || (/trap|pit|hole|mine|web|board|portal|square|teleporter/.test(sym) ? terrainSyms.get('trap') : terrainSyms.get('symbol'));

const K = {
  THREE, kit, sd: kit.sd, op: kit.op, piece: kit.piece, eye: kit.eye, bead: kit.bead, clay: kit.clay,
  letter: (ch, size, r) => letterShape(K, ch, size, r),
  forward: (o, scale = 1) => { const g = new THREE.Group(); o.rotation.y = -Math.PI / 2; o.scale.setScalar(scale); g.add(o); return g; },
};

// A were creature has one name and two shapes, told apart by letter: 'werewolf' is the wolf, 'werewolf@' the person.
const creatureKey = (s) => (creatureNames.has(s.name + s.letter) ? s.name + s.letter : creatureNames.has(s.name) ? s.name : null);

// What of the hero's things can be seen, each called what its model is called: things that look alike in the sack look alike worn.
const outfit = (worn) => Object.entries(seen(Object.fromEntries(Object.entries(worn).filter(([, t]) => t).map(([slot, t]) => [slot, { name: [].concat(objectNames.get(t.name)?.name ?? t.cls)[0], color: t.color, tint: t.tint }]))));

// What a model depends on. Two things with the same key look the same, so they share one sculpt.
//   { kind: 'creature' | 'corpse' | 'statue', name, letter, color }  { kind: 'object', name, cls, color }
//   { kind: 'creature', ..., wears: { helmet: object, ... } }         the hero, in what is really worn (game/pack.js has the slots)
//   { kind: 'figure', name, letter, color, size }                     a creature as the sculptor really made it, for the finished diorama: a 'statue' or a 'small' one (form/figure.js)
//   { kind: 'creature', ..., level }                                  the hero, at that level of experience: those with `grows` have a shape for each rank title
//   { kind: 'creature', ..., kin: { race, gender, align } }           the hero, as the player chose them (bodies/kin.js)
//   { kind: 'terrain', sym, color, variant, form }                    { kind: 'mark', letter, color }
//   { kind: 'sign', letter, color }                                   a letter of the title
//   { kind: 'prop', name, cols, rows }                                the hero's sack and its pockets
//   { kind: 'prop', name, by }                                        by: which kind of it, as what is in the quiver, or which boots
//   { kind: 'decor', name }                                           only for show: src/view/themes.js says where
//   { kind: 'scenery', name }                                         what the sculptors build on the slab: src/view/diorama.js says where. own:…, a building only one game has (form/bespoke.js), or center:…, a part of a column, a stair or a tower (form/landmark.js)
//   { kind: 'effect', name, color }                                   a beam, a bang, a puff of smoke
export function modelKey(s) {
  switch (s.kind) {
    case 'creature': case 'corpse': case 'statue': return `${s.kind}:${creatureKey(s) || `${s.letter}:${s.color}`}${s.level && creatureNames.get(creatureKey(s))?.grows ? `^${rankOf(s.level)}` : ''}${s.kin && creatureNames.get(creatureKey(s))?.grows ? `~${kinKey(s.kin)}` : ''}${s.wears ? `+${outfit(s.wears).map(([slot, t]) => `${slot}=${t.name}:${t.color}:${t.tint ?? ''}`).join('+')}` : ''}`;
    case 'figure': return `figure:${s.size}:${creatureKey(s) || `${s.letter}:${s.color}`}`;
    case 'object': { const d = objectNames.get(s.name); return d ? `object:${[].concat(d.name)[0]}:${s.color}` : `object:${s.cls}:${s.color}`; }
    case 'terrain': { const d = terrainFor(s.sym); return `terrain:${[].concat(d.sym)[0] === 'symbol' ? s.sym : [].concat(d.sym)[0]}:${d.tint ? s.color : ''}:${d.sides ? s.sym : ''}:${s.variant || 0}${s.form ? `:${s.form}` : ''}`; }
    case 'decor': case 'scenery': return `${s.kind}:${s.name}`;
    case 'prop': return `prop:${s.name}:${s.cols || ''}:${s.rows || ''}${s.by ? `:${s.by}` : ''}${s.w ? `:${s.w}x${s.h}` : ''}${s.on ? ':on' : ''}`;
    case 'effect': return `effect:${s.name}:${s.color}`;
    case 'sign': return `sign:${s.letter}:${s.color}`;
    default: return `mark:${s.letter}:${s.color}`;
  }
}
export const hasOwnModel = (name) => creatureNames.has(name);

export function build(s) {
  const spec = { ...s, color: clayColor(s.color ?? 7) };
  let o;
  switch (s.kind) {
    case 'creature': case 'corpse': case 'statue': {
      const d = creatureNames.get(creatureKey(s)); o = d ? d.make(s.wears ? { ...K, wears: Object.fromEntries(outfit(s.wears)) } : K, spec) : letterMonster(K, spec);
      if (s.kind === 'corpse') o = corpse(o); else if (s.kind === 'statue') o = statue(o);
      break;
    }
    case 'figure': { const d = creatureNames.get(creatureKey(s)); o = inKiln(s.size, identityOf(creatureKey(s))?.signature.kind === 'face', () => (d ? d.make(K, spec) : letterMonster(K, spec))); break; }
    case 'object': { const d = objectNames.get(s.name) || objectClasses.get(s.cls) || objectClasses.get('tool'); o = d.make(K, spec); o.userData.flat = !!d.flat; o.userData.yaw = d.yaw || 0; break; }
    case 'decor': o = decorNames.get(s.name).make(K); break;
    case 'scenery': o = sceneryNamed(s.name).make(K); break;
    case 'prop': o = propNames.get(s.name).make(K, s); break;
    case 'effect': o = effectNames.get(s.name).make(K, spec); break;
    case 'terrain': o = terrainFor(s.sym).make(K, { ...spec, variant: s.variant || 0 }); break;
    case 'sign': { const l = textShape(s.letter, { size: 1.25, style: 'puffy', weight: 0.15, depth: 0.34, seed: s.letter.charCodeAt(0) }).letters[0]; o = kit.piece(l.f, l.bounds, spec.color, { detail: 30, seed: s.letter.charCodeAt(0), material: { shine: 0.7 } }); o.userData.width = l.bounds[3] - l.bounds[0]; o.userData.left = l.bounds[0]; break; }
    default: { const { f, bounds } = letterShape(K, s.letter, 0.7, 0.1); o = kit.piece(f, bounds, spec.color, { detail: 26 }); }
  }
  o.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; });
  return o;
}

// Flat on its back, or with its feet in the air, and a little paler (bodies/laid.js). The body itself is in 'lying', for the dents it died with.
function corpse(o) {
  const g = new THREE.Group(), in_ = new THREE.Group(), { at, turn, size } = laid(o); in_.name = 'lying'; in_.add(o);
  in_.quaternion.copy(turn); in_.position.copy(at); in_.scale.setScalar(size); g.add(in_); pale(o);
  return g;
}
function statue(o) {
  const g = new THREE.Group(), stone = kit.clay(STONE, { vertexColors: false, shine: 0.1, scale: 6 });
  o.traverse((m) => { if (m.isMesh) m.material = stone; });
  g.add(o, kit.piece(kit.sd.box(0, 0.06, 0, 0.38, 0.06, 0.34, 0.04), [-0.42, -0.01, -0.38, 0.42, 0.15, 0.38], STONE, { detail: 22 })); o.position.y += 0.1; g.scale.setScalar(0.92);
  return g;
}
