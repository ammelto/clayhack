// A player with a plan, for play-testing: fights what is next to it, explores, opens doors, and takes the stairs.
// It sees only what the view sees (a State), so it works in Node and in the browser.
const STEP = { '-1,0': 'h', '1,0': 'l', '0,-1': 'k', '0,1': 'j', '-1,-1': 'y', '1,-1': 'u', '-1,1': 'b', '1,1': 'n' };
const WALK = /^S_(room|darkroom|engroom|corr|litcorr|engrcorr|v?odoor|vodoor|hodoor|ndoor|upstair|dnstair|brupstair|brdnstair|upladder|dnladder|fountain|altar|grave|throne|sink|ice|[vh]odbridge)$/;
const DOOR = /^S_[vh]odoor$/, SHUT = /^S_[vh]cdoor$/, DOWN = /^S_(dnstair|dnladder)$/;

export class Explorer {
  constructor({ descend = true } = {}) { this.descend = descend; this.tried = new Map(); this.place = ''; this.last = ''; this.stuck = 0; this.searches = 0; this.shut = new Map(); }
  // The next key, given what is known.
  next(S) {
    const h = S.hero; if (!h) return 's';
    if (S.place !== this.place) { this.place = S.place; this.tried.clear(); this.shut.clear(); this.searches = 0; }
    const at = (x, y) => S.cell(x, y), k = (x, y) => `${x},${y}`, here = at(h.x, h.y), go = (x, y) => STEP[`${x - h.x},${y - h.y}`];
    for (const c of S.creatures.values()) if (!c.hero && !c.pet && Math.max(Math.abs(c.x - h.x), Math.abs(c.y - h.y)) === 1 && !/floating eye|acid blob|peaceful/.test(c.name) && (this.hit = (this.hit || 0) + 1) % 25) return 'F' + go(c.x, c.y);
    if (this.descend && here && DOWN.test(here.terrain.sym)) return '>';
    const spot = k(h.x, h.y) + S.cells.size; if (spot === this.last) this.stuck++; else this.stuck = 0; this.last = spot;
    if (this.stuck > 3 && this.target) { this.tried.set(this.target, 99); this.stuck = 0; }
    const ok = (x, y, fx, fy) => { const c = at(x, y); if (!c || !WALK.test(c.terrain.sym) || c.thing?.name === 'boulder') return false; const d = x !== fx && y !== fy; return !(d && (DOOR.test(c.terrain.sym) || DOOR.test(at(fx, fy)?.terrain.sym))); };
    const from = new Map([[k(h.x, h.y), null]]), queue = [[h.x, h.y]]; let best = null, bestScore = Infinity;
    while (queue.length) {
      const [x, y] = queue.shift(), d = (from.get(k(x, y))?.d || 0), c = at(x, y); let score = Infinity;
      if (d && !((this.tried.get(k(x, y)) || 0) > 2)) {
        if (this.descend && DOWN.test(c.terrain.sym)) score = 0;
        else { let unknown = 0; for (const s of Object.keys(STEP)) { const [dx, dy] = s.split(',').map(Number), n = at(x + dx, y + dy); if (!n || n.terrain.sym === 'S_stone') unknown++; }
          if (unknown && /corr|door/.test(c.terrain.sym)) score = d + 2; else if (unknown) score = d + 6; }
      }
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = at(x + dx, y + dy); if (n && SHUT.test(n.terrain.sym) && (this.shut.get(k(x + dx, y + dy)) || 0) < 8) { const s = d + 4; if (s < score) { score = s; from.get(k(x, y)) ? (from.get(k(x, y)).door = [x + dx, y + dy]) : (this.doorHere = [x + dx, y + dy]); if (!d) { best = [x, y]; bestScore = s; } } } }
      if (score < bestScore) { bestScore = score; best = [x, y]; }
      for (const s of Object.keys(STEP)) { const [dx, dy] = s.split(',').map(Number), nx = x + dx, ny = y + dy; if (!from.has(k(nx, ny)) && ok(nx, ny, x, y)) { from.set(k(nx, ny), { x, y, d: d + 1 }); queue.push([nx, ny]); } }
    }
    if (!best) { this.searches++; if (this.searches % 30 === 29) { this.tried.clear(); this.shut.clear(); } return this.searches % 12 === 11 ? 'hjklyubn'[Math.floor(Math.random() * 8)] : 's'; }
    const [bx, by] = best; this.target = k(bx, by);
    if (bx === h.x && by === h.y) {
      const d = this.doorHere, n = (this.shut.get(k(...d)) || 0) + 1; this.shut.set(k(...d), n); this.want = go(...d); return n > 1 ? '\x04' : go(...d);     // walk into it, then kick
    }
    if (Math.max(Math.abs(bx - h.x), Math.abs(by - h.y)) === 1) this.tried.set(k(bx, by), (this.tried.get(k(bx, by)) || 0) + 1);
    let x = bx, y = by; for (;;) { const p = from.get(k(x, y)); if (p.x === h.x && p.y === h.y) break; ({ x, y } = p); }
    return go(x, y);
  }
  // The key for any other question.
  reply(ask) {
    if (/direction/i.test(ask.query || '')) return this.want || '.';
    if (/^Die|practice mode|really|attack|sure|continue eating/i.test(ask.query || '')) return 'n';
    return ask.kind === 'pause' || ask.kind === 'text' ? ' ' : ask.choices?.includes('y') ? 'y' : '\x1b';
  }
}
