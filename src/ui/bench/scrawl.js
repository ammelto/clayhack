// A number as whoever has too little clay left to write it on cuts it: the hand shakes, no two figures are the same size or stand straight, and a line goes on past where it should have ended. It is always the same for the
// same number, so nothing on the bench trembles. Every figure keeps its own form, and only its lines are bad: a 3 must never be taken for an 8. No page and no three.js.
import { strokes, wideOf } from '../../view/strokes.js';

const { cos, hypot, max, sin } = Math, STEP = 0.17, luck = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x6d2b79f5; return ((h ^ (h >>> 13)) >>> 0) / 4294967296; }; };
const apart = (a, b) => hypot(a[0] - b[0], a[1] - b[1]);
// much: from 0, as neat as ever, to 1. As strokes() gives them, a capital being 1 high.
export function scrawl(text, much) {
  if (!much) return strokes(text); const next = luck(text), off = () => next() * 2 - 1, out = [], gap = wideOf('00') - 2 * wideOf('0') + 0.22 * much; let x = -0.11 * much * (text.length - 1), lean = next() < 0.5 ? -1 : 1;
  for (const c of text) {
    const w = wideOf(c), turn = lean * (0.1 + 0.12 * next()) * much, size = 1 + 0.15 * off() * much, up = 0.1 * lean * much, C = cos(turn), S = sin(turn), set = ([a, b]) => { const u = (a - w / 2) * size, v = (b - 0.5) * size; return [x + w / 2 + u * C - v * S, 0.5 + up + u * S + v * C]; }; lean = -lean;
    for (const st of strokes(c)) {
      if (st.length < 2) { out.push(st.map(set)); continue; } const pts = [...st], end = pts.at(-1), shut = apart(pts[0], end) < 0.12, line = [pts[0]];
      if (!shut) { const from = pts.at(-2), d = apart(from, end) || 1, on = 0.17 * much * (0.4 + next()); pts.push([end[0] + ((end[0] - from[0]) / d) * on, end[1] + ((end[1] - from[1]) / d) * on]); }
      for (let i = 1; i < pts.length; i++) { const n = max(1, Math.round(apart(pts[i - 1], pts[i]) / STEP)); for (let j = 1; j <= n; j++) line.push([pts[i - 1][0] + ((pts[i][0] - pts[i - 1][0]) * j) / n, pts[i - 1][1] + ((pts[i][1] - pts[i - 1][1]) * j) / n]); }
      // The hand goes off a little further every other step, and is brought back.
      const by = line.map((_, i) => (i % 2 ? 0.075 : 0.03) * much); let shaken = line.map(([a, b], i) => [a + by[i] * off(), b + by[i] * off()]); if (shut) shaken[shaken.length - 1] = shaken[0]; out.push(shaken.map(set));
    }
    x += w + gap;
  }
  return out;
}
