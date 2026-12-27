import './styles/main.css';
import Phaser from 'phaser';
import { gameConfig } from './game/config';
import { setupResponsiveViewport } from './game/viewport';
import { BootScene } from './scenes/BootScene';
import { GameOverScene } from './scenes/GameOverScene';
import { GameScene } from './scenes/GameScene';
import { MenuScene } from './scenes/MenuScene';
import { UIScene } from './scenes/UIScene';

export const game = new Phaser.Game({
  ...gameConfig,
  scene: [BootScene, MenuScene, GameScene, UIScene, GameOverScene],
});

declare global {
  interface Window {
    __POLARITY_GAME__?: Phaser.Game;
  }
}
window.__POLARITY_GAME__ = game;

setupResponsiveViewport(game);
