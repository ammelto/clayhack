// How the set gives: tiles that are pressed up as they are found, and decor that is brushed past or shaken. No three.js here, so it can be
// tested alone. Everything here ends, and leaves things as they were: nothing on the set moves unless something has just happened to it.
export const FPS = 12;

// ---- New squares come up out of the clay in a ripple that runs out from the hero, a wall in two pinches: drawn up, it settles, and is drawn up again. It is all in the picture: the game has gone on already.
const FLOOR = [-0.42, -0.17, 0.045, -0.02, 0], WALL = [[0.3, 1.12], [0.68, 0.965], [0.6, 1.06], [1.1, 0.965], [1, 1]], SPEED = 24, LATEST = 0.7;
export const BURIED = -40;      // where things wait until their square comes up: far out of sight
export const delay = (far) => Math.min(LATEST, far / SPEED);      // in seconds
// How a square stands so long after its turn came: { y: how far up or down, tall, wide }, or null once it is at rest.
export function rise(age, wall) {
  const n = Math.floor(age * FPS + 1e-6); if (n >= FLOOR.length) return null; if (n < 0) return { y: BURIED, tall: 1, wide: 1 };
  return wall ? { y: 0, tall: WALL[n][0], wide: WALL[n][1] } : { y: FLOOR[n], tall: 1, wide: 1 };
}

// Meanwhile the clay over it sinks open, and is out of the way before the tile settles: how far, 0 to 1.
const OPEN = [0.14, 0.52, 0.88, 1];
export const opening = (age) => { const n = Math.floor(age * FPS + 1e-6); return n < 0 ? 0 : OPEN[n] ?? 1; };

// ---- A boulder rolls to the next square in the time a step takes, so whoever pushes it stays right behind it. Where nothing has been dug yet the
// clay opens as far as the boulder has come, and is heaped up before it. The heap sinks back once the boulder is there: AFTER is how high it still is, pose by pose.
export const ROLL = 0.25, HEAP = 0.26, AFTER = [0.85, 0.5, 0.2, 0.05];
// How it stands so long after it started: { p: how far along, 0 to 1, open: how far the near side has come down, heap, tail: how far the groove behind it has closed }, or null when it is over.
export function shoving(age) {
  const p = Math.min(1, Math.max(0, age / ROLL)); if (p < 1) return { p, open: Math.min(1, p * 1.5), heap: HEAP * Math.min(1, 0.3 + p), tail: 0 };
  const n = Math.floor((age - ROLL) * FPS + 1e-6); return n < AFTER.length ? { p, open: 1, heap: HEAP * AFTER[n], tail: n / AFTER.length } : null;
}

// ---- What decor does when somebody goes by (`pass`) or the ground shakes (`shake`). Each is a list of poses, one to a twelfth of a second:
// { x, z: leaning about the point it hangs from or stands on, tall: squashed or stretched, up: off its feet }. `at` is how high that point is.
const swing = (...l) => l.map((x) => ({ x: -x })), tilt = (...l) => l.map((z) => ({ z })), give = (...l) => l.map((tall) => ({ tall })), hop = (...l) => l.map((up, i) => ({ up, tall: up ? 1.05 : i ? 0.94 : 0.85 }));
const FLINCH = give(0.62, 0.7, 1.12, 0.94, 1.03), WOBBLE = tilt(0.2, -0.05, -0.16, 0.03, 0.1, -0.02, -0.05), RATTLE = tilt(0.14, -0.12, 0.09, -0.06, 0.03);
export const STIRS = {
  banner: { at: 0.64, pass: swing(0.3, 0.52, 0.22, 0.34, 0.1, 0.16, 0.04), shake: swing(0.2, 0.05, 0.12, 0.02) },
  vines: { at: 0.72, pass: swing(0.14, 0.24, 0.08, 0.14, 0.03), shake: swing(0.1, 0.03, 0.06) },
  mushrooms: { at: 0, pass: FLINCH, shake: FLINCH }, toadstool: { at: 0, pass: FLINCH, shake: FLINCH },
  urn: { at: 0, shake: WOBBLE }, ball: { at: 0, shake: hop(0, 0.12, 0.17, 0.1, 0, 0.03, 0) }, blocks: { at: 0, shake: hop(0, 0.07, 0.05, 0) },
  pennants: { at: 0.62, pass: swing(0.24, 0.42, 0.14, 0.26, 0.06), shake: swing(0.16, 0.04, 0.1) }, cairn: { at: 0, shake: WOBBLE }, shelves: { at: 0.4, shake: FLINCH.slice(2) },
  chains: { at: 0.66, pass: RATTLE.slice(2), shake: RATTLE }, lantern: { at: 0.66, shake: RATTLE }, 'lantern-out': { at: 0.66, shake: RATTLE }, skull: { at: 0.6, shake: RATTLE }, crest: { at: 0.6, shake: RATTLE.slice(2) },
  'trim-shop': { at: 0.7, shake: RATTLE.slice(2) }, 'trim-throne': { at: 0.7, pass: swing(0.12, 0.2, 0.05, 0.1, 0.02), shake: swing(0.1, 0.03, 0.06) },
};
// How one piece stands so long after it was stirred, or null when it is over. `luck`, 0 to 1, makes no two quite alike.
export function stir(model, how, age, luck = 0.5) {
  const s = STIRS[model], poses = s?.[how]; if (!poses) return null; const n = Math.floor((age - luck * 0.12) * FPS + 1e-6); if (n >= poses.length) return null; const p = n < 0 ? {} : poses[n], k = 0.75 + 0.5 * luck, way = luck > 0.5 ? 1 : -1;
  return { at: s.at, x: (p.x || 0) * k, z: (p.z || 0) * k * way, tall: 1 + ((p.tall ?? 1) - 1) * k, up: (p.up || 0) * k };
}

// ---- Flames are made in a few versions and swapped, as an animator would. Which one shows at a given moment: never the same one twice running.
export const TAKES = 3;
export const takeAt = (frame, every = 2) => Math.floor(frame / every);
