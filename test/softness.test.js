// The edge of a soft shadow goes into the shaders of three.js where the clay kit puts its own, so both must still be as it takes them to be.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { softer } from '../src/view/softness.js';

const { ShaderChunk } = THREE, kit = readFileSync('node_modules/claymation/skills/claymation/assets/lib/claykit.js', 'utf8');
describe('the edge of a soft shadow', () => {
  it('is in the shaders, before any lamp is worked out', () => { expect(softer).toBe(true); expect(ShaderChunk.shadowmap_pars_fragment.match(/float lampShadow\(/g).length).toBe(1); expect(ShaderChunk.lights_fragment_begin.indexOf('#define clayShadow')).toBe(0); });
  it('takes the place of what the kit puts there', () => { expect(kit).toContain("'getShadow( directionalShadowMap[ i ]', 'clayShadow( directionalShadowMap[ i ]'"); expect(kit).toContain('uniform vec2 uClayLamp;'); expect(ShaderChunk.lights_fragment_begin).toContain('getShadow( directionalShadowMap[ i ]'); });
  it('leaves the shadows of play alone, where the lamp has no size', () => { expect(ShaderChunk.shadowmap_pars_fragment).toContain('if (lamp.x <= 0.0) return getShadow('); });
});
