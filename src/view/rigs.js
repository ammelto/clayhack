// The two places to watch from. `third` hangs over a diorama; `first` looks out of the hero's eyes.
// `place(stage)` puts the camera where it belongs, and says how far there is to see.
// From above one can go round the hero, too: `s.angle` is how far, from below them on the map, and `s.slope` how steeply one looks down then.

const EIGHTH = Math.PI / 4, EYE = 0.66, BACK = 0.2;
export const OFF = 13.19;      // how far off the camera is as a rule
export const facingOf = (yaw) => ((Math.round(yaw / EIGHTH) % 8) + 8) % 8;      // clockwise from up the map, as in ui/controls/schemes.js

export const RIGS = {
  third: {
    fov: () => 30, near: 0.5, far: 180, glide: 7, lens: { focus: 0.5, band: 0.24, blur: 1.6, vignette: 0.42 },
    place(s) {
      // A tall, narrow window has to stand further back to see the same width.
      const c = s.camera, back = s.back = s.zoom * Math.max(1, s.wide / c.aspect);
      const down = s.slope, off = Math.cos(down) * OFF * back, sx = Math.sin(s.angle), sz = Math.cos(s.angle); c.position.set(s.at.x + sx * off, 0.2 + Math.sin(down) * OFF * back, s.at.z + sz * off); c.lookAt(s.at.x, 0.2, s.at.z);
      s.reach = 5.4 * back * c.aspect * (1 + s.room / Math.max(1, s.renderer.domElement.clientWidth)) * Math.abs(sz) + 13 * back * Math.abs(sx) + 3;      // how many squares can be seen to either side, on the map
      s.scene.fog.near = 13 * back + 3; s.scene.fog.far = 13 * back + 15;
    },
  },
  first: {
    fov: (aspect) => (aspect < 1 ? 78 : 62), near: 0.04, far: 40, glide: 11, lens: { blur: 0, vignette: 0.3 },
    place(s) {
      const c = s.camera, k = s.lunge - BACK; s.back = 1; s.reach = 16;
      c.position.set(s.at.x + Math.sin(s.yaw) * k, EYE + s.floor, s.at.z - Math.cos(s.yaw) * k); c.rotation.set(s.pitch, -s.yaw, 0, 'YXZ');
      s.scene.fog.near = 3; s.scene.fog.far = 15;
    },
  },
};
export { EIGHTH };
