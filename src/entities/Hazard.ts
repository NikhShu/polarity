import Phaser from 'phaser';
import { COLORS } from '../game/constants';
import type { MagneticObjectData, Polarity } from '../game/types';
import { MagneticObject } from './MagneticObject';

/** Spiked, dark-cored hazard — distinct silhouette from round energy particles. */
export class Hazard extends MagneticObject {
  constructor(scene: Phaser.Scene, data: MagneticObjectData, playerPolarity: Polarity) {
    super(scene, data, playerPolarity);
    this.setDepth(12);
  }

  protected override drawBody(gfx: Phaser.GameObjects.Graphics): void {
    const r = this.objectData.radius;
    const color = this.objectData.polarity === 1 ? COLORS.POSITIVE : COLORS.NEGATIVE;
    const points: Phaser.Geom.Point[] = [];
    const spikes = 6;
    for (let i = 0; i < spikes * 2; i += 1) {
      const angle = (i * Math.PI) / spikes;
      const radius = i % 2 === 0 ? r * 1.25 : r * 0.7;
      points.push(new Phaser.Geom.Point(Math.cos(angle) * radius, Math.sin(angle) * radius));
    }

    gfx.clear();
    gfx.fillStyle(color, 0.1);
    gfx.fillCircle(0, 0, r * 1.7);
    gfx.fillStyle(COLORS.HAZARD_CORE, 1);
    gfx.fillPoints(points, true);
    gfx.lineStyle(2, COLORS.HAZARD_EDGE, 1);
    gfx.strokePoints(points, true);
    gfx.lineStyle(1.4, color, 1);
    gfx.strokeCircle(0, 0, r * 0.45);

    // Warning cross in the centre.
    gfx.lineStyle(1.8, COLORS.HAZARD_EDGE, 0.95);
    gfx.lineBetween(-r * 0.28, -r * 0.28, r * 0.28, r * 0.28);
    gfx.lineBetween(-r * 0.28, r * 0.28, r * 0.28, -r * 0.28);
  }
}
