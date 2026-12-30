// Doors, made as the place they are in is built (models/form/way.js): `form` is 'loaf/8f82b0/d6b48c', the way of its walls and the colours of its walls and floors.
import { figure } from '../form/figure.js';
import { door, gap, lookOf } from '../form/way.js';
// S_v... doors stand in a wall that runs north to south.
const turned = (g, on) => { if (on) for (const o of g.children) o.rotation.y = Math.PI / 2; return g; };
const leaf = (open) => (K, { sym, form }) => turned(figure((P) => door(P, lookOf(form), { open })), /^S_v/.test(sym));
export default [
  { sym: ['S_vcdoor', 'S_hcdoor'], sides: true, way: true, make: leaf(false) },
  { sym: ['S_vodoor', 'S_hodoor'], sides: true, way: true, make: leaf(true) },
  // No door, or a broken one: NetHack shows both alike. It does not say either which way they go, so the view adds that once the walls beside it have been seen: '/h', '/v' or neither.
  // From inside the wall goes on overhead, so there the frame is whole: '/hi', '/vi'.
  { sym: ['S_ndoor'], way: true, make(K, { form = '' }) { const side = form.split('/')[3] || ''; return turned(figure((P) => (/i$/.test(side) ? door(P, lookOf(form), { open: null }) : gap(P, lookOf(form || undefined), { alone: !side }))), side[0] === 'v'); } },
];
