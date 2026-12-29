// How a thing goes through the air, and what becomes of it where it comes down. Only a picture of what NetHack has already decided. No three.js here, so it
// can be tested alone. view/missiles.js moves the clay.
export const FPS = 12;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), pose = (t) => Math.floor(t * FPS + 1e-6);

// How it turns on the way: 'point' goes point first, 'flat' spins like a plate, and everything else goes head over heels.
export const spinOf = ({ name = '', cls = '' } = {}) => (/arrow|bolt|dart|dagger|knife|spear|javelin|stiletto|athame|trident|lance|^ya$/.test(name) ? 'point' : /shuriken|boomerang|plate|shield/.test(name) || cls === 'coin' ? 'flat' : 'over');
// The mark it leaves in whoever it hits: 'stab', 'cut', 'dent', or null for what is too light and soft to leave one.
export function markOf({ name = '', cls = '', heft = 0 } = {}) {
  if (cls === 'potion' || cls === 'venom') return null; if (spinOf({ name }) === 'point' || name === 'shuriken') return 'stab';
  return cls === 'weapon' && /sword|axe|scimitar|sab(er|re)|katana|blade/.test(name) ? 'cut' : heft >= 10 ? 'dent' : null;
}
// What is left of it when it comes apart: { shell, wet, crown }. shell: what the bits are: 'glass', 'egg' or null. wet: whether what was in it stains the clay.
// inside: the colour of that, as one of NetHack's sixteen, where it is not the colour of the thing.
export function ruinOf({ name = '', cls = '' } = {}) {
  if (cls === 'potion') return { shell: 'glass', wet: true, cork: true }; if (cls === 'venom') return { shell: null, wet: true };
  if (name === 'egg') return { shell: 'egg', wet: true, inside: 11 }; if (name === 'cream pie') return { shell: null, wet: true, inside: 15 }; if (name === 'melon') return { shell: 'egg', wet: true, inside: 1 };
  return { shell: 'glass', wet: false };
}

// ---- In the air. Seconds it takes for so many squares, how high the middle of its way is above a straight line, and how often it turns over.
// What is shot goes fast and flat, and what is heavy does not go high.
export const airtime = (far, shot = false) => (shot ? clamp(0.08 + 0.035 * far, 0.12, 0.42) : clamp(0.17 + 0.065 * far, 0.2, 0.75));
export const lofty = (far, shot = false, heft = 0) => (shot ? 0.03 + 0.015 * far : Math.min(0.95, 0.14 + 0.13 * far) * (heft >= 60 ? 0.6 : 1));
export const turns = (far, spin) => (spin === 'over' ? Math.max(1, Math.round(0.6 + far * 0.32)) : spin === 'flat' ? Math.max(1, Math.round(far * 0.8)) : 0);
export const height = (p, from, to, high) => from + (to - from) * p + 4 * high * p * (1 - p);
// Which way up the way goes there: its slope, for what flies point first.
export const slope = (p, from, to, high, far) => (to - from + 4 * high * (1 - 2 * p)) / Math.max(0.5, far);

// ---- Coming down whole. One entry to a pose: { back: how far short of its place it is, up, tall: squashed or stretched, turn: how much of one more roll is still to go }.
// It strikes the clay short of where it comes to lie, so that the dent it makes can be seen beside it.
export const SHORT = 0.4;
const THUD = [{ back: 1, up: 0, tall: 0.74, turn: 1 }, { back: 0.62, up: 0.13, tall: 1.1, turn: 0.62 }, { back: 0.24, up: 0.09, tall: 1, turn: 0.24 }, { back: 0, up: 0, tall: 0.88, turn: 0 }, { back: 0, up: 0, tall: 1, turn: 0 }];
const HEAVY = [{ back: 1, up: 0, tall: 0.84, turn: 0.3 }, { back: 0.5, up: 0.02, tall: 1.03, turn: 0.14 }, { back: 0, up: 0, tall: 0.95, turn: 0 }, { back: 0, up: 0, tall: 1, turn: 0 }];
const SKID = [{ back: 1, up: 0.02, tall: 1, turn: 0 }, { back: 0.45, up: 0.05, tall: 1, turn: 0 }, { back: 0.1, up: 0, tall: 1, turn: 0 }, { back: 0, up: 0, tall: 1, turn: 0 }];
const LIGHT = [{ back: 1, up: 0, tall: 0.86, turn: 1 }, { back: 0.66, up: 0.17, tall: 1.05, turn: 0.7 }, { back: 0.34, up: 0.14, tall: 1, turn: 0.36 }, { back: 0.08, up: 0, tall: 0.92, turn: 0.06 }, { back: 0, up: 0.03, tall: 1, turn: 0 }, { back: 0, up: 0, tall: 1, turn: 0 }];
const downOf = (spin, heft) => (spin === 'point' ? SKID : heft >= 60 ? HEAVY : heft >= 10 ? THUD : LIGHT);
export const settle = (t, spin, heft) => downOf(spin, heft)[pose(t)] ?? null, settles = (spin, heft) => downOf(spin, heft).length / FPS;
// Off whoever it hit: it stops dead against them, and drops to the floor. gone: how much of the way there is behind it.
const OFF = [{ gone: 0, up: 0, tall: 0.78 }, { gone: 0.18, up: 0.1, tall: 1.06 }, { gone: 0.6, up: 0.06, tall: 1.04 }, { gone: 1, up: 0, tall: 0.8 }, { gone: 1, up: 0, tall: 1 }];
export const drop = (t) => OFF[pose(t)] ?? null, DROPS = OFF.length / FPS;

// ---- Coming apart. The middle of the splash stands up out of the clay and falls back into it.
const CROWN = [[0.55, 0.9], [0.95, 1.25], [1.2, 0.8], [1.3, 0.35], [1.3, 0.1]];
export const crown = (t) => { const c = CROWN[pose(t)]; return c ? { wide: c[0], tall: c[1] } : null; };

const G = 9, chance = (seed, k) => { const v = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
// The bits that fly from a place at height `y` over the floor, when what broke was going (dx, dy): { sort, n, vx, vy, vz, land: seconds until it is down, x, z: where
// that is from the middle, turn, spin, size, lies: seconds it then lies there }. n: which of the shapes of its sort it is.
// `open(x, z)` says whether a bit can come down there. One that would go into a wall falls short of it.
export function burst(ruin, { dx = 0, dy = 0, y = 0.1, seed = 1, open = () => true, few = false } = {}) {
  const l = Math.hypot(dx, dy) || 1, on = Math.hypot(dx, dy) ? 0.55 : 0, out = [], some = (n) => (few ? Math.ceil(n / 2) : n);
  const add = (sort, count, fast, up, size) => { for (let n = 0; n < count; n++) {
    const k = out.length * 7 + 3, a = ((n + chance(seed, k)) / count) * Math.PI * 2 + seed, v = fast * (0.55 + 0.75 * chance(seed, k + 1)), vy = up * (0.6 + 0.7 * chance(seed, k + 2)), land = (vy + Math.sqrt(vy * vy + 2 * G * Math.max(0, y))) / G;
    let x = (Math.cos(a) * v + (dx / l) * on) * land, z = (Math.sin(a) * v + (dy / l) * on) * land; const most = Math.max(Math.abs(x), Math.abs(z)); if (most > 0.44 && !open(x, z)) { x *= 0.4 / most; z *= 0.4 / most; }
    out.push({ sort, n, vx: x / land, vy, vz: z / land, land, x, z, turn: chance(seed, k + 3) * Math.PI * 2, spin: 7 + 9 * chance(seed, k + 4), size: size * (0.8 + 0.5 * chance(seed, k + 5)), lies: 0.55 + 0.6 * chance(seed, k + 6) });
  } };
  if (ruin.shell) add('shard', some(10), 1.35, 2.1, 1); if (ruin.cork) { add('cork', 1, 0.9, 3, 1); add('neck', 1, 0.7, 2.2, 1); } if (ruin.wet) add('drop', some(9), 1.6, 1.9, 1); if (ruin.crumbs) add('crumb', some(ruin.crumbs), 0.95, 1.3, 1);
  return out;
}
// Where a bit is then: { x, y, z, spin, flat, sunk }, or null once it is gone. What was wet is gone as it lands, for its stain is there. The rest lies on the clay
// for a moment and is then taken in, so that nothing is left on a floor that is not really there. flat: it lies.
const SINK = 5;
export function bitAt(b, t, y) {
  if (t < b.land) return { x: b.vx * t, y: Math.max(0, y + b.vy * t - (G / 2) * t * t), z: b.vz * t, spin: b.spin * t, flat: false, sunk: 0 };
  if (b.sort === 'drop') return null; const rest = t - b.land - (b.sort === 'crumb' ? 0.15 : b.lies), s = rest < 0 ? 0 : (pose(rest) + 1) / SINK; return s >= 1 ? null : { x: b.x, y: 0, z: b.z, spin: 0, flat: true, sunk: s };
}
