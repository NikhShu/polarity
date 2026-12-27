import { describe, expect, test } from 'vitest';
import { ARENA, OFFSCREEN_CULL_MARGIN } from '../src/game/constants';
import {
  clamp,
  distanceSq,
  edgeToPosition,
  headingFromEdge,
  isOutOfBounds,
  lerp,
} from '../src/utils/math';
import { createRng, randomPick, randomRange } from '../src/utils/random';

describe('math helpers', () => {
  test('clamp bounds values and handles NaN', () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-1, 0, 10)).toBe(0);
    expect(clamp(99, 0, 10)).toBe(10);
    expect(Number.isNaN(clamp(Number.NaN, 0, 10))).toBe(false);
  });

  test('lerp interpolates', () => {
    expect(lerp(0, 10, 0.5)).toBe(5);
    expect(lerp(2, 8, 0)).toBe(2);
  });

  test('edgeToPosition returns points on arena bounds', () => {
    expect(edgeToPosition('top', 0.5).y).toBe(ARENA.top);
    expect(edgeToPosition('bottom', 0.5).y).toBe(ARENA.bottom);
    expect(edgeToPosition('left', 0.5).x).toBe(ARENA.left);
    expect(edgeToPosition('right', 0.5).x).toBe(ARENA.right);
    expect(edgeToPosition('top', 0).x).toBe(ARENA.left);
    expect(edgeToPosition('top', 1).x).toBe(ARENA.right);
  });

  test('headingFromEdge points toward the arena centre', () => {
    for (const edge of ['top', 'bottom', 'left', 'right'] as const) {
      const point = edgeToPosition(edge, 0.35);
      const angle = headingFromEdge(edge, 0.35);
      const next = { x: point.x + Math.cos(angle) * 10, y: point.y + Math.sin(angle) * 10 };
      expect(distanceSq(next, { x: 400, y: 300 })).toBeLessThan(distanceSq(point, { x: 400, y: 300 }));
    }
  });

  test('isOutOfBounds respects arena padding', () => {
    expect(isOutOfBounds({ x: 400, y: 300 }, 10)).toBe(false);
    expect(
      isOutOfBounds({ x: ARENA.left - OFFSCREEN_CULL_MARGIN - 11, y: 300 }, 10),
    ).toBe(true);
    expect(isOutOfBounds({ x: 400, y: ARENA.top - 201 }, 200, 0)).toBe(true);
  });
});

describe('random helpers', () => {
  test('createRng is deterministic for a given seed', () => {
    const a = createRng(1234);
    const b = createRng(1234);
    for (let i = 0; i < 20; i += 1) {
      expect(a()).toBe(b());
    }
  });

  test('randomRange stays within bounds', () => {
    const rng = createRng(7);
    for (let i = 0; i < 50; i += 1) {
      const value = randomRange(rng, 2, 5);
      expect(value).toBeGreaterThanOrEqual(2);
      expect(value).toBeLessThan(5);
    }
  });

  test('randomPick selects only from provided items', () => {
    expect(['a', 'b', 'c']).toContain(randomPick(createRng(1), ['a', 'b', 'c']));
    expect(() => randomPick(createRng(1), [])).toThrow();
  });
});
