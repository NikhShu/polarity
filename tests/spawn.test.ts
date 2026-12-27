import { describe, expect, test } from 'vitest';
import {
  MAX_OBJECT_SPEED,
  MIN_OBJECT_SPEED,
  OBJECT_RADIUS_MAX,
  OBJECT_RADIUS_MIN,
} from '../src/game/constants';
import { headingFromEdge } from '../src/utils/math';
import { createRng } from '../src/utils/random';
import { getActiveCap } from '../src/systems/DifficultySystem';
import { SPAWN_PATTERNS, SpawnSystem } from '../src/systems/SpawnSystem';

describe('SpawnSystem', () => {
  test('all handcrafted patterns are fair and within tuning bounds', () => {
    expect(SPAWN_PATTERNS.length).toBeGreaterThanOrEqual(9);
    for (const pattern of SPAWN_PATTERNS) {
      expect(pattern.entries.length).toBeGreaterThan(0);
      for (const e of pattern.entries) {
        expect(e.speed).toBeGreaterThanOrEqual(MIN_OBJECT_SPEED);
        expect(e.speed).toBeLessThanOrEqual(MAX_OBJECT_SPEED);
        expect(e.radius).toBeGreaterThanOrEqual(OBJECT_RADIUS_MIN);
        expect(e.radius).toBeLessThanOrEqual(OBJECT_RADIUS_MAX);
        expect(e.position).toBeGreaterThanOrEqual(0);
        expect(e.position).toBeLessThanOrEqual(1);
        expect(e.delay).toBeGreaterThanOrEqual(0);
        expect(Math.abs(e.angle - headingFromEdge(e.edge, e.position))).toBeLessThan(0.5);
      }
    }
  });

  test('nothing spawns before the initial interval elapses', () => {
    const system = new SpawnSystem(createRng(42));
    expect(system.update(0.1, 1, 0)).toEqual([]);
    expect(system.update(1.0, 1, 0)).toEqual([]);
    expect(system.getSpawnedCount()).toBe(0);
  });

  test('first pattern spawns once the interval is reached', () => {
    const system = new SpawnSystem(createRng(42));
    const spawned = system.update(1.8, 1, 0);
    expect(spawned.length).toBeGreaterThan(0);
    expect(system.getSpawnedCount()).toBe(spawned.length);
  });

  test('active-object cap is never exceeded', () => {
    const system = new SpawnSystem(createRng(7));
    const cap = getActiveCap(2.5);
    let active = 0;
    for (let i = 0; i < 300; i += 1) {
      const emitted = system.update(0.1, 2.5, active);
      active += emitted.length;
      expect(active).toBeLessThanOrEqual(cap);
    }
    expect(active).toBeGreaterThan(0);
  });

  test('reset clears pending entries and reproduces deterministic seeds', () => {
    const a = new SpawnSystem(createRng(123));
    const b = new SpawnSystem(createRng(123));
    const firstA = a.update(2, 1.5, 0);
    const firstB = b.update(2, 1.5, 0);
    expect(firstA).toEqual(firstB);
    a.reset();
    expect(a.update(0.1, 1.5, 0)).toEqual([]);
  });

  test('higher difficulty unlocks harder patterns', () => {
    const easy = new SpawnSystem(createRng(99));
    const hard = new SpawnSystem(createRng(99));
    let easyCount = 0;
    let hardCount = 0;
    let maxBurst = 0;
    const window: number[] = [];

    for (let i = 0; i < 200; i += 1) {
      const t = i * 0.1;
      easyCount += easy.update(0.1, 1.0, 0).length;
      const emitted = hard.update(0.1, 2.5, 0);
      hardCount += emitted.length;
      for (let j = 0; j < emitted.length; j += 1) window.push(t);
      while (window.length > 0 && window[0]! < t - 1.6) window.shift();
      maxBurst = Math.max(maxBurst, window.length);
    }

    expect(hardCount).toBeGreaterThan(easyCount);
    expect(maxBurst).toBeGreaterThanOrEqual(4);
  });

  test('non-positive dt produces no entries', () => {
    const system = new SpawnSystem(createRng(1));
    expect(system.update(0, 1, 0)).toEqual([]);
    expect(system.update(-1, 1, 0)).toEqual([]);
  });
});
