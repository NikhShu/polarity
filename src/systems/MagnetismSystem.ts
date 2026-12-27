import {
  MAGNET_EPSILON,
  MAGNET_STRENGTH,
  MAX_MAGNET_ACCELERATION,
  MAX_OBJECT_SPEED,
  OBJECT_DAMPING,
} from '../game/constants';
import type { MagneticObjectData, Polarity, Vector2 } from '../game/types';

/**
 * Arcade approximation of F = k * q1 * q2 / (r^2 + epsilon).
 * Same polarity => positive sign => acceleration away from the player (repel).
 * Opposite polarity => negative sign => acceleration toward the player (attract).
 * The returned vector is an acceleration-like influence, not a physical force.
 */
export function calculateMagneticForce(
  player: Vector2,
  object: Vector2,
  playerPolarity: Polarity,
  objectPolarity: Polarity,
  strength: number,
): Vector2 {
  const dx = object.x - player.x;
  const dy = object.y - player.y;
  const distanceSquared = dx * dx + dy * dy + MAGNET_EPSILON;
  const distance = Math.sqrt(distanceSquared);
  const safeStrength = Number.isFinite(strength) ? Math.max(0, strength) : 0;
  const samePolarity = playerPolarity === objectPolarity;
  const magnitude = Math.min(safeStrength / distanceSquared, MAX_MAGNET_ACCELERATION);
  const sign = samePolarity ? 1 : -1;

  const fx = (dx / distance) * magnitude * sign;
  const fy = (dy / distance) * magnitude * sign;
  return {
    x: fx === 0 ? 0 : fx,
    y: fy === 0 ? 0 : fy,
  };
}

/** Integrate one object under magnetic acceleration, damping and a speed cap. */
export function stepObjectMotion(
  obj: MagneticObjectData,
  player: Vector2,
  playerPolarity: Polarity,
  dt: number,
): void {
  if (!Number.isFinite(dt) || dt <= 0) return;

  const force = calculateMagneticForce(
    player,
    obj,
    playerPolarity,
    obj.polarity,
    MAGNET_STRENGTH,
  );
  const mass = obj.mass > 0 && Number.isFinite(obj.mass) ? obj.mass : 1;
  const damping = Math.pow(OBJECT_DAMPING, dt * 60);

  let vx = (obj.velocityX + (force.x / mass) * dt) * damping;
  let vy = (obj.velocityY + (force.y / mass) * dt) * damping;

  const speed = Math.hypot(vx, vy);
  if (speed > MAX_OBJECT_SPEED) {
    const scale = MAX_OBJECT_SPEED / speed;
    vx *= scale;
    vy *= scale;
  }

  obj.velocityX = vx;
  obj.velocityY = vy;
  obj.x += vx * dt;
  obj.y += vy * dt;
}

export function getInteractionLabel(
  playerPolarity: Polarity,
  objectPolarity: Polarity,
): 'attract' | 'repel' {
  return playerPolarity === objectPolarity ? 'repel' : 'attract';
}
