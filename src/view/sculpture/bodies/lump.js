// A hill nobody dug into, for a dungeon there is no map of.
import { drum, fuse, torn } from '../../../models/form/solid.js';
import { G, clad, layers } from './tools.js';

export default ({ put, r, rock, top }) => { const form = torn(fuse(0.6, drum(0, 0, [[2.9, G], [2.5, 0.25], [1.6, 0.55]], { flat: 0.55, sides: 7, turn: r() }), drum(0.9 - 1.8 * r(), -0.2, [[1.4, G], [1.1, 0.5], [0.4, 0.95]], { flat: 0.7, sides: 6, turn: r() })), 0.1, 1.1, 3); put(clad(form, rock, top), form, { fine: layers(), soil: 0.3, grows: true }); };
