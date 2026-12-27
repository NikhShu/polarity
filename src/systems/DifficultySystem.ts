import {
  DIFFICULTY_CAP_SCALE,
  DIFFICULTY_MAX,
  DIFFICULTY_RATE,
  DIFFICULTY_SPAWN_SCALE,
  DIFFICULTY_SPEED_SCALE,
  DIFFICULTY_START,
  INITIAL_ACTIVE_CAP,
  INITIAL_SPAWN_INTERVAL,
  MAX_ACTIVE_OBJECTS,
  MAX_OBJECT_SPEED,
  MIN_SPAWN_INTERVAL,
} from '../game/constants';
import { clamp } from '../utils/math';

/** Difficulty multiplier: 1.0 at start, rising to DIFFICULTY_MAX over ~135s. */
export function getDifficulty(elapsedSeconds: number): number {
  const safe = Number.isFinite(elapsedSeconds) ? Math.max(0, elapsedSeconds) : 0;
  return Math.min(DIFFICULTY_START + safe * DIFFICULTY_RATE, DIFFICULTY_MAX);
}

export function getSpawnInterval(difficulty: number): number {
  const d = clamp(difficulty, DIFFICULTY_START, DIFFICULTY_MAX);
  return Math.max(
    MIN_SPAWN_INTERVAL,
    INITIAL_SPAWN_INTERVAL - (d - DIFFICULTY_START) * DIFFICULTY_SPAWN_SCALE,
  );
}

export function getActiveCap(difficulty: number): number {
  const d = clamp(difficulty, DIFFICULTY_START, DIFFICULTY_MAX);
  return Math.min(
    MAX_ACTIVE_OBJECTS,
    Math.max(
      INITIAL_ACTIVE_CAP,
      Math.round(
        INITIAL_ACTIVE_CAP + (d - DIFFICULTY_START) * DIFFICULTY_CAP_SCALE * 10,
      ),
    ),
  );
}

export function scaleSpeed(baseSpeed: number, difficulty: number): number {
  const d = clamp(difficulty, DIFFICULTY_START, DIFFICULTY_MAX);
  return Math.min(
    MAX_OBJECT_SPEED,
    Math.max(0, baseSpeed) * (1 + (d - DIFFICULTY_START) * DIFFICULTY_SPEED_SCALE),
  );
}
