// Moving between the buttons of whatever is open without a mouse: to the nearest one in a direction.
const SOME = 'button, input, a[href], [tabindex="0"]';
export const reachable = (root) => [...root.querySelectorAll(SOME)].filter((e) => !e.disabled && !e.closest('[inert], [hidden]') && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden');
// The best of `boxes` to go to from `from`, where [dx, dy] is the way. Straight on counts for more than near but off to the side.
export function nearest(from, boxes, [dx, dy]) {
  const mid = (b) => [b.left + b.width / 2, b.top + b.height / 2], [x, y] = mid(from); let best = -1, least = Infinity;
  boxes.forEach((b, i) => {
    const [bx, by] = mid(b), on = (bx - x) * dx + (by - y) * dy; if (on < 2) return;
    const gap = dx ? Math.max(0, b.top - from.bottom, from.top - b.bottom) : Math.max(0, b.left - from.right, from.left - b.right), off = Math.abs(dx ? by - y : bx - x); if (dx && gap > on) return; const cost = on + gap * 4 + off * 0.3; if (cost < least) { least = cost; best = i; }
  }); return best;
}
export function move(root, way) {
  const all = reachable(root), now = document.activeElement; if (!all.length) return;
  if (!all.includes(now)) { (all.find((e) => e.matches('.main, .row')) || all[0]).focus(); return; }
  if (now.type === 'range' && way[0]) { now[way[0] > 0 ? 'stepUp' : 'stepDown'](); now.dispatchEvent(new Event('input', { bubbles: true })); return; }
  const i = nearest(now.getBoundingClientRect(), all.map((e) => e.getBoundingClientRect()), way); if (i >= 0) { all[i].focus({ preventScroll: true }); all[i].scrollIntoView({ block: 'nearest' }); return; }
  root.querySelector('.scroll, .list, pre')?.scrollBy(0, way[1] * 60);
}
