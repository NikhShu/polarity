import type { MagneticObjectData, Vector2 } from '../game/types';

const FAIRNESS_TOLERANCE = 2;

/** Circle-overlap test with a small tolerance so near misses feel fair. */
export function checkCollision(
  player: Vector2,
  playerRadius: number,
  obj: MagneticObjectData,
): boolean {
  const dx = obj.x - player.x;
  const dy = obj.y - player.y;
  const limit = playerRadius + obj.radius - FAIRNESS_TOLERANCE;
  return dx * dx + dy * dy <= limit * limit;
}

export function findCollisions(
  player: Vector2,
  playerRadius: number,
  objects: readonly MagneticObjectData[],
): MagneticObjectData[] {
  return objects.filter((obj) => obj.active && checkCollision(player, playerRadius, obj));
}
