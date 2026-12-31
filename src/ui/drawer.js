// Drawers for fingers. Whatever comes up on a small screen can be pulled back to where it came from: it follows the finger, goes away when it was pulled far enough or flicked, and springs back when it was not.
// It is the same for all of them, so there is one list of them (main.js), and each only says what closing it means.
export const SURE = 3, MOST = 110, SHARE = 0.3, FLICK = 0.45, LEAST = 20, NEAR = 90;      // SURE: how many pixels until a finger means anything. It closes past MOST pixels or SHARE of its size, whichever is less, or with a FLICK (pixels in a ms) of LEAST pixels. NEAR: as if it were this big, for what only opens
const AWAY = 170, RECENT = 90, WAYS = { down: [0, 1], up: [0, -1], right: [1, 0] };      // AWAY: how many ms it takes to go or to spring back, as in style.css. RECENT: how long back the speed of a finger is measured

// Whether a pull of so many pixels, at such a speed, closes a drawer of that size.
export const closes = (pull, speed, size) => pull >= Math.min(MOST, size * SHARE) || (pull >= LEAST && speed >= FLICK);
// Whether something in there would scroll that way first, as any list does until it is at its end.
function scrolls(e, to, [x, y]) {
  for (; e; e = e.parentElement) {
    const more = y > 0 ? e.scrollTop : y < 0 ? e.scrollHeight - e.clientHeight - e.scrollTop : e.scrollLeft; if (more > 1 && /auto|scroll/.test(getComputedStyle(e)[y ? 'overflowY' : 'overflowX'])) return true; if (e === to) return false;
  }
  return false;
}

export class Drawers {
  // kinds: the first one that a finger comes down on counts. on: a selector. way(el): 'down', 'up', 'right', or null when it is no drawer now (down, if there is none). but: what in it is for something else.
  // shut(el) closes it. parts(el): what moves, if that is not just el. stays: it does not go anywhere, but is only pulled a little, for what opens like that.
  constructor(kinds, { calm = () => false, on = document } = {}) {
    this.kinds = kinds; this.calm = calm; this.now = null;
    on.addEventListener('touchstart', (e) => this.start(e), { passive: true }); on.addEventListener('touchmove', (e) => this.move(e), { passive: false }); for (const t of ['touchend', 'touchcancel']) on.addEventListener(t, (e) => this.end(e));
  }
  start(e) {
    if (this.now?.held) this.back(this.now); this.now = null; if (e.touches.length !== 1 || !e.target.closest) return;
    for (const kind of this.kinds) {
      const el = e.target.closest(kind.on); if (!el) continue; const way = kind.way ? kind.way(el) : 'down'; if (!way || el.dataset.drawer === 'away') return; if (e.target.closest(`input[type=range]${kind.but ? `, ${kind.but}` : ''}`)) return;
      const t = e.touches[0]; this.now = { kind, el, to: WAYS[way], x: t.clientX, y: t.clientY, from: e.target, held: false, pull: 0, track: [] }; return;
    }
  }
  move(e) {
    const n = this.now; if (!n) return; if (e.touches.length !== 1) { if (n.held) this.back(n); this.now = null; return; }
    const t = e.touches[0], dx = t.clientX - n.x, dy = t.clientY - n.y, pull = dx * n.to[0] + dy * n.to[1], across = Math.abs(dx * n.to[1]) + Math.abs(dy * n.to[0]);
    // The first few pixels say what it is: a pull that way, or something else, like a list that is scrolled or a tap that slipped. Once it is a pull the page may not take it for its own.
    if (!n.held) { if (Math.hypot(dx, dy) < SURE) return; if (pull <= across || !e.cancelable || scrolls(n.from, n.el, n.to)) { this.now = null; return; } n.held = true; for (const p of this.parts(n)) p.dataset.drawer = 'held'; }
    if (e.cancelable) e.preventDefault(); n.pull = Math.max(0, pull); n.track.push([e.timeStamp, n.pull]); while (n.track.length > 2 && e.timeStamp - n.track[0][0] > RECENT) n.track.shift(); this.put(n, n.kind.stays ? Math.min(24, n.pull * 0.3) : n.pull);
  }
  end(e) {
    const n = this.now; this.now = null; if (!n?.held) return; if (e.cancelable) e.preventDefault();
    const [t0, p0] = n.track[0], speed = e.timeStamp - n.track.at(-1)[0] > RECENT ? 0 : (n.pull - p0) / Math.max(1, n.track.at(-1)[0] - t0), r = n.el.getBoundingClientRect(), size = n.to[0] ? r.width : r.height;
    if (e.type === 'touchcancel' || !closes(n.pull, speed, n.kind.stays ? NEAR : size)) { this.back(n); return; } if (n.kind.stays) { this.clear(n); n.kind.shut(n.el); return; } this.leave(n, r);
  }
  parts(n) { return (n.all ||= n.kind.parts?.(n.el) || [n.el]); }
  put(n, px) { for (const p of this.parts(n)) p.style.translate = `${px * n.to[0]}px ${px * n.to[1]}px`; }
  clear(n) { for (const p of this.parts(n)) { p.style.translate = ''; delete p.dataset.drawer; } }
  // Not far enough: back to where it was.
  back(n) { if (this.calm()) { this.clear(n); return; } for (const p of this.parts(n)) p.dataset.drawer = 'free'; this.put(n, 0); this.after(n, () => this.clear(n)); }
  // Out of the picture, and then it is closed. Something may have closed it meanwhile, and then there is nothing left to do. One that is still there afterwards (a smaller one in its place) comes up again.
  leave(n, r) {
    const away = n.to[1] > 0 ? innerHeight - r.top : n.to[1] < 0 ? r.bottom : innerWidth - r.left, shut = () => {
      const there = n.el.isConnected && n.el.getClientRects().length > 0; if (there) n.kind.shut(n.el); this.clear(n); if (!there) return; if (!n.kind.again || this.calm() || !n.el.isConnected || !n.el.getClientRects().length) return;
      for (const p of this.parts(n)) p.dataset.drawer = 'held'; this.put(n, n.to[0] ? n.el.offsetWidth : n.el.offsetHeight); n.el.getBoundingClientRect(); this.back(n);
    };
    if (this.calm()) { shut(); return; } for (const p of this.parts(n)) p.dataset.drawer = 'away'; this.put(n, n.pull + away); this.after(n, shut);
  }
  after(n, f) { const turn = (n.el.drawerTurn = (n.el.drawerTurn || 0) + 1); setTimeout(() => { if (n.el.drawerTurn === turn) f(); }, AWAY); }
}
