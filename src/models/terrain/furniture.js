// What stands in a room for good. All but the sink is made as the place it is in is built (models/form/fixture.js).
import * as THREE from 'three';
import { TAKES, spout, takeAt } from '../bodies/spout.js';
import { figure } from '../form/figure.js';
import { altar, bars, bridge, fountain, grave, sink, throne, tree } from '../form/fixture.js';
import { lookOf } from '../form/way.js';
const made = (what, more = () => ({})) => (K, spec) => figure((P) => what(P, lookOf(spec.form), more(spec)));
const side = ({ form }) => form?.split('/')[3] || '';      // '…/v': the wall it is in goes away from whoever looks. 'i': it is seen from inside
export default [
  { sym: ['S_fountain'], way: true, runs: true, make(K, { form }) { const g = new THREE.Group(); g.add(figure((P) => fountain(P, lookOf(form))), spout(K)); return g; }, move(part, t) { const now = takeAt(t); for (let i = 0; i < TAKES; i++) part(`jet${i}`).visible = i === now; } },
  { sym: ['S_altar'], way: true, tint: true, make: made(altar, ({ color }) => ({ color })) },
  { sym: ['S_throne'], way: true, make: made(throne) }, { sym: ['S_grave'], way: true, make: made(grave) }, { sym: ['S_tree'], way: true, make: made(tree) },
  { sym: ['S_sink'], make: () => figure(sink) },
  { sym: ['S_bars'], way: true, faces: true, make: made(bars, (s) => ({ along: /v/.test(side(s)), tall: /i/.test(side(s)) })) },
  // NetHack's `h` is the way the bridge goes, but for one that is drawn up it is the way of the wall that it stands in.
  { sym: ['S_vodbridge', 'S_hodbridge'], sides: true, make: (K, { sym }) => figure((P) => bridge(P, { along: sym === 'S_vodbridge' })) }, { sym: ['S_vcdbridge', 'S_hcdbridge'], sides: true, make: (K, { sym }) => figure((P) => bridge(P, { along: sym === 'S_vcdbridge', up: true })) },
];
