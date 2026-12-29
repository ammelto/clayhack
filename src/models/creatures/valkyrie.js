// The hero: winged helmet, braids, blue tunic, round shield and a stubby sword.
import { biped } from '../bodies/biped.js';
const HAIR = 0xf5c542, LEATHER = 0x8a5a3a;
export default { name: 'valkyrie', make: (K) => biped(K, {
  hero: true, head: 0.69, big: 0.2, skin: 0xf5c9a0, face: { blush: 0xf0a088, ears: 'none' }, coat: 0x4f8fd0, legs: LEATHER, boots: LEATHER, belt: LEATHER, buckle: HAIR, arm: 0.06,
  hair: ['braids', HAIR], hat: ['winged', 0xcfd6e0], hold: ['sword'], off: ['shield', 0xd1483f],
}) };
