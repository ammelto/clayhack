// Finding one of NetHack's commands by what somebody types: its name, or a word of what it is for. No page and no three.js.

// Eight ways to walk, rush and run each have a name too. Nobody looks for those, nor for what only makes sense in a terminal.
const DULL = /^(#|\?|(move|rush|run)(north|south|east|west).*|shell|suspend|redraw|perminv|reqmenu)$/;
// Those that have a key are done with it, so that the game does what it does for the key: the sack asks what to eat, and the belt and the book come out.
export const KEYS = { apply: 'a', cast: 'Z', close: 'c', drop: 'd', eat: 'e', fire: 'f', inventory: 'i', kick: '\x04', look: ':', open: 'o', pay: 'p', pickup: ',', puton: 'P', quaff: 'q', quiver: 'Q', read: 'r', remove: 'R', search: 's', takeoff: 'T', throw: 't', wear: 'W', wield: 'w', zap: 'z' };
export const tidy = (typed) => typed.replace(/^[\s/#]+/, '').toLowerCase();
// All of them, the often useful (their names, in order) first, and then by name.
export function shelve(list, often = []) { const rank = (c) => (c.own ? -1 : often.includes(c.name) ? often.indexOf(c.name) : 1000); return list.filter((c) => !DULL.test(c.name)).sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name)); }
// The best first: called just that, begins with it, a word of what it is for begins with it, has it somewhere. Of two words the first is enough: "eat apple" is eat.
export function find(shelf, typed) {
  const all = tidy(typed).trim(), look = (q) => { const bare = q.replace(/\s+/g, ''), score = ({ name, about }) => { const a = about.toLowerCase(); return name === bare ? 0 : name.startsWith(bare) ? 1 : a.split(/[^a-z']+/).some((w, i, ws) => ws.slice(i).join(' ').startsWith(q)) ? 2 : name.includes(bare) || a.includes(q) ? 3 : 9; }; return shelf.map((c, i) => [score(c), i, c]).filter(([s]) => s < 9).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(([, , c]) => c); };
  if (!all) return shelf; const found = look(all); return found.length || !all.includes(' ') ? found : look(all.split(/\s+/)[0]);
}
