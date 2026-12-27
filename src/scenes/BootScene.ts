import Phaser from 'phaser';
import { gameManager } from '../game/GameManager';
import { MenuScene } from './MenuScene';

/** Minimal boot scene: initialises managers and hands off to the main menu. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#f4e8d1');
    gameManager.unlockAudio();
    this.scene.start(MenuScene.KEY);
  }
}
