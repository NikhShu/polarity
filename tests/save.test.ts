import { describe, expect, test } from 'vitest';
import { SAVE_VERSION, SKINS } from '../src/game/constants';
import {
  defaultSaveData,
  getUnlockedSkins,
  SaveManager,
  validateSaveData,
} from '../src/storage/SaveManager';

function memoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (key: string) => map.get(key) ?? null,
    key: (index: number) => Array.from(map.keys())[index] ?? null,
    removeItem: (key: string) => map.delete(key),
    setItem: (key: string, value: string) => map.set(key, value),
  };
}

describe('validateSaveData', () => {
  test('invalid JSON / null / primitive falls back to defaults', () => {
    expect(validateSaveData(null)).toEqual(defaultSaveData());
    expect(validateSaveData('corrupt')).toEqual(defaultSaveData());
    expect(validateSaveData(123)).toEqual(defaultSaveData());
    expect(validateSaveData([])).toEqual(defaultSaveData());
  });

  test('version mismatch resets to defaults', () => {
    expect(validateSaveData({ version: 999, bestScore: 5000 })).toEqual(defaultSaveData());
  });

  test('sanitizes corrupt individual fields while preserving valid ones', () => {
    const result = validateSaveData({
      version: SAVE_VERSION,
      bestScore: -50,
      totalGames: 'many',
      totalEnergy: Number.NaN,
      unlockedSkins: ['classic', 'unknown-skin', 42],
      selectedSkin: 'unknown-skin',
      soundEnabled: 'yes',
      volume: 5,
      achievements: ['first-energy', 'fake-achievement'],
    });
    expect(result.bestScore).toBe(0);
    expect(result.totalGames).toBe(0);
    expect(result.totalEnergy).toBe(0);
    expect(result.unlockedSkins).toEqual(['classic']);
    expect(result.selectedSkin).toBe('classic');
    expect(result.soundEnabled).toBe(true);
    expect(result.volume).toBe(1);
    expect(result.achievements).toEqual(['first-energy']);
  });

  test('unlocks skins based on best score', () => {
    expect(getUnlockedSkins(0)).toEqual(['classic']);
    expect(getUnlockedSkins(800)).toContain('violet');
    expect(getUnlockedSkins(800)).not.toContain('solar');
    expect(getUnlockedSkins(10_000)).toHaveLength(SKINS.length);
  });
});

describe('SaveManager', () => {
  test('load returns defaults when storage is empty or unavailable', () => {
    expect(new SaveManager(memoryStorage()).load()).toEqual(defaultSaveData());
    expect(new SaveManager(null).load()).toEqual(defaultSaveData());
    expect(new SaveManager(null).save(defaultSaveData())).toBe(false);
  });

  test('save and load round-trip', () => {
    const manager = new SaveManager(memoryStorage());
    const data = { ...defaultSaveData(), bestScore: 420, soundEnabled: false, volume: 0.3 };
    expect(manager.save(data)).toBe(true);
    expect(manager.load().bestScore).toBe(420);
    expect(manager.load().soundEnabled).toBe(false);
    expect(manager.load().volume).toBe(0.3);
  });

  test('corrupted JSON in storage does not crash', () => {
    const storage = memoryStorage();
    storage.setItem('polarity.save.v1', '{not valid json');
    expect(new SaveManager(storage).load()).toEqual(defaultSaveData());
  });

  test('recordRun updates stats, unlocks skins and achievements', () => {
    const manager = new SaveManager(memoryStorage());
    const first = manager.recordRun({
      score: 30,
      energyCollected: 3,
      bestCombo: 3,
      survivalSeconds: 20,
    });
    expect(first.save.bestScore).toBe(30);
    expect(first.save.totalGames).toBe(1);
    expect(first.save.totalEnergy).toBe(3);
    expect(first.newlyUnlockedAchievements).toEqual(['first-energy']);
    expect(first.newlyUnlockedSkins).toEqual([]);

    const second = manager.recordRun({
      score: 900,
      energyCollected: 10,
      bestCombo: 6,
      survivalSeconds: 65,
    });
    expect(second.save.bestScore).toBe(900);
    expect(second.save.totalGames).toBe(2);
    expect(second.newlyUnlockedSkins).toContain('violet');
    expect(second.newlyUnlockedAchievements).toEqual(['combo-5', 'score-500', 'survive-60']);
  });

  test('reset clears saved data', () => {
    const manager = new SaveManager(memoryStorage());
    manager.save({ ...defaultSaveData(), bestScore: 100 });
    manager.reset();
    expect(manager.load().bestScore).toBe(0);
  });

  test('available() detects working vs failing storage', () => {
    expect(new SaveManager(memoryStorage()).available()).toBe(true);
    expect(new SaveManager(null).available()).toBe(false);
  });
});
