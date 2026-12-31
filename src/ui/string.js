// The string that a tag is tied on by: from what it is about to the hole in its corner, hanging a little. Tags are how anything here says something about a thing: a creature or a square (dialogs.js), or a level (tower.js).
const NS = 'http://www.w3.org/2000/svg', make = (name) => document.createElementNS(NS, name);
export const HOLE_AT = 23;      // where the hole of a tag is, from its corner, in pixels (clay.css)
export class Strings {
  // It lies before `e` in the page, and so under it.
  constructor(e) { const s = (this.svg = make('svg')); s.setAttribute('class', 'string'); s.setAttribute('aria-hidden', 'true'); this.all = []; e.before(s); }
  // ways: [x, y, hx, hy, down] for each: from what it is tied to, to the hole. down: it comes to the hole from above, for a tag that lies below, so that it never goes behind it. null where there is nothing to be seen of it.
  draw(ways) {
    while (this.all.length < ways.length) { const g = make('g'), knot = make('circle'), a = make('path'), b = make('path'); knot.setAttribute('r', 6); b.setAttribute('class', 'twist'); g.append(knot, a, b); this.svg.append(g); this.all.push([g, knot, a, b]); }
    this.all.forEach(([g, knot, a, b], i) => { const w = ways[i]; g.style.display = w ? '' : 'none'; if (!w) return; const [x, y, hx, hy] = w.slice(0, 4).map((v) => Math.round(v * 10) / 10), sag = Math.min(26, 8 + Math.hypot(hx - x, hy - y) * 0.16), d = `M${x} ${y} Q${w[4] ? `${hx} ${y + (hy - y) * 0.4}` : `${(x + hx) / 2} ${Math.max(y, hy) + sag}`} ${hx} ${hy}`; knot.setAttribute('cx', x); knot.setAttribute('cy', y); a.setAttribute('d', d); b.setAttribute('d', d); });
  }
}
