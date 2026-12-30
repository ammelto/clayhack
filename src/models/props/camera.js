// The camera on the button that puts the view back where it belongs (main.js): one for films, with its two reels on top, made the way a sculptor in a hurry would. It is only ever seen as a small picture
// (view/icons.js), so it is all outline: a block, two pats of clay with a thumb pressed into them, and a horn for a lens.
import { sized } from '../form/prop.js';
export default [sized(1)('camera', (F) => {
  const reel = (x, y, r) => F.thumbs(F.coin(x, y, 0, r, 0.12, 0.06), [[x, y, 0.13, r * 0.62, 0.07]]);
  F.put(0xc9683c, F.box(0, 0.27, 0, 0.36, 0.23, 0.17, 0.09), { shine: 0.3 }); F.put(0x5b4a63, [reel(-0.2, 0.69, 0.245), reel(0.24, 0.64, 0.185)], { shine: 0.3 });
  F.put(0xe0ab45, F.at(F.lathe([[0, 0.08], [0.12, 0.09], [0.32, 0.19]], { k: 0.03 }), [0.33, 0.27, 0], { z: -Math.PI / 2 }), { shine: 0.5 }); F.put(0x8fc3cf, F.ball(0.65, 0.27, 0, 0.06, 0.14, 0.14), { shine: 0.8 });
})];
