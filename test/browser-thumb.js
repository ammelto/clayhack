// Fingers for the page, without a phone: import it from the dev server in a window that emulates touch. Each finger is a list of points, [ms, x, y]; they go down at the first and up at the last.
const view = () => document.getElementById('view'), sleep = (ms) => new Promise((r) => setTimeout(r, ms)); let ids = 100;
const send = (type, id, x, y) => view().dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y, button: 0, bubbles: true, cancelable: true }));
export async function fingers(...all) {
  await Promise.all(all.map(async (points) => {
    const id = ids++, t0 = performance.now(); let [t, x, y] = points[0]; await sleep(t); send('pointerdown', id, x, y);
    for (const [to, nx, ny] of points.slice(1)) { const n = Math.max(1, Math.round((to - t) / 16)); for (let i = 1; i <= n; i++) { await sleep(Math.max(0, t0 + t + ((to - t) * i) / n - performance.now())); send('pointermove', id, x + ((nx - x) * i) / n, y + ((ny - y) * i) / n); } [t, x, y] = [to, nx, ny]; }
    send('pointerup', id, x, y);
  })); await sleep(350);
}
export const push = (dx, dy, ms = 120, x = innerWidth * 0.6, y = innerHeight * 0.7) => fingers([[0, x, y], [80, x + dx, y + dy], [80 + ms, x + dx, y + dy]]);
export const tap = (x, y) => fingers([[0, x, y], [60, x, y]]);
export const twist = (by, r = 70, x = innerWidth / 2, y = innerHeight / 2) => { const on = (a) => Array.from({ length: 11 }, (_, i) => [i * 40, x + Math.cos(a + (by * i) / 10) * r, y + Math.sin(a + (by * i) / 10) * r]); return fingers(on(0), on(Math.PI)); };
export const pinch = (from, to, x = innerWidth / 2, y = innerHeight / 2) => fingers([[0, x - from, y], [400, x - to, y]], [[0, x + from, y], [400, x + to, y]]);
export const slide = (dx, dy, x = innerWidth / 2, y = innerHeight / 2) => fingers([[0, x - 40, y], [400, x - 40 + dx, y + dy]], [[0, x + 40, y], [400, x + 40 + dx, y + dy]]);
