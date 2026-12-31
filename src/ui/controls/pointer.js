// The mouse on the dungeon: click to act, right-click for the other thing, the wheel to come closer. What fingers do is in fingers.js.
// Dragging goes round the hero.
const HOLD = 550, SLIP = 8, DRAG = 0.0052;

// The right mouse button, or a long touch, on one thing in a picture. on() says whether that means anything now; act(x, y) is told where.
export function other(e, on, act) {
  let held = 0, x = 0, y = 0; const off = () => clearTimeout(held);
  e.addEventListener('contextmenu', (m) => { if (!on()) return; m.preventDefault(); if (m.pointerType !== 'touch') act(m.clientX, m.clientY); });
  e.addEventListener('pointerdown', (m) => { off(); if (m.pointerType !== 'touch' || !on()) return; x = m.clientX; y = m.clientY; held = setTimeout(() => { document.body.dataset.pressing = true; act(x, y); }, HOLD); });
  e.addEventListener('pointermove', (m) => { if (Math.hypot(m.clientX - x, m.clientY - y) >= 7) off(); }); for (const t of ['pointerup', 'pointercancel']) e.addEventListener(t, off);
}

export class Pointer {
  // act(point, right) is told where; zoom(f) comes closer or steps back; look(dx, dy) goes round the hero. fingers: who hears of those (fingers.js).
  constructor(view, { act, zoom, look, fingers }) {
    let from = null, ignore = false, finger = false;      // finger: the last thing that touched it was one, so the click that comes of it is not for the mouse
    view.addEventListener('pointerdown', (e) => { finger = e.pointerType === 'touch'; if (finger) { fingers.down(e); return; } ignore = false; if (e.button === 0) from = { x: e.clientX, y: e.clientY }; });
    view.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') { fingers.move(e); return; } if (!from) return; const dx = e.clientX - from.x, dy = e.clientY - from.y; if (!ignore && Math.hypot(dx, dy) <= SLIP) return;
      if (!ignore) { try { view.setPointerCapture(e.pointerId); } catch { /* it has been let go */ } } ignore = true; from.x = e.clientX; from.y = e.clientY; look(-dx * DRAG, dy * DRAG);
    });
    for (const t of ['pointerup', 'pointercancel', 'pointerleave']) view.addEventListener(t, (e) => { if (e.pointerType === 'touch') fingers.up(e, t !== 'pointerup'); else from = null; });
    // What a long touch opens may lie under the finger. Lifting it must not press anything there.
    for (const t of ['touchend', 'touchcancel']) document.addEventListener(t, () => setTimeout(() => { delete document.body.dataset.pressing; }, 80), { passive: true });
    view.addEventListener('click', (e) => { if (finger) return; if (ignore) { ignore = false; return; } act(e, false); });
    view.addEventListener('contextmenu', (e) => { e.preventDefault(); if (!finger) act(e, true); });
    view.addEventListener('wheel', (e) => { e.preventDefault(); zoom(Math.exp(e.deltaY * (e.deltaMode ? 30 : 1) * (e.ctrlKey ? 0.01 : 0.0018))); }, { passive: false });
  }
}
