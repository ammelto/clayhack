// The mouse on the dungeon: click to act, right-click for the other thing, the wheel to come closer. What fingers do is in fingers.js.
// Dragging goes round the hero. In first person the mouse is captured and turns the hero's head; without that, dragging does. Browsers only let
// a page capture it on a click or a key press, so whatever the player does next is taken as leave to.
const HOLD = 550, SLIP = 8, MOUSE = 0.0024, DRAG = 0.0052;

// The right mouse button, or a long touch, on one thing in a picture. on() says whether that means anything now; act(x, y) is told where.
export function other(e, on, act) {
  let held = 0, x = 0, y = 0; const off = () => clearTimeout(held);
  e.addEventListener('contextmenu', (m) => { if (!on()) return; m.preventDefault(); if (m.pointerType !== 'touch') act(m.clientX, m.clientY); });
  e.addEventListener('pointerdown', (m) => { off(); if (m.pointerType !== 'touch' || !on()) return; x = m.clientX; y = m.clientY; held = setTimeout(() => { document.body.dataset.pressing = true; act(x, y); }, HOLD); });
  e.addEventListener('pointermove', (m) => { if (Math.hypot(m.clientX - x, m.clientY - y) >= 7) off(); }); for (const t of ['pointerup', 'pointercancel']) e.addEventListener(t, off);
}

const allowed = () => navigator.userActivation?.isActive ?? true;      // the player has just clicked, or pressed a key

export class Pointer {
  // act(point, right) is told where; zoom(f) comes closer or steps back; look(dx, dy) turns the head, or goes round the hero; escaped() is called when the
  // player presses Escape while the mouse is captured, which the browser keeps to itself. fingers: who hears of those (fingers.js).
  constructor(view, { act, zoom, look, escaped, fingers }) {
    this.view = view; this.wanted = false; this.had = false; this.letting = false; this.asking = null; this.fails = 0; this.refuse(!view.requestPointerLock || matchMedia('(pointer: coarse)').matches);
    let from = null, ignore = false, finger = false;      // finger: the last thing that touched it was one, so the click that comes of it is not for the mouse
    const middle = () => { const b = view.getBoundingClientRect(); return { clientX: b.left + b.width / 2, clientY: b.top + b.height / 2 }; };
    view.addEventListener('pointerdown', (e) => {
      finger = e.pointerType === 'touch'; if (finger) { fingers.down(e); return; } if (this.locked) { if (e.button === 0 || e.button === 2) act(middle(), e.button === 2); return; }
      ignore = false; if (e.button === 0) from = { x: e.clientX, y: e.clientY };
    });
    view.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') { fingers.move(e); return; } if (this.locked || !from) return; const dx = e.clientX - from.x, dy = e.clientY - from.y; if (!ignore && Math.hypot(dx, dy) <= SLIP) return;
      if (!ignore) { try { view.setPointerCapture(e.pointerId); } catch { /* it has been let go */ } } ignore = true; from.x = e.clientX; from.y = e.clientY; look(-dx * DRAG, dy * DRAG);
    });
    for (const t of ['pointerup', 'pointercancel', 'pointerleave']) view.addEventListener(t, (e) => { if (e.pointerType === 'touch') fingers.up(e, t !== 'pointerup'); else from = null; });
    // What a long touch opens may lie under the finger. Lifting it must not press anything there.
    for (const t of ['touchend', 'touchcancel']) document.addEventListener(t, () => setTimeout(() => { delete document.body.dataset.pressing; }, 80), { passive: true });
    view.addEventListener('click', async (e) => {
      if (this.locked || finger) return; if (ignore) { ignore = false; return; }
      if (this.wanted && !this.refused && await this.lock()) return; act(e, false);
    });
    view.addEventListener('contextmenu', (e) => { e.preventDefault(); if (!finger && !this.locked) act(e, true); });
    view.addEventListener('wheel', (e) => { e.preventDefault(); zoom(Math.exp(e.deltaY * (e.deltaMode ? 30 : 1) * (e.ctrlKey ? 0.01 : 0.0018))); }, { passive: false });
    document.addEventListener('keydown', (e) => { if (e.isTrusted && !e.repeat && !/^(Escape|Meta|Control|Alt|Shift)$/.test(e.key)) this.take(); }, true);
    document.addEventListener('mousemove', (e) => { if (this.locked) look(e.movementX * MOUSE, -e.movementY * MOUSE); });
    document.addEventListener('pointerlockchange', () => {
      document.body.dataset.held = this.locked; if (this.locked) { this.had = true; if (!this.wanted) this.free(); return; }      // it came too late: something else is open by now
      const asked = this.letting; this.letting = false; if (!this.wanted) return; if (asked) this.take(); else if (document.hasFocus()) escaped();
    });
  }
  missed() { if (this.had) return true; if (allowed() && ++this.fails > 1) this.refuse(true); return false; }
  refuse(v) { this.refused = v; document.body.dataset.look = v ? 'drag' : 'click'; }
  get locked() { return document.pointerLockElement === this.view; }
  // Capture the mouse. Some browsers and frames do not allow it: after two tries, dragging looks around instead. Once it has
  // worked, a no only means it is too soon after Escape, and the next click will do.
  lock() { return (this.asking ||= this.ask().finally(() => { this.asking = null; })); }
  async ask() {
    const went = new Promise((ok) => { const end = (v) => { document.removeEventListener('pointerlockchange', yes); document.removeEventListener('pointerlockerror', no); ok(v); }, yes = () => end(this.locked), no = () => end(false); document.addEventListener('pointerlockchange', yes); document.addEventListener('pointerlockerror', no); setTimeout(no, 700); });
    try { await this.view.requestPointerLock(); } catch { return this.missed(); }
    return (await went) || this.missed();
  }
  free() { this.letting = true; document.exitPointerLock(); }
  // Capture it if it should be and can be. After the page itself has let it go, a browser gives it back without a click.
  take() { if (this.wanted && !this.locked && !this.refused && (this.had || allowed())) this.lock(); }
  // Whether the mouse should be captured now. It is let go for dialogs, and taken back afterwards.
  want(on) { if (on === this.wanted) return; this.wanted = on; if (on) this.take(); else if (this.locked) this.free(); }
}
