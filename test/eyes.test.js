import { describe, expect, it } from 'vitest';
import { fidget } from '../src/models/bodies/eyes.js';

describe('standing still', () => {
  const poses = Array.from({ length: 12 * 60 }, (_, i) => fidget(i / 12));
  it('blinks now and then, and is otherwise wide awake', () => { const shut = poses.filter((p) => p.lid < 0.2).length; expect(shut).toBeGreaterThan(10); expect(poses.filter((p) => p.lid === 1).length / poses.length).toBeGreaterThan(0.85); });
  it('twitches a little, rarely, and never sways', () => { const moved = poses.filter((p) => p.tall !== 1 || p.lean); expect(moved.length).toBeGreaterThan(8); expect(moved.length / poses.length).toBeLessThan(0.15); for (const p of poses) { expect(p.lean).toBeGreaterThanOrEqual(0); expect(p.lean).toBeLessThan(0.05); } });
});
