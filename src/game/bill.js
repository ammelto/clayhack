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
