// What there is to see while the title is being made: a lump of clay on a board, which turns into a pot as more and more of the title is there. It is thrown on a wheel, by hands that nobody sees, and when all is ready it is lifted away
// on its board, the cloth behind it is pulled up off the shelf, and the title is there. So nobody sees the title before all of it is there (veil in view/title.js).
// The lump is part of the page itself (index.html, just what potAt(0, 0) gives), to be there from the first moment on. This runs before the game is there (start.js) and has to stay small: nothing big may be imported here.
const { PI, abs, cos, max, min, sin } = Math, FPS = 12, EASE = 0.3, MOST = 0.4, LAST = 3, SOON = 18, LIFT = 5, TURN = 12, SPIN = (2 * PI) / TURN;      // EASE, MOST: how much of what is still to go it goes in one pose, and how far at the most, in stages. LAST, LIFT: in how many poses it is finished, and is gone. SOON: who has waited for fewer poses than this does not wait for it to be finished, and it is taken away as it is. TURN: in how many poses the wheel goes round once. SPIN: how far it turns in one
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
// The inside of the drawing (an svg from -100 to 100 and from -130 to 40): s is how far it has got, in stages, and turn how far the wheel has turned. Several of them on one page need an id each.
export function potAt(s, turn, id = 'wall') {
  const { high, wide, open, rough } = shapeAt(s), bump = (a, t) => 1 + rough * (0.05 * sin(2 * a + 5 * t + 0.6) + 0.035 * sin(3 * a - 7 * t)), side = (to) => wide.map((w, i) => { const t = i / LEVELS; return [to * w * bump(turn + (to > 0 ? 0 : PI), t), -high * t]; });
  const left = side(-1), right = side(1), [lx, ly] = left[LEVELS], [rx] = right[LEVELS], r = (rx - lx) / 2, mid = (rx + lx) / 2, foot = (right[0][0] - left[0][0]) / 2, shut = max(0, 1 - open * 2.5), cap = ly - r * mix(FLAT, 0.25, shut) * 1.33, inset = r * 0.5 * shut;      // shut: where it is not open yet, the top goes on as round as the sides
  const body = `M${n(lx)} ${n(ly)}C${n(lx + inset)} ${n(cap)} ${n(rx - inset)} ${n(cap)} ${n(rx)} ${n(ly)}${through([...right].reverse())}A${n(foot)} ${n(foot * FLAT)} 0 0 1 ${n(left[0][0])} 0${through(left)}Z`;
  const at = (t) => { const f = min(LEVELS - 1e-6, max(0, t * LEVELS)), i = Math.floor(f); return [mix(left[i][0], left[i + 1][0], f - i), mix(right[i][0], right[i + 1][0], f - i)]; };
  // What the fingers leave: one long groove that winds up the wall, which seems to climb as it turns. And where a thumb was, which comes round.
  const wet = min(1, s), rings = [], marks = []; for (let i = 0; i < 7; i++) { const t = (i + ((turn / (2 * PI)) % 1)) / 7; if (t < 0.06 || t > 0.94) continue; const [a] = at(t), [, b] = at(t + 1 / 14), q = (b - a) / 2, y = -high * t; rings.push(`M${n(a + 1.5)} ${n(y)}A${n(q)} ${n(q * FLAT)} 0 0 0 ${n(b - 1.5)} ${n(y - high / 14)}`); }
  for (const [a, t, big] of [[0.5, 0.34, 9], [2.7, 0.62, 8], [4.4, 0.22, 7]]) { const c = cos(a + turn); if (c < 0.1) continue; const [p, q] = at(t); const x = (p + q) / 2 + ((q - p) / 2) * 0.9 * sin(a + turn), y = -high * t + ((q - p) / 2) * FLAT * c, dent = (dy, hue, k) => `<ellipse cx="${n(x)}" cy="${n(y + dy)}" rx="${n(big * c)}" ry="${n(big * 0.7)}" fill="${hue}" opacity="${(k * (0.35 + 0.65 * rough)).toFixed(2)}"/>`; marks.push(dent(1.6, '#f0b083', 0.5) + dent(0, '#8f4a29', 0.6)); }
  const mouth = open > 0.02 ? `<ellipse cx="${n(mid)}" cy="${n(ly)}" rx="${n(r)}" ry="${n(r * FLAT)}" fill="#e2a070"/><ellipse cx="${n(mid)}" cy="${n(ly + 0.6)}" rx="${n(r * open)}" ry="${n(r * FLAT * open)}" fill="url(#deep)"/>` : '';
  return `<path d="${body}" fill="url(#clay)"/><clipPath id="${id}"><path d="${body}"/></clipPath><g clip-path="url(#${id})"><path d="${rings.join('')}" fill="none" stroke="#6d3318" stroke-width="2.4" opacity="${n(0.3 * wet)}"/>${marks.join('')}</g>${mouth}`;
}

// A whole turn of the wheel, pose beside pose.
export const turnAt = (s) => Array.from({ length: TURN }, (_, i) => `<g transform="translate(${i * 200})">${potAt(s, i * SPIN, `wall${i}`)}</g>`).join('');

// ---- on the page ----
// The page is often busy for half a second at a time while the title is being made, and nothing it draws itself would move then. So the whole turn is drawn at once and the browser only moves it along behind a window of one pose, which it does
// without the page. Only when the clay gets another shape is it all drawn again.
const $ = (id) => globalThis.document?.getElementById(id), calm = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
let on = !!$('kneading'), goal = 0, now = 0, timer = 0, gone = [], ending = 0, waited = 0, wheel = null;      // ending: how many poses are left until it is lifted
const draw = () => { $('pot').innerHTML = calm() ? potAt(now, 0) : turnAt(now); };
// Jumps from pose to pose, written as pairs of the same place: not every browser can do steps() without the page.
const JUMPS = Array.from({ length: TURN }, (_, i) => [0, 0.9999].map((k) => ({ offset: (i + k) / TURN, transform: `translateX(${(-100 * i) / TURN}%)` }))).flat(); JUMPS.at(-1).offset = 1;
function away() { on = false; clearInterval(timer); timer = 0; wheel?.cancel(); wheel = null; delete document.body.dataset.kneading; delete $('kneading').dataset.leaves; gone.splice(0).forEach((f) => f()); }
function lift() { clearInterval(timer); timer = 0; wheel?.pause(); $('kneading').dataset.leaves = true; document.body.dataset.kneading = 'leaves'; setTimeout(away, (LIFT * 1000) / FPS); }
function pose() {
  waited++; const was = now; if (ending) { now += (DONE - now) / ending; ending--; } else now += min(MOST, (goal * DONE - now) * EASE); if (abs(now - was) > 0.004) draw(); else now = was; if (!ending && gone.length) lift();
}
const start = () => { if (timer || calm()) return; draw(); wheel ??= $('turns')?.animate?.(JUMPS, { duration: (TURN * 1000) / FPS, iterations: Infinity }); timer = setInterval(pose, 1000 / FPS); };
// How much of the title is there, from 0 to 1. It never goes back.
export function to(part) { if (!on || part <= goal) return; goal = min(1, part); $('kneading').setAttribute('aria-valuenow', Math.round(goal * 100)); if (calm()) { now = goal * DONE; draw(); } }
// Something has to be made anew, as when a phone is turned: it starts from a new lump.
export function again() { if (on || !$('kneading')) return; on = true; goal = now = ending = waited = 0; draw(); document.body.dataset.kneading = 'on'; start(); }
// All of it is there. It resolves when the title can be seen.
export function done() { if (!on) return Promise.resolve(); to(1); return new Promise((ok) => { gone.push(ok); if (calm()) away(); else if (gone.length > 1) return; else if (waited < SOON) lift(); else { ending = LAST; start(); } }); }
// The game never came, as when the line is down.
export function fail() { clearInterval(timer); timer = 0; wheel?.pause(); $('kneadingNote').textContent = 'ClayHack could not be fetched. Check your connection, then reload this page.'; }
if (on) start();
