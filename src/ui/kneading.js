// What there is to see while the title is being made: on a table of the clay class, by the light of one lamp, a lump of clay is made into one of the creatures that stand about on the title, and into another one every time (the dozen in kneading/, chosen in index.html).
// Nobody is seen doing it, only the clay giving way where they have hold of it. When all is ready the lamp goes out, and in the next moment it is morning in the class: the lights come up on the title. So nobody sees the title before all of it is there (veil in view/title.js).
// It is all photographed from the game itself (scripts/first-clay.js): first.webp is the table with the lump, which the page itself has in it, to be there from the first moment on, and a sheet for each creature has the clay in every state. This runs before the game is there (start.js) and has to stay small: nothing big may be imported here.
// PACE: for how many poses each of the last steps is seen once all is ready, the finished figure last. BEFORE: in how many poses, at most, it gets as far as that, whatever is left. OWN: as far as it gets by itself, one step every EACH poses, without waiting for the title. LIGHT: in how many the lights come up. SLOW: who has waited for so long, in milliseconds, without the pictures coming is not kept any longer
const { min, max } = Math, FPS = 12, PACE = [2, 3, 5], BEFORE = 4, OWN = 0.6, EACH = 2, LIGHT = 4, SLOW = 1200;
// A sheet has a row for every step from the lump to the finished figure, and in each row the same step four times: let go of, and with the fingers in it [how deep, whether they have it from the other side].
export const ROWS = 12, HOLDS = [[0, false], [1, false], [0, true], [1, true]], DONE = ROWS - 1;
// How it is worked: which of the four for how many poses. The fingers go in, stay a moment and let go, then from the other side.
export const BEATS = [[0, 1], [1, 3], [0, 2], [2, 1], [3, 3], [2, 2]];
const ROUND = BEATS.reduce((n, [, k]) => n + k, 0), held = (n) => { let i = ((n % ROUND) + ROUND) % ROUND; for (const [at, k] of BEATS) { if (i < k) return HOLDS[at][0] > 0; i -= k; } };

// ---- on the page ----
// The page is often busy for half a second at a time while the title is being made, and nothing it draws itself would move then. So the browser moves a row along behind a window of one picture, which it does without the page. Only for the next step is the page needed.
const $ = (id) => globalThis.document?.getElementById(id), calm = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
let late = false, on = !!$('kneading'), goal = 0, row = 0, timer = 0, gone = [], ending = 0, since = Date.now(), turn = 0, hands = null, there = false;      // ending: all is ready, and in how many poses the next step is due. turn: how many poses there have been. there: the sheet has come. Until then there is the lump. late: all is ready but the sheet
const draw = () => { const e = $('turns'); e.dataset.row = row; e.style.backgroundPositionY = `${+((100 * row) / DONE).toFixed(3)}%`; };
// Jumps from picture to picture, written as pairs of the same place: not every browser can do steps() without the page. One ends at the very moment the next begins. With any time between them, however short, the browser sometimes shows it half way from one to the other.
const JUMPS = (() => { const all = []; let n = 0; for (const [at, k] of BEATS) { const transform = `translateX(${(-100 * at) / HOLDS.length}%)`; all.push({ offset: n / ROUND, transform }, { offset: (n + k) / ROUND, transform }); n += k; } return all; })();
function away() { on = false; clearInterval(timer); timer = 0; hands?.cancel(); hands = null; delete document.body.dataset.kneading; delete $('kneading').dataset.leaves; gone.splice(0).forEach((f) => f()); }
function light() { clearInterval(timer); timer = 0; hands?.pause(); $('kneading').dataset.leaves = true; document.body.dataset.kneading = 'leaves'; setTimeout(away, (LIGHT * 1000) / FPS); }
// Clay only changes while somebody has hold of it. When all is there they get on with it, but take their time over the last of it, which is what it is all for.
function pose() {
  turn++; if (ending) { if (--ending) return; if (row === DONE) { light(); return; } const last = DONE - PACE.length + 1; row = row < last ? min(last, row + Math.ceil(last / BEFORE)) : row + 1; if (row === DONE) hands?.pause(); ending = PACE[row - last] ?? 1; draw(); return; }
  if (there && row < Math.floor(max(goal, min(OWN, turn / EACH / DONE)) * DONE) && held(Math.floor(((hands?.currentTime ?? 1000 / FPS) * FPS) / 1000 + 0.5))) { row++; draw(); }
}
function start() { if (timer || calm()) return; if (there) hands ??= $('turns').animate?.(JUMPS, { duration: (ROUND * 1000) / FPS, iterations: Infinity }); timer = setInterval(pose, 1000 / FPS); }
// The sheet is shown once all of it is there, and not as it comes in.
function come() { there = true; turn = 0; $('turns').style.backgroundImage = `url("${$('sheet').href}")`; $('turns').dataset.there = true; draw(); if (timer) { clearInterval(timer); timer = 0; start(); } if (late) { late = false; ending = 1; } }
// How much of the title is there, from 0 to 1. It never goes back.
export function to(part) { if (!on || part <= goal) return; goal = min(1, part); $('kneading').setAttribute('aria-valuenow', Math.round(goal * 100)); if (calm()) { row = Math.floor(goal * DONE); draw(); } }
// Something has to be made anew, as when a phone is turned: it starts from a new lump.
export function again() { if (on || !$('kneading')) return; on = true; goal = row = ending = turn = 0; since = Date.now(); draw(); document.body.dataset.kneading = 'on'; start(); }
// All of it is there. It resolves when the title can be seen.
export function done() { if (!on) return Promise.resolve(); to(1); return new Promise((ok) => { gone.push(ok); if (calm()) away(); else if (gone.length > 1) return; else if (there) { ending = 1; start(); } else { late = true; setTimeout(() => { if (late) { late = false; light(); } }, max(0, SLOW - (Date.now() - since))); } }); }
// The game never came, as when the line is down.
export function fail() { clearInterval(timer); timer = 0; hands?.pause(); $('kneadingNote').textContent = 'ClayHack could not be fetched. Check your connection, then reload this page.'; }
if (on) { start(); const i = new Image(); i.src = $('sheet').href; i.decode().then(come, () => {}); }
