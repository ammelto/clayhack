// Fingers on the dungeon. One is for the hero: tap to go there or do the obvious thing, hold for everything that can be done, push to walk (thumb.js). Two are for the camera: pinch to come closer, twist to go round
// the hero, and slide both to go round, or to look down on them more steeply. In first person one finger at the left walks while one at the right turns the head.
const HOLD = 480, SLIP = 9, DRAG = 0.0052, TOGETHER = 220;      // TOGETHER: how many ms apart two fingers may come down and still be a pair, in first person
const PINCH = 0.07, TWIST = 0.13, SLIDE = 16;      // how much two fingers have to do of each before it counts, so that a pinch does not turn the world as well

const wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
export class Fingers {
  // tap(e), hold(e): where; part(x): what a push that starts there is for: 'walk', 'look' or nothing; first(): whether one sees through the hero's eyes; look(dx, dy), zoom(f), twist(a) are for the camera, and look also for the head.
  // grip(on): two fingers have come down, or gone.
  constructor({ thumb, tap, hold, part, first, look, zoom, twist, grip = () => {} }) { Object.assign(this, { thumb, tap, hold, part, first, look, zoom, twist, grip }); this.all = new Map(); this.pair = null; this.timer = null; }
  down(e) {
    const f = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, at: performance.now(), does: null }; this.all.set(e.pointerId, f); clearTimeout(this.timer);
    if (this.all.size === 1) { this.timer = setTimeout(() => { if (f.does === null && this.all.size === 1) { f.does = 'done'; this.hold(e); } }, HOLD); return; }
    const [a, b] = this.all.values(); if (this.all.size > 2) { f.does = 'done'; return; } if (this.first() && (a.does === 'walk' || a.does === 'look' || f.at - a.at > TOGETHER)) return;      // the other thumb
    if (a.does === 'walk') this.thumb.up(true); a.does = b.does = 'pair'; this.pair = { ...this.span(), does: null, turned: 0, wide: 0 }; this.grip(true);
  }
  span() { const [a, b] = this.all.values(); return { gap: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), angle: Math.atan2(b.y - a.y, b.x - a.x), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
  move(e) {
    const f = this.all.get(e.pointerId); if (!f) return; const dx = e.clientX - f.x, dy = e.clientY - f.y; if (this.pair) { f.x = e.clientX; f.y = e.clientY; if (f.does === 'pair') this.both(); return; }
    if (f.does === null) { if (Math.hypot(dx, dy) <= SLIP) return; clearTimeout(this.timer); f.does = this.part(f.x0) || 'done'; if (f.does === 'walk') { if ([...this.all.values()].some((o) => o !== f && o.does === 'walk')) f.does = 'done'; else this.thumb.down(f.x0, f.y0); } }
    f.x = e.clientX; f.y = e.clientY; if (f.does === 'walk') this.thumb.move(f.x, f.y); else if (f.does === 'look') this.look(-dx * DRAG, dy * DRAG);
  }
  both() {
    const p = this.pair, n = this.span(), f = p.gap / n.gap, a = wrap(n.angle - p.angle), dx = n.x - p.x, dy = n.y - p.y;
    if (!p.does) { if (Math.abs(Math.log(f)) > PINCH || Math.abs(a) > TWIST) p.does = 'pinch'; else if (Math.hypot(dx, dy) > SLIDE) p.does = 'slide'; else return; if (Math.abs(a) > TWIST) p.twists = true; Object.assign(p, n); return; }
    Object.assign(p, n); if (p.does === 'slide') { this.look(-dx * DRAG, dy * DRAG); return; } this.zoom(f); p.turned += a; if (p.twists) this.twist(a); else if (Math.abs(p.turned) > TWIST) p.twists = true;
  }
  up(e, cancel = false) {
    const f = this.all.get(e.pointerId); if (!f) return; this.all.delete(e.pointerId); clearTimeout(this.timer); if (f.does === 'walk') this.thumb.up(cancel); else if (f.does === null && !cancel) this.tap(e);
    if (this.pair && this.all.size < 2) { this.pair = null; this.grip(false); for (const o of this.all.values()) o.does = 'done'; }      // the one that is left does nothing more
  }
}
