import Phaser from 'phaser';
import { ARENA, COLORS, LOGICAL_HEIGHT, LOGICAL_WIDTH } from '../game/constants';

/** Renders the shared grid + arena frame used by gameplay and menus. */
export function drawBackdrop(scene: Phaser.Scene): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics();
  g.setDepth(-10);

  g.fillStyle(COLORS.BACKGROUND, 1);
  g.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  g.fillStyle(COLORS.ARENA_FILL, 0.55);
  g.fillRect(ARENA.left, ARENA.top, ARENA.right - ARENA.left, ARENA.bottom - ARENA.top);

  const step = 40;
  g.lineStyle(1, COLORS.GRID, 0.7);
  for (let x = ARENA.left; x <= ARENA.right; x += step) {
    g.lineBetween(x, ARENA.top, x, ARENA.bottom);
  }
  for (let y = ARENA.top; y <= ARENA.bottom; y += step) {
    g.lineBetween(ARENA.left, y, ARENA.right, y);
  }

  g.lineStyle(2, COLORS.ARENA_BORDER, 0.9);
  g.strokeRect(ARENA.left, ARENA.top, ARENA.right - ARENA.left, ARENA.bottom - ARENA.top);
  return g;
}
