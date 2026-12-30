// Things that can be picked up are formed by hand, like everything else: the outline says what kind it is, and one feature which.
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import tables from '../src/data/tables.json';
import { CLASS_NAMES } from '../src/protocol.js';
import { build, modelKey, objects } from '../src/models/registry.js';
import { loose } from './loose.js';

const first = (v) => [].concat(v)[0], cls = new Map(tables.objects.map(([n, c]) => [n, CLASS_NAMES[c]])), made = objects.map((d) => { const name = first(d.name ?? d.cls), o = build({ kind: 'object', name: first(d.name), cls: first(d.cls), color: 6 }); o.updateMatrixWorld(true); return { d, name, o, box: new THREE.Box3().setFromObject(o, true) }; });
const key = (name) => modelKey({ kind: 'object', name, cls: cls.get(name), color: 6 }), dir = new URL('../src/models/objects/', import.meta.url);
// What it looks like from above, in squares of a sixteenth, with its colours.
const print = (o) => { const at = new Map(), v = new THREE.Vector3(); o.traverse((m) => { if (!m.isMesh) return; const p = m.geometry.attributes.position, c = m.geometry.attributes.color; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); const k = `${Math.round(v.x * 16)},${Math.round(v.z * 16)}`, was = at.get(k); if (!was || was[0] < v.y) at.set(k, [v.y, c.getX(i), c.getY(i), c.getZ(i)]); } }); return at; };
const unlike = (a, b) => { const all = new Set([...a.keys(), ...b.keys()]); let n = 0; for (const k of all) { const p = a.get(k), q = b.get(k); if (!p || !q || Math.abs(p[0] - q[0]) > 0.05 || Math.hypot(p[1] - q[1], p[2] - q[2], p[3] - q[3]) > 0.16) n++; } return n / all.size; };

describe('things to pick up', () => {
  it('are made with the shape rules, and none with the kit they used to be made with', () => { for (const f of readdirSync(dir)) expect([f, /\bpiece\(|\bbench\b|claymation/.test(readFileSync(new URL(f, dir), 'utf8'))]).toEqual([f, false]); });
  it('rest on the floor, within their square', () => {
    const bad = []; for (const { name, box: b } of made) if (b.min.y < -0.03 || b.min.y > 0.03 || Math.max(-b.min.x, b.max.x, -b.min.z, b.max.z) > (/boulder/.test(name) ? 0.5 : 0.47) || b.max.y > (/boulder/.test(name) ? 0.92 : 0.6)) bad.push([name, ...b.min.toArray(), ...b.max.toArray()].map((v) => (v.toFixed ? +v.toFixed(2) : v))); expect(bad).toEqual([]);
  });
  it('have no clay that hangs in the air, and only boots come in two', () => { const bad = []; for (const { name, o } of made) { const l = loose(o); if (l.length > (/boots|shoes/.test(name) ? 1 : 0)) bad.push([name, ...l]); } expect(bad).toEqual([]); }, 60000);
  it('are light enough to lie about in dozens', () => { const heavy = []; for (const { name, o } of made) { let n = 0; o.traverse((m) => { if (m.isMesh) n += m.geometry.attributes.position.count; }); if (n > 6000 || !n) heavy.push([name, n]); } expect(heavy).toEqual([]); });
  // What NetHack tells apart by looking can be told apart here.
  it('have a shape of their own wherever the hero could tell them apart', () => {
    const groups = [['dagger', 'elven dagger', 'orcish dagger', 'silver dagger', 'athame', 'scalpel', 'knife', 'stiletto'], ['short sword', 'elven short sword', 'orcish short sword', 'dwarvish short sword', 'scimitar', 'silver saber', 'broadsword', 'elven broadsword', 'long sword', 'two-handed sword', 'katana', 'tsurugi'], ['spear', 'elven spear', 'orcish spear', 'dwarvish spear', 'silver spear', 'javelin', 'trident'],
      ['arrow', 'elven arrow', 'orcish arrow', 'silver arrow', 'ya', 'crossbow bolt', 'dart'], ['bow', 'elven bow', 'orcish bow', 'yumi', 'crossbow'], ['mace', 'silver mace', 'morning star', 'aklys', 'club', 'flail', 'war hammer'], ['partisan', 'ranseur', 'spetum', 'glaive', 'lance', 'halberd', 'bardiche', 'voulge', 'fauchard', 'guisarme', 'bill-guisarme', 'lucern hammer', 'bec de corbin'],
      ['bullwhip', 'sling', 'rubber hose'], ['low boots', 'iron shoes', 'high boots', 'speed boots'], ['apple', 'orange', 'pear', 'melon'], ['food ration', 'cram ration', 'K-ration', 'C-ration', 'lembas wafer', 'tripe ration', 'tin'], ['large box', 'chest', 'ice box'], ['oil lamp', 'brass lantern', 'tallow candle'], ['skeleton key', 'lock pick']];
    const prints = new Map(made.map(({ d, name, o }) => [name, print(o)])), same = [];
    for (const g of groups) { expect(new Set(g.map((n) => { expect(cls.has(n), n).toBe(true); return key(n); })).size, g[0]).toBe(g.length); g.forEach((a, i) => g.slice(i + 1).forEach((b) => { const n = unlike(prints.get(a), prints.get(b)); if (!(n > 0.2))      // a pole is mostly shaft
         same.push([a, b, +n.toFixed(2)]); })); } expect(same).toEqual([]);
  }, 60000);
  // Anything made of whatever colour NetHack gives it has to show that colour.
  it('show the colour that is all there is to tell them by', () => { for (const c of ['potion', 'ring', 'wand', 'spellbook', 'gem', 'amulet']) { const seen = [1, 2, 4].map((color) => print(build({ kind: 'object', name: 'x', cls: c, color }))); expect([c, unlike(seen[0], seen[1]) > 0.05, unlike(seen[1], seen[2]) > 0.05]).toEqual([c, true, true]); } });
});
