// The pages NetHack reads as it goes (its help, its levels) are packed into one file, nhdat: a line of totals (the second is how many pages, the last
// how long all of it is), then a line for each page with its name and where it starts, then the pages themselves. See readlibdir() in dlb.c.
const read = (b) => new TextDecoder('latin1').decode(b), write = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0) & 255);

function parts(all) {
  const top = all.split('\n', 1)[0], list = []; let at = top.length + 1;
  for (let n = +top.trim().split(/\s+/)[1]; n > 0; n--) { const end = all.indexOf('\n', at), m = /^(.)(\S+)( +)(\d+)$/.exec(all.slice(at, end)); if (!m) throw new Error('nhdat is not as it should be'); list.push({ how: m[1], name: m[2], at: +m[4] }); at = end + 1; }
  return { top, list, start: at };
}
// One page, or undefined.
export function pageIn(bytes, name) { const all = read(bytes), { list } = parts(all), i = list.findIndex((p) => p.name === name); return i < 0 ? undefined : all.slice(list[i].at, list[i + 1]?.at); }
// The same file with other words on some of its pages: { name: text }. There must be such a page already.
export function withPages(bytes, pages) {
  const all = read(bytes), { top, list, start } = parts(all); for (const name of Object.keys(pages)) if (!list.some((p) => p.name === name)) throw new Error(`nhdat has no page ${name}`);
  // The first of them is this list itself. Every number is as wide as it was, so the others begin where they did.
  let at = start, lines = '', body = ''; list.forEach((p, i) => { const text = i ? pages[p.name] ?? all.slice(p.at, list[i + 1]?.at) : ''; lines += `${p.how}${p.name} ${String(i ? at : 0).padStart(8)}\n`; body += text; at += text.length; });
  const head = `${top.replace(/\d+\s*$/, (n) => String(at).padStart(n.length))}\n${lines}`; if (head.length !== start || list[1].at !== start) throw new Error('nhdat is not as it should be'); return write(head + body);
}
