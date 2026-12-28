// Every model on one shelf, for checking the art. gallery.html?show=creatures | letters | objects | terrain, or ?name=newt
import * as THREE from 'three';
import { boil, claySet, setupRenderer } from 'claymation/kit';
import { creatures, objects, terrain } from './models/registry.js';
import * as shelf from './models/shelf.js';

const q = new URLSearchParams(location.search), first = (v) => [].concat(v)[0], show = q.get('show') || 'creatures';
const COLOR = { potion: 13, scroll: 15, wand: 5, gem: 6, ring: 1, amulet: 10, spellbook: 12, armor: 12, weapon: 3, tool: 3, rock: 7, chain: 6 };
const specs = q.get('name') ? [{ kind: 'creature', name: q.get('name'), letter: '@', color: 7 }, { kind: 'corpse', name: q.get('name'), letter: '@', color: 7 }, { kind: 'statue', name: q.get('name'), letter: '@', color: 7 }]
  : show === "corpses" ? ["kitten", "newt", "gnome", "jackal", "x"].flatMap((name) => ["corpse", "statue"].map((kind) => ({ kind, name, letter: "Z", color: 9 })))
  : show === 'letters' ? [..."abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ@ '&;:~]"].map((letter, i) => ({ kind: 'creature', name: `letter ${letter}`, letter, color: [1, 2, 3, 4, 5, 6, 9, 11, 12, 13, 14, 15][i % 12] }))
  : show === 'objects' ? objects.map((d) => ({ kind: 'object', name: first(d.name) || first(d.cls), cls: first(d.cls), color: COLOR[first(d.cls)] ?? 1 }))
  : show === 'sack' ? [{ kind: 'prop', name: 'pocket' }]
  : show === 'terrain' ? terrain.map((d) => ({ kind: 'terrain', sym: first(d.sym), color: 1, name: first(d.sym) }))
  : creatures.map((d) => ({ kind: 'creature', name: first(d.name), letter: '?', color: 7 }));
const cols = +q.get('cols') || Math.ceil(Math.sqrt(specs.length * 1.9)), rows = Math.ceil(specs.length / cols);
const r = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, innerWidth / innerHeight, 0.1, 100);
scene.background = new THREE.Color(0x3a3046); const set = claySet(scene, { light: 'studio', size: Math.max(6, cols * 1.3), backdrop: 0x8f82b0, shadowSize: cols }); setupRenderer(r, set);
r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.setSize(innerWidth, innerHeight, false);
const wide = cols * 1.35, tall = rows * 1.7, dist = Math.max(wide / cam.aspect, tall * 0.95) / 2 / Math.tan(THREE.MathUtils.degToRad(12)) + 1.2;
cam.position.set(0, dist * 0.62, dist * 0.8); cam.lookAt(0, 0.35, 0); cam.updateMatrixWorld(); let left = specs.length;
specs.forEach(async (s, i) => {
  const m = (await shelf.want(s)).clone(), x = (i % cols - (cols - 1) / 2) * 1.35, z = (Math.floor(i / cols) - (rows - 1) / 2) * 1.7; m.position.set(x, 0, z); m.rotation.y += m.userData.facesCamera ? 0 : 0.45; scene.add(m);
  const n = document.createElement('span'), p = new THREE.Vector3(x, 0, z + 0.62).project(cam); n.textContent = s.name; n.style.left = `${(p.x + 1) * 50}%`; n.style.top = `${(1 - p.y) * 50}%`; document.getElementById('names').append(n); left--; document.title = left ? `${left} to go` : 'All models';
});
let f = 0; setInterval(() => { boil(f++); r.render(scene, cam); }, 1000 / 12);
