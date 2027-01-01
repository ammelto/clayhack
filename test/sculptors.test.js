// There is one sculptor, and every hero is made in a style of their own (view/sculptor.js).
import { readFileSync, readdirSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { ROLES } from '../src/game/roles.js';
import { FINISHES } from '../src/models/form/finish.js';
import { HABITS, finishOf, hired, toolOf } from '../src/view/sculptor.js';
import { TOOLS } from '../src/view/worked.js';

afterEach(() => hired(() => null));
describe('the style of a miniature', () => {
  it('is another one for each hero there is to be', () => { expect(Object.keys(HABITS).sort()).toEqual(ROLES.map((r) => r.model).sort()); expect(new Set(Object.values(HABITS).map((s) => s.finish)).size).toBe(ROLES.length); });
  it('is worked with something that leaves marks, and finished in a way there is', () => { for (const [who, { tool, finish }] of Object.entries(HABITS)) { expect(TOOLS, who).toContain(tool); expect(FINISHES[finish], who).toBeTruthy(); } });
  it('goes by who is played, and is plain when that is not known', () => {
    let role = 'wizard'; hired(() => role); expect([toolOf(), finishOf()]).toEqual(['smooth', 'swirled']); role = 'tourist'; expect([toolOf(), finishOf()]).toEqual(['pinch', 'thumbed']); expect(finishOf('knight')).toBe('paddled'); role = null; expect([toolOf(), finishOf()]).toEqual([undefined, undefined]);
  });
});
describe('the sculptor', () => {
  it('is never seen: nothing that is drawn has arms or hands of somebody in the real world', () => { for (const dir of ['src/view', 'src/models/props']) for (const f of readdirSync(dir).filter((n) => n.endsWith('.js'))) expect(readFileSync(`${dir}/${f}`, 'utf8'), f).not.toMatch(/['"`](hand|arm)-(hold|pinch|carry|set|smooth|fork|brush|rib|wire|fore|upper)|handOf\(|new Person\(/); });
});
