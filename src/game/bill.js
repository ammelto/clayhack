// What the hero owes in a shop, from NetHack's own list of it. Paying is picking from that list, so nothing here says what may be bought or for how much.
// No three.js and no page, so the tests can run it.
const LINE = /^\s*(\d+) (\S+), (.+)$/;
export const isBill = (ask) => ask?.kind === 'menu' && ask.how === 'any' && ask.title === 'Pay for which items?' && ask.items.some((i) => i.pick) && ask.items.every((i) => !i.pick || LINE.test(i.text));
// [{ index, key, cost, coin, name, thing, used }]   used: it is gone already, and must be paid for all the same. Its price says the coin as well: a shopkeeper only takes one.
export function billOf(ask) {
  let used = false; const out = [];
  for (const i of ask.items) { if (!i.pick) { if (/^Used up/.test(i.text)) used = true; else if (/^Unpaid/.test(i.text)) used = false; continue; } const [, cost, coin, name] = LINE.exec(i.text); out.push({ index: i.index, key: i.key, cost: +cost, coin, name, thing: i.thing, look: i.look, used }); } return out;
}
export const total = (items) => items.reduce((n, i) => n + i.cost, 0);
// The counter it is all laid out on, in squares as wide as a thing: x from the middle, y down from the top edge. Under each thing is its price.
export const PLACE = { w: 1.75, h: 2.05, thing: 1.4, tag: 0.46 }, MOST = 24;
export function counterShape(cols, rows, words = 1.5) { const grid = 0.55, foot = grid + rows * PLACE.h + 0.3; return { width: cols * PLACE.w + 1.3, height: foot + 0.35, hero: 0.55, grid, foot, label: words, neck: 0.1, left: (-cols * PLACE.w) / 2 }; }
// How many go side by side, in a window this wide and tall.
export const counterCols = (n, w, h) => { const most = w <= 700 ? 3 : w > h ? 6 : 4; return Math.max(2, Math.min(most, n <= most ? n : Math.ceil(Math.sqrt(n * (w > h ? 2 : 1))))); };
