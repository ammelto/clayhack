// Every model on one shelf, for checking the art. gallery.html?show=creatures | letters | objects | terrain | effects | decor | scenery | own (&only=mines,crypt&game=7) | lots | hands | sculptors | class | spells, or ?name=newt
// ?show=ranks&hero=tourist is a hero at each of their nine rank titles, for those who grow.
// ?show=fired has creatures next to what the sculptor really made of them, at both sizes. &who=newt,gnome
// ?show=boots is the Kick button's foot in all there is, and ?show=sacks the Bag button's sack at every burden, shut and then open.
// ?show=quiver is the Fire button's quiver with every kind in it, from none of them to all that fit, shut and then open.
// ?show=kin is everybody a player can be: every role in each race, gender and alignment that goes with it. &hero=wizard is only those, &level= and &wear= as for ?show=heroes.
// ?show=ways has the doors and stairs of every part of the dungeon, or those in &syms=S_hcdoor,S_upstair.
// ?show=fixtures has the furniture of every part of the dungeon, or that in &syms=S_altar,S_throne.
// ?show=surfaces has the same shapes from the hands of several sculptors, a row for each: &by=none,tourist,monk,valkyrie (or all)&who=…&stand=hut-red. &grey=1 is all in one grey, &near=2 closer, &side=3 three of them side by side, &back=1 from behind.
// &apart=1.1 puts the rows closer together and looks down on them as the game does; &only=blades is only the objects in that file.
// ?show=outfits puts sets of clothes on every hero, and ?show=worn&hero=knight every single thing there is to wear on one, and ?show=held everything there is to wield.
import { SCULPTORS } from './models/props/hands.js';
import { KINDS, MOST } from './models/props/quiver.js';
import * as THREE from 'three';
import { boil, claySet, setupRenderer } from 'claymation/kit';
import { MARKS } from './models/bodies/marks.js';
import { FLOORS } from './models/form/floor.js';
import { WALLS } from './models/form/wall.js';
import { wornOn } from './game/pack.js';
import { everyone, roleOf } from './game/roles.js';
import { ROLES, nameOf } from './models/form/bespoke.js';
import { useFinish } from './models/form/finish.js';
import { landmark } from './models/form/landmark.js';
import { partsBy } from './view/centers.js';
import { creatures, decor, effects, objects, props, scenery, terrain } from './models/registry.js';
import * as shelf from './models/shelf.js';
import { BITS, LOTS, STYLES, WILD, WORLDS, workOf } from './view/diorama.js';
import { arm } from './view/hands.js';
import { tones } from './view/tablet.js';
import { THEME_NAMES, themeFor } from './view/themes.js';

const WAYS = THEME_NAMES.map((n) => themeFor(n, n)).filter((t, i, l) => t.walls !== 'plain' && l.findIndex((o) => o.walls === t.walls) === i).map((t) => `${t.walls}/${t.wall.toString(16)}/${t.floor.toString(16)}`);
const q = new URLSearchParams(location.search), first = (v) => [].concat(v)[0], show = q.get('show') || 'creatures';
const COLOR = { potion: 13, scroll: 15, wand: 5, gem: 6, ring: 1, amulet: 10, spellbook: 12, armor: 12, weapon: 6, tool: 3, rock: 7, chain: 6, ball: 6 };
const HEROES = ['archeologist', 'barbarian', 'cave dweller', 'healer', 'knight', 'monk', 'cleric', 'rogue', 'ranger', 'samurai', 'tourist', 'valkyrie', 'wizard'], object = (name, color = 3) => ({ kind: 'object', name, cls: /ring$/.test(name) ? 'ring' : /amulet/.test(name) ? 'amulet' : /blindfold|lenses|towel/.test(name) ? 'tool' : 'armor', color });
const OUTFITS = [null, [], [['plate mail'], ['helmet', 6], ['leather gloves'], ['low boots']], [['red dragon scale mail'], ['cloak of protection', 13], ['dwarvish iron helm'], ['x amulet', 6]], [['robe', 1], ['cornuthaum'], ['speed boots'], ['x ring', 1, 'ring1'], ['x ring', 4, 'ring2']], [['Hawaiian shirt'], ['alchemy smock', 15], ['fedora'], ['blindfold']]];
// Whole buildings as they stand on the slab of their place, all their parts set on, in its colour: ?show=lots&kind=mines,garden. With &wild=1 it is what lies about there, and with
// &centers=1 the columns, stairs and towers (view/centers.js) in all three ways of building: &part=1 as far as the second part. &game=7: the tower and the stair of that game.
function lotsOf(kinds) {
  return kinds.flatMap((kind) => { const own = WORLDS[kind], theme = themeFor(kind, kind); if (q.get('centers')) return [...STYLES[kind].map((label, style) => [label, 'column', style]), ['stair', 'winding', 0], ['tower', 'bastion', 0]].map(([label, name, style]) => ({ theme, name: label, lot: partsBy(name, kind, style, +(q.get('game') || 7)).slice(0, +(q.get('part') || 9) + 1).map((p) => ({ ...p, x: 0, z: 0, turn: 0 })) })); if (q.get('wild')) return [...new Set([...WILD[kind], ...own.bits])].map((name) => ({ theme, name, lot: [{ model: name, big: BITS[name][0], x: 0, y: 0, z: 0, turn: 0 }] })); return [...new Set([...own.homes, ...own.more, ...own.great, own.wonder])].flatMap((name) => (LOTS[name].base === 'pillar' ? STYLES[kind].map((label, style) => [label, style]) : [[name, 0]]).map(([label, style]) => { let game = 0, w; do w = workOf({ name }, theme, game++); while (LOTS[name].base === 'pillar' && !w.base.includes(`-${style}-`)); return { theme, name: label, lot: [{ model: w.base, big: w.big, x: 0, y: 0, z: 0, turn: 0 }, ...w.parts] }; })); });
}
async function build({ lot, theme }) {
  const g = new THREE.Group(), { pale, cream } = tones(theme), tint = pale.clone().lerp(cream, 0.14); g.scale.setScalar(+q.get('big') || 0.4);
  for (const { model, big: k, x, y, z, turn } of lot) { const def = scenery.find((d) => d.name === model) || landmark(model), m = (await shelf.want({ kind: def ? 'scenery' : 'decor', name: model })).clone(); let one = !!def?.tint; m.traverse((o) => { if (!o.isMesh || !one) return; one = false; o.material = o.material.clone(); o.material.color.multiply(tint); }); m.scale.setScalar(k); m.position.set(x, y, z); m.rotation.y = turn; g.add(m); }
  return g;
}
const all = q.get('name') ? [{ kind: 'creature', name: q.get('name'), letter: '@', color: 7 }, { kind: 'corpse', name: q.get('name'), letter: '@', color: 7 }, { kind: 'statue', name: q.get('name'), letter: '@', color: 7 }]
  : show === 'ranks' ? [1, 3, 6, 10, 14, 18, 22, 26, 30].map((level) => ({ kind: 'creature', name: q.get('hero') || 'tourist', letter: '@', color: 15, level, label: `Level ${level}` }))
  : show === 'heroes' ? (q.get('levels') || '1,14,30').split(',').flatMap((level) => HEROES.map((name) => ({ kind: 'creature', name, letter: '@', color: 15, level: +level, label: `${name} ${level}`, ...(q.get('wear') && { wears: Object.fromEntries(q.get('wear').split(',').map((n) => [wornOn(object(n)), object(n, n === 'x amulet' ? 6 : 3)])) }) })))
  : show === 'kin' ? everyone().filter((k) => !q.get('hero') || q.get('hero').split(',').includes(roleOf(k.role).model)).filter((k) => !q.get('race') || q.get('race') === k.race).map(({ role, ...kin }) => ({ kind: 'creature', name: roleOf(role).model, letter: '@', color: 15, level: +q.get('level') || 1, kin, label: `${roleOf(role).model} ${kin.race} ${kin.gender} ${kin.align}`, ...(q.get('wear') && { wears: Object.fromEntries(q.get('wear').split(',').map((n) => [wornOn(object(n)), object(n, n === 'x amulet' ? 6 : 3)])) }) }))
  : q.get('names') ? q.get('names').split(',').map((name) => ({ kind: q.get('kind') || 'creature', name, letter: '?', color: +q.get('color') || 7 }))
  : q.get('file') ? creatures.filter((d) => d.file === q.get('file')).map((d) => ({ kind: 'creature', name: first(d.name), letter: '?', color: 7 }))
  : show === "corpses" ? ["kitten", "newt", "gnome", "jackal", "x"].flatMap((name) => ["corpse", "statue"].map((kind) => ({ kind, name, letter: "Z", color: 9 })))
  : show === 'outfits' ? OUTFITS.flatMap((set) => HEROES.map((name) => ({ kind: 'creature', name, letter: '@', color: 15, ...(set && { wears: Object.fromEntries(set.map((t) => [t[2] || wornOn(object(...t)), object(...t)])) }) })))
  : show === 'worn' ? objects.filter((d) => d.file !== 'shields' || !/shield/.test(first(d.name))).flatMap((d) => (/^(armor|suits|shields)$/.test(d.file) && d.name && !/shield/.test(first(d.name)) ? [first(d.name)] : [])).map((n) => ({ kind: 'creature', name: q.get('hero') || 'valkyrie', letter: '@', color: 15, wears: { [wornOn(object(n))]: object(n) }, label: n }))
  : show === 'held' ? objects.filter((d) => new RegExp(q.get('only') || '^(blades|hafted|shot|shields|toolbox)$').test(d.file) && first(d.name)).map((d) => ({ kind: 'creature', name: q.get('hero') || 'valkyrie', letter: '@', color: 15, holds: { [d.file === 'shields' ? 'shield' : 'weapon']: { kind: 'object', name: first(d.name), cls: first(d.cls), color: 6 } }, label: first(d.name) }))
  // Creatures as they are in play, as one of the slain in the trophy building, and as the first of its kind on a floor: ?show=fired&who=newt,gnome
  : show === 'fired' ? (q.get('who') || 'newt,gnome,mind flayer,red dragon,blue dragon,floating eye').split(',').flatMap((name) => [{ kind: 'creature' }, { kind: 'figure', size: 'statue' }, { kind: 'figure', size: 'small' }].map((k) => ({ ...k, name, letter: '?', color: 7, label: `${name}${k.size ? `, ${k.size}` : ''}` })))
  : show === 'surfaces' ? [...(q.get('who') || 'valkyrie,gnome,red dragon').split(',').map((name) => ({ kind: 'creature', name, letter: '@', color: 7, level: +q.get('level') || 10 })), ...(q.get('stand') || 'hut-red').split(',').map((name) => ({ kind: 'scenery', name }))]
  : show === 'letters' ? [..."abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ@ '&;:~]"].map((letter, i) => ({ kind: 'creature', name: `letter ${letter}`, letter, color: [1, 2, 3, 4, 5, 6, 9, 11, 12, 13, 14, 15][i % 12] }))
  : show === 'objects' ? objects.filter((d) => new RegExp(q.get('only') || '.').test(d.file)).map((d) => ({ kind: 'object', name: first(d.name) || first(d.cls), cls: first(d.cls), color: COLOR[first(d.cls)] ?? (/^(blades|hafted|shot)$/.test(d.file) ? 6 : 3) }))
  : show === 'effects' ? effects.flatMap((d) => (/beam|burst|blast|gullet/.test(d.name) ? [9, 1, 15, 12, 5, 10] : [2]).map((color) => ({ kind: 'effect', name: d.name, color })))
  : show === 'hands' ? ['hand-hold', 'hand-pinch', 'hand-carry', 'arm-fore', 'arm-upper', 'hand-set', 'hand-smooth', 'hand-fork', 'hand-brush', 'hand-rib', 'hand-wire'].map((name) => ({ kind: 'prop', name }))
  : show === 'sculptors' ? Object.keys(SCULPTORS).map((by) => ({ kind: 'prop', name: q.get('hand') || 'hand-brush', by, label: by }))
  // What a class builds where it has taken the dungeon over: ?show=holds&who=wizard
  : show === 'holds' ? scenery.filter((d) => d.file === ({ 'cave dweller': 'caveman' }[q.get('who')] || q.get('who') || 'wizard')).map((d) => ({ kind: 'scenery', name: d.name }))
  : show === 'own' ? (q.get('only') || 'mines,cellar,garden,crypt').split(',').flatMap((kind) => ROLES.map((role) => ({ kind: 'scenery', name: nameOf(kind, +(q.get('game') || 1), role) })))
  : show === 'scenery' ? scenery.filter((d) => new RegExp(q.get('only') || '.').test(d.name)).map((d) => ({ kind: 'scenery', name: d.name }))
  : show === 'lots' ? lotsOf((q.get('kind') || 'mines').split(','))
  : show === 'sacks' ? ['carried-sack', 'carried-sack-open'].flatMap((name) => Array.from({ length: 6 }, (_, cols) => ({ kind: 'prop', name, cols, label: `${cols}` })))
  : show === 'boots' ? ['', 'low', 'high', 'iron', 'magic'].map((by) => ({ kind: 'prop', name: 'carried-boots', by, label: by || 'bare' }))
  : show === 'quiver' ? Object.keys(KINDS).filter((k) => new RegExp(q.get('only') || '.').test(k)).flatMap((by) => [1, 2].flatMap((rows) => Array.from({ length: MOST + 1 }, (_, cols) => ({ kind: 'prop', name: 'carried-quiver', by, cols, rows, label: `${by} ${cols}` }))))
  : show === 'class' ? props.filter((d) => new RegExp(q.get('only') || '^class-').test(d.name)).map((d) => ({ kind: 'prop', name: d.name }))
  // ?show=props&only=^belt: things that hang and are looked at from the front, each as big as its place.
  : show === 'props' ? props.filter((d) => new RegExp(q.get('only') || '.').test(d.name)).map((d) => ({ kind: 'prop', name: d.name, cols: +q.get('wide') || 5, rows: +q.get('high') || 3, front: true }))
  : show === 'spells' ? props.filter((d) => /^spell:/.test(d.name)).map((d) => ({ kind: 'prop', name: d.name, label: d.name.slice(6), lift: 0.45 }))
  : show === 'sack' ? [{ kind: 'prop', name: 'pocket' }]
  : show === 'floors' ? Object.keys(MARKS).flatMap((m) => [0, 1, 2].map((variant) => ({ kind: 'terrain', sym: 'S_room', form: `slab/${m}/${q.get('accent') || '4a72c4'}`, variant, name: variant ? '' : m })))
  : show === 'decor' ? [...decor.filter((d) => !d.bed).map((d) => ({ kind: 'decor', name: d.name })), ...WALLS.map((form) => ({ kind: 'terrain', sym: 'S_hwall', form: `${form}/s/head`, variant: 0, name: form })), ...[...FLOORS, ...Object.keys(MARKS).map((m) => `slab/${m}/c8503c`)].map((form) => ({ kind: 'terrain', sym: 'S_room', form, variant: 0, name: form }))]
  : show === 'ways' ? WAYS.flatMap((form) => (q.get('syms') || 'S_hcdoor,S_hodoor,S_ndoor,S_upstair,S_dnstair').split(',').map((sym) => ({ kind: 'terrain', sym, form: `${form}${sym === 'S_ndoor' ? '/h' : ''}`, name: `${form.split('/')[0]} ${sym}` })))
  : show === 'fixtures' ? WAYS.flatMap((form) => (q.get('syms') || 'S_fountain,S_altar,S_throne,S_grave,S_tree').split(',').map((sym) => ({ kind: 'terrain', sym, color: 0x4a72c4, form, name: `${form.split('/')[0]} ${sym}` })))
  : show === 'terrain' ? terrain.map((d) => ({ kind: 'terrain', sym: first(d.sym), color: 1, name: first(d.sym) }))
  : creatures.map((d) => ({ kind: 'creature', name: first(d.name), letter: '?', color: 7 }));
const from = +q.get('from') || 0, front = /^(props|quiver|sacks|boots)$/.test(show), specs = all.slice(from, from + (+q.get('n') || 999));
const cols = +q.get('cols') || (show === 'surfaces' && specs.length) || Math.ceil(Math.sqrt(specs.length * 1.9)), rows = Math.ceil(specs.length / cols);
const r = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, preserveDrawingBuffer: show === 'surfaces' }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, innerWidth / innerHeight, 0.1, 100);
scene.background = new THREE.Color(0x3a3046); const set = claySet(scene, { light: 'studio', size: Math.max(6, cols * 1.3), backdrop: 0x8f82b0, shadowSize: Math.max(cols, rows * 1.5) }); setupRenderer(r, set);
r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.setSize(innerWidth, innerHeight, false);
const big = show === 'class' ? +(q.get('big') || 0.16) : show === 'sculptors' ? 0.3 : 1, wide = cols * 1.25 + 0.2, apart = +q.get('apart') || 1.9, tall = rows * apart * 0.79, dist = Math.max(wide / cam.aspect, tall * 0.86) / 2 / Math.tan(THREE.MathUtils.degToRad(12)) + 0.6;
cam.position.set(0, dist * (show === 'floors' ? 0.75 : 0.42) + 0.3, dist * (show === 'floors' ? 0.66 : 0.9)); if (q.get('apart')) cam.position.set(0, dist * 0.72, dist * 0.72); cam.lookAt(0, q.get('apart') ? 0 : 0.3, 0); if (front) { set.backdrop.visible = false; cam.position.set(0, 0, Math.max(wide / cam.aspect, rows * 1.3) / 2 / Math.tan(THREE.MathUtils.degToRad(12))); cam.lookAt(0, 0, 0); } cam.updateMatrixWorld(); let left = specs.length;
const hands = show === 'surfaces' ? (q.get('by') === 'all' ? ['none', ...HEROES] : (q.get('by') || 'none,tourist,monk,valkyrie').split(',')) : null, side = +q.get('side') || 1, deep = hands && Math.ceil(hands.length / side), eye = hands && new THREE.PerspectiveCamera(20, 1, 0.1, 100);
specs.forEach(async (s, i) => {
  const m = s.lot ? await build(s) : (await shelf.want(s.holds ? { ...s, holds: undefined } : s)).clone(), x = (i % cols - (cols - 1) / 2) * 1.25, z = (Math.floor(i / cols) - (rows - 1) / 2) * apart; m.position.set(x, s.lift || 0, z); if (hands && s.kind === 'scenery') m.scale.setScalar(0.62); if (big !== 1) m.scale.multiplyScalar(big); m.rotation.y += m.userData.facesCamera ? 0 : +(q.get('turn') ?? 0.3); if (q.get('up') && m.userData.flat) { m.rotation.set(1.1, 0, 0); m.position.y += 0.4; } if (front) { m.rotation.set(+q.get('tip') || 0, +q.get('turn') || 0, 0); const b = new THREE.Box3().setFromObject(m, true), v = b.getSize(new THREE.Vector3()), k = 1 / Math.max(v.x, v.y), c = b.getCenter(new THREE.Vector3()).sub(m.position); m.scale.multiplyScalar(k); m.position.set(x, ((rows - 1) / 2 - Math.floor(i / cols)) * 1.3 + 0.05, 0).sub(c.multiplyScalar(k)); } if (s.holds) arm(m, (slot) => s.holds[slot], false); scene.add(m);
  const n = document.createElement('span'), p = (front ? new THREE.Vector3(x, ((rows - 1) / 2 - Math.floor(i / cols)) * 1.3 - 0.5, 0) : new THREE.Vector3(x, 0, z + (q.get('apart') ? 0.42 : 0.5))).project(cam); n.textContent = s.label || s.name; n.style.left = `${(p.x + 1) * 50}%`; n.style.top = `${(1 - p.y) * 50}%`; if (show !== 'surfaces') document.getElementById('names').append(n); left--; document.title = left ? `${left} to go` : 'All models';
});
// One row of the picture for each sculptor: the shapes are there once, and only the hand changes.
if (hands) { document.getElementById('names').textContent = ''; hands.forEach((by, i) => { const n = document.createElement('span'); n.textContent = by === 'none' ? 'plain' : `${by}: ${SCULPTORS[by].finish}`; n.style.transform = 'none'; n.style.left = `${((i % side) + 0.02) / side * 100}%`; n.style.top = `${((Math.floor(i / side) + 0.03) / deep) * 100}%`; document.getElementById('names').append(n); }); }
function rowsOf() {
  const w = innerWidth / side, h = innerHeight / deep, to = q.get('back') ? -1 : 1; r.setScissorTest(true); eye.aspect = w / h; const far = Math.max((cols * 1.25) / eye.aspect, 1.15) / 2 / Math.tan(THREE.MathUtils.degToRad(10)) / (+q.get('near') || 1); eye.position.set(+q.get('x') || 0, far * 0.34 + 0.35, far * 0.94 * to); eye.lookAt(+q.get('x') || 0, +q.get('y') || 0.42, 0); eye.updateProjectionMatrix(); if (to < 0) set.backdrop.visible = false;
  if (q.get('grey')) scene.traverse((o) => { if (o.isMesh && o.geometry.attributes.color && o.parent && !o.userData.grey) { o.userData.grey = true; const c = o.geometry.attributes.color; o.geometry = o.geometry.clone(); o.geometry.attributes.color.array.fill(c.normalized ? 200 : 0.42); o.material.color?.set(0xffffff); } });
  hands.forEach((by, i) => { const x = (i % side) * w, y = innerHeight - h * (Math.floor(i / side) + 1); useFinish(SCULPTORS[by]?.finish); r.setViewport(x, y, w, h); r.setScissor(x, y, w, h); r.render(scene, eye); });
}
let f = 0; setInterval(() => { boil(f++); if (hands) rowsOf(); else r.render(scene, cam); }, 1000 / 12);
