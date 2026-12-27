import Phaser from 'phaser';
import { COLORS } from '../game/constants';
import { drawPanel, uiText } from './style';

export interface ButtonOptions {
  accent?: number;
  filled?: boolean;
  fontSize?: number;
  width?: number;
  height?: number;
}

/** Reusable, touch-friendly Phaser button with a crisp generated visual. */
export class Button extends Phaser.GameObjects.Container {
  private readonly bg: Phaser.GameObjects.Graphics;
  private readonly label: Phaser.GameObjects.Text;
  private readonly hitZone: Phaser.GameObjects.Zone;
  private readonly btnWidth: number;
  private readonly btnHeight: number;
  private accent: number;
  private readonly filled: boolean;
  private enabled = true;
  private hovered = false;
  private pressed = false;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    text: string,
    private readonly onClick: () => void,
    options: ButtonOptions = {},
  ) {
    super(scene, x, y);
    this.btnWidth = options.width ?? 220;
    this.btnHeight = options.height ?? 48;
    this.accent = options.accent ?? COLORS.ACCENT;
    this.filled = options.filled ?? true;

    const fontSize = options.fontSize ?? 18;
    this.bg = new Phaser.GameObjects.Graphics(scene);
    this.label = scene.add
      .text(0, 0, text, uiText(fontSize, '#2c1d14', true, {
        letterSpacing: 1,
      }))
      .setOrigin(0.5);
    this.hitZone = scene.add.zone(0, 0, this.btnWidth, this.btnHeight);
    this.hitZone.setOrigin(0.5);
    this.hitZone.setInteractive({ useHandCursor: true });

    this.add([this.bg, this.label, this.hitZone]);
    scene.add.existing(this);
    this.draw();

    this.hitZone.on('pointerover', () => {
      this.hovered = true;
      this.draw();
    });
    this.hitZone.on('pointerout', () => {
      this.hovered = false;
      this.pressed = false;
      this.setScale(1);
      this.draw();
    });
    this.hitZone.on('pointerdown', () => {
      if (!this.enabled) return;
      this.pressed = true;
      this.draw();
      this.setScale(0.97);
      this.onClick();
    });
    this.hitZone.on('pointerup', () => {
      this.pressed = false;
      this.setScale(1);
      this.draw();
    });
  }

  setLabel(text: string): this {
    this.label.setText(text);
    return this;
  }

  setAccent(accent: number): this {
    this.accent = accent;
    this.draw();
    return this;
  }

  setEnabled(enabled: boolean): this {
    this.enabled = enabled;
    if (enabled) this.hitZone.setInteractive({ useHandCursor: true });
    else this.hitZone.disableInteractive();
    this.draw();
    return this;
  }

  private draw(): void {
    const g = this.bg;
    g.clear();
    const alpha = !this.enabled ? 0.35 : this.pressed ? 1 : this.hovered ? 0.96 : 0.9;
    const radius = 8;
    const x = -this.btnWidth / 2;
    const y = -this.btnHeight / 2;

    if (this.filled) {
      g.fillStyle(COLORS.PANEL_BORDER, 0.85);
      g.fillRoundedRect(x + 2, y + 2, this.btnWidth, this.btnHeight, radius);
      g.fillStyle(this.accent, alpha);
      g.fillRoundedRect(x, y, this.btnWidth, this.btnHeight, radius);
      g.lineStyle(3, COLORS.PANEL_BORDER, this.hovered ? 1 : 0.9);
      g.strokeRoundedRect(x + 1.5, y + 1.5, this.btnWidth - 3, this.btnHeight - 3, radius - 1);
      g.lineStyle(2, 0xffffff, this.hovered ? 0.7 : 0.45);
      g.lineBetween(x + radius + 4, y + 4, x + this.btnWidth - radius - 4, y + 4);
    } else {
      drawPanel(g, x, y, this.btnWidth, this.btnHeight, radius, {
        fill: COLORS.PANEL,
        fillAlpha: alpha,
        border: this.accent,
        borderAlpha: this.hovered ? 1 : this.enabled ? 0.85 : 0.35,
      });
    }
    this.label.setAlpha(this.enabled ? 1 : 0.55);
  }
}
