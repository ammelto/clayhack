// Lays the poses of a step side by side, to check by eye how everybody goes (view/gaits.js): in a studio, from the side, on a plain floor with a line for every square.
//   const m = await import('/test/browser-gaits.js'); await m.rows(['hero', 'jackal', 'garter snake'])
// Every row is one of them, from left to right, and its last poses are what the clay does after it has landed. A game must be going on; afterwards it is as it was.
// steps: how many squares. round: from which side, in radians: 0 is from the side it goes past, and a quarter turn is from in front. high: how far down one looks. near: how many squares high a picture is.
// level: the hero's, for how much of their walk they have earned (30 is all of it); a list of them gives a row to each 'hero' in turn.
// riding: the steed. only: these poses. fast: a step begins before the last one is over, this many poses after it.
import * as THREE from 'three';
import { monsters } from '../src/engine/glyphs.js';

let studio = null;
function set() {
  if (studio) return studio; const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }), scene = new THREE.Scene(), sun = new THREE.DirectionalLight(0xfff0dd, 3), floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x9a86ad, roughness: 1 })), lines = new THREE.GridHelper(60, 60, 0x6a5a80, 0x6a5a80);
  r.toneMapping = THREE.ACESFilmicToneMapping; scene.background = new THREE.Color(0x8d7aa2); scene.add(sun, sun.target, floor, lines, new THREE.HemisphereLight(0xcfd8ff, 0x8a6a5a, 1.6)); lines.position.y = 0.002;
  return (studio = { r, scene, sun, lines, camera: new THREE.PerspectiveCamera(24, 1, 0.1, 50) });
}
export async function rows(list, { w = 200, h = 200, steps = 1, after = 3, round = 0, high = 0.3, near = 1.5, riding = null, fast = 3, only = null, level = 30 } = {}) {
  const { stage, actors } = window.clayhack, { r, scene, sun, lines, camera } = set(), me = [...actors.all.values()].find((a) => a.who.hero), home = { ...me.to }, own = me.level, levels = [level].flat(), n = steps * fast + 1 + after, c = document.createElement('canvas'), g = c.getContext('2d'), nap = (ms) => new Promise((f) => setTimeout(f, ms)), log = [];
  const find = (name) => monsters.find((m) => m.name === name); r.setPixelRatio(1); r.setSize(w * 2, h * 2); camera.aspect = w / h; camera.updateProjectionMatrix(); c.width = (only?.length ?? n) * w; c.height = list.length * h; document.getElementById('sheet')?.remove(); const was = stage.hidden, lay = actors.terrain.height; stage.hidden = () => true; actors.terrain.height = () => 0;
  try {
    for (const [row, name] of list.entries()) {
      const hero = name === 'hero', key = hero ? me.who.key : 9100 + row, at = { x: 30, y: 10 }, who = hero ? me.who : { ...find(name), key, id: key, ...(riding && { steed: find(riding) }) };
      if (hero) actors.play([[{ do: 'move', key, far: true, from: home, to: at, who: { ...who, ...at } }]]); else actors.play([[{ do: 'enter', who: { ...who, ...at } }]]);
      const a = actors.all.get(key); for (let i = 0; i < 80 && !(a.me && (!riding || a.steed)); i++) { actors.pose(actors.now + 1 / 12); await nap(60); } let t = actors.now, i = 0, x = at.x, kept = 0; a.facing = a.yaw = Math.PI / 2; if (hero) a.level = levels.length > 1 ? levels.shift() : levels[0]; for (let k = 0; k < 10; k++) actors.pose(t += 1 / 12);
      const shoot = () => {
        const begun = performance.now(); actors.pose(t += 1 / 12); log.push([name, a.limber?.count ?? 0, performance.now() - begun]); const k = i++; if (only && !only.includes(k)) return; const up = a.group.parent; scene.add(a.group); const px = a.group.position.x, pz = a.group.position.z, far = near / 2 / Math.tan((12 * Math.PI) / 180);
        lines.position.set(Math.round(px) - 0.5, 0.002, Math.round(pz) - 0.5); sun.target.position.set(px, 0, pz); sun.position.set(px + 2, 5, pz + 3); camera.position.set(px + Math.sin(round) * Math.cos(high) * far, near * 0.33 + Math.sin(high) * far, pz + Math.cos(round) * Math.cos(high) * far); camera.lookAt(px, near * 0.33, pz);
        r.render(scene, camera); up.add(a.group); g.drawImage(r.domElement, kept++ * w, row * h, w, h);
      };
      for (let s = 0; s < steps; s++) { const from = { x, y: at.y }, to = { x: ++x, y: at.y }; actors.play([[{ do: 'move', key, from, to, who: { ...who, ...to } }]]); for (let j = 0; j < fast; j++) shoot(); } for (let j = 0; j <= after; j++) shoot();
      g.fillStyle = '#fff'; g.font = '14px sans-serif'; g.fillText(hero ? `${name}, level ${a.level}` : name, 6, row * h + 17); if (hero) actors.play([[{ do: 'move', key, far: true, from: { x, y: at.y }, to: home, who: { ...who, ...home } }]]); else actors.play([[{ do: 'exit', key }]]); actors.pose(t += 1 / 12);
    }
  } finally { me.level = own; stage.hidden = was; actors.terrain.height = lay; }
  c.style.cssText = 'position:fixed;inset:0;max-width:100%;max-height:100%;z-index:99;background:#000'; c.id = 'sheet'; document.body.append(c); return list.map((name) => { const l = log.filter((q) => q[0] === name); return `${name}: ${Math.max(...l.map((q) => q[1]))} points, ${Math.max(...l.map((q) => q[2])).toFixed(1)}ms at most, ${(l.reduce((s, q) => s + q[2], 0) / l.length).toFixed(1)}ms`; });
}
