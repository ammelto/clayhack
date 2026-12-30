// The camera on the button that puts the view back where it belongs (main.js): one for films, with its two reels on top, made the way a sculptor in a hurry would. It is only ever seen as a small picture
// (view/icons.js), so it is all outline: a block, two pats of clay with a thumb pressed into them, and a horn for a lens.
import { bench } from '../bodies/tools.js';

const BODY = 0xc9683c, REEL = 0x5b4a63, GLASS = 0x8fc3cf, BRASS = 0xe0ab45;
export default [{
  name: 'camera', make(K) {
    const F = bench(K), reel = (x, y, r) => F.cut(F.ball(x, y, 0, r, r, 0.11), F.ball(x, y, 0.13, r * 0.42, r * 0.42, 0.09), 0.05);
    F.put(BODY, [F.box(0, 0.27, 0, 0.36, 0.23, 0.17, 0.08)], { d: 40, lumps: 0.8, shine: 0.35 });
    F.put(REEL, [reel(-0.2, 0.68, 0.24), reel(0.23, 0.63, 0.18)], { d: 40, lumps: 0.7, shine: 0.35 });
    F.put(BRASS, [F.rod([0.34, 0.27, 0], [0.62, 0.27, 0], 0.09, 0.17)], { d: 40, lumps: 0.6, shine: 0.5 });
    F.put(GLASS, [F.ball(0.7, 0.27, 0, 0.09, 0.13, 0.13)], { d: 40, lumps: 0.3, shine: 0.9 }); return F.g;
  },
}];
