import Phaser from 'phaser';
import { COLORS, HUD_HEIGHT, LOGICAL_WIDTH } from '../game/constants';
import type { HudUpdatePayload } from '../game/events';
import { Button } from './Button';
import { uiText } from './style';

/** Fixed top-bar HUD owned by UIScene; lives entirely above HUD_HEIGHT. */
export class HUD extends Phaser.GameObjects.Container {
  private readonly scoreText: Phaser.GameObjects.Text;
  private readonly comboText: Phaser.GameObjects.Text;
  private readonly polarityText: Phaser.GameObjects.Text;
  private readonly polarityBg: Phaser.GameObjects.Graphics;
  private readonly timeText: Phaser.GameObjects.Text;
  private readonly speedButton: Button;
  private readonly pauseButton: Button;
  private readonly soundButton: Button;

  constructor(
    scene: Phaser.Scene,
    callbacks: { onPause: () => void; onToggleSound: () => boolean; onToggleSpeed: () => void },
    soundEnabled: boolean,
  ) {
    super(scene, 0, 0);
    this.setDepth(50);

    const bar = new Phaser.GameObjects.Graphics(scene);
    bar.fillStyle(COLORS.PANEL, 0.98);
    bar.fillRect(0, 0, LOGICAL_WIDTH, HUD_HEIGHT);
    bar.lineStyle(2, COLORS.PANEL_BORDER, 1);
    bar.lineBetween(0, HUD_HEIGHT, LOGICAL_WIDTH, HUD_HEIGHT);
    this.add(bar);

    this.scoreText = scene.add
      .text(20, 8, 'SCORE  0', uiText(19, '#2c1d14', true, { letterSpacing: 1 }))
      .setOrigin(0, 0);
    this.comboText = scene.add
      .text(20, 33, 'COMBO  x0', uiText(12, '#87694f', true, { letterSpacing: 1 }))
      .setOrigin(0, 0);
    this.add([this.scoreText, this.comboText]);

    this.polarityBg = new Phaser.GameObjects.Graphics(scene);
    this.add(this.polarityBg);
    this.polarityText = scene.add
      .text(LOGICAL_WIDTH / 2, HUD_HEIGHT / 2, 'POSITIVE  +', uiText(15, '#fff8e9', true, {
        letterSpacing: 1,
      }))
      .setOrigin(0.5);
    this.add(this.polarityText);

    this.timeText = scene.add
      .text(LOGICAL_WIDTH - 220, HUD_HEIGHT / 2, '0:00', uiText(17, '#2c1d14', true))
      .setOrigin(1, 0.5);
    this.add(this.timeText);

    this.speedButton = new Button(scene, LOGICAL_WIDTH - 184, HUD_HEIGHT / 2, '1x', () => {
      callbacks.onToggleSpeed();
    }, {
      width: 52,
      height: 34,
      fontSize: 12,
      filled: false,
      accent: COLORS.TEXT_MUTED,
    });
    this.add(this.speedButton);

    this.soundButton = new Button(scene, LOGICAL_WIDTH - 102, HUD_HEIGHT / 2, 'SFX', () => {
      soundEnabled = callbacks.onToggleSound();
      this.soundButton.setLabel(soundEnabled ? 'SFX ON' : 'SFX OFF');
    }, {
      width: 72,
      height: 34,
      fontSize: 11,
      filled: false,
      accent: soundEnabled ? COLORS.ACCENT : COLORS.TEXT_MUTED,
    });
    this.soundButton.setLabel(soundEnabled ? 'SFX ON' : 'SFX OFF');
    this.add(this.soundButton);

    this.pauseButton = new Button(scene, LOGICAL_WIDTH - 32, HUD_HEIGHT / 2, 'II', callbacks.onPause, {
      width: 44,
      height: 36,
      fontSize: 14,
      filled: false,
      accent: COLORS.TEXT,
    });
    this.add(this.pauseButton);

    scene.add.existing(this);
    this.update({
      score: 0,
      combo: 0,
      polarity: 1,
      survivalSeconds: 0,
      difficulty: 1,
      speed: 1,
    });
  }

  update(payload: HudUpdatePayload): void {
    this.scoreText.setText(`SCORE  ${Math.floor(payload.score)}`);
    this.comboText.setText(
      payload.combo > 1 ? `COMBO  x${payload.combo}` : 'COMBO  x0',
    );
    this.comboText.setColor(payload.combo > 1 ? '#c2610e' : '#87694f');

    const seconds = Math.floor(Math.max(0, payload.survivalSeconds));
    const minutes = Math.floor(seconds / 60);
    this.timeText.setText(`${minutes}:${(seconds % 60).toString().padStart(2, '0')}`);

    const fast = payload.speed === 2;
    this.speedButton.setLabel(fast ? '2x' : '1x');
    this.speedButton.setAccent(fast ? COLORS.ACCENT : COLORS.TEXT_MUTED);

    this.setPolarity(payload.polarity);
  }

  setPolarity(polarity: 1 | -1): void {
    const color = polarity === 1 ? COLORS.POSITIVE : COLORS.NEGATIVE;
    this.polarityText.setText(polarity === 1 ? 'POSITIVE  +' : 'NEGATIVE  −');
    this.polarityBg.clear();
    this.polarityBg.fillStyle(color, 0.96);
    this.polarityBg.fillRoundedRect(LOGICAL_WIDTH / 2 - 88, 11, 176, 34, 8);
    this.polarityBg.lineStyle(2, COLORS.PANEL_BORDER, 0.95);
    this.polarityBg.strokeRoundedRect(LOGICAL_WIDTH / 2 - 87, 12, 174, 32, 7);
    this.polarityBg.lineStyle(2, 0xffffff, 0.45);
    this.polarityBg.lineBetween(LOGICAL_WIDTH / 2 - 78, 15, LOGICAL_WIDTH / 2 + 78, 15);
  }
}
