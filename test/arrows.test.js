// Where the arrows round the hero are in the picture while the game asks for a way (view/ways.js, view/clearing.js): all of them whole, clear of what lies over the dungeon, of the hero and of each other.
import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { Ways } from '../src/view/ways.js';
import { arrange, clearing } from '../src/view/clearing.js';
import { FOV, WIDER, fovAt, place } from '../src/view/rigs.js';
import { SHAPE } from '../src/models/props/aim.js';
import { DELTA } from '../src/ui/controls/schemes.js';

vi.mock('../src/models/shelf.js', () => ({ get: () => null }));      // where they are does not depend on what they are made of
const box = (left, top, right, bottom) => ({ left, top, right, bottom }), meet = (a, b, by = 1) => a.left < b.right - by && a.right > b.left + by && a.top < b.bottom - by && a.bottom > b.top + by;
// As they were measured in the page: the tablet, and the bench with the compass on it. A phone shows only the tablet while it asks.
const PAGES = [[1280, 800, [box(0, 679, 688, 800), box(700, 678, 1272, 799), box(1057, 634, 1098, 675)]], [1024, 768, [box(0, 647, 432, 768), box(444, 646, 1016, 767), box(801, 602, 842, 643)]], [382, 580, [box(0, 492, 300, 580)]]];
const EIGHT = [0, 1, 2, 3, 4, 5, 6, 7], AT = { x: 20, y: 10 };
function scene([wide, high, covers], { close = 1, slope = 0.698, angle = 0, tall = () => 0, clay = () => false, ways = EIGHT } = {}) {
  const narrow = Math.max(0, Math.min(1, (1 - wide / high) / 0.25)), camera = new THREE.PerspectiveCamera(fovAt(close), wide / high, 0.5, 180), stage = { scene: new THREE.Scene(), camera, close, slope, angle, zoom: close ? 0.33 : 1, wide: 1.05 * (1 + 0.25 * narrow), room: 0, at: new THREE.Vector3(AT.x, 0, AT.y), renderer: { domElement: { clientWidth: wide, clientHeight: high } }, calm: true, facing: null };
  stage.scene.fog = new THREE.Fog(0, 1, 2); place(stage); camera.updateMatrixWorld();
  const w = new Ways(stage, { raised: () => false, height: () => 0, clay: (x, y) => (clay(x - AT.x, y - AT.y) ? 1 : 0), low: () => false, course: () => 0 }); w.tall = (x, y) => tall(x - AT.x, y - AT.y); w.covers = () => covers; w.asked = () => ({ ways, keys: null }); w.pose(AT, null); w.root.updateMatrixWorld(true);
  return { w, stage, boxes: w.arrows.filter((a) => a.all.visible).map((a) => { const all = SHAPE.flatMap(([x, z]) => [0, 0.34].map((y) => new THREE.Vector3(x, y, z).applyMatrix4(a.body.matrixWorld).project(camera))), xs = all.map((p) => ((p.x + 1) / 2) * wide), ys = all.map((p) => ((1 - p.y) / 2) * high); return { way: a.way, ...box(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)) }; }) };
}
const middle = (b) => [(b.left + b.right) / 2, (b.top + b.bottom) / 2], TURNS = [...Array(16).keys()].map((i) => (i * Math.PI) / 8);

describe('the arrows round the hero', () => {
  for (const page of PAGES) for (const close of [1, 0.5, 0]) it(`are all to be seen at ${page[0]} by ${page[1]}, ${['as a rule', 'on the way', 'from right behind the hero'][close * 2]}, however the camera is turned`, () => {
    for (const slope of [0.33, 0.44, 0.698, 0.95, 1.42]) for (const angle of TURNS) {
      const { boxes } = scene(page, { close, slope, angle }), where = `slope ${slope}, angle ${angle.toFixed(2)}`; expect(boxes).toHaveLength(8);
      for (const b of boxes) { const which = `${where}, way ${b.way}`; expect(b.left, which).toBeGreaterThanOrEqual(0); expect(b.top, which).toBeGreaterThanOrEqual(0); expect(b.right, which).toBeLessThanOrEqual(page[0]); expect(b.bottom, which).toBeLessThanOrEqual(page[1]); for (const c of page[2]) expect(meet(b, c), `${which} is under something`).toBe(false); expect(b.right - b.left, `${which} is wide enough`).toBeGreaterThan(close ? 24 : 12); }
      for (const a of boxes) for (const b of boxes) if (a.way < b.way) expect(meet(a, b, 2), `${where}: ${a.way} and ${b.way}`).toBe(false);
    }
  });
  it('are on the side of the hero that they point to', () => {
    for (const page of PAGES) for (const close of [1, 0]) for (const angle of TURNS) {
      const { boxes } = scene(page, { close, angle }), across = boxes.map((b) => middle(b)[0]), down = boxes.map((b) => middle(b)[1]), side = (way) => { const [x, y] = DELTA[way], far = Math.hypot(x, y); return [(x * Math.cos(angle) - y * Math.sin(angle)) / far, (x * Math.sin(angle) + y * Math.cos(angle)) / far]; };
      for (const a of EIGHT) for (const b of EIGHT) { const [ax, ay] = side(a), [bx, by] = side(b); if (ax - bx > 0.6) expect(across[a], `${angle}: ${a} right of ${b}`).toBeGreaterThan(across[b]); if (ay - by > 0.6) expect(down[a], `${angle}: ${a} below ${b}`).toBeGreaterThan(down[b]); }
    }
  });
  it('leave the hero to be seen, from right behind them', () => { for (const page of PAGES) for (const angle of TURNS) { const { w, boxes } = scene(page, { angle }), hero = w.body(AT); for (const b of boxes) expect(meet(b, hero, 6), `${page[0]}, ${angle.toFixed(2)}: way ${b.way}`).toBe(false); } });
  it('stay where they belong as long as there is room', () => { for (const page of PAGES) { const { w, stage } = scene(page, { close: 0, slope: 0.95 }); for (const a of w.arrows) { const [x, y] = w.seen(a.all.position.clone().add(w.root.position)), [hx, hy] = w.seen(a.home.clone()); expect(Math.hypot(x - hx, y - hy)).toBeLessThan(1); expect(a.all.scale.x).toBeCloseTo(a.way % 2 ? 0.9 : 1, 1); } expect(stage.camera.fov).toBe(FOV); } expect(WIDER).toBeGreaterThan(FOV); });
  it('do not go through whoever stands there, and look the same in front of them', () => {
    for (const page of PAGES) for (const close of [1, 0]) for (const angle of TURNS) for (const high of [0.7, 1.28]) {
      const tall = (x, y) => (Math.max(Math.abs(x), Math.abs(y)) === 1 ? high : 0), alone = scene(page, { close, angle }), { w, boxes } = scene(page, { close, angle, tall });
      for (const a of w.arrows) { const p = a.all.position; if (Math.max(Math.abs(Math.round(p.x)), Math.abs(Math.round(p.z))) === 1) expect(p.y, `${angle}: way ${a.way}`).toBeGreaterThan(high); }
      boxes.forEach((b, i) => { const c = alone.boxes[i]; if (Math.abs(b.top - c.top) < 1) expect(Math.abs(b.right - b.left - (c.right - c.left))).toBeLessThan(2); });
    }
  });
  it('come out in front of the clay that has not been dug, from a corridor', () => { for (const page of PAGES) for (const close of [1, 0]) for (const angle of TURNS) { const { w } = scene(page, { close, angle, clay: (x, y) => y !== 0 }); for (const a of w.arrows) if (Math.round(a.all.position.z) !== 0) expect(a.all.position.y, `${angle}: way ${a.way}`).toBeGreaterThan(1.25); } });
  it('are no brighter for being nearer to the torch', () => {
    const { w, stage } = scene(PAGES[1], { tall: () => 1.28 }), a = w.arrows[0]; stage.torch = new THREE.PointLight(); stage.torch.position.set(AT.x, 2.1, AT.y + 0.9); const from = new THREE.MeshStandardMaterial({ color: 0xffffff }), m = w.own(new THREE.Mesh(new THREE.BoxGeometry(), from)); expect(m.material).not.toBe(from); a.plain.add(m);
    w.shade(a, a.home); expect(m.material.color.r).toBe(1); for (let i = 0; i < 3; i++) w.shade(a, stage.torch.position.clone().add(new THREE.Vector3(0, 0, 0.5))); expect(m.material.color.r).toBeGreaterThan(0.2); expect(m.material.color.r).toBeLessThan(0.7); w.shade(a, a.home); expect(m.material.color.r).toBe(1); expect(from.color.r).toBe(1);
  });
  it('are only those that are asked for', () => { expect(scene(PAGES[1], { ways: [0, 4] }).boxes.map((b) => b.way)).toEqual([0, 4]); });
});

describe('room in the picture', () => {
  it('leaves out what lies over it, from the side that costs the least', () => { expect(clearing(1000, 800, [box(0, 700, 400, 800), box(900, 0, 1000, 700)], [500, 400], 0)).toEqual({ ...box(0, 0, 900, 700), loose: [] }); expect(clearing(400, 600, [], [200, 300], 8)).toEqual({ ...box(8, 8, 392, 592), loose: [] }); });
  it('goes round what lies loose in the picture', () => { const room = clearing(1000, 800, [box(700, 600, 740, 640)], [500, 400], 0), s = { x: 690, y: 590, left: 20, right: 20, up: 20, down: 20 }; expect(room).toEqual({ ...box(0, 0, 1000, 800), loose: [box(700, 600, 740, 640)] }); const [[x, y]] = arrange([s], room).at; expect(meet(box(x - 20, y - 20, x + 20, y + 20), room.loose[0])).toBe(false); });
  it('never gives up the hero, whatever lies over them', () => { expect(clearing(1000, 800, [box(300, 300, 700, 500)], [500, 400], 0)).toMatchObject(box(0, 0, 1000, 800)); });
  it('moves nothing that fits', () => { const spots = [[100, 100], [300, 100]].map(([x, y]) => ({ x, y, left: 20, right: 20, up: 20, down: 20 })); expect(arrange(spots, box(0, 0, 400, 200))).toEqual({ fits: true, size: 1, at: [[100, 100], [300, 100]] }); });
  it('makes things smaller only when they do not fit otherwise', () => { const spots = [0, 1, 2].map((i) => ({ x: 50 + i, y: 50, left: 20, right: 20, up: 20, down: 20 })), wide = arrange(spots, box(0, 0, 200, 100)), tight = arrange(spots, box(0, 0, 90, 60)); expect(wide).toMatchObject({ fits: true, size: 1 }); expect(tight.fits).toBe(true); expect(tight.size).toBeLessThan(0.8); });
});
