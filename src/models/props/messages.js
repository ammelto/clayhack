// The tablet of clay that the messages are cut into and the commands are written on (src/ui/bench/words.js), of paler clay than the bench, for the words to stand out. Its top left corner is where it is put, and it goes on
// to the right and down from there, past the edges of the window. cols, rows: how big it is.
import { sized } from '../form/prop.js';
const { sin } = Math, CLAY = 0xd2aa82, PAD = 0xecd2ac, PICKED = 0xe0813c, one = sized(2.4);
export default [
  one('message-slab', (F, { cols = 16, rows = 4 }) => F.put(CLAY, F.worn(F.box(cols / 2, -rows / 2, -0.2, cols / 2, rows / 2, 0.2, 0.13), (x, y) => 0.035 + 0.035 * sin(x * 1.7 + 1.2 * sin(y * 0.9)) * sin(y * 1.9 + 0.7), 0.07), { d: 8, shine: 0.15 }), { hung: true }),
  // What can be answered to yes or no: a pat of clay on the tablet for each, w wide and h high, with its middle where it is put. on: the one that Enter stands for.
  one('answer-pad', (F, { w = 4, h = 1.5, on = false }) => F.put(on ? PICKED : PAD, F.worn(F.box(0, 0, 0, w / 2, h / 2, 0.14, 0.12), (x, y) => 0.03 + 0.03 * sin(x * 1.9 + y * 1.3 + (on ? 2 : 0)) * sin(y * 2.3 + 0.4), 0.05), { d: 9, shine: 0.2 }), { hung: true }),
];
