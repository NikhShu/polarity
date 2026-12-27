import type { Edge, ObjectType, Polarity, SpawnEntry, SpawnPattern } from '../game/types';
import { clamp, headingFromEdge } from '../utils/math';
import { createRng, randomPick, randomRange } from '../utils/random';
import { getActiveCap, getSpawnInterval } from './DifficultySystem';

function entry(
  type: ObjectType,
  polarity: Polarity,
  edge: Edge,
  position: number,
  speed: number,
  radius: number,
  delay: number,
  angleOffset = 0,
): SpawnEntry {
  return {
    type,
    polarity,
    edge,
    position,
    angle: headingFromEdge(edge, position) + angleOffset,
    speed,
    radius,
    delay,
  };
}

/**
 * Handcrafted, fairness-checked spawn patterns.
 * Every hazard group shares a polarity so one clear polarity switch offers a
 * safe response; hazard delays keep converging paths reaction-window safe.
 */
export const SPAWN_PATTERNS: readonly SpawnPattern[] = [
  {
    id: 'gentle-positive',
    name: 'Gentle Spark (+)',
    minDifficulty: 1.0,
    entries: [entry('energy', 1, 'left', 0.5, 72, 10, 0)],
  },
  {
    id: 'gentle-negative',
    name: 'Gentle Spark (-)',
    minDifficulty: 1.0,
    entries: [entry('energy', -1, 'right', 0.5, 76, 10, 0)],
  },
  {
    id: 'single-hazard',
    name: 'First Warning',
    minDifficulty: 1.0,
    entries: [entry('hazard', 1, 'top', 0.5, 88, 11, 0)],
  },
  {
    id: 'opposing-hazards',
    name: 'Opposing Currents',
    minDifficulty: 1.15,
    entries: [
      entry('hazard', 1, 'left', 0.42, 95, 10, 0),
      entry('hazard', 1, 'right', 0.58, 95, 10, 0.4),
    ],
  },
  {
    id: 'reward-and-threat',
    name: 'Attract Energy, Repel Threat',
    minDifficulty: 1.25,
    entries: [
      entry('energy', -1, 'top', 0.5, 82, 10, 0),
      entry('hazard', 1, 'bottom', 0.5, 100, 11, 0.55),
    ],
  },
  {
    id: 'alternating-flow',
    name: 'Alternating Flow',
    minDifficulty: 1.45,
    entries: [
      entry('energy', 1, 'left', 0.3, 85, 9, 0),
      entry('energy', -1, 'right', 0.7, 85, 9, 0.35),
      entry('hazard', 1, 'left', 0.7, 100, 10, 0.9),
    ],
  },
  {
    id: 'diagonal-pair',
    name: 'Diagonal Pair',
    minDifficulty: 1.6,
    entries: [
      entry('hazard', -1, 'top', 0.18, 105, 10, 0),
      entry('hazard', -1, 'top', 0.82, 105, 10, 0.35),
      entry('energy', 1, 'bottom', 0.5, 90, 10, 0.7),
    ],
  },
  {
    id: 'polarity-weave',
    name: 'Polarity Weave',
    minDifficulty: 1.8,
    entries: [
      entry('energy', 1, 'left', 0.25, 95, 9, 0),
      entry('hazard', 1, 'right', 0.3, 110, 10, 0.4),
      entry('energy', -1, 'right', 0.72, 95, 9, 0.8),
      entry('hazard', -1, 'left', 0.75, 110, 10, 1.2),
    ],
  },
  {
    id: 'corner-sweep',
    name: 'Corner Sweep',
    minDifficulty: 2.0,
    entries: [
      entry('hazard', 1, 'top', 0.2, 112, 9, 0),
      entry('hazard', 1, 'right', 0.25, 112, 9, 0.4),
      entry('hazard', 1, 'bottom', 0.8, 112, 9, 0.8),
      entry('energy', -1, 'left', 0.5, 95, 10, 1.1),
    ],
  },
  {
    id: 'crossfire',
    name: 'Crossfire',
    minDifficulty: 2.2,
    entries: [
      entry('hazard', -1, 'top', 0.5, 118, 9, 0),
      entry('hazard', -1, 'bottom', 0.5, 118, 9, 0.35),
      entry('hazard', -1, 'left', 0.5, 118, 9, 0.7),
      entry('hazard', -1, 'right', 0.5, 118, 9, 1.05),
      entry('energy', 1, 'top', 0.15, 92, 10, 1.35),
    ],
  },
] as const;

interface PendingEntry {
  entry: SpawnEntry;
  dueAt: number;
}

const FLIP_EDGES: Record<Edge, Edge> = {
  top: 'bottom',
  bottom: 'top',
  left: 'right',
  right: 'left',
};

const HORIZONTAL_EDGES: ReadonlySet<Edge> = new Set(['top', 'bottom']);

/** Deterministically mirror and jitter a pattern entry to add variety without breaking fairness. */
function transformEntry(
  source: SpawnEntry,
  flipX: boolean,
  flipY: boolean,
  rng: () => number,
): SpawnEntry {
  let edge = source.edge;
  let position = source.position;
  if (flipX) {
    edge = HORIZONTAL_EDGES.has(edge) ? edge : FLIP_EDGES[edge];
    position = 1 - position;
  }
  if (flipY) {
    edge = HORIZONTAL_EDGES.has(edge) ? FLIP_EDGES[edge] : edge;
    position = 1 - position;
  }
  position = clamp(position + randomRange(rng, -0.04, 0.04), 0.08, 0.92);

  const baseAngle = headingFromEdge(edge, position);
  const originalOffset =
    source.angle - headingFromEdge(source.edge, source.position);
  const vx = Math.cos(baseAngle + originalOffset) * (flipX ? -1 : 1);
  const vy = Math.sin(baseAngle + originalOffset) * (flipY ? -1 : 1);

  return {
    ...source,
    edge,
    position,
    angle: Math.atan2(vy, vx) + randomRange(rng, -0.02, 0.02),
  };
}

export class SpawnSystem {
  private readonly rng: () => number;
  private timer = 0;
  private patternElapsed = 0;
  private currentPattern: SpawnPattern | null = null;
  private pending: PendingEntry[] = [];
  private lastPatternId: string | null = null;
  private spawnedCount = 0;

  constructor(rng: () => number = createRng()) {
    this.rng = rng;
  }

  reset(): void {
    this.timer = 0;
    this.patternElapsed = 0;
    this.currentPattern = null;
    this.pending = [];
    this.lastPatternId = null;
    this.spawnedCount = 0;
  }

  getPatternCount(): number {
    return SPAWN_PATTERNS.length;
  }

  getSpawnedCount(): number {
    return this.spawnedCount;
  }

  /**
   * Advances the spawn clock and returns entries that should be materialized now.
   * Respects both the difficulty-scaled interval and the active-object cap.
   */
  update(dt: number, difficulty: number, activeCount: number): SpawnEntry[] {
    if (!Number.isFinite(dt) || dt <= 0) return [];
    const cap = getActiveCap(difficulty);
    const result: SpawnEntry[] = [];
    let remainingCapacity = Math.max(0, cap - Math.max(0, activeCount));

    if (this.currentPattern === null) {
      this.timer += dt;
      const interval = getSpawnInterval(difficulty);
      if (this.timer < interval) return [];
      this.timer = 0;
      this.patternElapsed = 0;
      this.currentPattern = this.selectPattern(difficulty);
      this.lastPatternId = this.currentPattern.id;
      this.pending = this.currentPattern.entries
        .map((e) => ({ entry: e, dueAt: e.delay }))
        .sort((a, b) => a.dueAt - b.dueAt);
    }

    this.patternElapsed += dt;

    // Discard stale queued entries so a long pause or cap stall never causes a burst.
    this.pending = this.pending.filter((p) => p.dueAt >= this.patternElapsed - 2.5);

    const flipX = this.rng() < 0.5;
    const flipY = this.rng() < 0.5;
    while (
      this.pending.length > 0 &&
      this.pending[0]!.dueAt <= this.patternElapsed &&
      remainingCapacity > 0
    ) {
      const next = this.pending.shift()!;
      result.push(transformEntry(next.entry, flipX, flipY, this.rng));
      remainingCapacity -= 1;
      this.spawnedCount += 1;
    }

    if (this.pending.length === 0) {
      this.currentPattern = null;
      this.patternElapsed = 0;
    }

    return result;
  }

  private selectPattern(difficulty: number): SpawnPattern {
    const eligible = SPAWN_PATTERNS.filter((p) => p.minDifficulty <= difficulty);
    const pool = eligible.length > 0 ? eligible : [SPAWN_PATTERNS[0]!];
    const alternatives = pool.filter((p) => p.id !== this.lastPatternId);
    const candidates = alternatives.length > 0 ? alternatives : pool;

    // Favour the harder newly available patterns while keeping variety.
    if (this.rng() < 0.6) {
      const sorted = [...candidates].sort((a, b) => b.minDifficulty - a.minDifficulty);
      const topCount = Math.max(1, Math.ceil(sorted.length * 0.6));
      return randomPick(this.rng, sorted.slice(0, topCount));
    }
    return randomPick(this.rng, candidates);
  }
}
