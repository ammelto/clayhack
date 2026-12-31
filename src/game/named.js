// What the game is called, in what it says while it is played: this one is ClayHack. Whoever made NetHack keeps its name wherever it is about them: the version, the history, the license and every credit. No page and no three.js.
const NAME = /\bNetHack\b(?!\.(org|cnf))/g, CREDIT = /copyright|licen[cs]e|stichting|\bdev(elopment )?team/i, ABOUT = /NetHack\W+(version|history)|(about|version of|history of) NetHack/i;
export const named = (text) => (typeof text === 'string' && !CREDIT.test(text) && !ABOUT.test(text) ? text.replace(NAME, 'ClayHack') : text);
// A page is about them as a whole, or not at all.
const page = (lines) => (lines.some((l) => CREDIT.test(l)) || ABOUT.test(lines.find((l) => l?.trim()) || '') ? lines : lines.map(named));
const asked = (ask) => ask && { ...ask, ...(ask.query && { query: named(ask.query) }), ...(ask.title && { title: named(ask.title) }), ...(ask.lines && { lines: page(ask.lines) }), ...(ask.items && { items: ask.items.map((i) => (i.text ? { ...i, text: named(i.text) } : i)) }), ...(ask.commands && { commands: ask.commands.map((c) => ({ ...c, about: named(c.about) })) }) };
// A turn, as protocol.js has it.
export const renamed = (m) => ({ ...m, ...(m.events && { events: m.events.map((e) => (e.t === 'message' ? { ...e, text: named(e.text) } : e)) }), ...(m.ask && { ask: asked(m.ask) }) });
