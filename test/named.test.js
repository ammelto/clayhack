// What the game calls itself while it is played, and where NetHack keeps its name. And finding a command by what somebody writes.
import { describe, expect, it } from 'vitest';
import { named, renamed } from '../src/game/named.js';
import { find, shelve } from '../src/ui/bench/commands.js';

describe('the name of the game', () => {
  it('is ClayHack in what is said', () => {
    expect(named('Velkommen Clay, welcome to NetHack!  You are a lawful human Valkyrie.')).toBe('Velkommen Clay, welcome to ClayHack!  You are a lawful human Valkyrie.');
    const m = renamed({ events: [{ t: 'message', text: 'Hello Clay, the Valkyrie, welcome back to NetHack!' }, { t: 'level', name: 'NetHack' }], ask: { kind: 'text', lines: ['        Welcome to NetHack!                ( description of version 3.6 )', 'NetHack is a game'] } });
    expect(m.events).toEqual([{ t: 'message', text: 'Hello Clay, the Valkyrie, welcome back to ClayHack!' }, { t: 'level', name: 'NetHack' }]); expect(m.ask.lines[0]).toContain('Welcome to ClayHack!'); expect(m.ask.lines[1]).toBe('ClayHack is a game');
  });
  it('is left alone in the credits, the history, the version and addresses', () => {
    for (const t of ['NetHack, Copyright 1985-2026', 'Unix NetHack Version 5.0.1 - last build', 'About NetHack (version information).', 'Concise history of NetHack.', 'The NetHack license.', 'https://www.NetHack.org/']) expect(named(t)).toBe(t);
    const lines = ['', 'NetHack History file for release 5.0', 'the origins of NetHack...']; expect(renamed({ ask: { kind: 'text', lines } }).ask.lines).toEqual(lines); const license = ['NetHack may be copied', 'GENERAL PUBLIC LICENSE']; expect(renamed({ ask: { kind: 'text', lines: license } }).ask.lines).toEqual(license);
  });
  it('gives back what else there is in a turn', () => { const m = { type: 'turn', events: [], ask: { n: 3, kind: 'menu', title: 'x', items: [{ index: 0, text: '', key: 'a' }] } }; expect(renamed(m)).toEqual(m); });
});
describe('writing a command', () => {
  const all = shelve([['quaff', 'quaff (drink) something'], ['quit', 'exit without saving current game'], ['pray', 'pray to the gods for help'], ['puton', 'put on an accessory (ring, amulet, etc)'], ['eat', 'eat something'], ['movewest', 'move west (screen left)'], ['open', 'open a door']].map(([name, about]) => ({ name, about })), ['pray', 'open']), names = (q) => find(all, q).map((c) => c.name);
  it('shows everything for a bare /, the often useful first', () => expect(names('/')).toEqual(['pray', 'open', 'eat', 'puton', 'quaff', 'quit']));
  it('finds a name, or a word of what it is for', () => { expect(names('/pr')).toEqual(['pray']); expect(names('drink')[0]).toBe('quaff'); expect(names('#door')).toEqual(['open']); expect(names('/put on')).toEqual(['puton']); expect(names('/eat apple')).toEqual(['eat']); expect(names('/xyzzy')).toEqual([]); });
});
