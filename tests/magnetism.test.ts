import { describe, expect, test } from 'vitest';
import {
  MAGNET_STRENGTH,
  MAX_MAGNET_ACCELERATION,
  MAX_OBJECT_SPEED,
} from '../src/game/constants';
import type { MagneticObjectData } from '../src/game/types';
import {
  calculateMagneticForce,
  getInteractionLabel,
  stepObjectMotion,
} from '../src/systems/MagnetismSystem';

const centre = { x: 400, y: 300 };

function makeObject(overrides: Partial<MagneticObjectData> = {}): MagneticObjectData {
  return {
    id: 'test-1',
    polarity: 1,
    type: 'energy',
    radius: 10,
    mass: 1,
    velocityX: 0,
    velocityY: 0,
    x: 500,
    y: 300,
    active: true,
    ...overrides,
  };
}

describe('calculateMagneticForce', () => {
  test('same polarity repels (acceleration points away from player)', () => {
    const force = calculateMagneticForce(centre, { x: 500, y: 300 }, 1, 1, MAGNET_STRENGTH);
    expect(force.x).toBeGreaterThan(0);
    expect(force.y).toBeCloseTo(0, 6);
    expect(getInteractionLabel(1, 1)).toBe('repel');
  });

  test('opposite polarity attracts (acceleration points toward player)', () => {
    const force = calculateMagneticForce(centre, { x: 500, y: 300 }, 1, -1, MAGNET_STRENGTH);
    expect(force.x).toBeLessThan(0);
    expect(force.y).toBeCloseTo(0, 6);
    expect(getInteractionLabel(1, -1)).toBe('attract');
  });

  test('negative player with negative object repels; with positive attracts', () => {
    const repel = calculateMagneticForce(centre, { x: 400, y: 200 }, -1, -1, MAGNET_STRENGTH);
    const attract = calculateMagneticForce(centre, { x: 400, y: 200 }, -1, 1, MAGNET_STRENGTH);
    expect(repel.y).toBeLessThan(0);
    expect(attract.y).toBeGreaterThan(0);
  });

  test('zero-distance edge case produces finite values, not NaN or Infinity', () => {
    const force = calculateMagneticForce(centre, { ...centre }, 1, -1, MAGNET_STRENGTH);
    expect(Number.isFinite(force.x)).toBe(true);
    expect(Number.isFinite(force.y)).toBe(true);
    expect(force.x).toBe(0);
    expect(force.y).toBe(0);
  });

  test('force magnitude is bounded by MAX_MAGNET_ACCELERATION', () => {
    const force = calculateMagneticForce(centre, { x: 401, y: 300 }, 1, 1, MAGNET_STRENGTH);
    expect(Math.hypot(force.x, force.y)).toBeLessThanOrEqual(MAX_MAGNET_ACCELERATION + 1e-6);
  });

  test('negative or non-finite strength yields no force', () => {
    expect(calculateMagneticForce(centre, { x: 500, y: 300 }, 1, 1, -10)).toEqual({ x: 0, y: 0 });
    expect(calculateMagneticForce(centre, { x: 500, y: 300 }, 1, 1, Number.NaN)).toEqual({ x: 0, y: 0 });
  });
});

describe('stepObjectMotion', () => {
  test('repelled object moves away from the player', () => {
    const obj = makeObject({ polarity: 1 });
    stepObjectMotion(obj, centre, 1, 1 / 60);
    expect(obj.x).toBeGreaterThan(500);
    expect(obj.velocityX).toBeGreaterThan(0);
  });

  test('attracted object moves toward the player', () => {
    const obj = makeObject({ polarity: -1 });
    stepObjectMotion(obj, centre, 1, 1 / 60);
    expect(obj.x).toBeLessThan(500);
    expect(obj.velocityX).toBeLessThan(0);
  });

  test('speed never exceeds MAX_OBJECT_SPEED', () => {
    const obj = makeObject({ velocityX: 1000, velocityY: 1000 });
    for (let i = 0; i < 30; i += 1) {
      stepObjectMotion(obj, centre, 1, 1 / 60);
      expect(Math.hypot(obj.velocityX, obj.velocityY)).toBeLessThanOrEqual(MAX_OBJECT_SPEED + 1e-6);
    }
  });

  test('damping reduces velocity when no magnetic force is present', () => {
    const obj = makeObject({ x: 10_000, y: 10_000, velocityX: 100, velocityY: 0 });
    stepObjectMotion(obj, centre, 1, 1 / 60);
    expect(obj.velocityX).toBeLessThan(100);
    expect(obj.velocityX).toBeGreaterThan(0);
  });

  test('non-positive dt is a no-op and never produces NaN', () => {
    const obj = makeObject();
    stepObjectMotion(obj, centre, 1, 0);
    stepObjectMotion(obj, centre, 1, -1);
    expect(obj.x).toBe(500);
    expect(Number.isFinite(obj.velocityX)).toBe(true);
  });

  test('heavier objects accelerate less than lighter ones', () => {
    const light = makeObject({ mass: 0.8 });
    const heavy = makeObject({ mass: 1.4 });
    stepObjectMotion(light, centre, 1, 1 / 60);
    stepObjectMotion(heavy, centre, 1, 1 / 60);
    expect(light.velocityX).toBeGreaterThan(heavy.velocityX);
  });
});
