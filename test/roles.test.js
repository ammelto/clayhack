import { describe, expect, it } from 'vitest';
import { ROLES, alignsFor, anyone, gendersFor, settle } from '../src/game/roles.js';
import { readScores } from '../src/game/scores.js';
import { play } from './player.mjs';
import tables from '../src/data/tables.json';

describe('who the hero can be', () => {
  it('names real roles and models', () => { expect(ROLES.length).toBe(13); const names = new Set(tables.monsters.map((m) => m[0])); for (const r of ROLES) expect(names.has(r.model)).toBe(true); });
  it('only ever offers what is allowed', () => { for (let i = 0; i < 200; i++) { const a = anyone(); expect(settle(a)).toEqual(a); } expect(settle({ role: 'Valkyrie', race: 'orc', gender: 'male', align: 'chaotic' })).toEqual({ role: 'Valkyrie', race: 'human', gender: 'female', align: 'lawful' }); });
  it('is agreed by NetHack, every one of them', async () => {
    const all = ROLES.flatMap((r) => r.races.flatMap((race) => alignsFor(r, race).flatMap((align) => gendersFor(r).map((gender) => ({ role: r.role, race, align, gender }))))); expect(all.length).toBeGreaterThan(60);
    const wrong = [], next = async () => { for (let o; (o = all.pop());) { const log = await play((ask) => (ask.kind === 'command' ? null : {}), { options: o, seed: 3 }), hi = log.events.find((e) => /welcome to NetHack/.test(e.text || ''))?.text || log.crash, want = `${o.align} ${o.role === 'Valkyrie' || (o.role === 'Priest') || (o.role === 'Caveman') ? '' : `${o.gender} `}${{ human: 'human', dwarf: 'dwarven', elf: 'elven', gnome: 'gnomish', orc: 'orcish' }[o.race]}`; if (!hi?.includes(want)) wrong.push([o, hi]); } };
    await Promise.all([next(), next(), next(), next()]); expect(wrong).toEqual([]);
  }, 60000);
});
describe('high scores', () => {
  it('reads what NetHack writes (its log has the same lines, and keeps games worth nothing)', async () => {
    let n = 0; const log = await play((ask) => (ask.kind === 'command' ? { key: '#' } : ask.kind === 'extended' ? { name: 'quit' } : ask.kind === 'key' ? { key: n++ ? 'n' : 'y' } : {}), { seed: 5, options: { name: 'Ada', role: 'Tourist', gender: 'male' } });
    expect(log.over?.how).toBe('ended'); const s = readScores(log.over.keep['/logfile']); expect(s.length).toBe(1); expect(s[0]).toMatchObject({ name: 'Ada', role: 'Tou', race: 'Hum', how: 'quit', deepest: 1 });
  });
});
