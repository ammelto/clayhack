// Where everything goes in the clay sack. Only a way of showing NetHack's inventory: nothing here can refuse an
// item, and there is always room. No three.js and no page, so the tests can run it.

// What a thing takes up in the sack, in squares [wide, tall].
const LONG = /sword|saber|scimitar|katana|tsurugi|runesword|spear|javelin|trident|staff|partisan|ranseur|spetum|glaive|halberd|bardiche|voulge|fauchard|guisarme|hammer|corbin|mattock|lance|axe|bow$|yumi|crossbow$|mace|morning star|club|flail|aklys|generic weapon/;
export function sizeOf(thing) {
  if (thing.kind !== 'object') return thing.size > 2 ? [2, 2] : [1, 1];      // a corpse or a statue
  if (thing.cls === 'weapon') return LONG.test(thing.name) ? [1, 3] : [1, 2];
  if (thing.cls === 'armor') return /shield|cloak|body|shirt/.test(wornOn(thing)) ? [2, 2] : [1, 1];
  if (/pick-axe|unicorn horn/.test(thing.name)) return [1, 2];
  if (/^(large box|chest|ice box|saddle|boulder)$/.test(thing.name)) return [2, 2];
  return [1, 1];
}
// Which part of the hero a piece of armour covers.
export function wornOn({ name, cls }) {
  if (cls === 'ring' || name === 'meat ring') return 'ring';
  if (cls === 'amulet') return 'amulet';
  if (cls !== 'armor') return 'eyes';
  return /shield/.test(name) ? 'shield' : /helm|fedora|cornuthaum|dunce cap|dented pot/.test(name) ? 'helmet' : /gloves|gauntlets/.test(name) ? 'gloves'
    : /boots|shoes/.test(name) ? 'boots' : /cloak|robe|smock|mummy wrapping/.test(name) ? 'cloak' : /shirt/.test(name) ? 'shirt' : 'body';
}
// The hero's slots, five squares tall, down both sides of the hero. Columns under zero count from the right.
export const SLOTS = {
  weapon: [0, 0, 1, 3, 'Weapon'], alt: [1, 0, 1, 3, 'Other weapon'], ring1: [0, 3, 1, 1, 'Ring'], ring2: [1, 3, 1, 1, 'Ring'], gloves: [0, 4, 1, 1, 'Gloves'], quiver: [1, 4, 1, 1, 'Quiver'],
  helmet: [-2, 0, 1, 1, 'Helmet'], amulet: [-1, 0, 1, 1, 'Amulet'], body: [-2, 1, 1, 2, 'Armour'], shield: [-1, 1, 1, 2, 'Shield'], cloak: [-2, 3, 1, 1, 'Cloak'], shirt: [-1, 3, 1, 1, 'Shirt'], boots: [-2, 4, 1, 1, 'Boots'], eyes: [-1, 4, 1, 1, 'Eyes'],
};
export const slotBox = (id, cols) => { const [x, y, w, h] = SLOTS[id]; return { x: x < 0 ? cols + x : x, y, w, h }; };
// NetHack says what is in use at the end of an item's name: "a +1 spear (weapon in right hand)".
export function slotOf({ text, thing }) {
  if (!thing) return null;
  if (/ \((weapon in|tethered to|wielded\)|wielded in right)/.test(text)) return 'weapon';
  if (/ \((alternate weapon|wielded in left)/.test(text)) return 'alt';
  if (/ \((being worn|being donned|being doffed|embedded)/.test(text)) return wornOn(thing);
  if (/ \(on (right|left) /.test(text)) return /on left/.test(text) ? 'ring1' : 'ring2';
  if (/ \((in quiver|at the ready)/.test(text)) return 'quiver';
  return null;
}

// The sack's own shape, in squares. x is from the middle, y goes down from the top of the cloth.
export const HERO_ROWS = 5;
export function shape(cols, rows) {
  const hero = 0.6, grid = hero + HERO_ROWS + 0.5, foot = grid + rows + 0.2, label = cols < 10 ? 2.1 : 1.45;      // squares are smaller on a phone, but words are not
  return { width: cols + 1.7, height: foot + label + 0.15, label, neck: 1.75, left: -cols / 2, hero, grid, foot };
}

// Puts each item somewhere. `places` remembers where things were (letter -> { x, y }, the newest last) and is updated,
// so what the player arranged stays put and a new find does not shove everything along.
export function pack(items, cols, places = new Map(), least = 4) {
  const worn = new Map(), loose = [], others = [], taken = new Set();
  for (const item of items) {
    if (item.heading || !item.text.trim()) continue;
    if (!item.thing) { if (item.key) others.push(item); continue; }
    let slot = slotOf(item); if (slot === 'ring') slot = 'ring1';
    if (slot && !worn.has(slot)) worn.set(slot, item); else { const [w, h] = sizeOf(item.thing); loose.push({ item, w, h }); }
  }
  const fits = (x, y, w, h) => { if (x < 0 || y < 0 || x + w > cols) return false; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (taken.has(`${x + i},${y + j}`)) return false; return true; };
  const put = (l, x, y) => { l.x = x; l.y = y; for (let j = 0; j < l.h; j++) for (let i = 0; i < l.w; i++) taken.add(`${x + i},${y + j}`); };
  const by = new Map(loose.map((l) => [l.item.key, l]));
  for (const [key, at] of [...places].reverse()) { const l = by.get(key); if (l && fits(at.x, at.y, l.w, l.h)) put(l, at.x, at.y); }
  for (const l of loose) if (l.x === undefined) for (let y = 0; l.x === undefined; y++) for (let x = 0; x + l.w <= cols; x++) if (fits(x, y, l.w, l.h)) { put(l, x, y); break; }
  // Remember them all, those the player moved still last. What is gone or worn is forgotten.
  const order = [...places.keys()].filter((k) => by.has(k)), known = new Set(order);
  const all = [...loose.map((l) => l.item.key).filter((k) => !known.has(k)), ...order]; places.clear(); for (const k of all) { const l = by.get(k); places.set(k, { x: l.x, y: l.y }); }
  return { worn, loose, others, cols, rows: Math.max(least, ...loose.map((l) => l.y + l.h)) };
}

// The slots a thing can be dragged to, to light them up: where NetHack would take it, as far as the player can tell. It
// lets anything be wielded, but what is made to be worn lights only its own place. What is already worn has to come off
// first, and so does whatever covers the place: then the place is `taken`, `inTheWay` says by what, and `swapFor` sees to it.
const isRing = (thing) => thing.kind === 'object' && wornOn(thing) === 'ring';
const HANDS = ['weapon', 'alt', 'quiver'], COVER = { body: ['cloak'], shirt: ['cloak', 'body'] };
const placesOf = (thing) => (isRing(thing) ? ['ring1', 'ring2'] : thing.kind === 'object' && (/^(armor|amulet)$/.test(thing.cls) || /^(blindfold|towel|lenses)$/.test(thing.name)) ? [wornOn(thing)] : []);
export function inTheWay(id, worn) {
  const on = [id, ...(COVER[id] || [])].filter((s) => worn.has(s)); if (on.length || id !== 'shield') return on;
  return ['weapon', 'alt'].filter((s) => / \((wielded in|(weapon in|tethered to) \w+s\b)/.test(worn.get(s)?.text)).slice(0, 1);      // both hands are full
}
const loose = (from) => from === 'sack' || HANDS.includes(from);
export function fits(from, thing, worn) {
  if (!loose(from)) return [from];      // it is worn: this is where it belongs, and letting go here leaves it on
  const out = placesOf(thing).filter((id) => !inTheWay(id, worn).length); if (isRing(thing) || /^(armor|amulet)$/.test(thing.cls)) return out;
  out.push(from === 'weapon' ? 'alt' : 'weapon'); if (from !== 'quiver' && /^(weapon|gem)$/.test(thing.cls)) out.push('quiver');
  return out;
}
export const taken = (from, thing, worn) => (loose(from) ? placesOf(thing).filter((id) => inTheWay(id, worn).length) : []);
// Letting go on a place that is taken swaps: whatever is in the way comes off, outermost first, the new thing goes on, and
// what only covered the place goes back over it. Each is an action of NetHack's own and takes the time NetHack says.
// next(p) looks at the sack as it is now and says what to do: { item, keys, hand }, or null when there is no more to do.
// Nothing is tried twice, so a cursed thing that stays on ends it, once what covered it is back in place.
export function swapFor(from, to, item, worn) {
  if (!loose(from) || /^(out|sack|weapon|quiver)$/.test(to)) return null;
  const places = placesOf(item.thing), id = places.includes(to) ? to : /^(armor|amulet)$/.test(item.thing.cls) ? places[0] : null;
  return id && inTheWay(id, worn).length ? new Swap(id, item, handFor(id, item.thing)) : null;
}
const OUTER = ['cloak', 'body'];
class Swap {
  constructor(id, item, hand) { this.id = id; this.item = item; this.hand = hand; this.tried = new Set(); this.back = []; }
  next({ worn, loose: rest }) {
    const free = (it) => rest.find((l) => l.item.key === it.key && l.item.thing.name === it.thing.name)?.item || [...worn].find(([s, w]) => HANDS.includes(s) && w.key === it.key)?.[1];
    if (!this.over && worn.get(this.id)?.key !== this.item.key) {
      const way = inTheWay(this.id, worn), top = OUTER.find((s) => way.includes(s)) || way[0], it = top ? worn.get(top) : free(this.item);
      if (it && !this.tried.has(it.key)) {
        this.tried.add(it.key); if (!top) return { item: it, keys: intent('sack', this.id, it.thing), hand: this.hand };
        if (top !== this.id && COVER[this.id]) this.back.push(it); return { item: it, keys: intent(top, 'sack', it.thing), hand: null };
      }
    }
    this.over = true;
    while (this.back.length) { const it = free(this.back.pop()); if (it) return { item: it, keys: ['W'], hand: null }; } return null;
  }
}
// NetHack asks which hand a ring goes on, if both are free. The slot it was dropped on has already said.
export const handFor = (to, thing) => (isRing(thing) && { ring1: 'l', ring2: 'r' }[to]) || null;

// Dragging is a shortcut through NetHack's own list of what can be done with an item: these are the letters it uses
// there, best first. If NetHack does not offer one, its list stays open and the player chooses.
export function intent(from, to, thing) {
  if (to === 'out') return ['d'];
  if (to === 'sack') return from === 'sack' ? null : ['-', 'T', 'R'];
  if (to === from) return null;
  if (to === 'weapon') return ['w'];
  if (to === 'quiver') return ['Q'];
  if (to === 'alt' && from === 'weapon') return ['x'];
  return thing.cls === 'armor' ? ['W'] : thing.cls === 'ring' || thing.cls === 'amulet' || to === 'eyes' || thing.name === 'meat ring' ? ['P'] : ['w'];
}
