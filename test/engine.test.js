// These tests play the real NetHack engine.
import { CONDITION } from '../src/ui/hud.js';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { State, TRAP } from '../src/game/state.js';
import { Explorer } from './explorer.mjs';
import { hunter, play, wanderer } from './player.mjs';

const texts = (log) => log.events.filter((e) => e.t === 'message').map((e) => e.text);
const status = (log, f) => log.events.filter((e) => e.t === 'status' && e.field === f).at(-1)?.value;
// Follow a script of answers, keyed by what is being asked. Dismisses whatever it does not expect.
const script = (steps) => {
  const left = [...steps];
  return (ask) => {
    if (!left.length && ask.kind === 'command') return null;
    const s = left[0];
    if (s && s.on === ask.kind) { left.shift(); return typeof s.say === 'function' ? s.say(ask) : s.say; }
    return ask.kind === 'command' ? { key: 's' } : ask.kind === 'line' ? { text: null } : ask.kind === 'menu' ? { picks: null } : ask.kind === 'extended' ? { name: null } : { key: '\x1b' };
  };
};
const cmd = (key) => ({ on: 'command', say: { key } });

describe('the engine', () => {
  it('is NetHack 5.0.1', async () => {
    const log = await play(script([cmd('#'), { on: 'extended', say: { name: 'versionshort' } }, cmd('s')]));
    expect(texts(log).join('\n')).toMatch(/NetHack Version 5\.0\.1/);
  });

  // The sides of hallways stand only where rock has been seen (view/themes.js), so the two must be told apart.
  it('tells rock the hero has seen from squares nobody has, and remembers it on coming back', async () => {
    const s = new State(), bot = new Explorer({ descend: false }), hall = (c) => /corr$/.test(c?.terrain.sym || ''), kind = (x, y) => { const c = s.cell(x, y); return !c || c.terrain.unknown ? 'unseen' : c.terrain.sym; };
    const round = (x, y) => [-1, 0, 1].flatMap((j) => [-1, 0, 1].map((i) => [x + i, y + j])).filter(([a, b]) => a !== x || b !== y); let walked = 0, before = null, after = null, unseen = 0; const jumps = ['2', '1'];
    const log = await play((ask, m) => {
      for (const e of m.events) s.apply(e); if (ask.kind === 'line') return { text: jumps.shift() ?? null }; if (ask.kind !== 'command') return bot.reply(ask);
      const map = () => new Map([...s.cells.values()].filter(hall).flatMap((c) => round(c.x, c.y)).map(([x, y]) => [`${x},${y}`, kind(x, y)]));
      if (before) { if (jumps.length) return { key: '\x16' }; after = map(); return null; }
      const h = s.hero; if (h && hall(s.cell(h.x, h.y))) { walked++; for (const [x, y] of round(h.x, h.y)) if (kind(x, y) === 'unseen') unseen++; }
      if (walked >= 30) { before = map(); return { key: '\x16' }; } return { key: bot.next(s)[0] };
    }, { options: { playmode: 'debug', role: 'Valkyrie', race: 'human', align: 'neutral', pettype: 'none' }, seed: 4 });
    expect(log.crash).toBeNull(); expect(unseen).toBe(0); const rock = [...before].filter(([, k]) => k === 'S_stone'); expect(rock.length).toBeGreaterThan(8); expect([...before.values()]).toContain('unseen');
    expect(jumps).toEqual([]); for (const [at] of rock) expect(after.get(at), at).toBe('S_stone');
  });

  it('says what lies under the hero: dropped, walked off and onto, heaped up, picked up again', async () => {
    const s = new State(), seen = [], all = { on: 'menu', say: (a) => ({ picks: a.items.filter((i) => i.pick).map((i) => ({ index: i.index, count: -1 })) }) };
    const here = () => { const c = s.cell(s.hero.x, s.hero.y); expect(c.stood).toBe(true); return c.thing && `${c.thing.name}${c.thing.pile ? ' and more' : ''}`; };
    const step = script([cmd('d'), { on: 'key', say: { key: 'b' } }, cmd('l'), cmd('h'), cmd('d'), { on: 'key', say: { key: 'a' } }, cmd('l'), cmd('h'), cmd(','), all]);
    const log = await play((ask, m) => { for (const e of m.events) s.apply(e); if (ask.kind === 'command') seen.push(here()); return step(ask); }, { options: { playmode: 'debug', role: 'Valkyrie', race: 'human', align: 'neutral', pettype: 'none' }, seed: 1 });
    expect(log.crash).toBeNull(); expect(seen).toEqual([null, 'dagger', null, 'dagger', 'spear and more', null, 'spear and more', null]);
  });

  it('shows every part of the status line, in the colours the player asked for', async () => {
    const options = { playmode: 'debug', role: 'Valkyrie', race: 'human', align: 'neutral', pettype: 'none' };
    const rules = 'OPTIONS=showexp,time,weaponstatus,armorstatus,terrainstatus,showvers,statushilites:10\nOPTIONS=hilite_status:dexterity/>0/red&bold\nOPTIONS=hilite_status:condition/blind/yellow&inverse\n';
    const s = new State(), at = [], step = script([cmd('#'), { on: 'extended', say: { name: 'polyself' } }, { on: 'line', say: { text: 'jackal' } }, cmd('s'), cmd('#'), { on: 'extended', say: { name: 'polyself' } }, { on: 'line', say: { text: 'human' } }, cmd('s'), cmd('\x17'), { on: 'line', say: { text: 'blindfold' } }, cmd('P'), { on: 'key', say: (a) => ({ key: a.choices?.[0] || 'e' }) }, cmd('s')]);
    const log = await play((ask, m) => { for (const e of m.events) s.apply(e); at.push({ ...s.status }); return step(ask); }, { options, files: { '/.nethackrc': new TextEncoder().encode(rules) }, seed: 3 });
    expect(log.crash).toBeNull();
    expect(at[0].level).toBe('1'); expect(at[0].hd || '').toBe(''); expect(at[0].exp).toBe('0'); for (const f of ['weapon', 'armor', 'version', 'align']) expect(at[0][f], f).toBeTruthy(); expect(s.looks.dex).toEqual({ color: 1, bold: true });
    const beast = at.find((o) => o.hd); expect(beast, 'hit dice while a jackal').toBeTruthy(); expect(beast.level).toBe(''); expect(beast.exp).toBe('');
    expect(s.conditions).toContain('blind'); expect(s.moods.blind).toEqual({ color: 11, inverse: true });
  });

  it('can turn on the weapon, armour and terrain parts of the status line from the Options menu', async () => {
    const options = { role: 'Valkyrie', race: 'human', align: 'neutral', pettype: 'none' }, names = /^\s*(weaponstatus|armorstatus|terrainstatus)\b/, s = new State(); let n = 0, picked = [];
    const log = await play((ask, m) => {
      for (const e of m.events) s.apply(e);
      if (ask.kind === 'command') return [{ key: 'm' }, { key: 'O' }, { key: 's' }][n++] || null;
      if (ask.kind === 'menu') { const on = ask.items.filter((i) => i.pick !== false && names.test(i.text)); picked.push(...on.map((i) => names.exec(i.text)[1])); return { picks: on.length ? on.map((i) => ({ index: i.index, count: -1 })) : null }; }
      return { key: '\x1b' };
    }, { options, seed: 5 });
    expect(log.crash).toBeNull(); expect([...new Set(picked)].sort()).toEqual(['armorstatus', 'terrainstatus', 'weaponstatus']);
    expect(texts(log).join(' ')).not.toMatch(/not supported/); for (const f of ['weapon', 'armor', 'terrain']) expect(s.status[f]?.trim(), f).toBeTruthy();
  });

  it('knows the water the hero is under, and the floor again afterwards', async () => {
    const options = { playmode: 'debug', role: 'Valkyrie', race: 'human', align: 'neutral', pettype: 'none' }, s = new State(), at = [];
    const step = script([cmd('\x17'), { on: 'line', say: { text: 'blessed amulet of magical breathing' } }, cmd('P'), { on: 'key', say: (a) => ({ key: a.choices?.[0] || 'e' }) }, cmd('\x17'), { on: 'line', say: { text: 'pool' } }, cmd('h'), cmd('m'), cmd('l'), cmd('m'), cmd('h'), cmd('s')]);
    const log = await play((ask, m) => { for (const e of m.events) s.apply(e); if (ask.kind === 'command') at.push([s.gear?.flags.includes('underwater'), s.cell(s.hero.x, s.hero.y)?.terrain.sym]); return step(ask); }, { options, seed: 5 });
    expect(log.crash).toBeNull(); const under = at.filter(([wet]) => wet); expect(under.length, JSON.stringify([at, texts(log)])).toBeGreaterThan(0); for (const [, sym] of under) expect(sym).toMatch(/pool|water/);
    expect(at.at(-1)[1], JSON.stringify([at, texts(log)])).not.toMatch(/pool|water/);
  });

  it('has words for every condition NetHack can show', async () => {
    const real = [...readFileSync('engine/include/botl.h', 'utf8').matchAll(/define BL_MASK_(\w+)\s+0x/g)].map((m) => m[1].toLowerCase()); expect(real.length).toBe(30);
    expect(real.filter((c) => !CONDITION[c]?.trim())).toEqual([]); expect(Object.keys(CONDITION).filter((c) => !real.includes(c))).toEqual([]);
    const s = new State(); let n = 0; const log = await play((ask, m) => { for (const e of m.events) s.apply(e); if (ask.kind === 'command') return [{ key: 'w' }, { key: 's' }][n++] || null; return { key: ask.kind === 'key' ? '-' : '\x1b' }; }, { options: { role: 'Valkyrie', race: 'human', align: 'neutral', pettype: 'none' }, files: { '/.nethackrc': new TextEncoder().encode('OPTIONS=cond_barehanded\n') }, seed: 5 });
    expect(log.crash).toBeNull(); expect(s.conditions).toContain('bareh');
  });

  it('has a mail daemon, who brings letters that can be read, unless told not to', async () => {
    const wait = async (rc) => {
      let n = 0, key = '', read = false; const who = new Set();
      const log = await play((ask, m) => {
        for (const e of m.events) { if (e.t === 'message') key ||= /^(\w) - .*stamped scroll/.exec(e.text)?.[1] || ''; if (e.t === 'cell' && e.who) who.add(e.who.name); }
        if (ask.kind === 'command') { if (key && !read) { read = true; return { key: 'r' }; } return read || n++ > 2200 ? null : { key: 's' }; }
        if (ask.kind === 'menu') return { picks: null }; return { key: /Read anyway/.test(ask.query || '') ? 'y' : /read/i.test(ask.query || '') ? key : /^Die/.test(ask.query || '') ? 'n' : '\x1b' };
      }, { options: { role: 'Valkyrie', race: 'human', align: 'neutral', playmode: 'debug', pettype: 'none' }, files: rc && { '/.nethackrc': new TextEncoder().encode(rc) }, seed: 5 });
      expect(log.crash).toBeNull(); return { who, read, said: texts(log).join(' ') };
    };
    const mail = await wait(); expect(mail.who).toContain('mail daemon'); expect(mail.said).toMatch(/I have some mail for you/); expect(mail.read).toBe(true); expect(mail.said).toMatch(/It reads:/);
    const none = await wait('OPTIONS=!mail\n'); expect(none.said).not.toMatch(/some mail for you/);
  }, 60000);

  it('can show the score while playing', async () => {
    const s = new State(); let n = 0; const log = await play((ask, m) => { for (const e of m.events) s.apply(e); return ask.kind === 'command' ? (n++ < 3 ? { key: 's' } : null) : { key: '\x1b' }; }, { files: { '/.nethackrc': new TextEncoder().encode('OPTIONS=showscore\n') }, seed: 5 });
    expect(log.crash).toBeNull(); expect(s.status.score).toMatch(/\d/);
  });

  it('takes Escape, or a key that was not offered, as no', async () => {
    const options = { playmode: 'debug', role: 'Valkyrie', race: 'human', align: 'neutral', pettype: 'none' };
    for (const key of ['\x1b', 'Z', '\r', 'N']) {
      const asked = []; let quit = 3; const log = await play((ask) => { if (ask.kind === 'command') return quit-- > 0 ? { key: '#' } : null; if (ask.kind === 'extended') return { name: 'quit' }; if (ask.kind === 'key') { asked.push(ask.query); return { key }; } return { key: '\x1b' }; }, { options, seed: 3 });
      expect(asked.length, JSON.stringify(key)).toBe(3); expect(log.over).toBeNull(); expect(texts(log).join(' ')).not.toMatch(/disorder|yn_function/);
    }
    const rings = await play(script([cmd('\x17'), { on: 'line', say: { text: 'ring of adornment' } }, cmd('P'), { on: 'key', say: { key: 'e' } }, { on: 'key', say: { key: '\x1b' } }, cmd('s')]), { options, seed: 3 }); expect(texts(rings).join(' ')).not.toMatch(/disorder|yn_function/);
  });

  // Large boxes, because no pet can carry one off: whoever walks over them, they are there.
  it('says what lies under any creature', async () => {
    const s = new State(), boxes = new Set(), on = new Set(), all = (a) => ({ picks: a.items.filter((i) => i.pick).map((i) => ({ index: i.index, count: -1 })) }); let n = 0, wrong = [];
    const keys = ['l', 'l', 'j', 'h', 'h'].flatMap((go) => ['\x17', 'D', go]);
    const log = await play((ask, m) => {
      for (const e of m.events) s.apply(e); if (ask.kind === 'line') return { text: 'large box' }; if (ask.kind === 'menu') return all(ask); if (ask.kind !== 'command') return { key: '\x1b' };
      for (const c of s.cells.values()) if (c.thing?.name === 'large box') boxes.add(c);
      for (const { x, y } of boxes) { const c = s.cell(x, y), who = s.creatureAt(x, y); if (c.thing?.name !== 'large box') wrong.push([n, x, y, who?.name]); if (who && !who.hero) on.add(who.name); }
      return n < keys.length ? { key: keys[n++] } : n++ < 250 ? { key: 's' } : null;
    }, { options: { playmode: 'debug', role: 'Valkyrie', race: 'human', align: 'neutral', pettype: 'cat' }, seed: 5 });
    expect(log.crash).toBeNull(); expect(new Set([...boxes].map((c) => `${c.x},${c.y}`)).size, texts(log).slice(-8).join(' ')).toBeGreaterThan(2); expect([...on].join()).toMatch(/kitten|cat/); expect(wrong).toEqual([]);
  });

  it('says which trap is under the hero once it has been found, and not before', async () => {
    const options = { playmode: 'debug', role: 'Valkyrie', race: 'human', align: 'neutral', pettype: 'none' }, s = new State(), seen = [];
    let n = 0; const keys = ['h', '\x17', 'l', 'h', 's'], step = (ask) => (ask.kind === 'command' ? (n < keys.length ? { key: keys[n++] } : null) : ask.kind === 'line' ? { text: 'squeaky board' } : ask.kind === 'key' && /y/.test(ask.choices || '') ? { key: 'y' } : { key: '\x1b' });
    const log = await play((ask, m) => { for (const e of m.events) s.apply(e); if (ask.kind === 'command') seen.push([n, s.cell(s.hero.x, s.hero.y)?.terrain.sym, m.events.some((e) => e.t === 'underfoot' && (!e.terrain || TRAP.test(e.terrain.sym)))]); return step(ask); }, { options, seed: 5 });
    // It is made hidden, right under the hero: nothing is said of it until it goes off on the way back.
    expect(log.crash).toBeNull(); expect(seen.slice(0, 4).map(([, sym, told]) => [/board/.test(sym), told]), JSON.stringify([seen, texts(log)])).toEqual(Array(4).fill([false, false]));
    expect(texts(log).join(' ')).toMatch(/squeaks/); expect(seen.at(-1).slice(1)).toEqual(['S_squeaky_board', true]);
    const wild = await play(wanderer(400), { seed: 9 }), feet = wild.events.filter((e) => e.t === 'underfoot' && e.terrain); for (const e of feet) expect(TRAP.test(e.terrain.sym) || /stair|ladder|door|altar|throne|sink|fountain|grave|pool|water|lava|ice|air|cloud|bridge|bars/.test(e.terrain.sym), e.terrain.sym).toBe(true);
  });

  it('marks the squares a jump can reach, and only while aiming', async () => {
    const options = { playmode: 'debug', role: 'Knight', race: 'human', align: 'lawful', pettype: 'none' }, s = new State(); let aims = null, hero = null, n = 0;
    const marked = () => [...s.cells.values()].filter((c) => c.aim).map((c) => [Math.abs(c.x - s.hero.x), Math.abs(c.y - s.hero.y)].sort().join());
    const log = await play((ask, m) => {
      for (const e of m.events) s.apply(e);
      if (ask.kind === 'command') { if (n === 2) expect(marked()).toEqual([]); return [{ key: '\x06' }, { key: '#' }][n++] || null; }
      if (ask.kind === 'extended') return { name: 'jump' }; if (ask.kind === 'position') { aims ??= marked(); hero = s.hero; }
      return ask.kind === 'menu' ? { picks: null } : { key: '\x1b' };
    }, { options, seed: 3 });
    expect(log.crash).toBeNull(); expect(hero).toBeTruthy(); expect(aims.length).toBeGreaterThan(0); expect(new Set(aims)).toEqual(new Set(['1,2']));      // as a knight moves in chess
  });
  it('shows menus in the colours the player asked for', async () => {
    const rules = 'OPTIONS=menucolors\nMENUCOLOR="spear"=red&bold\nMENUCOLOR="shield"=green&underline\nOPTIONS=menu_headings:magenta\n'; let items = null;
    await play((ask) => { if (ask.kind === 'menu') items = ask.items; return ask.kind === 'command' ? (items ? null : { key: 'i' }) : { picks: null, key: '\x1b' }; }, { options: { role: 'Valkyrie', race: 'human', align: 'neutral' }, files: { '/.nethackrc': new TextEncoder().encode(rules) }, seed: 3 });
    const of = (t) => items.find((i) => i.text.includes(t)); expect(of('spear').look).toEqual({ color: 1, bold: true }); expect(of('shield').look).toEqual({ color: 2, underline: true }); expect(of('dagger')?.look ?? null).toBeNull(); expect(of('Weapons')).toMatchObject({ heading: true, look: { color: 5 } });
  });

  it('uses the symbol set and the colours the player chose', async () => {
    const options = { role: 'Valkyrie', race: 'human', align: 'neutral', pettype: 'cat' }, seen = {};
    const look = async (rc) => { const s = new State(), log = await play((ask, m) => { for (const e of m.events) s.apply(e); return ask.kind === 'command' ? null : ask.kind === 'menu' ? { picks: null } : { key: '\x1b' }; }, { options, files: { '/.nethackrc': new TextEncoder().encode(rc) }, seed: 3 }); expect(log.crash).toBeNull(); return s; };
    for (const set of ['', 'DECgraphics', 'IBMgraphics', 'curses', 'Enhanced1']) { const s = await look(set && `OPTIONS=symset:${set}\n`); seen[set] = [...s.cells.values()].find((c) => c.terrain.sym === 'S_hwall').text.ch; }
    expect(seen).toEqual({ '': '-', DECgraphics: '─', IBMgraphics: '─', curses: '─', Enhanced1: '─' });
    const s = await look('OPTIONS=symset:Enhanced1\nOPTIONS=glyph:S_room/90-150-230\nOPTIONS=glyph:G_pet_female_kitten/255-60-160\nOPTIONS=glyph:G_pet_male_kitten/255-60-160\nOPTIONS=glyph:G_small_shield/60-110-255\n'), floor = [...s.cells.values()].filter((c) => c.terrain.sym === 'S_room');
    expect(floor.length).toBeGreaterThan(3); expect(new Set(floor.map((c) => c.terrain.tint))).toEqual(new Set([0x5a96e6]));      // under the hero too
    expect([...s.creatures.values()].find((c) => c.name === 'kitten').tint).toBe(0xff3ca0); expect(s.hero.tint).toBeUndefined(); expect(s.gear.worn.shield.tint).toBe(0x3c6eff); expect(s.gear.worn.weapon.tint).toBeUndefined();
  });

  it('plays 80 games of 500 commands without a fault', async () => {
    const logs = [];
    for (let i = 0; i < 80; i += 5) logs.push(...await Promise.all(Array.from({ length: 5 }, (_, k) => play((i + k) % 4 === 0 ? wanderer(500) : hunter(500)))));
    expect(logs.map((l) => l.crash).filter(Boolean)).toEqual([]); expect(logs.flatMap(texts).filter((t) => /program in disorder|yn_function/i.test(t))).toEqual([]);
    const all = logs.flatMap((l) => l.events), n = (t) => all.filter((e) => e.t === t).length;
    console.log('events over 80 games:', Object.fromEntries([...new Set(all.map((e) => e.t))].map((t) => [t, n(t)])));
    expect(n('attack')).toBeGreaterThan(100);

    // Each fight message has its event just before it, and the event names the right creatures.
    let checked = 0; const wrong = [];
    for (const log of logs) {
      const names = new Map(), recent = [];
      for (const e of log.events) {
        if (e.t === 'cell' && e.who?.id) names.set(e.who.id, e.who.name);
        if (e.t === 'attack' || e.t === 'death') recent.push(e);
        if (e.t !== 'message') continue;
        const near = recent.slice(-3);
        const m = /^The ([a-z ]+?) (bites|misses|just misses|stings|butts|kicks) ?(?:the ([a-z ]+))?[.!]$/.exec(e.text);
        if (m) { checked++; if (!near.some((a) => a.t === 'attack' && names.get(a.attacker) === m[1] && a.hit === !/miss/.test(m[2]) && (!m[3] || names.get(a.target) === m[3]))) wrong.push([e.text, near.map((a) => [a, names.get(a.attacker), names.get(a.target)])]); }
        const k = /^The ([a-z ]+) is (?:killed|destroyed)!$/.exec(e.text);
        if (k) { checked++; const after = log.events.slice(log.events.indexOf(e), log.events.indexOf(e) + 12); if (!after.some((d) => d.t === 'death' && names.get(d.id) === k[1])) wrong.push([e.text, 'no death']); }
      }
    }
    console.log(`fight messages checked against events: ${checked}, wrong: ${wrong.length}`, JSON.stringify(wrong.slice(0, 6)));
    expect(checked).toBeGreaterThan(100);
    expect(wrong.length / checked).toBeLessThan(0.02);
  }, 120000);

  it('rolls a new dungeon every time, or the same one for the same seed', async () => {
    const map = async (seed) => JSON.stringify((await play(script([]), { seed })).events.filter((e) => e.t === 'cell').map((e) => [e.x, e.y, e.terrain?.sym]));
    const [a, b, c, d] = await Promise.all([map(), map(), map(7), map(7)]);
    expect(a).not.toBe(b); expect(c).toBe(d);
  });

  it('never gives one creature two places at once', async () => {
    const log = await play(wanderer(500));
    for (const turn of log.turns) {
      const last = new Map(); for (const e of turn.events) if (e.t === 'clear') last.clear(); else if (e.t === 'cell') last.set(`${e.x},${e.y}`, e.who?.id || 0);      // a trap door is two levels in one turn
      const ids = [...last.values()].filter(Boolean); expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it('picks from menus and takes typed text', async () => {
    let title = '';
    const log = await play(script([
      cmd('i'), { on: 'menu', say: (a) => { title = a.items.map((i) => i.text).join('|'); return { picks: null }; } },
      cmd('D'), { on: 'menu', say: (a) => ({ picks: [{ index: a.items.find((i) => /All types|every item/i.test(i.text)).index }] }) },
      { on: 'menu', say: (a) => ({ picks: a.items.filter((i) => /dagger|food ration/.test(i.text)).map((i) => ({ index: i.index })) }) },
      cmd(','), { on: 'menu', say: (a) => ({ picks: [{ index: a.items.find((i) => /dagger/.test(i.text)).index }] }) },
      cmd('#'), { on: 'extended', say: (a) => ({ name: a.commands.find((c) => c.name === 'call').name }) },
      { on: 'menu', say: (a) => ({ picks: [{ index: a.items.find((i) => /individual|particular/.test(i.text) && /inventory/.test(i.text)).index }] }) },
      { on: 'key', say: { key: 'b' } }, { on: 'line', say: { text: 'Squishy' } }, cmd('i'), { on: 'menu', say: (a) => { title += '||' + a.items.map((i) => i.text).join('|'); return { picks: null }; } }, cmd('s'),
    ]));
    expect(title).toMatch(/spear/); expect(title.split('||')[1]).toMatch(/dagger named Squishy/); expect(title.split('||')[1]).not.toMatch(/food ration/);
    expect(log.crash).toBeNull();
  });

  it('goes where you click, and looks where you right-click', async () => {
    let n = 0, goal, seen = {}; const log = await play((ask, m, l) => {
      for (const e of m.events) if (e.t === 'cell' && e.who?.hero) seen.hero = e;
      if (ask.kind !== 'command') return { key: '\x1b', picks: null, text: null };
      if (n === 0) { const near = l.events.filter((e) => e.t === 'cell' && e.terrain?.sym === 'S_room' && !e.thing && !e.who), d = (c) => Math.max(Math.abs(c.x - seen.hero.x), Math.abs(c.y - seen.hero.y)); goal = near.filter((c) => d(c) >= 2).sort((a, b) => d(a) - d(b))[0]; }
      return [{ x: goal.x, y: goal.y, look: true }, { x: goal.x, y: goal.y }, { x: goal.x, y: goal.y }][n++] ?? null;
    }, { seed: 7 });
    expect([seen.hero.x, seen.hero.y]).toEqual([goal.x, goal.y]); expect(texts(log).join('\n')).toMatch(/floor of a room/); expect(log.asks.menu).toBeUndefined();
  });

  it('opens NetHack’s own help pages', async () => {
    let page = ''; await play(script([cmd('?'), { on: 'menu', say: (a) => ({ picks: [{ index: a.items.find((i) => /Long description/.test(i.text)).index }] }) }, { on: 'text', say: (a) => { page = a.lines.join('\n'); return {}; } }]));
    expect(page).toMatch(/Welcome to NetHack/); expect(page.length).toBeGreaterThan(3000); expect(page).not.toMatch(/^Arc|des\.level/m);
  });

  it('reads the hero’s health', async () => {
    const log = await play(script([cmd('s')]));
    expect(+status(log, 'hp')).toBeGreaterThan(9); expect(status(log, 'hp')).toBe(status(log, 'hpmax')); expect(status(log, 'place')).toBe('Dlvl:1');
  });

  it('saves, then resumes the same game', async () => {
    let n = 0; const wander = wanderer(60);
    const first = await play((ask) => { if (ask.kind === 'command' && n++ >= 50) return { type: 'save' }; return wander(ask) ?? { key: 's' }; });
    expect(first.over?.how).toBe('saved');
    const again = await play(script([cmd('s')]), { files: first.over.files });
    expect(texts(again).join('\n')).toMatch(/welcome back/i);
    expect(+status(again, 'time')).toBeGreaterThanOrEqual(+status(first, 'time')); expect(status(again, 'exp')).toBe(status(first, 'exp'));
  });

  it('ends when the hero gives up', async () => {
    const log = await play((ask) => (ask.kind === 'command' ? { key: '#' } : ask.kind === 'extended' ? { name: 'quit' } : ask.kind === 'key' ? { key: 'y' } : ask.kind === 'menu' ? { picks: null } : {}));
    expect(log.over?.how).toBe('ended');
  });
});
