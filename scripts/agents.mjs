// Keeps the documents in agents/ tied together (see 00.01 there): `node scripts/agents.mjs` fills in what follows from the index, and says what is wrong, also with the numbers that the code points to.
// The index has the names of areas and categories and when to read each document. From it come the line at the top of every document and the text of its
// Related links, which go both ways. test/agents.test.js fails when this would still change something.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const LINE = /^- \[?(\d\d\.\d\d)\b(?:[^\]\n]*\]\([^)\n]*\))?(?:: *(.*))?$/;
const PATH = /^(?:src|test|scripts|server|public|debug|docs|engine)\/[\w./-]+\.\w+$/;

export function tidy(root) {
  const base = join(root, 'agents'), files = readdirSync(base, { recursive: true }).map(String).filter((f) => f.endsWith('.md')).sort();
  const wrong = [], docs = new Map(), texts = new Map(), notes = [];
  for (const f of files) {
    const text = readFileSync(join(base, f), 'utf8'), m = f.match(/^(\d)0-\1[9]-[\w-]+\/(\1\d)-[\w-]+\/(\2\.\d\d)-[\w-]+\.md$/);
    if (!m) { wrong.push(`${f}: the number does not fit its folders`); continue; }
    if (docs.has(m[3])) { wrong.push(`${f}: ${m[3]} is taken by ${docs.get(m[3]).f}`); continue; }
    const title = text.match(/^# (\d\d\.\d\d) (.+)\n/);
    if (title?.[1] !== m[3]) wrong.push(`${f}: has to begin with "# ${m[3]} Title"`);
    docs.set(m[3], { f, text, title: title?.[2] ?? '', related: new Set() });
    if (text.split('\n').length > 600) notes.push(`${f}: more than 600 lines. Can it be split by subject?`);
  }
  const index = docs.get('00.00'), names = new Map(), when = new Map();
  const link = (id) => `[${id} ${docs.get(id).title}](../../${docs.get(id).f})`;
  const lines = index.text.split('\n').map((l) => {
    const head = l.match(/^##+ (\d\d(?:-\d\d)?) (.+)$/), m = l.match(LINE);
    if (head) names.set(head[1], head[2]);
    if (!m) return l;
    if (!docs.has(m[1])) { wrong.push(`index: there is no ${m[1]}`); return l; }
    if (when.has(m[1])) wrong.push(`index: ${m[1]} is there twice`);
    if (!m[2]) wrong.push(`index: does not say when to read ${m[1]}`);
    when.set(m[1], m[2] ?? '');
    return `- ${link(m[1])}: ${m[2] ?? ''}`;
  });
  texts.set(index.f, lines.join('\n'));
  for (const [id, d] of docs) if (d !== index) {
    if (!when.has(id)) wrong.push(`index: ${id} is missing`);
    const part = d.text.split('\n## Related\n')[1];
    if (part === undefined) wrong.push(`${d.f}: has no "## Related" at its end`);
    for (const l of (part ?? '').split('\n')) { const to = l.match(LINE)?.[1]; if (to && docs.has(to) && to !== id && to !== '00.00') d.related.add(to); }
  }
  for (const [id, d] of docs) for (const to of d.related) docs.get(to).related.add(id);
  for (const [id, d] of docs) if (d !== index && when.has(id)) {
    const area = `${id[0]}0-${id[0]}9`, cat = id.slice(0, 2);
    for (const n of [area, cat]) if (!names.has(n)) wrong.push(`index: has no heading for ${n}`);
    const crumbs = `[Index](../../${index.f}) › ${area} ${names.get(area)} › ${cat} ${names.get(cat)}`;
    const body = d.text.split('\n## Related\n')[0].replace(/^# .+\n/, '').replace(/^\s*\[Index\]\(.*\n/, '').trim();
    if (!d.related.size) wrong.push(`${d.f}: nothing leads on from it`);
    texts.set(d.f, `# ${id} ${d.title}\n\n${crumbs}\n\n${body}\n\n## Related\n\n${[...d.related].sort().map((to) => `- ${link(to)}: ${when.get(to) ?? ''}`).join('\n')}\n`);
  }
  const all = [...texts].map(([f, t]) => [join('agents', f), t]).concat([['AGENTS.md', readFileSync(join(root, 'AGENTS.md'), 'utf8')]]);
  for (const [f, t] of all) {
    for (const [, to] of t.matchAll(/\]\(([^)#\s]+)\)/g)) if (!/^\w+:/.test(to) && !existsSync(resolve(root, dirname(f), to))) wrong.push(`${f}: ${to} leads nowhere`);
    for (const [, p] of t.replace(/```[^]*?```/g, '').matchAll(/`([^`\n]+)`/g)) if (PATH.test(p) && !existsSync(join(root, p))) wrong.push(`${f}: there is no ${p}`);
  }
  // The code points to documents by number: `see agents 23.01`.
  for (const dir of ['src', 'test', 'scripts', 'server', 'debug']) for (const f of readdirSync(join(root, dir), { recursive: true }).map(String)) if (/\.(m?js|css|sh|c|h)$/.test(f) && !/node_modules|wasm/.test(f)) {
    for (const [, id] of readFileSync(join(root, dir, f), 'utf8').matchAll(/\bagents (\d\d\.\d\d)\b/g)) if (!docs.has(id)) wrong.push(`${dir}/${f}: there is no agents ${id}`);
  }
  return { wrong, notes, changed: [...texts].filter(([f, t]) => readFileSync(join(base, f), 'utf8') !== t) };
}

if (process.argv[1] && resolve(process.argv[1]) === new URL(import.meta.url).pathname) {
  const root = new URL('..', import.meta.url).pathname, { wrong, notes, changed } = tidy(root);
  for (const [f, t] of changed) { writeFileSync(join(root, 'agents', f), t); console.log(`filled in  ${f}`); }
  for (const n of notes) console.log(`look at    ${n}`);
  for (const w of wrong) console.log(`wrong      ${w}`);
  if (!changed.length && !wrong.length) console.log('agents/ is in order');
  process.exitCode = wrong.length ? 1 : 0;
}
