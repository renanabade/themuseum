import { expect, test } from 'vitest';
import { spread } from '../src/exhibition/sample.js';
import { DIGITS, learn } from '../src/exhibition/scenes/digits.js';

test('points are even, only on lit pixels and within the limit', () => {
  const W = 800,
    H = 500,
    lit = new Uint8Array(W * H);
  for (let y = 100; y < 300; y++) for (let x = 200; x < 500; x++) lit[y * W + x] = x < 350 ? 1 : 2;
  const { points } = spread(lit, W, H, 5000);
  expect(points.length).toBeGreaterThan(4500);
  expect(points.length).toBeLessThanOrEqual(5000);
  for (const p of points) expect(lit[(p.y | 0) * W + (p.x | 0)]).toBe(p.tone);
  expect(spread(new Uint8Array(W * H), W, H, 5000).points).toEqual([]);
});

test('the perceptron starts wrong and ends up spotting any digit', () => {
  for (let n = 1; n < 10; n++) {
    const seen = learn(n),
      { w } = seen.at(-1);
    expect(seen.some((s) => s.wrong)).toBe(true);
    DIGITS.forEach((lit, d) => expect(lit.reduce((s, on, i) => s + on * w[i], 0) > 0).toBe(d == n));
  }
});
