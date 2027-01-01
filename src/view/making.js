// In what order the world on the clay is made. It is the work of one sculptor, though nobody is seen: there is one pair of hands, and they are always somewhere. They do not jump about, and they go from what is large to what is small.
//   - Where a room is found they go round it. The houses go up first. Then the large forms are blocked in, well apart, so that every side of it has something, and when the houses stand the small things are set between them (roundFor).
//   - In a passage they go along beside the hero, and stay on the side they are on for as long as there is something to do there (besideOf).
//   - And while the hero stands still they work at one spot until it is finished (spotFor, nextAt): its ground is worked, the largest thing is made in the middle of it, lesser ones are set against that, a path is laid from its door, and the small things come last, one beside the other. Then they stand back for a moment,
//     and go on with a spot next to it.
// What belongs where is not decided here (diorama.js), nor how each thing is formed (grip.js). crew.js asks for what comes next. No three.js here, so it can be tested alone.
//
// A thing is { x, z, r: how far out it goes, kind }, and the kinds are: 'center' for a column, a stair or a tower, 'home' for a building, 'large', 'path' and 'small'. off: it is not in the picture, or only just: nobody would see it made, so what can be seen comes first. hand: where the hands are, { x, z }.
export const SPAN = 3.6, ROAM = 9;      // how far from the middle of a spot a thing still belongs to it, and how far the hero goes from there before it is left as it is
const PULL = 0.6, FIRST = 0.4, BARER = 0.35, LOOKS = 12, UNSEEN = 14, APART = 0.6, BEHIND = 0.3, TURN = Math.PI * 2, NEXT = 1, RANK = { center: 0, home: 0, large: 1, path: 2, small: 3 };      // how much it counts how far the hands have to go, against how far it is from the hero. How much nearer a column, a stair or a tower seems, and what stands on bare clay. How many spots are weighed up, and how many squares further off one seems that is not in the picture. How much of an even share of the way round lies between two things at the least, and how little behind the hands a thing may be and still be next. How near is right beside
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), least = (list, by) => { let best = null, n = Infinity; for (const o of list) { const m = by(o); if (m < n) { n = m; best = o; } } return best; };
// How much is thought of a thing where several could be next: the sort first, and of large ones how large they are, as far as one would see the difference.
const size = (o) => (o.kind === 'small' || o.kind === 'path' ? 0 : Math.round(o.r * 4)), before = (a, b, at) => RANK[a.kind] - RANK[b.kind] || size(b) - size(a) || far(a, at) - far(b, at);

// Where to begin on a new spot: near the hero, and near where the hands are already. In the middle of it is the largest thing there, whether its turn has come yet or not (there). bare(o): how bare the clay is there, from 0 to 1.
export function spotFor(all, me, hand = null, bare = () => 0, there = all) {
  const cost = (o) => (far(o, me) + (hand ? PULL * far(o, hand) : 0)) * (o.kind === 'center' ? FIRST : 1) + (o.off ? UNSEEN : 0), by = least(all.map((o) => ({ o, n: cost(o) })).sort((a, b) => a.n - b.n).slice(0, LOOKS), ({ o, n }) => n * (1 - BARER * bare(o)))?.o; if (!by) return null;
  const { x, z } = there.filter((o) => far(o, by) <= SPAN && (by.off || !o.off)).sort((a, b) => before(a, b, by))[0]; return { x, z };
}
// What comes next at a spot, or null if it is finished.
export const nextAt = (spot, all, hand = null) => all.filter((o) => far(o, spot) <= SPAN).sort((a, b) => before(a, b, hand || spot))[0] || null;

// Only what can be seen, if there is any of that.
export const inSight = (all) => { const list = all.filter((o) => !o.off); return list.length ? list : all; };

// What comes next round a room with its middle there: the large forms first, and of each sort the next one on the way round. share: into how many parts the way round is divided, and left: how many more of them are to come. Where there are more things than that, some are passed by, so that they go all the way round.
export function roundFor(all, middle, hand, share = 1, left = Infinity) {
  const angle = (o) => Math.atan2(o.z - middle.z, o.x - middle.x), from = angle(hand), on = (o) => { const a = (((angle(o) - from) % TURN) + TURN) % TURN; return a > TURN - BEHIND ? a - TURN : a; };
  const rank = Math.min(...all.map((o) => Math.min(2, RANK[o.kind]))), same = all.filter((o) => Math.min(2, RANK[o.kind]) === rank), apart = same.length > left ? (APART * TURN) / Math.max(1, share) : 0, next = same.filter((o) => on(o) >= apart); return least(next.length ? next : same, next.length ? on : (o) => Math.abs(on(o)));
}
// Those of the small things that are not going to have something larger set down right beside them: what belongs round that waits until it is there. If there are no others, all of them.
export const looseOf = (small, large) => { const list = small.filter((o) => !large.some((b) => far(o, b) < o.r + b.r + NEXT)); return list.length ? list : small; };
// What comes next in a passage.
export const besideOf = (all, me, hand = null) => least(all, (o) => far(o, me) + (hand ? PULL * far(o, hand) : 0));
