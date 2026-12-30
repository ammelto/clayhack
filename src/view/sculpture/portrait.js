// The left part of the picture of a shared dungeon (view.js, photo): the hero as they were, on a board of the rack in the class, and under them on the next one a slab of clay with who it was cut into it,
// what became of them, and how far they got. The picture is seen very small, in the middle of a chat, so there is little on the slab, in big letters.
import * as THREE from 'three';
import { clay, claySet } from 'claymation/kit';
import { called, deepest, reached } from '../../game/facts.js';
import { fold, plaque, wipe } from '../plaque.js';

const WIDE = 3.4, CARD = 3.02, SIDE = 0.17, LINE = 0.42, PLY = 0.17, UNDER = 0.13, FOV = 14, SOFT = '#7d4c36', WALL = 0x7a6a80, WOOD = 0xb8682c, PAPER = 0xf3e2c4, LONGEST = 3;      // WIDE: how much of the rack is in the picture, and the slab is CARD of that. UNDER: what is seen under the lower board. LONGEST: how many lines the end of a game may take
// A slab with round corners, its face at z = 0.
export function slabOf(w, h, stuff) {
  const r = 0.14, S = new THREE.Shape(); S.moveTo(-w / 2 + r, -h / 2); for (const [x, y, a] of [[w / 2 - r, -h / 2 + r, -Math.PI / 2], [w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, Math.PI / 2], [-w / 2 + r, -h / 2 + r, Math.PI]]) S.absarc(x, y, r, a, a + Math.PI / 2);
  const body = new THREE.Mesh(new THREE.ExtrudeGeometry(S, { depth: 0.1, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 5, curveSegments: 10 }), stuff); body.position.z = -0.151; return body;
}
// What it says. NetHack tells no more than the player lets it, so any of this can be missing.
export function saysOf(f) {
  const far = deepest(f), many = (n) => n.toLocaleString('en'), whole = called(f), end = fold(f.end || '', 21).filter((l) => l.text); if (end.length > LONGEST) { end.length = LONGEST; end[LONGEST - 1] = { text: `${end[LONGEST - 1].text.replace(/[^\p{L}\p{N}]+$/u, '')}...` }; }
  return { who: whole.length > 14 && f.title ? [f.name, `the ${f.title}`] : [whole], end: end.map((l) => l.text), rows: [reached(f) === 'the Elemental Planes' ? ['Depth', 'the Planes'] : far !== null && ['Depth', `${far}`], f.level && ['Level', `${f.level}`], f.points !== null && ['Points', many(f.points)], f.turns !== null && ['Turns', many(f.turns)]].filter(Boolean) };
}
function cardOf(facts) {
  const { who, end, rows } = saysOf(facts), g = new THREE.Group(), lines = (l) => l.map((text) => ({ text })), parts = [[who, 0.42, { size: 0.42, bold: true }], [end, 0.29, { size: 0.28, ink: SOFT }]].filter(([l]) => l.length), high = 0.3 + parts.reduce((s, [l, n]) => s + l.length * n + 0.07, 0) + (rows.length ? rows.length * LINE + 0.05 : 0); let y = high / 2 - 0.14;
  const put = (l, h, how) => { const p = plaque(lines(l), CARD - 2 * SIDE, h, { middle: true, fine: 260, ...how }); p.receiveShadow = false; p.position.set(0, y - h / 2, 0.004); p.renderOrder = 2; g.add(p); };
  g.add(slabOf(CARD - 0.1, high - 0.1, clay(PAPER, { scale: 3, prints: 0.7, detail: 0.7, shine: 0.25, boil: 0 }))); for (const [l, n, how] of parts) { put(l, l.length * n + 0.03, how); y -= l.length * n + 0.07; } y -= 0.05;
  if (rows.length) { put(rows.map((r) => r[0]), rows.length * LINE, { size: 0.34, ink: SOFT }); put(rows.map((r) => r[1]), rows.length * LINE, { size: 0.34, align: 'right', bold: true }); } return { g, high };
}
// facts: from game/facts.js. hero: a model of their own, or null. aspect: how wide the picture is to its height. done() gives back what it took up, but for the hero.
export function portrait(facts, hero, aspect) {
  const scene = new THREE.Scene(), set = claySet(scene, { light: [0xffe2bc, 2.5, [-2.6, 3.4, 5.4], 0xd8d0ff, 0x9a7a88, 1.35, 0xffd0a0, 0.6, 1.08], size: 7, shadowSize: 5 }), high = WIDE / aspect, bottom = -high / 2, { g: card, high: tall } = cardOf(facts), wood = clay(WOOD, { scale: 2, prints: 0.4, detail: 0.8, shine: 0.2, boil: 0 }), stuff = clay(WALL, { scale: 1.2, prints: 0.3, detail: 0.6, shine: 0.1, boil: 0 }); set.backdrop.visible = false;
  const mesh = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; scene.add(o); return o; }, wall = mesh(new THREE.PlaneGeometry(WIDE * 2, high * 2), stuff, 0, 0, -1.05); wall.castShadow = false; const board = (top) => mesh(new THREE.BoxGeometry(WIDE * 1.6, PLY, 1.9), wood, 0, top - PLY / 2, -0.1);
  // The slab leans on the wall a little, and the board over it is as high as it has to be.
  const low = bottom + UNDER + PLY, ledge = low + tall + 0.2 + PLY; board(low); board(ledge); card.traverse((o) => { if (o.isMesh && !o.userData.plaque) o.castShadow = o.receiveShadow = true; }); card.position.set(0, low + tall / 2, 0.72); card.rotation.x = -0.03; scene.add(card);
  if (hero) { const g = new THREE.Group(); g.add(hero); hero.rotation.y = 0.12; g.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(g, true), s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), k = Math.min((WIDE * 0.93) / s.x, (high / 2 - ledge - 0.16) / s.y); hero.position.set(-c.x, -b.min.y, -c.z); g.scale.setScalar(k); g.position.set(0, ledge, 0.2); hero.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); scene.add(g); }
  const off = high / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2)), camera = new THREE.PerspectiveCamera(FOV, aspect, 1, off + 10); camera.position.set(0, ledge + 1.4, off + 0.6); camera.lookAt(0, 0, 0.3);      // from a little over the board, so that it does not hide any feet
  return { scene, camera, done() { wipe(card); scene.traverse((o) => { if (o.isLight) o.dispose?.(); }); for (const o of [...scene.children, ...card.children]) if (o.isMesh && !o.userData.plaque) { o.geometry.dispose(); o.material.dispose(); } } };
}
