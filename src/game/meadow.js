// The land on top of the clay block (view/tower.js): grass, a stream, a path, and the way down into the dungeon. It is made
// up for each game from the atlas's own number, so a game always has the same one, and it says nothing about the levels below.
// It is worked out column by column, so that finding a new branch makes the land wider without moving what was there.
// No three.js here, so it can be tested alone. y is up; `height` is measured from the top of the block.
export const dice = (...seeds) => { let a = seeds.reduce((h, s) => Math.imul(h ^ (s + 0x9e3779b9), 0x85ebca6b) ^ (h >>> 13), 0x2545f491); return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const mix = (a, b, t) => a + (b - a) * t, soft = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

export const LANDS = {
  spring: { grass: [0x8ccb52, 0x7fbf4a], leaves: [0x4fa050, 0x62b356, 0x3f9058], crown: 'crown', flowers: [0xfff3d6, 0xf3cd4b, 0xe88fb0] },
  blossom: { grass: [0x9ad06a, 0x8cc45e], leaves: [0xf4a9c4, 0xf7c3d4, 0xe88fb0], crown: 'crown', flowers: [0xffffff, 0xf4a9c4, 0xc9a0f0] },
  autumn: { grass: [0xc3c25a, 0xb5b650], leaves: [0xe8883a, 0xd8563c, 0xf0b23c], crown: 'crown', flowers: [0xf3cd4b, 0xd8604c, 0xfff3d6] },
  pinewood: { grass: [0x7dbf74, 0x70b268], leaves: [0x3c8a62, 0x2f7a5c, 0x4b9a68], crown: 'pine', flowers: [0xffffff, 0x8fb4f0, 0xf3cd4b] },
  parasol: { grass: [0x5fcf86, 0x52c27a], leaves: [0x2f9a50, 0x3aa85a, 0x2f9a50], crown: 'parasol', flowers: [0xf0a030, 0xffffff, 0xd8564a] },
};
export const DOORS = ['cave', 'arch', 'stump', 'steps'];

// `box` is the top of the block: { x0, x1, z0, z1 }, the front at z1. `cols` are the first and last column, each `wide` across,
// the main dungeon being column 0 with its middle at x = 0.
export function meadow(seed, { x0, x1, z0, z1 }, [first, last] = [0, 0], wide = x1 - x0) {
  const roll = dice(seed, 1), between = (a, b) => mix(a, b, roll()), land = Object.keys(LANDS)[Math.floor(roll() * Object.keys(LANDS).length)], look = LANDS[land];
  // The stream runs one way from its spring, the path the other way from the entrance, so that they never cross.
  const flow = roll() < 0.5 ? -1 : 1, door = { x: -flow * between(-0.4, wide * 0.27), z: z1 - between(0.95, 1.35), style: DOORS[Math.floor(roll() * DOORS.length)] };
  const spring = door.x + flow * between(1.3, 2.2), mid = z0 + (z1 - z0) * between(0.24, 0.42), sway = between(0.15, 0.32), beat = between(0.7, 1.3), phase = between(0, 6);
  const streamAt = (x) => mid + sway * Math.sin(x * beat + phase), pond = between(0.42, 0.62), bend = between(0.12, 0.25), lilt = between(0.8, 1.5), turn = between(0, 6);
  const pathAt = (x) => door.z + 0.42 + bend * (Math.sin((x - door.x) * lilt + turn) - Math.sin(turn));
  // How far a place is outside the water, or off the path. Less than 0 is in it.
  const wet = (x, z) => Math.min(Math.hypot((x - spring) / 1.35, z - streamAt(spring)) - pond, (x - spring) * flow > 0 ? Math.abs(z - streamAt(x)) - 0.17 : Infinity);
  const trod = (x, z) => Math.min((door.x - x) * flow > 0 ? Math.abs(z - pathAt(x)) - 0.13 : Infinity, Math.hypot(x - door.x, z - door.z - 0.36) - 0.26);
  const edge = (x, z) => Math.min(x - x0, x1 - x, z - z0, z1 - z), hills = [], things = [];
  for (let c = first; c <= last; c++) { const r = dice(seed, 2, c), n = 2 + Math.floor(r() * 2); for (let i = 0; i < n; i++) hills.push([(c - 0.5 + r()) * wide, mix(z0 + 0.5, z1 - 1.2, r()), mix(0.6, 1.1, r()), mix(0.22, 0.6, r())]); }
  const height = (x, z) => {
    let h = 0.05 + 0.045 * Math.sin(x * 1.3 + phase) * Math.cos(z * 1.7 + turn); for (const [hx, hz, r, tall] of hills) h += tall * Math.exp(-((x - hx) ** 2 + (z - hz) ** 2) / (r * r));
    const w = wet(x, z), flat = soft(0.35, 1.0, Math.hypot(x - door.x, z - door.z)) * soft(0, 0.55, w) * soft(0.1, 0.7, edge(x, z)) * soft(-0.05, 0.4, trod(x, z)); return h * flat - 0.13 * soft(0.05, -0.1, w);
  };
  // The first column first, and each kind of thing with dice of its own: a wider block changes little of what was there.
  for (const c of Array.from({ length: last - first + 1 }, (_, i) => first + i).sort((a, b) => Math.abs(a) - Math.abs(b))) {
    const many = dice(seed, 3, c); let kind = 0; const put = (n, model, room, size, colors, tall = false) => {
      const r = dice(seed, 4, c, kind++), pick = (list) => list[Math.floor(r() * list.length)]; for (let tries = 0, done = 0; done < n && tries < 60; tries++) {
        const x = (c - 0.5 + r()) * wide, z = mix(z0, z1, r()), turn = r() * 6.28, scale = mix(size[0], size[1], r()), color = colors && pick(colors); if (edge(x, z) < 0.24 + room * 0.4 || wet(x, z) < room * 0.7 || trod(x, z) < room * 0.6) continue;
        // Nothing stands in front of the way in, or on it.
        if (Math.hypot(x - door.x, z - door.z) < 0.6 + room || (tall && z > door.z && Math.abs(x - door.x) < 0.9)) continue; if (things.some((t) => Math.hypot(t.x - x, t.z - z) < t.room + room)) continue;
        things.push({ model, x, y: height(x, z), z, turn, scale, room, ...(color !== undefined && { color }) }); done++;
      }
    };
    put(5 + Math.floor(many() * 5), 'tree', 0.36, [0.8, 1.25], look.leaves, true); put(2 + Math.floor(many() * 4), 'bush', 0.24, [0.7, 1.1], look.leaves); put(1 + Math.floor(many() * 3), 'stone', 0.2, [0.22, 0.42]);
    put(Math.floor(many() * 3), 'sheep', 0.26, [0.85, 1.05]); put(Math.floor(many() * 4), 'toadstool', 0.13, [0.4, 0.65]); put(9 + Math.floor(many() * 9), 'flower', 0.09, [0.8, 1.3], look.flowers);
  }
  return { land, look, flow, door, height, wet, trod, streamAt, things };
}
