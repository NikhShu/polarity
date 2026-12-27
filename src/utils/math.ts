import { ARENA, OFFSCREEN_CULL_MARGIN } from '../game/constants';
import type { Edge, Vector2 } from '../game/types';

export function clamp(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) return min;
  return Math.min(Math.max(value, min), max);
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function distanceSq(a: Vector2, b: Vector2): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}

/** Point on the arena boundary for a normalized edge position (0..1). */
export function edgeToPosition(edge: Edge, position: number): Vector2 {
  const t = clamp(position, 0, 1);
  switch (edge) {
    case 'top':
      return { x: lerp(ARENA.left, ARENA.right, t), y: ARENA.top };
    case 'bottom':
      return { x: lerp(ARENA.left, ARENA.right, t), y: ARENA.bottom };
    case 'left':
      return { x: ARENA.left, y: lerp(ARENA.top, ARENA.bottom, t) };
    case 'right':
      return { x: ARENA.right, y: lerp(ARENA.top, ARENA.bottom, t) };
  }
}

const LOGICAL_CENTRE: Vector2 = {
  x: (ARENA.left + ARENA.right) / 2,
  y: (ARENA.top + ARENA.bottom) / 2,
};

/** Radians pointing from an edge spawn point toward the arena centre. */
export function headingFromEdge(edge: Edge, position: number): number {
  const point = edgeToPosition(edge, position);
  return Math.atan2(LOGICAL_CENTRE.y - point.y, LOGICAL_CENTRE.x - point.x);
}

/** True once the object has fully left the padded arena. */
export function isOutOfBounds(
  pos: Vector2,
  radius: number,
  margin: number = OFFSCREEN_CULL_MARGIN,
): boolean {
  return (
    pos.x + radius < ARENA.left - margin ||
    pos.x - radius > ARENA.right + margin ||
    pos.y + radius < ARENA.top - margin ||
    pos.y - radius > ARENA.bottom + margin
  );
}
