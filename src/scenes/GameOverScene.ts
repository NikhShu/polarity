import Phaser from 'phaser';
import { gameManager } from '../game/GameManager';
import type { RunSummary } from '../game/types';
import { GameOverPanel } from '../ui/GameOverPanel';
import { drawBackdrop } from './SceneBackdrop';

/** End-of-run summary and navigation back into play. */
export class GameOverScene extends Phaser.Scene {
  static readonly KEY = 'GameOverScene';

  private summary?: RunSummary;
  private readonly onConfirm = (): void => {
    this.retry();
  };

  constructor() {
    super({ key: GameOverScene.KEY });
  }

  init(data: RunSummary): void {
    this.summary = data;
  }

  create(): void {
    drawBackdrop(this);
    const summary: RunSummary = this.summary ?? {
      score: 0,
      bestScore: gameManager.getSaveData().bestScore,
      isNewBest: false,
      energyCollected: 0,
      bestCombo: 0,
      survivalSeconds: 0,
      newlyUnlockedSkins: [],
      newlyUnlockedAchievements: [],
    };

    new GameOverPanel(this, 400, 300, summary, {
      onRetry: () => this.retry(),
      onMenu: () => {
        gameManager.audio.playClick();
        this.scene.start('MenuScene');
      },
    });

    this.input.keyboard?.on('keydown-ENTER', this.onConfirm);
    this.input.keyboard?.on('keydown-SPACE', this.onConfirm);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.keyboard?.off('keydown-ENTER', this.onConfirm);
      this.input.keyboard?.off('keydown-SPACE', this.onConfirm);
    });
  }

  private retry(): void {
    gameManager.unlockAudio();
    gameManager.audio.playClick();
    this.scene.start('GameScene');
    this.scene.launch('UIScene');
  }
}
