import { SKINS, type SkinSpec } from '../game/constants';
import type { RunSummary, SaveData } from '../game/types';
import { audioManager } from '../systems/AudioManager';
import { SaveManager, type RunRecordParams } from '../storage/SaveManager';

/** Single facade for persistence, audio preferences and cosmetic unlocks. */
export class GameManager {
  readonly save = new SaveManager();
  readonly audio = audioManager;
  private data: SaveData;

  constructor() {
    this.data = this.save.load();
    this.audio.setEnabled(this.data.soundEnabled);
    this.audio.setVolume(this.data.volume);
  }

  getSaveData(): SaveData {
    return this.data;
  }

  getSkin(): SkinSpec {
    return SKINS.find((s) => s.id === this.data.selectedSkin) ?? SKINS[0]!;
  }

  selectSkin(id: string): boolean {
    if (!this.data.unlockedSkins.includes(id)) return false;
    this.data = { ...this.data, selectedSkin: id };
    this.save.save(this.data);
    return true;
  }

  /** Cycle to the next unlocked skin; returns the newly selected skin. */
  cycleSkin(): SkinSpec {
    const unlocked = SKINS.filter((s) => this.data.unlockedSkins.includes(s.id));
    const index = unlocked.findIndex((s) => s.id === this.data.selectedSkin);
    const next = unlocked[(index + 1) % unlocked.length] ?? SKINS[0]!;
    this.selectSkin(next.id);
    return next;
  }

  setSoundEnabled(enabled: boolean): void {
    this.data = { ...this.data, soundEnabled: enabled };
    this.audio.setEnabled(enabled);
    this.save.save(this.data);
  }

  toggleSound(): boolean {
    this.setSoundEnabled(!this.data.soundEnabled);
    return this.data.soundEnabled;
  }

  unlockAudio(): void {
    this.audio.unlock();
  }

  recordRun(params: RunRecordParams): RunSummary {
    const previousBest = this.data.bestScore;
    const result = this.save.recordRun(params);
    this.data = result.save;
    return {
      score: params.score,
      bestScore: result.save.bestScore,
      isNewBest: SaveManager.isNewBest(params.score, previousBest),
      energyCollected: params.energyCollected,
      bestCombo: params.bestCombo,
      survivalSeconds: params.survivalSeconds,
      newlyUnlockedSkins: result.newlyUnlockedSkins,
      newlyUnlockedAchievements: result.newlyUnlockedAchievements,
    };
  }
}

export const gameManager = new GameManager();
