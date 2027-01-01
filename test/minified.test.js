// What is served is minified, and that must not lose anything. See agents 14.01.
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';

const { transform } = createRequire(createRequire(import.meta.url).resolve('vite'))('lightningcss'), src = new URL('../src/', import.meta.url);      // the one the build uses
const files = readdirSync(src, { recursive: true }).filter((f) => f.endsWith('.css'));

describe('the styles as they are served', () => {
  it.each(files)('%s says something in every line', (f) => {
    const out = transform({ filename: f, code: readFileSync(new URL(f, src)), minify: true }).code.toString();
    expect(out.match(/[{;][a-z-]+:(?=[;}])/g)).toBeNull();
  });
});
