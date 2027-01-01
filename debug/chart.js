// What lies under the clay that has not been dug out yet: a plan of the whole level, drawn on top of it. Nothing of it goes into the game's own state, so as far
// as the dungeon, its map and its decor are concerned nobody has been there. A square the hero gets to know disappears from the plan.
import * as THREE from 'three';
import { COLS, ROWS } from '../src/protocol.js';
import { kindOf } from '../src/game/atlas.js';
import { TOP } from '../src/view/dig.js';

const PX = 24, INK = ['#4a4a4a', '#ff6b5e', '#5fd068', '#c89a5a', '#6fa0ff', '#e07be0', '#4fd6d6', '#d8d8d8', '#9a9a9a', '#ffae57', '#9dff8a', '#fff07a', '#9cc4ff', '#ff9bf0', '#a6fff6', '#ffffff'];      // INK: NetHack's sixteen colours
const PAINT = { wall: '#e8d9b0', floor: '#7f8fa6', hall: '#5d6b80', door: '#c98a3c', doorway: '#a9875a', water: '#2f6fd0', lava: '#e0512a', ice: '#bfe6f5', tree: '#3f8f46', bars: '#9fb0b8', bridge: '#9a6a3a', air: '#9fc4e8', cloud: '#c9d4de' };
const SIGN = { up: '<', down: '>', 'branch up': '<', 'branch down': '>', altar: '_', fountain: '{', throne: '\\', sink: '#', grave: '|', trap: '^', portal: '^' }, THING = { weapon: ')', armor: '[', ring: '=', amulet: '"', tool: '(', food: '%', potion: '!', scroll: '?', spellbook: '+', wand: '/', coin: '$', gem: '*', rock: '`', ball: '0', chain: '_' };

// What the hero has not seen: [square, whether the ground itself is unknown]. Whoever is out of sight on ground that is known is still shown.
export function unseen(squares, state) {
  return squares.flatMap((q) => { const c = state.cell(q.x, q.y), blank = !c || (!c.thing && (c.terrain.unknown || c.terrain.guess || kindOf(c.terrain.sym) === 'none')); if (c && state.creatureAt(q.x, q.y)) return []; return blank ? [[q, true]] : q.who ? [[q, false]] : []; });
}

export class Chart {
  constructor(stage) {
    const canvas = this.canvas = document.createElement('canvas'); canvas.width = COLS * PX; canvas.height = ROWS * PX; this.ctx = canvas.getContext('2d'); this.map = new THREE.CanvasTexture(canvas); this.map.colorSpace = THREE.SRGBColorSpace; this.map.anisotropy = 4;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(COLS, ROWS), new THREE.MeshBasicMaterial({ map: this.map, transparent: true, opacity: 0.95, color: new THREE.Color().setScalar(1.5), depthWrite: false, fog: false, toneMapped: false })); this.mesh.rotation.x = -Math.PI / 2;
    this.mesh.position.set((COLS - 1) / 2, TOP + 0.16, (ROWS - 1) / 2); this.mesh.visible = false; this.mesh.name = 'debug chart'; this.stage = stage; stage.scene.add(this.mesh);
  }
  hide() { if (!this.mesh.visible) return; this.mesh.visible = false; this.stage.dirty = true; }
  draw(squares, state) {
    const { ctx } = this; ctx.clearRect(0, 0, this.canvas.width, this.canvas.height); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const [q, ground] of unseen(squares, state)) {
      const x = q.x * PX, y = q.y * PX, kind = kindOf(q.sym); let sign = null, ink = '#ffffff';
      if (ground) { ctx.fillStyle = q.hidden ? '#b06ad0' : PAINT[kind] || PAINT.floor; ctx.globalAlpha = kind === 'wall' && !q.hidden ? 0.95 : 0.8; ctx.fillRect(x + 1, y + 1, PX - 2, PX - 2); ctx.globalAlpha = 1; if (SIGN[kind]) { sign = SIGN[kind]; ink = /up|down/.test(kind) ? '#7dff7d' : '#ffe08a'; } }
      if (ground && q.thing) { sign = THING[q.thing.cls] || '*'; ink = '#ffd27a'; } if (q.who) { sign = q.who.letter; ink = INK[q.who.color & 15]; }
      if (sign) { ctx.font = `bold ${PX - 3}px ui-monospace, Menlo, monospace`; ctx.lineWidth = 4; ctx.strokeStyle = '#1a1420'; ctx.strokeText(sign, x + PX / 2, y + PX / 2 + 1); ctx.fillStyle = ink; ctx.fillText(sign, x + PX / 2, y + PX / 2 + 1); }
    }
    this.map.needsUpdate = true; this.mesh.visible = true; this.stage.dirty = true;
  }
}
