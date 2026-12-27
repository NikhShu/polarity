import Phaser from 'phaser';
import {
  COLORS,
  PLAYER_PULSE_SPEED,
  PLAYER_RADIUS,
  SKINS,
  type SkinSpec,
} from '../game/constants';
import type { Polarity, Vector2 } from '../game/types';

/** The player-controlled magnetic orb, fixed near the centre of the arena. */
export class Player extends Phaser.GameObjects.Container {
  public polarity: Polarity = 1;
  public readonly radius = PLAYER_RADIUS;

  private readonly glowGfx: Phaser.GameObjects.Graphics;
  private readonly bodyGfx: Phaser.GameObjects.Graphics;
  private readonly glyphGfx: Phaser.GameObjects.Graphics;
  private readonly ringGfx: Phaser.GameObjects.Graphics;
  private skin: SkinSpec = SKINS[0]!;
  private pulse = 0;
  private flashTween?: Phaser.Tweens.Tween;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y);

    this.glowGfx = new Phaser.GameObjects.Graphics(scene);
    this.ringGfx = new Phaser.GameObjects.Graphics(scene);
    this.bodyGfx = new Phaser.GameObjects.Graphics(scene);
    this.glyphGfx = new Phaser.GameObjects.Graphics(scene);
    this.add([this.glowGfx, this.ringGfx, this.bodyGfx, this.glyphGfx]);
    scene.add.existing(this);
    this.setDepth(20);

    this.redraw();
  }

  getPosition(): Vector2 {
    return { x: this.x, y: this.y };
  }

  setPolarity(polarity: Polarity): void {
    this.polarity = polarity;
    this.redraw();
    this.flashSwitch();
  }

  togglePolarity(): Polarity {
    this.setPolarity(this.polarity === 1 ? -1 : 1);
    return this.polarity;
  }

  setSkin(skin: SkinSpec): void {
    this.skin = skin;
    this.redraw();
  }

  flashSwitch(): void {
    if (this.flashTween) {
      this.flashTween.stop();
      this.flashTween = undefined;
    }
    this.glowGfx.setScale(1);
    this.flashTween = this.scene.tweens.add({
      targets: this.glowGfx,
      scale: 1.5,
      duration: 120,
      ease: 'Sine.easeOut',
      yoyo: true,
      onComplete: () => {
        this.glowGfx.setScale(1);
        this.flashTween = undefined;
      },
    });
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta, 100);
    this.pulse += dt * PLAYER_PULSE_SPEED;
    this.glowGfx.setScale(1 + Math.sin(this.pulse) * 0.055);
    this.ringGfx.rotation += dt * 0.00035;
  }

  private redraw(): void {
    const color = this.polarity === 1 ? COLORS.POSITIVE : COLORS.NEGATIVE;
    const dark = this.polarity === 1 ? COLORS.POSITIVE_DARK : COLORS.NEGATIVE_DARK;
    const r = PLAYER_RADIUS;

    // Soft layered glow (kept subtle so hazards stay readable).
    this.glowGfx.clear();
    this.glowGfx.fillStyle(color, 0.06);
    this.glowGfx.fillCircle(0, 0, r * 2.2);
    this.glowGfx.fillStyle(color, 0.12);
    this.glowGfx.fillCircle(0, 0, r * 1.55);

    // Rotating orbital ticks communicate polarity direction at a glance.
    this.ringGfx.clear();
    this.ringGfx.lineStyle(2, color, 0.55);
    this.ringGfx.strokeCircle(0, 0, r + 8);
    for (let i = 0; i < 4; i += 1) {
      const a = (i * Math.PI) / 2;
      this.ringGfx.lineStyle(2.5, color, 0.8);
      this.ringGfx.lineBetween(
        Math.cos(a) * (r + 5),
        Math.sin(a) * (r + 5),
        Math.cos(a) * (r + 12),
        Math.sin(a) * (r + 12),
      );
    }

    // Core body with skin accent and polarity tint.
    this.bodyGfx.clear();
    this.bodyGfx.fillStyle(dark, 0.85);
    this.bodyGfx.fillCircle(0, 0, r);
    this.bodyGfx.lineStyle(3, color, 1);
    this.bodyGfx.strokeCircle(0, 0, r);
    this.bodyGfx.fillStyle(this.skin.outer, 0.35);
    this.bodyGfx.fillCircle(0, 0, r - 4);
    this.bodyGfx.fillStyle(this.skin.inner, 0.18);
    this.bodyGfx.fillCircle(0, 0, r - 8);

    // '+' for positive, '−' for negative.
    this.glyphGfx.clear();
    this.glyphGfx.lineStyle(3.2, this.skin.inner, 1);
    this.glyphGfx.lineBetween(-6, 0, 6, 0);
    if (this.polarity === 1) {
      this.glyphGfx.lineBetween(0, -6, 0, 6);
    }
  }
}
