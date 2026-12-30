// The eyes of a clay figure, and what one does that stands still. No figure sways: now and then it blinks, and once in a while it twitches.
export const eyesOf = (model) => { const l = []; model.traverse((o) => { if (o.userData.pupil) l.push(o); }); return l; };

// A blink, sometimes two, and rarely a twitch. Never the same wait twice. Returns { lid: how far open the eyes are, tall, lean }, for a time in seconds, at twelve poses to the second.
const LIDS = [0.45, 0.08, 0.5], JERK = [[1.08, 0.03], [0.93, 0.02], [1.04, 0.008], [0.985, 0]], WAIT = 3.4;
export function fidget(t, fps = 12) {
  const round = Math.floor(t / WAIT), luck = (n) => { const v = Math.sin(round * 12.9898 + n * 78.233) * 43758.5453; return v - Math.floor(v); }, pose = Math.floor((t - round * WAIT) * fps + 1e-6), blink = pose - Math.floor((0.5 + luck(1) * 1.2) * fps), jerk = pose - Math.floor((2.2 + luck(2) * 0.6) * fps);
  const lid = LIDS[blink] ?? (luck(3) > 0.6 ? LIDS[blink - 4] : undefined) ?? (round % 2 ? LIDS[jerk + 1] : undefined) ?? 1, [tall, lean] = (round % 2 && JERK[jerk]) || [1, 0]; return { lid, tall, lean };
}
