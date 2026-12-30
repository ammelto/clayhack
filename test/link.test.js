// The links that hold the whole dungeon (game/run2.js): the engine builds the levels again, and the link says what was seen of them and done there.
import { createHash } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import endings from '../src/data/endings.json' with { type: 'json' };
import { Atlas } from '../src/game/atlas.js';
import { Director } from '../src/game/director.js';
import { facts } from '../src/game/facts.js';
import { MOST, open, pack, seal, unpack } from '../src/game/run.js';
import { LAST, lost, open2, pack2 } from '../src/game/run2.js';
import { State } from '../src/game/state.js';
import { linkTo, nameOf, share } from '../src/ui/share.js';
import { compare, links, print } from './linker.mjs';
import { madeUp } from './madeup.mjs';
import { engine, hunter, play } from './player.mjs';

const seeded = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647, STYLES = ['usual', 'diver', 'thorough'], hash = (v) => createHash('sha256').update(v).digest('hex');
// The order in which things go, first the marks of blows and last what was dug. Nothing goes before all that is ahead of it has gone.
const ORDER = [['glaze', /marks of blows/], ['edge', /edges/], ['spots', /where exactly/], ['floor', /picked up/], ['strays', /passing through/], ['yellow', /lighter wounds/], ['dug', /dug/]], gone = (left) => { const at = left.map((w) => ORDER.findIndex(([, r]) => r.test(w))); expect(at).toEqual(at.map((_, i) => i)); return at.length; };
// All that was not said to be left out is there, exactly.
function whole(r) {
  expect(r.error).toBeUndefined(); expect([r.seed, r.odd]).toEqual([r.seed, []]); expect(r.back).toEqual(r.left); expect(r.card).toBe(true); const n = gone(r.left), has = (k) => n <= ORDER.findIndex(([o]) => o === k);
  for (const k of ['glaze', 'edge', 'spots', 'floor', 'yellow']) if (has(k)) expect([r.seed, k, r[k]]).toEqual([r.seed, k, true]); if (has('strays')) expect(r.firsts).toBe(true); if (has('edge')) expect(r.land).toBe(true); return n;
}

describe('a whole dungeon in a link', () => {
  it('is never too long, however long the game was, and all its words are there', async () => {
    const all = await links(Array.from({ length: 60 }, (_, i) => ({ seed: i + 1, levels: 79, style: STYLES[i % 3], most: MOST }))); expect(Math.max(...all.map((r) => r.levels))).toBe(79); for (const r of all) { expect(r.code?.length, r.error).toBeLessThanOrEqual(MOST); expect(r.code).toMatch(/^2[\w-]+$/); whole(r); }
  }, 120000);
  it('comes back exactly when there is room', async () => { for (const r of await links([4, 8, 25, 50, 79, 79].map((levels, i) => ({ seed: 70 + i, levels, style: STYLES[i % 3], most: 99999 })))) { expect(r.left).toEqual([]); whole(r); expect(r.land).toBe(true); } }, 60000);
  it('leaves things out in one order, and no more than it has to', async () => {
    const at = [99999, 4500, 3600, 3000, 2600, 2300, 2100, 1950, 1850, 1750, 1650, 1550, 1450, 1350, 1300, 1250, 1200, 1100, 1000], all = await links(at.map((most) => ({ seed: 9, levels: 79, style: 'thorough', most }))), full = all.map((r) => r.left.filter((w) => !ORDER.some(([, x]) => x.test(w)))), kept = all.filter((_, i) => !full[i].length);
    all.forEach((r, i) => expect(r.code.length).toBeLessThanOrEqual(at[i])); const n = kept.map(whole); expect(n).toEqual([...n].sort((a, b) => a - b)); expect(new Set(n).size).toBeGreaterThan(5); expect(n.at(-1)).toBeGreaterThan(5);
    // Only when nothing else is left to go do whole pages of words go, and then the marks have some room again.
    const first = full.findIndex((w) => w.length); expect(first).toBeGreaterThan(8); expect(full.slice(first).every((w) => w.length)).toBe(true);
    // One step less would not have fitted.
    const { run } = await madeUp(5, { levels: 20 }), all2 = (most) => pack2(run.atlas, () => 'Few words', 0, most, engine), free = await all2(1e6); expect(free.step).toBe(0); let last = 0;
    for (let bytes = Math.ceil((free.code.length * 3) / 4); ; ) { const r = await all2(bytes); if (!r) { expect(last).toBeGreaterThan(5); break; } expect(r.step).toBeGreaterThanOrEqual(last); last = r.step; if (last === LAST) break; bytes = Math.floor((r.code.length * 3) / 4) - 1; } expect(lost(LAST).length).toBe(ORDER.length);
  }, 60000);
  it('is quickly made', async () => { const { run } = await madeUp(3, { levels: 50 }); await seal(run, MOST, engine); const at = performance.now(); const { url, named } = await linkTo(run, 'https://clay.test/play/index.html?a=1#b', engine); expect(performance.now() - at).toBeLessThan(5000); expect(url).toMatch(/^https:\/\/clay\.test\/play\/trophies\?run=2/); expect(named.length).toBeLessThan(1951); expect(named.endsWith(`](${url})`)).toBe(true); }, 30000);
});

describe('a real game in a link', () => {
  it('comes back exactly as it was, maps and marks and words, without the names of others', async () => {
    const runs = await Promise.all([['Valkyrie', 31], ['Samurai', 32], ['Priest', 33], ['Barbarian', 34]].map(async ([role, seed]) => {
      const atlas = new Atlas({ seed }), d = new Director(new State(), atlas), bot = hunter(1500, seeded(seed * 101)); let quit = false;
      const log = await play((ask, m) => { d.take(m.events); if (ask.kind === 'command') atlas.note(d.state); if (quit) return ask.kind === 'extended' ? { name: 'quit' } : { key: 'y', picks: null, text: null }; const a = bot(ask, m); if (a) return a; quit = true; return { key: '#' }; }, { seed, number: seed, options: { role, name: 'Ann' } });
      expect(log.crash).toBeNull(); expect(log.over).toBeTruthy(); return { m: log.over, atlas, who: { ...d.state.hero, kind: 'floor', wears: d.state.gear?.worn } };
    }));
    expect(runs.some((r) => marksOf(r) > 0)).toBe(true);
    for (const run of runs) {
      const { code, left } = await seal(run, MOST, engine), back = await open(code, engine), c = compare(run, back); expect(code[0]).toBe('2'); expect(left).toEqual([]); expect(code.length).toBeLessThan(MOST); expect(c).toEqual({ odd: [], glaze: true, edge: true, land: true, spots: true, firsts: true, floor: true, yellow: true });
      const page = unpack(code, { maps: false }); expect(page.m).toEqual(back.m); expect(page.who).toEqual(back.who); expect(page.atlas.seed).toBe(run.atlas.seed); expect(facts(page)).toEqual(facts(back));      // all that a server needs, and the number, for the room must look the same on the card
    }
  }, 60000);
  it('is packed the old way if it was begun before levels could be built again, or if the engine fails', async () => {
    const { run } = await madeUp(6, { levels: 3 }), { born, begun, ...old } = run.atlas.save(), warn = vi.spyOn(console, 'warn').mockImplementation(() => {}), dead = { worker: () => { const o = { postMessage: () => queueMicrotask(() => o.onmessage?.({ data: { type: 'crash', error: 'gone' } })), terminate() {} }; return o; } };
    expect(new Atlas(old).begun).toBeNull(); expect(await seal({ ...run, atlas: new Atlas({ ...old, levels: run.atlas.levels.values() }) }, MOST, engine)).toEqual(pack(run)); expect(await seal(run, MOST, dead)).toEqual(pack(run)); expect(warn).toHaveBeenCalledTimes(1); warn.mockRestore(); const back = await open(pack(run).code, engine); expect(back.atlas.levels.size).toBe(3); expect(back.atlas.deeds.save().levels).toEqual([]);
  });
  it('has a level that nobody can build again whole', async () => {
    const { run } = await madeUp(7, { levels: 5 }), saved = run.atlas.save(), [a, b] = run.atlas.order, levels = [...run.atlas.levels.values()].map((l) => (l.level === b ? { ...l, squares: l.squares.slice().reverse(), items: l.items.slice().reverse() } : l)), odd = { ...run, atlas: new Atlas({ ...saved, born: saved.born.filter((f) => f.level !== a), levels }) };      // one from before its facts were kept, one that is nothing like it was
    const back = await open((await seal(odd, 99999, engine)).code, engine); expect(compare(odd, back)).toMatchObject({ odd: [], land: true, floor: true, glaze: true, spots: true });
  });
});
const marksOf = (r) => r.atlas.order.reduce((n, l) => n + (r.atlas.deeds.get(l)?.glaze.length || 0), 0);

// The first is all of a short game, the second what there was room for of a longer one.
const KEPT = [
  ['2-APwKZEeYottRDJucZ2Kgk2IGKsJNd6ZdkipWJ4dCWdF0eRNs9wo6d-QLTS125fEg5lg1ceFvX9lBSpeiztRByTTeTX5qOG7dMGrJONMpadsO1D4TfSVWUY3vCgVYK95Q1tVmhIyjiN1UDHc2GxrLTsk_w15a5GPxa6OMVjLGUAFNwG1yDoQVlCl18VZtWtf_GCkOK6vJFVdi2k6Ur85Pgt3NUWOyT71OMMz2gdj3ufH-27ZlQ8MMX4LKGLKtAVUMLN8lafrEsa8tGTHxO3l0XxBd9qaGabQRVmQ4i7ui2R7lStIvxUjzr_T1vIZ0RSBVRgraQUQRX2BZlYxtoMubYTVGas8JIimVGtshA_c2AsMBTAJKDfaJxee8AlSmBJXFrmkTLnWrriGPNfYL_VgE3yL2q2beE59KTBRC2LkTbaSTAI4xhXBtH2OUu_zMDzd42JD0ywjpwZyRdntAkr91cdv6tBmH141MYph-xZRWX3qPyYlqLwiynU4UHVOQy4l0rG1YcsQ0-_-F4pqfTNLk1CrzLdaBlnVZnnwv1366glZUDmCtDb3i6hhFeAxvJQWUW3MhQ5VD2dX10w9lu5tbulN8cbjGEXIsOq2jC6pBkT0gUMUgmviKVPKbIzJsi_jtinppbXhlHjGn9GZ4sugI2rmYy3ZsOx8DTITSKejRAneIrX6HrkUu3aBDktf4mbpctPrlf7623eSyDabv7Uh0VRv4nyl6AdWTVsP7TS0vt3LV4HYUhzKXATuA1pO1VoACZiwf2W2oOlo7KGuaQ7hnYIcuK5V7xp4zfVKbZ4-ZiRlzBQjPUqL3vZGl3JpRikoEfU4S-mb0mtXm7ulBBNzN9RCLc8EAzdiopoK407dv6OudXbvqbzzX4ZZ2jPfUMKpqNI8KnmjDBdgwHq5O_dajIFg34lqmwl8UxlcPpMcgMwFyu4onXfJ4dVdD731QwbCgRoxIpU8JKVYPx1fCkaXkvThfeRYeI4eK8ojtz0FFlk19UcMkuYOVP6pfiM1DMXwaAKpwVNsAB8JFhybMfYCIYYEPFx7MN7yCxHK0fyWUdxgxBcdNx0jruDapSQvA_LY96EicpmMMvAl3kvHn0tQCxaAzCvW3i8iLDUVy5h31YVyEbLXs86Rrr_5SYic6jm2jLf3iYLRAOx6IAe6mXWwET-4LkYJrQbZZCNfksPxJJwhXPeOsdYlfI8udG_0MnPgIniR11V-IMDw4XUvmWd2dqhB29SwHrvto2q4AQ3Asl_dtmfNF7b6xGVsMCYSDA8cT2LHlOsD-N0IPtIJMr9g8hP2r7Lcci5GZKXHyS42zgnRDay-e3ksB4HxLvVHp8xmjnuHCIK7iRtn4BLGU1A5FyNo0lnyPecD7bvfbAKHEnsMlCfoa-BYRUB12OL9riNT', 'd0000e1253a294ef1b9370f2047544245b16873e6af4b645ac30aed61ee3d420'],
  ['2-APwKZEfwqX9yRTryCFgfip6vvpSoIom1FvUxwozWtxcO5Bdl7xfz8iCgZC-xZUh6OuUN13GAi9cwMYrktiNPBJZ7fHnOgZoPuPtoRaLv-wuIuXbBMww-S4nhmK9nbknNXoGsQ_hvU2HkbYVS03tB26UQ19BirekW59nmv0bYnkr5PHjVbjcozplNT3-9vkNjWTATDqvglfFSvOhk8yrQ0k5tAhWVSOfvv9LD0fjSisMxncColbhEPyyDzgu9OIqU2RTxQVPw8M0yhg4zEsO0-L8gDNnKIQi_TMPMh3LnbMc0GUFejGIzVBhVIDynopB9DswEfX54LZQNMvb8UrJw0PLZ7QWY_nk_ayzuU-NMqF7NAQz4Fqt6PrFOKzG6DFnvNpMm7x4lJ3R8BtgumjDOulZfYtG_iG9RPSkOgkeD5IFjgtsTjU6tceU0D_QC__Ab3OxVAeiKsCPdVkNB_N0OSOKIvygSD0ZTsurn-TLUrQlFOmMJ586F95OP7HKR4tYj8Df2rofOixKyzRviQteYAGVfS5gET0sfE5mGLzf3P4BG99-NIpdRx1H-C6QvbBlsBgw2lLfy8nM6T6YMzz8OKK-yUW14NunaWa_ZUtA0pqICV72vtCwCjB43b7q-2mUcFhXNuGWiuN6w8nmgtPz3Timm_78_2vgKKvp7fboZYRPQOuF-eFz8huFIsHe7lYsbnnxaVV4n-J3xfBUtZUrKqjjhd_PiOqF9GxOamFLqDUPxwj3PPk6ToxbUXSqEoIwyKtISHH0BJJVn_88lpKt4Dzp8KCmGx9Y9b3Sz9MOo1c0m1aLHNUi3rQOHgsJkXxIJE9Spi83sDjvTeSOJ4eS6Z_aIOU-bfz8PyVBclWDEktyLIUcXExnjdcG11ooEVdaCDXpK2k2n0mIzSuYOCoK5ts-ywAUzAB2tGgKq7zL9gi9URS4MdwY0xmmkZHFrefz0AKhH86W_Hjf1OnwyX0IK2ArM-SABr4RHmJE33N8mbniZFse1oobT7t1M67ytkyxcsQOseDp8SgHlg3o0Z__nvGuI0_gqzpKpQjlftsIAGcyfQhyFPaLHL6r5de6l-TeocVFXa9m534NJT2oSgpNsCqxmiHHGzFRD3HYIa-Y8oLbxPfBfOrCGD34vVH3lFcbqd6WI8RsZvx4c9Pzr3IrKI9wX8Kkm2rQKxFpLPSsR4KQe2o-Vzo5_OWwF7o', '133fda082ceb4a984cf872a4fdb7cec7f4b696418b90c6d0476b5aafa3ad30ab'],
];
describe('the share button', () => {
  // A page with nothing on it but what share() needs. There is no engine in it, so the link is of the old kind.
  const page = ({ phone = false, write = async () => {}, writeText = async () => {}, sheet } = {}) => {
    const els = {}, el = (id) => (els[id] ||= { textContent: '', value: '', shown: false, hidden: true, showModal() { this.shown = true; }, select() {} }); vi.stubGlobal('document', { getElementById: el }); vi.stubGlobal('location', { href: 'https://clay.test/play/' }); vi.stubGlobal('matchMedia', () => ({ matches: phone }));
    vi.stubGlobal('ClipboardItem', class { constructor(o) { this.o = o; } }); vi.stubGlobal('navigator', { clipboard: { write, writeText }, ...(sheet && { share: sheet }) }); vi.spyOn(console, 'warn').mockImplementation(() => {}); return el;
  }, run = async (seed) => (await madeUp(seed, { levels: 2 })).run;
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });
  it('asks to copy before the link is made, while the browser still lets it', async () => { let got = null; const r = await run(11), el = page({ write: async ([i]) => { got = i.o['text/plain']; await got; } }), done = share(r); expect(got).toBeInstanceOf(Promise); expect(el('shareNote').textContent).toBe('Making the link…'); await done; expect(await (await got).text()).toMatch(/^\[[^[\]()]+\]\(https:\/\/clay\.test\/play\/trophies\?run=[\w-]+\)$/); expect(el('shareNote').textContent).toMatch(/^Link copied\./); });
  it('copies the plain way, or shows the link, where that is not allowed', async () => {
    const no = async () => { throw new Error('no'); }, r = await run(12), texts = []; let el = page({ write: no, writeText: async (t) => { texts.push(t); } }); await share(r); expect(texts.length).toBe(1); expect(el('linkCard').shown).toBe(false);
    el = page({ write: no, writeText: no }); await share(r); expect(el('linkCard').shown).toBe(true); expect(el('link').value).toBe(texts[0]);
  });
  it('uses the list of places on a phone', async () => { const sent = [], write = vi.fn(async () => {}), el = page({ phone: true, write, sheet: async (o) => { sent.push(o.url); } }); await share(await run(13)); expect(sent.length).toBe(1); expect(write).not.toHaveBeenCalled(); expect(el('linkCard').shown).toBe(false); expect(sent[0]).toMatch(/^https:/); const b = el('shareOther'); expect([b.hidden, b.textContent]).toEqual([false, 'Copy for Discord']); await b.onclick(); expect(await (await write.mock.calls[0][0][0].o['text/plain']).text()).toMatch(new RegExp(`^\\[.+\\]\\(${sent[0].replace(/[?.]/g, '\\$&')}\\)$`)); });
  it('sends a picture along before the link is there, and goes without if that fails', async () => {
    const canvas = { toBlob: (ok) => ok('the picture') }, r = await run(15), sent = [], el = page(); vi.stubGlobal('fetch', async (url, o) => { expect(el('shareNote').textContent).toBe('Making the link…'); sent.push([url, o.method, o.body]); return {}; }); const names = [], photo = async (f) => { names.push(f.name); return canvas; };
    await share(r, photo); expect(sent.length).toBe(1); expect(sent[0][0]).toMatch(/^https:\/\/clay\.test\/play\/trophies\.jpg\?run=[\w-]+$/); expect(sent[0].slice(1)).toEqual(['POST', 'the picture']); expect(names).toEqual([facts(r).name]); await share(r, photo); expect(sent.length).toBe(1);      // once is enough
    for (const [seed, bad] of [[16, async () => { throw new Error('no'); }], [17, async () => null]]) { const el2 = page(); await share(await run(seed), bad); expect(el2('shareNote').textContent).toMatch(/^Link copied\./); } expect(sent.length).toBe(1);
  });
  it('has the bare link too, for places that do not know such names', async () => { const got = [], el = page({ write: async ([i]) => { got.push(await (await i.o['text/plain']).text()); } }); await share(await run(14)); const b = el('shareOther'); expect(b.hidden).toBe(false); await b.onclick(); expect(got[1]).toMatch(/^https:\/\/clay\.test\/play\/trophies\?run=[\w-]+$/); expect(got[0].endsWith(`](${got[1]})`)).toBe(true); expect(b.hidden).toBe(true); });
  it('names it with nothing that Discord would read as its own', () => {
    expect(nameOf('Zoë the Man-at-arms reached dungeon level 3')).toBe('Zoë the Man-at-arms reached dungeon level 3'); expect(nameOf('](x) @everyone <@1> :a: **b** `c` ~~d~~ ||e|| http://f.com \\ # ascended')).toBe('x everyone 1 a b c d e http f com ascended');
    expect(nameOf('[]')).toBe('A dungeon in ClayHack'); const long = nameOf(`${'word '.repeat(40)}end`); expect(long.length).toBeLessThan(91); expect(long.endsWith('word')).toBe(true);
  });
});

describe('links for ever', () => {
  // An engine whose levels are made another way since rules 2, and which still knows the old way, or has forgotten it.
  const later = (forgot = false) => { const told = []; return { told, newest: 2, worker() { const w = engine.worker(), o = { postMessage(m) { if (m.type === 'rebuild') { o.rules = m.rules; told.push(m.rules); } w.postMessage(m); }, terminate: () => w.terminate() }; w.onmessage = ({ data }) => { if (data.type === 'rebuilt' && (forgot || o.rules >= 2)) for (const l of data.levels) l.squares = l.squares.slice().reverse(); o.onmessage({ data }); }; w.onerror = (e) => o.onerror(e); return o; } }; };
  it('all still open', async () => {
    // If this fails, links that people have already sent are broken. Do not change it. If levels are made another way now, raise CLAY_RULES_NOW in winshim.c and keep the
    // old way next to the new one. If it is the packing that is to change, give the new way a number of its own in run.js.
    expect(hash(endings.text)).toBe('36b39592de6d2c2b9e7dc406a6a62c95ff0b570fd20b3d0361c22b2a865c1a38');
    for (const [code, is] of KEPT) expect(print(await open(code, engine))).toBe(is);
  });
  it('are opened by the rules they were made by', async () => {
    const { run } = await madeUp(8, { levels: 6 }), old = await seal(run, 99999, engine), now = later(), back = await open(old.code, now); expect(compare(run, back)).toMatchObject({ odd: [], land: true, floor: true, glaze: true }); expect(new Set(now.told)).toEqual(new Set([1]));
    const next = { ...later(), rules: 2 }, made = await pack2(run.atlas, () => 'x', 0, 1e6, next); expect(new Set(next.told)).toEqual(new Set([2])); const two = later(), again = await open2(made.code, two); expect(two.told).toEqual([2]); expect(again.atlas.get(run.atlas.order[2]).squares).toEqual(run.atlas.get(run.atlas.order[2]).squares);
    await expect(open(old.code, later(true))).rejects.toThrow('cannot be built'); await expect(open2(made.code, engine)).rejects.toThrow('This is no run');      // never another dungeon
  });
  it('are not harmed by anything in the way', async () => {
    const { run } = await madeUp(9, { levels: 4 }), { code } = await seal(run, MOST, engine), r = seeded(77), bad = ['', '2', '2abc', '2!!', `2${'A'.repeat(300)}`, `2${'_'.repeat(300)}`, `2${'x'.repeat(9000)}`, code.slice(0, 200), ...Array.from({ length: 12 }, () => { const i = 1 + Math.floor(r() * (code.length - 1)); return `${code.slice(0, i)}${code[i] === 'A' ? 'B' : 'A'}${code.slice(i + 1)}`; })];
    for (const b of bad) { try { unpack(b, { maps: false }); } catch (e) { expect(e).not.toBeInstanceOf(RangeError); } try { const o = await open(b, engine); expect(o.atlas.levels.size).toBeLessThan(129); } catch (e) { expect(e.message).toBeTruthy(); } }
  }, 60000);
});
