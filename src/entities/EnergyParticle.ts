import Phaser from 'phaser';
import { COLORS } from '../game/constants';
import type { MagneticObjectData, Polarity } from '../game/types';
import { MagneticObject } from './MagneticObject';

/** Round, bright white-cored collectible — visually distinct from spiked hazards. */
export class EnergyParticle extends MagneticObject {
  constructor(scene: Phaser.Scene, data: MagneticObjectData, playerPolarity: Polarity) {
    super(scene, data, playerPolarity);
    this.setDepth(11);
  }

  protected override drawBody(gfx: Phaser.GameObjects.Graphics): void {
    const r = this.objectData.radius;
    const color = this.objectData.polarity === 1 ? COLORS.POSITIVE : COLORS.NEGATIVE;

    gfx.clear();
    gfx.fillStyle(color, 0.14);
    gfx.fillCircle(0, 0, r * 1.8);
    gfx.fillStyle(color, 0.9);
    gfx.fillCircle(0, 0, r);
    gfx.lineStyle(1.5, COLORS.ENERGY_CORE, 0.85);
    gfx.strokeCircle(0, 0, r);

    // Bright diamond core marks this as energy.
    gfx.fillStyle(COLORS.ENERGY_CORE, 1);
    gfx.fillPoints(
      [
        new Phaser.Geom.Point(0, -r * 0.62),
        new Phaser.Geom.Point(r * 0.62, 0),
        new Phaser.Geom.Point(0, r * 0.62),
        new Phaser.Geom.Point(-r * 0.62, 0),
      ],
      true,
    );
  }

  /** Short collection animation; destroys the entity once finished. */
  playCollect(): void {
    if (!this.active) return;
    this.scene.tweens.add({
      targets: this,
      scale: 1.8,
      alpha: 0,
      duration: 140,
      ease: 'Quad.easeOut',
      onComplete: () => this.destroy(),
    });
  }
}
