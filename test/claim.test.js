// What the class of the hero has taken over on a level (view/claim.js), and what each class builds there (view/holds.js, models/scenery).
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Atlas } from '../src/game/atlas.js';
import { GREAT } from '../src/game/feats.js';
import { ROLES } from '../src/game/roles.js';
import { sceneryNamed } from '../src/models/registry.js';
import { DEEDS, SPARE, asOf, dressed, heldAt, holdings, rankOf, stepOf } from '../src/view/claim.js';
import { EDGE } from '../src/view/dig.js';
import { BITS, LOTS, WILD, WORLDS, cityOf, sitesOf, wide, workOf } from '../src/view/diorama.js';
import { HOLDS, RATHER, ROOFS, SIZES, WILDS } from '../src/view/holds.js';
import { dungeonOf } from '../src/game/whole.js';
import { HALLS } from '../src/view/sculpture/halls/index.js';
import { layoutOf } from '../src/view/sculpture/layout.js';
import { restOf } from '../src/view/sculpture/rest.js';
import { jobOf } from '../src/view/sculpture/storey.js';
import { wildsOf } from '../src/view/sculpture/wilds.js';
import { worldOf } from '../src/view/sculpture/world.js';
import { themeFor } from '../src/view/themes.js';
import { GAMES as PLAYED, dungeon } from './dungeon.js';

const KINDS = Object.keys(WORLDS), CLASSES = Object.keys(HOLDS), theme = (kind, seed = 3) => ({ kind, seed }), GAMES = [1, 77, 4242], claims = (who) => Array.from({ length: DEEDS + 1 }, (_, deeds) => ({ who, deeds }));
const spots = []; for (let z = EDGE.z0; z <= EDGE.z1; z += 1.3) for (let x = EDGE.x0; x <= EDGE.x1; x += 1.7) spots.push([x, z]);
const measure = (name) => { const g = sceneryNamed(name).make({}), v = new THREE.Vector3(); let r = 0, tall = 0; g.updateMatrixWorld(true); g.traverse((o) => { const a = o.isMesh && o.geometry.attributes.position; for (let i = 0; a && i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld); r = Math.max(r, Math.hypot(v.x, v.z)); tall = Math.max(tall, v.y); } }); return [r, tall]; };

describe('what a class holds', () => {
  it('is known for every class there is, and is a building for each rank', () => {
    expect(CLASSES.sort()).toEqual(ROLES.map((r) => r.model).sort()); expect(Object.keys(ROOFS).sort()).toEqual(CLASSES);
    for (const h of Object.values(HOLDS)) { for (const n of [...h.homes, h.more, h.flat, h.great, h.wonder]) { expect(sceneryNamed(n), n).toBeTruthy(); expect(SIZES[n], n).toBeTruthy(); } for (const n of h.wild) expect(BITS[n], n).toBeTruthy(); expect(h.wild.some((n) => WILDS[n])).toBe(true); }
    for (const n of Object.keys(RATHER)) expect(Object.values(HOLDS).some((h) => h.wild.includes(n)), n).toBe(true);
    const all = Object.values(HOLDS).flatMap((h) => [...h.homes, h.more, h.flat, h.great, h.wonder]); expect(new Set(all).size).toBe(all.length);
  });
  it('is nothing before the first great deed, and everything after the eighth', () => {
    for (const kind of KINDS) for (const game of GAMES) for (const [x, z] of spots) { expect(heldAt(x, z, theme(kind), game, { who: 'wizard', deeds: 0 })).toBe(false); expect(heldAt(x, z, theme(kind), game, null)).toBe(false); expect(heldAt(x, z, theme(kind), game, { who: 'wizard', deeds: 8 })).toBe(true); }
  });
  it('only ever grows, by about as much each time, and begins with the city', () => {
    for (const kind of ['mines', 'cellar', 'quest']) for (const game of GAMES) {
      let had = new Set(); const T = theme(kind, game % 13); for (const c of claims('tourist')) { const now = new Set(spots.flatMap(([x, z], i) => (heldAt(x, z, T, game, c) ? [i] : []))); for (const i of had) expect(now.has(i)).toBe(true); expect(Math.abs(now.size / spots.length - c.deeds / 8)).toBeLessThan(0.04); had = now; }
      const c = cityOf(T, game); expect(heldAt(c.x, c.z, T, game, { who: 'tourist', deeds: 2 })).toBe(true);
    }
  });
  it('puts a building of the same rank on every lot, that is no larger than the lot', () => {
    for (const who of CLASSES) for (const kind of KINDS) for (const { name, x, z } of sitesOf(theme(kind), 7).slice(0, 160)) {
      const as = asOf({ name, x, z }, theme(kind), 7, { who, deeds: 8 }); if (name === 'pillar') { expect(as).toBe(null); continue; } const [model, k] = as, [r, tall] = SIZES[model], lot = LOTS[name], rank = rankOf(name, kind);
      expect([HOLDS[who][rank]].flat()).toContain(model); expect(r * k).toBeLessThanOrEqual(lot.r + (rank === 'wonder' ? SPARE : 0) + 0.001); expect(tall * k).toBeLessThanOrEqual(lot.tall + 0.001); expect(k, `${who} ${name}`).toBeGreaterThan(0.6);
      const w = workOf({ id: 1, name, x, z, turn: 0, n: 2, as }, theme(kind), 7); expect(w).toMatchObject({ base: model, big: k, parts: [], n: 0, r: lot.r, tall: lot.tall });
    }
  });
  it('makes no wild thing larger than the one it stands for, and leaves paths and rails alone', () => {
    const c = { who: 'ranger', deeds: 8 }, T = theme('mines'); for (const m of [undefined, 'track', 'cave']) { const s = [3, 4, 0, m, 1]; expect(stepOf(s, T, 1, c)).toBe(s); }
    let turned = 0, all = 0; for (const who of CLASSES) for (const kind of KINDS) for (const m of new Set([...WILD[kind], ...WORLDS[kind].bits])) for (let i = 0; i < 6; i++) { const s = [i * 9, i * 3, 0.2, m, 0.8 + i * 0.08], t = stepOf(s, theme(kind), 1, { who, deeds: 8 }); all++; if (t !== s) turned++; expect(wide(t)).toBeLessThanOrEqual(wide(s) + 0.002); expect(BITS[t[3]][2] * t[4]).toBeLessThanOrEqual(BITS[m][2] * s[4] + 0.002); expect(t.slice(0, 3)).toEqual(s.slice(0, 3)); } expect(turned / all).toBeGreaterThan(0.6);
  });
  it('changes nothing that is kept, and gives the same each time', () => {
    const T = theme('mines'), world = { plots: sitesOf(T, 5).slice(0, 30).map((p, id) => ({ id, ...p, n: 0 })), steps: [[5, 5, 0, 'tree', 1], [6, 6, 0]] }, was = JSON.stringify(world), c = { who: 'monk', deeds: 5 }; const a = dressed(world, T, 5, c); expect(JSON.stringify(world)).toBe(was); expect(dressed(world, T, 5, c)).toEqual(a); expect(dressed(world, T, 5, null)).toBe(world); expect(a.plots.some((p) => p.as)).toBe(true); expect(holdings(c)).toContain('peace-mountain'); expect(holdings(null)).toEqual([]);
  });
});

describe('the finished sculpture', () => {
  it('shows the same places as theirs as the game did, by the class and the deeds that a link tells of', () => {
    const g = dungeon(PLAYED.middle), claim = { who: 'tourist', deeds: 3 }, at = (more) => layoutOf(dungeonOf(g), g.atlas, g.atlas.seed, { high: 8, front: 5.8, back: -6, wide: 5.6, land: HALLS.wizard.land, ...more }), l = at(claim), plain = at({ who: 'tourist', deeds: 0 }); let theirs = 0, all = 0;
    for (const s of l.storeys.filter((o) => o.world)) {
      expect(s.world.claim).toEqual(claim); const now = worldOf(jobOf(l, s)), was = worldOf(jobOf(plain, plain.storeys[s.id])), level = !s.half && g.atlas.get(s.level); expect(was.plots.some((p) => p.as)).toBe(false);
      const T = level ? themeFor(level.style, level.name) : s.world; if (level) expect([T.kind, T.seed]).toEqual([s.world.kind, s.world.seed]); expect(now).toEqual(dressed(was, T, g.atlas.seed, claim)); theirs += now.plots.filter((p) => p.as).length; all += now.plots.length;
    } expect(theirs).toBeGreaterThan(0); expect(theirs).toBeLessThan(all);
  }, 60000);
  it('has houses of theirs along the roads wherever their land has come to, and nowhere else', () => {
    const g = dungeon(PLAYED.middle), all = [0, 3, 8].map((deeds) => { const l = layoutOf(dungeonOf(g), g.atlas, g.atlas.seed, { who: 'tourist', deeds, high: 8, front: 5.8, back: -6, wide: 5.6, land: HALLS.tourist.land }); return restOf(l).filter((j) => j.what === 'hill').flatMap((j) => wildsOf(j)).filter((o) => o.plot && o.plot.name !== 'pillar'); });
    // Wells, stones and ruins (sculpture/lore.js) are nobody's. Every house is somebody's: by its model, and by what is said of it.
    const theirs = new Set([HOLDS.tourist.homes, HOLDS.tourist.more, HOLDS.tourist.flat, HOLDS.tourist.great, HOLDS.tourist.wonder].flat()), nobodys = ({ plot: { name, as } }) => as?.[0] === LOTS[name].base, held = ({ plot: { as } }) => !!as && (theirs.has(as[0]) || as[0].startsWith('own:tourist:')), houses = all.map((list) => list.filter((o) => !nobodys(o)));
    const many = houses.map((list) => { for (const o of list) expect(held(o), `${o.plot.name} ${o.plot.as}`).toBe(!!o.who); return list.filter(held).length; }); expect(many[0]).toBe(0); expect(many[1]).toBeGreaterThan(0); expect(many[1]).toBeLessThan(houses[1].length); expect(houses[2].length).toBeGreaterThan(0); expect(many[2]).toBe(houses[2].length);
  }, 60000);
});

describe('the great deeds', () => {
  it('are noted as they are done, once each, in any order, and kept with the game', () => {
    const a = new Atlas(); expect(a.claim).toBe(null); a.hear({ t: 'begun', role: 'Tourist' }); expect(a.claim).toBe(null); for (const id of [11, 14, 11, 2, 16]) a.hear({ t: 'achievement', id, moment: 0 }, {}); expect(a.claim).toEqual({ who: 'tourist', deeds: 2 }); expect(new Atlas(structuredClone(a.save())).claim).toEqual(a.claim);
    const b = new Atlas(); b.hear({ t: 'begun', role: 'Tourist' }); for (const id of [2, 11]) b.hear({ t: 'achievement', id, moment: 0 }, {}); expect(b.claim).toEqual(a.claim); expect(new Atlas({ levels: [] }).claim).toBe(null); expect(GREAT.size).toBe(DEEDS);
  });
});

describe('the sizes in holds.js', () => {
  it.each(Object.entries(HOLDS))('are those the buildings of the %s are modelled in', (_, h) => {
    for (const n of [...h.homes, h.more, h.flat, h.great, h.wonder, ...h.wild.filter((w) => WILDS[w])]) { const [r, tall] = measure(n), [R, T] = SIZES[n] || WILDS[n].slice(1).map((v) => v / WILDS[n][0]); expect(r, n).toBeLessThanOrEqual(R + 0.006); expect(r, n).toBeGreaterThan(R - 0.04); expect(tall, n).toBeLessThanOrEqual(T + 0.006); expect(tall, n).toBeGreaterThan(T - 0.04); }
  }, 60000);
});
