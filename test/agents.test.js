// The documents for agents hang together: everything is in the index, links go both ways and lead somewhere, and no path in them is gone. See agents 00.03.
import { expect, it } from 'vitest';
import { tidy } from '../scripts/agents.mjs';

const { wrong, changed } = tidy(new URL('..', import.meta.url).pathname);
it('has nothing in agents/ that leads nowhere', () => expect(wrong).toEqual([]));
it('has names, reasons and links back filled in (node scripts/agents.mjs does it)', () => expect(changed.map(([f]) => f)).toEqual([]));
