// What the hero really wears, on a two-legged body. `dressed` changes the body's own options (biped.js), so everything fits
// whoever wears it, and `drape` adds what the options have no word for. A thing looks the same worn as it does in the sack:
// the suits here are the ones objects/suits.js hangs up.
import { clayColor } from '../palette.js';

const GOLD = 0xf2c23c, BONE = 0xf6ecd6, INK = 0x2a2230, CUFF = 0xf6f0e4, STEEL = 0xd9dde4;
export const BELT = 0x6b4a34;

// Ways to mark a suit, given its colour.
export const dark = (c, k = 0.72) => ((((c >> 16) & 255) * k) << 16) | ((((c >> 8) & 255) * k) << 8) | ((c & 255) * k);
const links = (c) => (x, y, z) => (Math.sin(x * 66) * Math.sin(y * 66 + Math.floor(x * 21) * 3) > 0.2 && z > -0.05 ? dark(c) : c);
export const scales = (c) => (x, y) => { const row = Math.floor(y * 16), u = ((x * 13 + (row % 2) * 0.5 + 40) % 1) - 0.5, v = (y * 16) % 1; return u * u * 3.2 + v * v > 0.62 && v > 0.25 ? c : dark(c, 0.76); };
const bands = (c) => (x, y) => (Math.sin(y * 58) > 0.55 ? dark(c) : c), strips = (c) => (x) => (Math.sin(x * 58) > 0.6 ? dark(c) : c);
const studs = (c) => (x, y, z) => (z > 0 && Math.sin(x * 42 + 1.5) > 0.72 && Math.sin(y * 42) > 0.72 ? STEEL : c);
const rings = (c) => (x, y, z) => (z > 0 && Math.abs(Math.hypot((((x + 1) * 11) % 1) - 0.5, (((y + 1) * 11) % 1) - 0.5) - 0.3) < 0.12 ? 0xb8bcc8 : c);
const wraps = (c) => (x, y) => (Math.sin((y + x * 0.2) * 70) > 0.75 ? dark(c, 0.8) : c);

// How each of those is pressed into the clay, for the bodies that are made by the shape rules (marks.js).
const CUT = new Map([[links, 'links'], [scales, 'scales'], [bands, 'bands'], [strips, 'strips'], [studs, 'studs'], [rings, 'rings'], [wraps, 'wraps']]);

// What a hero starts the game in keeps the hero's colours: splint mail is the Samurai's, and ring mail the Knight's.
// Body armour: { coat, mark, shine, plates (true: the same colour), belt, gem, long }. Without a coat it is NetHack's colour.
export const SUITS = {
  'plate mail': { shine: 0.9, plates: true, coat: 0xb8c0cc, gem: GOLD }, 'crystal plate mail': { shine: 1, plates: 0xf0fcff, coat: 0xbfeaf6, gem: 0x8ad4f0 }, 'bronze plate mail': { shine: 0.9, plates: true, coat: 0xc88a44 },
  'splint mail': { mark: strips, shine: 0.8, coat: 0xb8342e, belt: 0x35303d }, 'banded mail': { mark: bands, shine: 0.8 }, 'chain mail': { mark: links, shine: 0.8 }, 'orcish chain mail': { mark: links, coat: 0x6a6870 }, 'scale mail': { mark: scales, shine: 0.8 },
  'elven mithril-coat': { mark: links, shine: 1, coat: 0xd8e8ec, belt: 0x5fae7a, gem: 0x9af0c0, long: true }, 'dwarvish mithril-coat': { mark: links, shine: 1, coat: 0xe4ecfa, belt: 0x4a72c4, gem: GOLD, long: true },
  'studded leather armor': { mark: studs, coat: 0x9a6238 }, 'ring mail': { mark: rings, coat: 0x8f99a8 }, 'orcish ring mail': { mark: rings, coat: 0x6a5a50 }, 'leather armor': { coat: 0xa8703f, plates: 0x8f5a30 },
};
export const HIDE = { gray: 0x9a9aa8, gold: 0xf2c23c, silver: 0xc8d0dc, red: 0xd1402f, white: 0xf6f4f0, orange: 0xf0822c, black: 0x3a3446, blue: 0x3f74d8, green: 0x4fa84a, yellow: 0xf2e04a };
const WORN_SUITS = {
  ...SUITS, 'leather jacket': { coat: 0x7a4c2e, shine: 0.5, zip: 0x93643c },
  ...Object.fromEntries(Object.entries(HIDE).flatMap(([c, coat]) => [[`${c} dragon scale mail`, { coat, mark: scales, shine: 0.9, belt: GOLD, gem: GOLD, spikes: true }], [`${c} dragon scales`, { coat, mark: scales, shine: 0.9 }]])),
};
const dots = (c, list, r) => (x, y, z) => { if (z > 0) for (const [k, a, b] of list) if (Math.hypot(x - a, y - b) < r) return k; return c; };
// What is on a shirt: [colour, across, up]. A Tourist starts in the Hawaiian one, so it is their colours that everybody who wears it has on.
const PRINTS = {
  'Hawaiian shirt': [[0xffdf74, -0.09, 0.36], [0xffdf74, 0.07, 0.4], [0xffdf74, 0.11, 0.26], [0xfaf3e2, -0.12, 0.23], [0xffdf74, 0, 0.21], [0xfaf3e2, -0.01, 0.31]],
  'T-shirt': [[0xd1483f, -0.026, 0.4], [0xd1483f, 0.026, 0.4], [0xd1483f, 0, 0.37], [0xd1483f, 0, 0.35]],
};
const SHIRTS = { 'Hawaiian shirt': [0xe8604f, (c) => dots(c, PRINTS['Hawaiian shirt'], 0.034)], 'T-shirt': [0xf6f4f0, (c) => dots(c, PRINTS['T-shirt'], 0.034)] };
// [colour, what fastens it, its colour]. Those not named here can't be told apart: a gold pin on NetHack's colour.
const CLOAKS = { 'elven cloak': [0x6a7a6a, 0x5fae5a], 'orcish cloak': [0x5a4a44, BONE], 'dwarvish cloak': [0x8a6a4a, 0x3a2a24], 'oilskin cloak': [0xf0c03a, 0x3a3440], 'leather cloak': [0x7a4a2c, STEEL] };
const HATS = {
  fedora: () => ['fedora', 0x8a5a3a, 0x3a2a24], cornuthaum: () => ['cone', 0x4a72c4, GOLD], 'dented pot': () => ['pot', 0x5a5a68], 'dwarvish iron helm': () => ['lamp', 0xe8b03a, 0xfff4c0],
  'elven leather helm': () => ['robin', 0x6a8a4a, 0xd1483f], 'orcish helm': () => ['horned', 0x6a6870, BONE],
};

// Which of what is worn can be seen: { slot: thing }, always in the same order. The slots are game/pack.js's.
const SLOTS = ['helmet', 'eyes', 'amulet', 'body', 'shirt', 'cloak', 'gloves', 'ring1', 'ring2', 'boots'], COVERS = /^(robe|mummy wrapping)$/;
export function seen(worn) {
  const hidden = new Set([worn.body && 'shirt', ...(worn.gloves ? ['ring1', 'ring2'] : []), ...(COVERS.test(worn.cloak?.name) ? ['body', 'shirt'] : [])]);
  return Object.fromEntries(SLOTS.filter((s) => worn[s] && !hidden.has(s)).map((s) => [s, worn[s]]));
}

// A body's options with real clothes on. What the sculptor gave them stays where nothing is worn, except what stands for
// something they really start with and could take off: `real: { slot: options without it }`.
export function dressed(o, worn) {
  const p = Object.assign({ ...o }, ...Object.values(o.real || {})), mine = worn.cloak && worn.cloak.name === o.cloak && worn.cloak.tint == null && !(worn.body && o.robe), { helmet, eyes, amulet, body, shirt, cloak, gloves, boots } = worn, color = (t, own) => t.tint ?? own ?? clayColor(t.color ?? 7), over = p.over = { covered: !!(body || (cloak && !mine) || (shirt && shirt.name !== o.shirt)) };
  if (shirt) { const [own, mark] = SHIRTS[shirt.name] || []; p.bare = false; p.coat = color(shirt, own); p.cloth = shirt.name === o.shirt ? {} : { paint: mark?.(p.coat), dots: PRINTS[shirt.name] }; p.armor = p.badge = p.sash = undefined; if (p.robe) over.vest = true; }
  if (body) {
    const s = WORN_SUITS[body.name] || {}, c = color(body, s.coat); p.bare = false; p.coat = c; p.cloth = { paint: s.mark?.(c), shine: s.shine, cut: CUT.get(s.mark) };
    p.armor = s.plates === true ? c : s.plates; p.belt = s.belt ?? BELT; p.buckle = s.gem; p.sash = p.badge = p.chain = p.collar = undefined; if (p.robe) over.vest = true; Object.assign(over, { spikes: s.spikes, zip: s.zip, long: s.long && c, plates: !!p.armor });
  }
  if (mine) for (const k of o.robe ? ['robe', 'coat', 'sash', 'belt'] : ['cape']) p[k] = o[k];      // the robe or cloak NetHack gives them is the one the sculptor made
  else if (cloak) {
    const c = color(cloak, CLOAKS[cloak.name]?.[0]); p.cape = p.collar = p.quiver = p.badge = undefined;
    if (cloak.name === 'robe') { Object.assign(p, { robe: c, coat: c, bare: false, cloth: {}, belt: GOLD, buckle: undefined, armor: undefined, sash: undefined, badge: undefined }); over.trim = GOLD; }
    else if (cloak.name === 'mummy wrapping') { const w = color(cloak, 0xf0e6cc); Object.assign(p, { robe: undefined, coat: w, legs: w, bare: false, cloth: { paint: wraps(w), cut: 'wraps' }, wrapped: true, belt: undefined, armor: undefined, sash: undefined, badge: undefined }); }
    else if (cloak.name === 'alchemy smock') { over.apron = color(cloak, 0xf6f4f0); p.buckle = p.sash = p.badge = over.zip = undefined; }      // what is under it can't be seen
    else { over.mantle = [c, CLOAKS[cloak.name]?.[1] ?? GOLD]; if (cloak.name === 'dwarvish cloak' && !helmet) { p.hat = ['hood', c]; if (p.hair) p.hair = ['short', p.hair[1]]; } }
  }
  if (body || shirt || (cloak && !mine)) p.sleeves = p.kilt = undefined;
  if (gloves) { p.gloves = color(gloves); p.hand = (p.hand ?? 0.056) * 1.12; over.cuffs = dark(p.gloves); }
  if (boots) { p.boots = over.shafts = color(boots); }
  if (helmet?.name === 'nothing') p.hat = p.hat2 = undefined;      // a head that has to be bare
  else if (helmet && helmet.name === o.helm && helmet.tint == null) p.hat = o.hat;      // theirs from the first day
  else if (helmet) {
    const c = color(helmet), own = HATS[helmet.name]?.(); p.hat = own ? [own[0], helmet.tint ?? own[1], own[2]] : ['helm', c, c]; p.hat2 = undefined;
    if (p.hair && !/^(long|braids|short|fringe)$/.test(p.hair[0])) p.hair = ['short', p.hair[1]];      // or it would stick out through the top
  }
  if (eyes) { if (eyes.name === 'lenses') p.face = { ...p.face, glasses: eyes.tint ?? GOLD }; else { over.band = color(eyes, eyes.name === 'towel' ? 0xf4b04a : INK); p.face = { ...p.face, glasses: undefined }; } }
  if (amulet) { p.chain = undefined; over.gem = color(amulet); }
  over.rings = [[-1, worn.ring1], [1, worn.ring2]].filter(([, t]) => t).map(([s, t]) => [s, color(t)]);
  return p;
}

// Folds down a cloak, below `y`.
export const folds = (c, y) => (px, py, pz) => (Math.sin(Math.atan2(px, -pz) * 13) > 0.8 && py < y ? dark(c, 0.82) : c);

// How far the middle of a belt is from the middle of the body: at the sides, in front and behind.
export function girth(o, { top, mid, W }) {
  const f = o.fat || 0, plain = 0.185 * W, vest = o.over.vest ? 0.27 * W + 0.018 - 0.15 * W * (0.29 / (top + 0.045)) : 0, round = Math.max(plain, vest); if (!f) return { side: round, front: round, back: round };
  return o.robe ? { side: Math.max(round, 0.187 * W * (1 + f * 0.2)), front: Math.max(round, 0.05 + 0.176 * (1 + f * 0.2)), back: Math.max(round, 0.19 * W) } : { side: Math.max(round, 0.18 * W * (1 + f * 0.2)), front: Math.max(round, 0.05 * f + 0.17 * (1 + f * 0.25)), back: round };
}

// The rest of it, on the finished body. `at` is what biped.js worked out: { H, R, r, top, mid, W, hands, joints, shins, waist }.
export function drape(F, o, { H, R, r, top, mid, W, hands, joints, shins, waist }) {
  const { ball, box, rod, cone, coil, ring, sheet, cut, keep, put, both } = F, v = o.over, thick = Math.min(W, 1.25), robed = !!o.robe, cloth = { paint: o.cloth?.paint, shine: o.cloth?.shine };
  const wide = (y) => (robed ? (0.27 - 0.15 * Math.min(1, y / (top + 0.03))) * W + (v.vest ? 0.016 : 0) : (0.205 - 0.075 * Math.min(1, Math.max(0, (y - 0.15) / (top - 0.11)))) * W);      // how far the front of the body is
  const belly = (y) => (!o.fat ? 0 : robed ? 0.05 + 0.18 * (1 + o.fat * 0.2) * Math.sqrt(Math.max(0, 1 - ((y - mid) / 0.17) ** 2)) : 0.05 * o.fat + 0.17 * (1 + o.fat * 0.25) * Math.sqrt(Math.max(0, 1 - ((y - mid + 0.02) / (0.16 * (1 + o.fat * 0.12))) ** 2))), front = (y) => Math.max(wide(y), belly(y));

  if (v.vest) put(o.coat, [keep(cone(0, 0, 0, 0.27 * W + 0.018, 0.12 * W + 0.018, top + 0.045, 0.05), box(0, 0.2 + top / 2, 0, 0.5, top / 2, 0.5, 0.02)), o.fat && ball(0, mid, 0.055, 0.19 * W * (1 + o.fat * 0.2) + 0.012, 0.17, 0.18 * (1 + o.fat * 0.2) + 0.012)], cloth);
  if (v.long && !robed) put(v.long, [cone(0, 0.1, 0, 0.225 * W, 0.17 * W, 0.17, 0.03)], cloth);
  if (v.spikes) {      // out to the sides, clear of hair, a hood and the flaps of a kabuto
    const flaps = o.hat?.[0] === 'kabuto', z = flaps ? 0.04 : o.hair?.[0] === 'braids' ? -0.08 : -0.035;
    put(BONE, both((s) => [0, 1].map((i) => rod([s * (0.205 + i * 0.04) * W, top - 0.025 - i * 0.03, z], [s * (0.295 + i * 0.04) * W, top + (flaps ? 0.045 : 0.07) - i * 0.05, z - 0.02], 0.032, 0.008))), { k: 0.004 });
  }
  if (v.zip) { put(STEEL, [coil([0.2, 0.3, 0.4, top - 0.02].map((y) => [0, y, front(y)]), 0.014)], { shine: 1 }); put(v.zip, both((s) => rod([s * 0.035, top - 0.12, front(top - 0.12)], [s * 0.09 * W, top - 0.01, front(top) - 0.03], 0.03, 0.022))); }
  if (v.trim) put(v.trim, [coil([0.05, 0.09, 0.13, 0.2, 0.27, 0.34, 0.41, top - 0.03].map((y) => [0, y, front(y) + 0.008]), 0.02)], { k: 0.01 });
  // A smock hangs flat, just clear of everything under it. `flat(y)` is its front.
  const tilt = Math.tan(robed ? 0.28 : 0.19), chest = (y) => Math.max(front(y), o.armor ? 0.03 + 0.15 * W * Math.sqrt(Math.max(0, 1 - ((y - mid - 0.03) / 0.15) ** 2)) : 0, o.belt && Math.abs(y - 0.29) < 0.03 ? waist.front + 0.03 : 0, v.long && y < 0.27 ? 0.225 * W : 0);
  const hang = v.apron ? Math.max(...F.many(12, (i) => { const y = 0.13 + (i / 11) * (top - 0.19); return chest(y) + (y - 0.3) * tilt; })) + 0.03 : 0, flat = (y) => hang + 0.024 - (y - 0.3) * tilt;
  if (v.apron) {
    const z = flat(top - 0.075) - 0.022; put(v.apron, [F.at(sheet([[-0.15 * W, -0.17], [0.15 * W, -0.17], [0.13 * W, 0.02], [0.08 * W, top - 0.36], [-0.08 * W, top - 0.36], [-0.13 * W, 0.02]], 0.012), [0, 0.3, hang], { x: -Math.atan(tilt) }),
      coil([[-0.07 * W, top - 0.08, z], [-0.11 * W, top - 0.005, 0.1 * W], [-0.135 * W, top + 0.02, 0], [-0.09 * W, top + 0.02, -0.11 * W], [0, top + 0.015, -0.145 * W], [0.09 * W, top + 0.02, -0.11 * W], [0.135 * W, top + 0.02, 0], [0.11 * W, top - 0.005, 0.1 * W], [0.07 * W, top - 0.08, z]], 0.018)], { k: 0.015 });      // and a loop round the neck
    put(0x9ccb4f, [ball(-0.05, 0.36, flat(0.36) + 0.002, 0.034, 0.034, 0.014), ball(0.07, 0.2, flat(0.2) + 0.002, 0.028, 0.028, 0.014)], { k: 0.004 });
  }
  if (v.mantle) {      // round the shoulders and down the back, open in front
    const [c, pin] = v.mantle, low = (robed ? 0.35 : 0.335) + (o.fat ? 0.015 : 0), foot = robed ? 0 : 0.04, side = o.beard ? 1 : 0;      // wide enough for a belt under it, and down to the hem of a robe
    put(c, [cut(cone(0, foot, -0.015, low * W, (v.vest ? 0.175 : 0.155) * W, top + 0.04 - foot, 0.05), F.at(cone(0, 0, 0, (o.fat ? 0.24 : 0.19) * W, (o.fat ? 0.13 : 0.06) * W, top + 0.02, 0.03), [0, 0, 0.2 * W]), 0.03), ring(0, top - 0.005, 0, 0.125 * W, 0.034)], { k: 0.03, paint: folds(c, top - 0.1) });
    put(pin, [side ? ball(0.135 * W, top - 0.055, 0.125 * W, 0.036) : ball(0, top - 0.02, 0.15 * W, 0.036)], { shine: 1 });      // at the shoulder, for those with a beard
  }
  if (v.cuffs) for (const s of [-1, 1]) { const [x, y, z] = hands[s]; put(v.cuffs, [ball(x - s * 0.045, y + 0.045, z - 0.055, Math.max(0.058 * thick, (o.arm ?? 0.056) * Math.min(1.25, W) * 1.14))], { into: joints[s] }); }
  if (v.shafts) {
    if (robed) put(v.shafts, both((s) => ball(s * 0.1 * W, 0.05, 0.25 * W, 0.075 * thick, 0.05, 0.1)));      // the toes, under the hem
    else for (const s of [-1, 1]) { const into = shins[s]; put(v.shafts, [rod([s * 0.1 * W, 0.05, 0.015], [s * 0.095 * W, 0.12, 0.005], 0.079 * thick, 0.082 * thick)], { into }); put(CUFF, [ring(s * 0.095 * W, 0.145, 0.005, 0.068 * thick, 0.022)], { into }); }
  }
  if (v.gem) {
    const R0 = 0.135 * W + (v.mantle || v.apron ? 0.02 : 0), y = top - (o.beard ? 0.11 : 0.085), L = o.beard?.[0], t = L && Math.min(1, Math.max(0, (H - 0.15 * r - y) / ((0.02 + L * 0.14) * r)));
    const z = Math.max(v.apron ? flat(y) + 0.008 : front(y) + (o.armor ? 0.035 : 0.015), L ? (0.14 + 0.03 * t + 0.095 - 0.065 * t) * r + 0.012 : 0);      // over a smock, and over a beard
    put(GOLD, [ring(0, top - 0.005, 0.01, R0, 0.017), ...(L ? both((s) => coil([[s * R0, top - 0.005, 0.02], [s * 0.115 * W, top - 0.05, v.apron ? Math.max(0.16, flat(top - 0.05)) : 0.16], [s * 0.03, y + 0.03, z]], 0.014)) : [])], { shine: 1 }); put(v.gem, [ball(0, y, z, 0.042, 0.042, 0.026)], { shine: 1 });
  }
  for (const [s, c] of v.rings) { const [x, y, z] = hands[s]; put(GOLD, [ring(x - s * 0.008, y - 0.012, z - 0.012, 0.056 * thick, 0.012)], { shine: 1, into: joints[s] }); put(c, [ball(x - s * 0.008, y - 0.005, z + 0.052 * thick, 0.02)], { shine: 1, into: joints[s] }); }
  if (v.band) { const y = H + 0.035 * r; put(v.band, [keep(ball(0, H, 0, R * 1.13, R * 1.08, R * 1.24), box(0, y, 0, 0.6, 0.052 * r, 0.6, 0.02)), rod([0.02, y, -R * 1.15], [0.1 * r, y - 0.12 * r, -R * 1.35], 0.03, 0.02), rod([-0.02, y, -R * 1.15], [-0.05 * r, y - 0.14 * r, -R * 1.35], 0.03, 0.02)], { k: 0.02 }); }
}
