import Phaser from 'phaser';
import { COLORS, LOGICAL_HEIGHT, LOGICAL_WIDTH, SPAWN_TELEGRAPH_SECONDS } from '../game/constants';
import type { MagneticObjectData, Polarity, Vector2 } from '../game/types';
import { getInteractionLabel } from '../systems/MagnetismSystem';

/** Base visual for a magnetically influenced object. */
export class MagneticObject extends Phaser.GameObjects.Container {
  public objectData: MagneticObjectData;

  protected readonly bodyGfx: Phaser.GameObjects.Graphics;
  private readonly telegraphGfx: Phaser.GameObjects.Graphics;
  private playerPosition: Vector2 = { x: LOGICAL_WIDTH / 2, y: LOGICAL_HEIGHT / 2 };
  private telegraphRemaining = SPAWN_TELEGRAPH_SECONDS;
  private spin = 0;

  constructor(
    scene: Phaser.Scene,
    data: MagneticObjectData,
    playerPolarity: Polarity,
  ) {
    super(scene, data.x, data.y);
    this.objectData = data;

    this.bodyGfx = new Phaser.GameObjects.Graphics(scene);
    this.telegraphGfx = new Phaser.GameObjects.Graphics(scene);
    this.add([this.telegraphGfx, this.bodyGfx]);
    scene.add.existing(this);
    this.setDepth(10);

    // Store the polarity at spawn for the entry telegraph; updated by setPlayerPosition.
    this.spawnPlayerPolarity = playerPolarity;
    this.drawBody(this.bodyGfx);
    this.drawTelegraph();
  }

  private spawnPlayerPolarity: Polarity;

  protected drawBody(_gfx: Phaser.GameObjects.Graphics): void {
    // Subclasses supply type-specific silhouettes.
  }

  setPlayerPosition(pos: Vector2, playerPolarity?: Polarity): void {
    this.playerPosition = pos;
    if (playerPolarity !== undefined) this.spawnPlayerPolarity = playerPolarity;
  }

  syncFromData(): void {
    this.setPosition(this.objectData.x, this.objectData.y);
  }

  updateVisual(delta: number): void {
    const dt = Math.min(delta, 100) / 1000;
    this.spin += dt * 1.1;
    this.bodyGfx.rotation = this.spin;

    if (this.telegraphRemaining > 0) {
      this.telegraphRemaining = Math.max(0, this.telegraphRemaining - dt);
      this.drawTelegraph();
    } else if (this.telegraphGfx.visible) {
      this.telegraphGfx.clear();
      this.telegraphGfx.setVisible(false);
    }
  }

  private drawTelegraph(): void {
    const g = this.telegraphGfx;
    g.clear();
    if (this.telegraphRemaining <= 0) return;

    const alpha = (this.telegraphRemaining / SPAWN_TELEGRAPH_SECONDS) * 0.75;
    const polarity = getInteractionLabel(this.spawnPlayerPolarity, this.objectData.polarity);
    const color = polarity === 'attract' ? COLORS.ACCENT : COLORS.TEXT_MUTED;
    const angle = Math.atan2(
      this.playerPosition.y - this.objectData.y,
      this.playerPosition.x - this.objectData.x,
    ) + (polarity === 'repel' ? Math.PI : 0);

    // Dashed preview ring around the spawning object.
    g.lineStyle(1.5, color, alpha);
    for (let i = 0; i < 8; i += 1) {
      const a0 = (i * Math.PI) / 4;
      const a1 = a0 + 0.32;
      const r = this.objectData.radius + 9;
      g.beginPath();
      g.arc(0, 0, r, a0, a1, false);
      g.strokePath();
    }

    // Direction arrow: toward player when attracting, away when repelling.
    const start = this.objectData.radius + 11;
    const end = start + 18;
    const ax = Math.cos(angle);
    const ay = Math.sin(angle);
    g.lineStyle(2, color, alpha);
    g.lineBetween(ax * start, ay * start, ax * end, ay * end);
    const head = 5;
    const wing = 0.55;
    g.lineBetween(
      ax * end,
      ay * end,
      ax * (end - head) + Math.cos(angle + wing) * head * 0.6,
      ay * (end - head) + Math.sin(angle + wing) * head * 0.6,
    );
    g.lineBetween(
      ax * end,
      ay * end,
      ax * (end - head) + Math.cos(angle - wing) * head * 0.6,
      ay * (end - head) + Math.sin(angle - wing) * head * 0.6,
    );
  }
}
