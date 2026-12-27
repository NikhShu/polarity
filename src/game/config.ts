import Phaser from 'phaser';
import { COLORS, LOGICAL_HEIGHT, LOGICAL_WIDTH } from './constants';

/** Phaser configuration shared by the bootstrapping code in main.ts. */
export const gameConfig: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: LOGICAL_WIDTH,
  height: LOGICAL_HEIGHT,
  backgroundColor: '#F4E8D1',
  parent: 'game-container',
  antialias: true,
  roundPixels: false,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: LOGICAL_WIDTH,
    height: LOGICAL_HEIGHT,
  },
  physics: {
    default: 'arcade',
    arcade: {
      debug: false,
      gravity: { x: 0, y: 0 },
    },
  },
  render: {
    pixelArt: false,
  },
  fps: {
    target: 60,
    min: 30,
  },
};

export const PHASER_COLORS = COLORS;
