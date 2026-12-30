// What somebody comes with covers what is under it: a mask the face, a hood the cheeks, a brim the ears, a helmet and a high collar the hair, and plates the shoulders.
import { describe, expect, it } from 'vitest';
import { BORN, meets, onKin, wearing } from './gear-tools.js';

const PLATE = 0.098, LEVELS = [1, 14, 30], CLOAK = 0x020202, hex = (m) => m && `0x${m.color.toString(16)}`, still = (list) => list.filter((c) => !c.held);
const from = (a, y, up = 0) => { const w = [Math.sin(a) * Math.cos(up), Math.sin(up), Math.cos(a) * Math.cos(up)]; return [[w[0], y + w[1], w[2]], w.map((x) => -x)]; };
const steps = (a, b, n) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));
const born = (role) => BORN.filter(([, r]) => r === role), hood = BORN.filter(([, r]) => r !== 'rogue');

describe('nothing comes through what covers it', () => {
  it.each([...born('rogue').flatMap(([n, r, kin]) => LEVELS.map((l) => [`${n} ${l}`, r, l, kin, 0x9a3b46])), ['ninja', 'ninja', 1, undefined, 0x2f2a3a], ['Master Assassin', 'Master Assassin', 1, undefined, 0x1f1a28]])('the mask of the %s', (_, name, level, kin, mask) => {
    const list = still(wearing(name, level, null, kin)), bad = []; expect(list.some((c) => c.color === mask && c.at === 'head')).toBe(true);
    for (const x of steps(-0.12, 0.12, 9)) for (const h of steps(-0.16, -0.05, 6)) { const [m] = meets(list, [x, onKin(0.66 + h, kin), 1], [0, 0, -1]); if (m && m.color !== mask && m.c.at === 'head' && (h > -0.15 || m.color === list.find((c) => c.at === 'head').color)) bad.push([x.toFixed(2), h.toFixed(2), hex(m)]); }      // the neck of a hood may lie over its lowest corners
    expect(bad).toEqual([]);
  });
  it.each(hood)('the cheeks of the %s, in a hood', (_, role, kin) => {
    for (const level of [1, 30]) {
      const list = still(wearing(role, level, { cloak: 'dwarvish cloak' }, kin)), skin = list.find((c) => c.at === 'head').color, bad = []; expect(list.some((c) => c.color === CLOAK && c.at === 'head')).toBe(true);
      for (const s of [-1, 1]) for (const a of steps(1.15, 2.6, 7)) for (const h of steps(-0.16, -0.105, 4)) { const [m] = meets(list, ...from(s * a, onKin(0.66 + h, kin))); if (m?.color === skin && m.c.at === 'head') bad.push([level, (s * a).toFixed(2), h.toFixed(2)]); }
      expect(bad).toEqual([]);
    }
  });
  it.each(BORN)('the ears of the %s, under a brim', (_, role, kin) => {
    for (const helmet of [null, 'fedora', 'cornuthaum']) for (const level of [1, 14]) {
      const list = still(wearing(role, level, helmet && { helmet }, kin)).filter((c) => c.at === 'head'), skin = list[0].color, bad = []; if (!helmet && role !== 'wizard') continue;
      for (const s of [-1, 1]) for (const z of steps(-0.1, 0, 5)) { let brim; for (const x of steps(0.2, 0.42, 45)) { const [m] = meets(list, [s * x, 2, z], [0, -1, 0]); if (m?.c.as === 'on') brim = 2 - m.at; else if (m?.color === skin && brim && 2 - m.at > brim - 0.012) bad.push([helmet, level, (s * x).toFixed(2), z.toFixed(2)]); } }      // past the edge they are lower than it
      expect(bad).toEqual([]);
    }
  });
  it.each(born('knight'))('the hair of the %s, under the great helm', (_, role, kin) => {
    for (const level of LEVELS) { const list = still(wearing(role, level, null, kin)), hair = 0xc08a4c, bad = []; for (const a of steps(1.1, 3.6, 40)) for (const h of steps(-0.12, 0.08, 12)) { const [m] = meets(list, ...from(a, 0.66 + h)); if (m?.color === hair) bad.push([level, a.toFixed(2), h.toFixed(2)]); } expect(bad).toEqual([]); }
  });
  it.each([['Vlad the Impaler', 0x1f1a28, 0xd1483f], ['Thoth Amon', 0x35303d, 0xe0ac3a], ['vampire leader', 0x1f1a28, 0x4b2f8a], ['Asmodeus', 0x35303d, 0x8a1420], ['Dispater', 0x35303d, 0xe0ac3a]])('the hair of %s, inside the collar', (name, hair, collar) => {
    const list = still(wearing(name, 1)), bad = []; let met = 0; for (const a of steps(Math.PI - 0.9, Math.PI + 0.9, 13)) for (const y of steps(0.5, 0.58, 5)) { const hits = meets(list, ...from(a, y * Math.max(1, name === 'Asmodeus' ? 1.12 : 1))); if (!hits.some((m) => m.color === collar && m.c.at === 'trunk')) continue; met++; if (hits[0].color === hair && hits[0].c.at !== 'trunk') bad.push([a.toFixed(2), y.toFixed(2)]); }
    expect(met).toBeGreaterThan(30); expect(bad).toEqual([]);
  });
  // Seen from above, the plate over each shoulder is one broad piece and not some crumbs of it that show through the sleeve.
  it.each([['ogre leader', 0x8a7a6a], ['dwarf leader', 0x8a94a4], ['dwarf ruler', 0xe0ac3a], ['guard', 0xc4ccd6]])('the shoulder plates of the %s', (name, armor) => {
    const list = still(wearing(name, 1)), wide = Math.max(...list.filter((c) => c.at === 'trunk' && c.color === armor).map((c) => c.box.max.x)), high = Math.max(...list.filter((c) => c.at === 'trunk').map((c) => c.box.max.y));
    const all = []; for (const s of [-1, 1]) { let run = 0, best = 0; for (let x = 0.1 * wide; x < 1.2 * wide; x += 0.005) { const hits = meets(list.filter((c) => !/^head/.test(c.at)), [s * x, high + 0.5, 0], [0, -1, 0]); run = hits[0]?.color === armor && hits.some((m) => /^arm/.test(m.c.at)) ? run + 0.005 : 0; best = Math.max(best, run); } all.push(+best.toFixed(3)); }
    expect(Math.min(...all), `${name} ${all}`).toBeGreaterThan(PLATE);
  });
});
