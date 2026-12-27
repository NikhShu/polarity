import {
  ACHIEVEMENTS,
  SAVE_KEY,
  SAVE_VERSION,
  SKINS,
} from '../game/constants';
import type { SaveData } from '../game/types';
import { clamp } from '../utils/math';

type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

const VALID_SKINS = new Set<string>(SKINS.map((s) => s.id));
const VALID_ACHIEVEMENTS = new Set<string>(ACHIEVEMENTS.map((a) => a.id));

export function defaultSaveData(): SaveData {
  return {
    version: SAVE_VERSION,
    bestScore: 0,
    totalGames: 0,
    totalEnergy: 0,
    unlockedSkins: ['classic'],
    selectedSkin: 'classic',
    soundEnabled: true,
    volume: 0.7,
    achievements: [],
  };
}

export function getUnlockedSkins(bestScore: number): string[] {
  const safeBest = Number.isFinite(bestScore) ? Math.max(0, bestScore) : 0;
  return SKINS.filter((s) => s.unlockScore <= safeBest).map((s) => s.id);
}

function asNonNegativeInt(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  return Math.floor(Math.max(0, value));
}

/** Validate untrusted parsed data and return a safe, complete SaveData object. */
export function validateSaveData(raw: unknown): SaveData {
  const defaults = defaultSaveData();
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return defaults;
  }
  const obj = raw as Record<string, unknown>;
  if (obj.version !== SAVE_VERSION) return defaults;

  const bestScore = asNonNegativeInt(obj.bestScore);
  const unlockedSkins = Array.isArray(obj.unlockedSkins)
    ? Array.from(
        new Set([
          'classic',
          ...obj.unlockedSkins.filter(
            (id): id is string => typeof id === 'string' && VALID_SKINS.has(id),
          ),
          ...getUnlockedSkins(bestScore),
        ]),
      )
    : getUnlockedSkins(bestScore);

  const selectedSkin =
    typeof obj.selectedSkin === 'string' && unlockedSkins.includes(obj.selectedSkin)
      ? obj.selectedSkin
      : 'classic';

  const achievements = Array.isArray(obj.achievements)
    ? Array.from(
        new Set(
          obj.achievements.filter(
            (id): id is string => typeof id === 'string' && VALID_ACHIEVEMENTS.has(id),
          ),
        ),
      )
    : [];

  return {
    version: SAVE_VERSION,
    bestScore,
    totalGames: asNonNegativeInt(obj.totalGames),
    totalEnergy: asNonNegativeInt(obj.totalEnergy),
    unlockedSkins,
    selectedSkin,
    soundEnabled: typeof obj.soundEnabled === 'boolean' ? obj.soundEnabled : true,
    volume:
      typeof obj.volume === 'number' && Number.isFinite(obj.volume)
        ? clamp(obj.volume, 0, 1)
        : defaults.volume,
    achievements,
  };
}

export interface RunRecordParams {
  score: number;
  energyCollected: number;
  bestCombo: number;
  survivalSeconds: number;
}

export interface RunRecordResult {
  save: SaveData;
  newlyUnlockedSkins: string[];
  newlyUnlockedAchievements: string[];
}

export class SaveManager {
  private storage: StorageLike | null;

  constructor(storage?: StorageLike | null) {
    if (storage !== undefined) {
      this.storage = storage;
    } else if (typeof window !== 'undefined') {
      try {
        this.storage = window.localStorage;
      } catch {
        this.storage = null;
      }
    } else {
      this.storage = null;
    }
  }

  /** Injectable storage for tests (also usable by the game if needed). */
  setStorage(storage: StorageLike | null): void {
    this.storage = storage;
  }

  available(): boolean {
    try {
      if (!this.storage) return false;
      const probe = '__polarity_probe__';
      this.storage.setItem(probe, '1');
      this.storage.removeItem(probe);
      return true;
    } catch {
      return false;
    }
  }

  load(): SaveData {
    try {
      const raw = this.storage?.getItem(SAVE_KEY);
      if (!raw) return defaultSaveData();
      return validateSaveData(JSON.parse(raw));
    } catch {
      return defaultSaveData();
    }
  }

  save(data: SaveData): boolean {
    try {
      if (!this.storage) return false;
      this.storage.setItem(SAVE_KEY, JSON.stringify(validateSaveData(data)));
      return true;
    } catch {
      return false;
    }
  }

  reset(): void {
    try {
      this.storage?.removeItem(SAVE_KEY);
    } catch {
      // Storage may be unavailable; the game stays playable with defaults.
    }
  }

  recordRun(params: RunRecordParams): RunRecordResult {
    const save = this.load();
    const score = asNonNegativeInt(params.score);
    const energy = asNonNegativeInt(params.energyCollected);
    const bestCombo = asNonNegativeInt(params.bestCombo);
    const survival = Number.isFinite(params.survivalSeconds)
      ? Math.max(0, params.survivalSeconds)
      : 0;

    save.totalGames += 1;
    save.totalEnergy += energy;
    save.bestScore = Math.max(save.bestScore, score);

    const beforeSkins = new Set(save.unlockedSkins);
    save.unlockedSkins = Array.from(
      new Set([...save.unlockedSkins, ...getUnlockedSkins(save.bestScore)]),
    );
    const newlyUnlockedSkins = save.unlockedSkins.filter((id) => !beforeSkins.has(id));

    const beforeAchievements = new Set(save.achievements);
    const earned: string[] = [];
    if (energy > 0) earned.push('first-energy');
    if (bestCombo >= 5) earned.push('combo-5');
    if (score >= 500) earned.push('score-500');
    if (survival >= 60) earned.push('survive-60');
    save.achievements = Array.from(new Set([...save.achievements, ...earned]));
    const newlyUnlockedAchievements = save.achievements.filter(
      (id) => !beforeAchievements.has(id),
    );

    this.save(save);
    return {
      save,
      newlyUnlockedSkins,
      newlyUnlockedAchievements,
    };
  }

  /** Exposed for callers that need to know if bestScore improved. */
  static isNewBest(score: number, previousBest: number): boolean {
    return score > previousBest;
  }
}
