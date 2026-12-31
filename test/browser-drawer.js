// Pulls at drawers without a phone: import it from the dev server in a window that emulates touch. pull(e, dx, dy, ms) puts a finger down in the middle of the top of e, and lets go again so far from there.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export async function pull(e, dx, dy, ms = 300, { x, y, hold = 0 } = {}) {
  const b = e.getBoundingClientRect(), x0 = x ?? b.left + b.width / 2, y0 = y ?? b.top + 14, at = document.elementFromPoint(x0, y0) || e, n = Math.max(3, Math.round(ms / 16));
  const send = (type, px, py) => { const t = new Touch({ identifier: 7, target: at, clientX: px, clientY: py }), up = type === 'touchend'; return at.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, touches: up ? [] : [t], targetTouches: up ? [] : [t], changedTouches: [t] })); };
  send('touchstart', x0, y0); for (let i = 1; i <= n; i++) { await sleep(16); send('touchmove', x0 + (dx * i) / n, y0 + (dy * i) / n); } if (hold) await sleep(hold); const half = e.style.translate; send('touchend', x0 + dx, y0 + dy); await sleep(420); return half;
}
