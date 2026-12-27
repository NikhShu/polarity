import Phaser from 'phaser';
import { ACHIEVEMENTS, COLORS, SKINS } from '../game/constants';
import type { RunSummary } from '../game/types';
import { Button } from './Button';
import { drawPanel, uiText } from './style';

/** Game-over summary panel with retry/menu actions and unlock notifications. */
export class GameOverPanel extends Phaser.GameObjects.Container {
  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    summary: RunSummary,
    callbacks: { onRetry: () => void; onMenu: () => void },
  ) {
    super(scene, x, y);
    const w = 460;
    const h = 420;

    const panel = new Phaser.GameObjects.Graphics(scene);
    drawPanel(panel, -w / 2, -h / 2, w, h, 14, {
      fill: COLORS.PANEL,
      fillAlpha: 0.98,
      border: COLORS.PANEL_BORDER,
    });
    this.add(panel);

    const addText = (
      ty: number,
      text: string,
      size: number,
      color = '#2c1d14',
      bold = false,
      letterSpacing = 0,
    ): Phaser.GameObjects.Text => {
      const t = scene.add
        .text(0, ty, text, uiText(size, color, bold, {
          align: 'center',
          letterSpacing,
        }))
        .setOrigin(0.5);
      this.add(t);
      return t;
    };

    addText(-h / 2 + 34, 'RUN OVER', 28, '#d62839', true, 3);
    addText(-h / 2 + 82, `${Math.floor(summary.score)}`, 46, '#c2610e', true, 2);
    addText(
      -h / 2 + 116,
      summary.isNewBest ? 'NEW BEST SCORE!' : `BEST  ${Math.floor(summary.bestScore)}`,
      13,
      summary.isNewBest ? '#c2610e' : '#87694f',
      summary.isNewBest,
      1,
    );

    const seconds = Math.floor(summary.survivalSeconds);
    addText(
      -h / 2 + 162,
      `ENERGY  ${summary.energyCollected}     BEST COMBO  x${summary.bestCombo}     TIME  ${Math.floor(seconds / 60)}:${(seconds % 60).toString().padStart(2, '0')}`,
      13,
      '#87694f',
      false,
      1,
    );

    const unlocks: string[] = [
      ...summary.newlyUnlockedSkins.map(
        (id) => `SKIN UNLOCKED: ${SKINS.find((s) => s.id === id)?.name ?? id}`,
      ),
      ...summary.newlyUnlockedAchievements.map(
        (id) => `ACHIEVEMENT: ${ACHIEVEMENTS.find((a) => a.id === id)?.name ?? id}`,
      ),
    ];
    if (unlocks.length > 0) {
      addText(-h / 2 + 204, unlocks.slice(0, 3).join('  •  '), 12, '#c2610e', true);
    }

    const retry = new Button(scene, 0, h / 2 - 86, 'RETRY  [ENTER]', callbacks.onRetry, {
      width: 280,
      height: 48,
      accent: COLORS.ACCENT,
    });
    const menu = new Button(scene, 0, h / 2 - 30, 'MAIN MENU', callbacks.onMenu, {
      width: 280,
      height: 44,
      accent: COLORS.TEXT,
      filled: false,
      fontSize: 15,
    });
    this.add([retry, menu]);

    scene.add.existing(this);
  }
}
