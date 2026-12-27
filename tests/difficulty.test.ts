import { describe, expect, test } from 'vitest';
import {
  DIFFICULTY_MAX,
  DIFFICULTY_START,
  INITIAL_ACTIVE_CAP,
  INITIAL_SPAWN_INTERVAL,
  MAX_ACTIVE_OBJECTS,
  MAX_OBJECT_SPEED,
  MIN_SPAWN_INTERVAL,
} from '../src/game/constants';
import {
  getActiveCap,
  getDifficulty,
  getSpawnInterval,
  scaleSpeed,
} from '../src/systems/DifficultySystem';

describe('DifficultySystem', () => {
  test('difficulty starts at 1 and rises gradually', () => {
    expect(getDifficulty(0)).toBe(DIFFICULTY_START);
    expect(getDifficulty(45)).toBeCloseTo(1.5, 6);
    expect(getDifficulty(90)).toBeCloseTo(2, 6);
  });

  test('difficulty never exceeds configured maximum', () => {
    expect(getDifficulty(10_000)).toBe(DIFFICULTY_MAX);
    expect(getDifficulty(-10)).toBe(DIFFICULTY_START);
    expect(getDifficulty(Number.NaN)).toBe(DIFFICULTY_START);
  });

  test('spawn interval decreases with difficulty but respects minimum', () => {
    expect(getSpawnInterval(DIFFICULTY_START)).toBe(INITIAL_SPAWN_INTERVAL);
    expect(getSpawnInterval(DIFFICULTY_MAX)).toBe(MIN_SPAWN_INTERVAL);
    expect(getSpawnInterval(1.5)).toBeLessThan(INITIAL_SPAWN_INTERVAL);
  });

  test('active cap increases with difficulty but stays bounded', () => {
    expect(getActiveCap(DIFFICULTY_START)).toBe(INITIAL_ACTIVE_CAP);
    expect(getActiveCap(DIFFICULTY_MAX)).toBeLessThanOrEqual(MAX_ACTIVE_OBJECTS);
    expect(getActiveCap(DIFFICULTY_MAX)).toBeGreaterThan(INITIAL_ACTIVE_CAP);
  });

  test('scaled speed increases gradually and never exceeds MAX_OBJECT_SPEED', () => {
    expect(scaleSpeed(100, DIFFICULTY_START)).toBe(100);
    expect(scaleSpeed(100, DIFFICULTY_MAX)).toBeGreaterThan(100);
    expect(scaleSpeed(220, DIFFICULTY_MAX)).toBe(MAX_OBJECT_SPEED);
  });
});
