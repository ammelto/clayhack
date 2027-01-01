// What there is to see while the title is being made: a lump of clay on a board, which turns into a pot as more and more of the title is there. It is thrown on a wheel, by hands that nobody sees, and when all is ready it is lifted away
// on its board, out of the picture, and the title is behind it. So nobody sees the title before all of it is there (veil in view/title.js).
// The lump is part of the page itself (index.html, just what potAt(0, 0) gives), to be there from the first moment on. This runs before the game is there (start.js) and has to stay small: nothing big may be imported here.
const { PI, abs, cos, max, min, sin } = Math, FPS = 12, EASE = 0.3, MOST = 0.4, LAST = 3, LIFT = 4, SPIN = 0.52;      // EASE, MOST: how much of what is still to go it goes in one pose, and how far at the most, in stages. LAST, LIFT: in how many poses it is finished, and is gone. SPIN: how far the wheel turns in one pose
// The stages: how high it is, how wide from the foot to the top, how far it is open, and how uneven it still is. The foot is where the wall begins, and the clay that goes up into the wall is missing at the sides.
const STAGES = [
  { high: 55, wide: [47, 53, 55, 55, 52, 47, 39, 27], open: 0, rough: 1 },            // a lump, just put down
  { high: 50, wide: [52, 55, 56, 55, 52, 47, 39, 28], open: 0, rough: 0.35 },         // centred
  { high: 49, wide: [55, 57, 58, 57, 56, 54, 51, 46], open: 0.5, rough: 0.2 },        // opened with the thumbs
  { high: 68, wide: [51, 52, 52, 51, 50, 49, 48, 47], open: 0.8, rough: 0.16 },       // the wall pulled up
  { high: 92, wide: [44, 45, 46, 46, 45, 44, 43, 42], open: 0.84, rough: 0.12 },      // and up again
  { high: 98, wide: [37, 45, 51, 52, 49, 43, 37, 36], open: 0.86, rough: 0.08 },      // a belly, pushed out from within
  { high: 102, wide: [34, 45, 53, 55, 50, 39, 30, 37], open: 0.86, rough: 0.05 },     // the neck drawn in, and the lip laid over
];
export const DONE = STAGES.length - 1;
const LEVELS = STAGES[0].wide.length - 1, FLAT = 0.19, n = (v) => +v.toFixed(1), mix = (a, b, k) => a + (b - a) * k;      // FLAT: how flat a circle looks from where one sees it
export function shapeAt(s) { const i = min(DONE - 1, Math.floor(max(0, s))), k = min(1, max(0, s) - i), [a, b] = [STAGES[i], STAGES[i + 1]]; return { high: mix(a.high, b.high, k), wide: a.wide.map((w, j) => mix(w, b.wide[j], k)), open: mix(a.open, b.open, k), rough: mix(a.rough, b.rough, k) }; }
// A smooth line through points.
const through = (p) => p.slice(1).map((b, i) => { const a = p[i], z = p[i - 1] || a, c = p[i + 2] || b; return `C${[a[0] + (b[0] - z[0]) / 6, a[1] + (b[1] - z[1]) / 6, b[0] - (c[0] - a[0]) / 6, b[1] - (c[1] - a[1]) / 6, ...b].map(n).join(' ')}`; }).join('');
// The inside of the drawing (an svg from -100 to 100 and from -130 to 40): s is how far it has got, in stages, and turn how far the wheel has turned.
export function potAt(s, turn) {
  const { high, wide, open, rough } = shapeAt(s), bump = (a, t) => 1 + rough * (0.05 * sin(2 * a + 5 * t + 0.6) + 0.035 * sin(3 * a - 7 * t)), side = (to) => wide.map((w, i) => { const t = i / LEVELS; return [to * w * bump(turn + (to > 0 ? 0 : PI), t), -high * t]; });
  const left = side(-1), right = side(1), [lx, ly] = left[LEVELS], [rx] = right[LEVELS], r = (rx - lx) / 2, mid = (rx + lx) / 2, foot = (right[0][0] - left[0][0]) / 2, shut = max(0, 1 - open * 2.5), cap = ly - r * mix(FLAT, 0.25, shut) * 1.33, inset = r * 0.5 * shut;      // shut: where it is not open yet, the top goes on as round as the sides
  const body = `M${n(lx)} ${n(ly)}C${n(lx + inset)} ${n(cap)} ${n(rx - inset)} ${n(cap)} ${n(rx)} ${n(ly)}${through([...right].reverse())}A${n(foot)} ${n(foot * FLAT)} 0 0 1 ${n(left[0][0])} 0${through(left)}Z`;
  const at = (t) => { const f = min(LEVELS - 1e-6, max(0, t * LEVELS)), i = Math.floor(f); return [mix(left[i][0], left[i + 1][0], f - i), mix(right[i][0], right[i + 1][0], f - i)]; };
  // What the fingers leave: one long groove that winds up the wall, which seems to climb as it turns. And where a thumb was, which comes round.
  const wet = min(1, s), rings = [], marks = []; for (let i = 0; i < 7; i++) { const t = (i + ((turn / (2 * PI)) % 1)) / 7; if (t < 0.06 || t > 0.94) continue; const [a] = at(t), [, b] = at(t + 1 / 14), q = (b - a) / 2, y = -high * t; rings.push(`M${n(a + 1.5)} ${n(y)}A${n(q)} ${n(q * FLAT)} 0 0 0 ${n(b - 1.5)} ${n(y - high / 14)}`); }
  for (const [a, t, big] of [[0.5, 0.34, 9], [2.7, 0.62, 8], [4.4, 0.22, 7]]) { const c = cos(a + turn); if (c < 0.1) continue; const [p, q] = at(t); const x = (p + q) / 2 + ((q - p) / 2) * 0.9 * sin(a + turn), y = -high * t + ((q - p) / 2) * FLAT * c, dent = (dy, hue, k) => `<ellipse cx="${n(x)}" cy="${n(y + dy)}" rx="${n(big * c)}" ry="${n(big * 0.7)}" fill="${hue}" opacity="${(k * (0.35 + 0.65 * rough)).toFixed(2)}"/>`; marks.push(dent(1.6, '#f0b083', 0.5) + dent(0, '#8f4a29', 0.6)); }
  const mouth = open > 0.02 ? `<ellipse cx="${n(mid)}" cy="${n(ly)}" rx="${n(r)}" ry="${n(r * FLAT)}" fill="#e2a070"/><ellipse cx="${n(mid)}" cy="${n(ly + 0.6)}" rx="${n(r * open)}" ry="${n(r * FLAT * open)}" fill="url(#deep)"/>` : '';
  return `<path d="${body}" fill="url(#clay)"/><clipPath id="wall"><path d="${body}"/></clipPath><g clip-path="url(#wall)"><path d="${rings.join('')}" fill="none" stroke="#6d3318" stroke-width="2.4" opacity="${n(0.3 * wet)}"/>${marks.join('')}</g>${mouth}`;
}

// ---- on the page ----
const $ = (id) => globalThis.document?.getElementById(id), calm = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
let on = !!$('kneading'), goal = 0, now = 0, turn = 0, timer = 0, gone = [], ending = 0;      // ending: how many poses are left until it is lifted
const draw = () => { $('pot').innerHTML = potAt(now, turn); };
function away() { on = false; clearInterval(timer); timer = 0; delete document.body.dataset.kneading; delete $('kneading').dataset.leaves; gone.splice(0).forEach((f) => f()); }
function lift() { clearInterval(timer); timer = 0; $('kneading').dataset.leaves = true; document.body.dataset.kneading = 'leaves'; setTimeout(away, (LIFT * 1000) / FPS + 120); }
function pose() {
  if (ending) { now += (DONE - now) / ending; ending--; } else now += min(MOST, (goal * DONE - now) * EASE); turn += SPIN; draw(); if (!ending && gone.length) { now = DONE; lift(); }
}
const start = () => { if (!timer && !calm()) timer = setInterval(pose, 1000 / FPS); };
// How much of the title is there, from 0 to 1. It never goes back.
export function to(part) { if (!on || part <= goal) return; goal = min(1, part); $('kneading').setAttribute('aria-valuenow', Math.round(goal * 100)); if (calm()) { now = goal * DONE; draw(); } }
// Something has to be made anew, as when a phone is turned: it starts from a new lump.
export function again() { if (on || !$('kneading')) return; on = true; goal = now = turn = ending = 0; draw(); document.body.dataset.kneading = 'on'; start(); }
// All of it is there. It resolves when the title can be seen.
export function done() { if (!on) return Promise.resolve(); to(1); return new Promise((ok) => { gone.push(ok); if (calm()) away(); else if (gone.length === 1) { ending = LAST; start(); } }); }
// The game never came, as when the line is down.
export function fail() { clearInterval(timer); timer = 0; $('kneadingNote').textContent = 'ClayHack could not be fetched. Check your connection, then reload this page.'; }
if (on) start();
