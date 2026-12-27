import Phaser from 'phaser';
import {
  FIXED_STEP,
  MAX_FRAME_DELTA,
  OFFSCREEN_CULL_MARGIN,
  ARENA,
} from '../game/constants';
import { GameEvents, type HudUpdatePayload } from '../game/events';
import { gameManager } from '../game/GameManager';
import type { MagneticObjectData, RunSummary, SpawnEntry } from '../game/types';
import { edgeToPosition, headingFromEdge, isOutOfBounds } from '../utils/math';
import { createRng } from '../utils/random';
import { EnergyParticle } from '../entities/EnergyParticle';
import { Hazard } from '../entities/Hazard';
import { MagneticObject } from '../entities/MagneticObject';
import { Player } from '../entities/Player';
import { findCollisions } from '../systems/CollisionSystem';
import { getDifficulty, scaleSpeed } from '../systems/DifficultySystem';
import { InputManager } from '../systems/InputManager';
import { stepObjectMotion } from '../systems/MagnetismSystem';
import { checkSurvivalMilestone, collectEnergy, createScoreState } from '../systems/ScoreSystem';
import { SpawnSystem } from '../systems/SpawnSystem';
import { drawBackdrop } from './SceneBackdrop';

interface ActiveObject {
  data: MagneticObjectData;
  entity: MagneticObject;
}

/** Core gameplay loop: fixed-step magnetism, spawning, collisions and scoring. */
export class GameScene extends Phaser.Scene {
  static readonly KEY = 'GameScene';

  private readonly centre = {
    x: (ARENA.left + ARENA.right) / 2,
    y: (ARENA.top + ARENA.bottom) / 2,
  };

  private player!: Player;
  private inputManager?: InputManager;
  private readonly spawnSystem = new SpawnSystem();
  private readonly rng = createRng();
  private readonly objects = new Map<string, ActiveObject>();
  private scoreState = createScoreState();

  private elapsed = 0;
  private accumulator = 0;
  private hudTimer = 0;
  private paused = false;
  private ended = false;
  private speed: 1 | 2 = 1;
  private idCounter = 0;

  private readonly onPauseChanged = (paused: boolean): void => {
    this.paused = paused;
    if (paused && this.speed !== 1) {
      this.speed = 1;
      this.emitHud();
    }
  };

  private readonly onToggleSpeed = (): void => {
    this.toggleSpeed();
  };

  private readonly onRestartRequested = (): void => {
    this.game.events.emit(GameEvents.PAUSE_CHANGED, false);
    this.scene.stop('UIScene');
    this.scene.restart();
    this.scene.launch('UIScene');
  };

  private readonly onMenuRequested = (): void => {
    this.game.events.emit(GameEvents.PAUSE_CHANGED, false);
    this.scene.stop('UIScene');
    this.scene.start('MenuScene');
  };

  constructor() {
    super({ key: GameScene.KEY });
  }

  create(): void {
    drawBackdrop(this);
    this.cameras.main.setBackgroundColor('#f4e8d1');

    this.spawnSystem.reset();
    this.scoreState = createScoreState();
    this.elapsed = 0;
    this.accumulator = 0;
    this.hudTimer = 0;
    this.paused = false;
    this.ended = false;
    this.speed = 1;
    this.idCounter = 0;
    this.objects.clear();

    this.player = new Player(this, this.centre.x, this.centre.y);
    this.player.setSkin(gameManager.getSkin());

    this.inputManager = new InputManager(this, {
      onToggle: () => this.togglePolarity(),
      onPause: () => {
        gameManager.audio.playClick();
        this.game.events.emit(GameEvents.PAUSE_CHANGED, !this.paused);
      },
      onConfirm: () => {
        if (this.paused) {
          this.game.events.emit(GameEvents.PAUSE_CHANGED, false);
        }
      },
      onToggleSpeed: () => this.toggleSpeed(),
    });

    const events = this.game.events;
    events.on(GameEvents.PAUSE_CHANGED, this.onPauseChanged);
    events.on(GameEvents.TOGGLE_SPEED, this.onToggleSpeed);
    events.on(GameEvents.RESTART_REQUESTED, this.onRestartRequested);
    events.on(GameEvents.MENU_REQUESTED, this.onMenuRequested);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.cleanup, this);
    this.emitHud();
  }

  update(time: number, delta: number): void {
    if (this.paused || this.ended) return;

    const frame = Math.min(Math.max(delta, 0) / 1000, MAX_FRAME_DELTA) * this.speed;
    this.elapsed += frame;
    this.accumulator += frame;

    while (this.accumulator >= FIXED_STEP && !this.ended) {
      this.step(FIXED_STEP);
      this.accumulator -= FIXED_STEP;
    }

    this.player.update(time, delta);
    const playerPos = this.player.getPosition();
    for (const item of this.objects.values()) {
      item.entity.setPlayerPosition(playerPos, this.player.polarity);
      item.entity.syncFromData();
      item.entity.updateVisual(delta);
    }

    this.hudTimer += frame;
    if (this.hudTimer >= 0.08) {
      this.hudTimer = 0;
      this.emitHud();
    }
  }

  private step(dt: number): void {
    const difficulty = getDifficulty(this.elapsed);

    // 1. Emit new patterns within the difficulty-scaled active cap.
    const entries = this.spawnSystem.update(dt, difficulty, this.objects.size);
    for (const entry of entries) {
      this.materialize(entry, difficulty);
    }

    const playerPos = this.player.getPosition();

    // 2. Integrate magnetic motion and cull anything well outside the arena.
    for (const [id, item] of this.objects) {
      stepObjectMotion(item.data, playerPos, this.player.polarity, dt);
      if (isOutOfBounds(item.data, item.data.radius, OFFSCREEN_CULL_MARGIN)) {
        item.data.active = false;
        item.entity.destroy();
        this.objects.delete(id);
      }
    }

    // 3. Resolve collisions (energy collectibles first, then hazards).
    const activeData = Array.from(this.objects.values(), (o) => o.data);
    const collisions = findCollisions(playerPos, this.player.radius, activeData);
    if (collisions.length > 0) {
      for (const data of collisions) {
        const item = this.objects.get(data.id);
        if (!item) continue;
        if (data.type === 'energy') {
          this.collect(item);
        } else {
          this.endRun();
          return;
        }
      }
    }

    // 4. Survival milestone bonus.
    const survivalBonus = checkSurvivalMilestone(this.scoreState, this.elapsed);
    if (survivalBonus > 0) {
      gameManager.audio.playMilestone();
      this.game.events.emit(GameEvents.FEEDBACK, {
        kind: 'milestone',
        x: this.centre.x,
        y: this.centre.y - 68,
        text: `+${survivalBonus} SURVIVAL`,
      });
      this.emitHud();
    }
  }

  private materialize(entry: SpawnEntry, difficulty: number): void {
    const id = `obj-${++this.idCounter}`;
    const heading = headingFromEdge(entry.edge, entry.position);
    const position = edgeToPosition(entry.edge, entry.position);
    const angle = entry.angle !== 0 ? entry.angle : heading;
    const speed = scaleSpeed(entry.speed, difficulty);
    const data: MagneticObjectData = {
      id,
      polarity: entry.polarity,
      type: entry.type,
      radius: entry.radius,
      mass: 0.8 + this.rng() * 0.6,
      velocityX: Math.cos(angle) * speed,
      velocityY: Math.sin(angle) * speed,
      x: position.x,
      y: position.y,
      active: true,
    };
    const entity =
      entry.type === 'energy'
        ? new EnergyParticle(this, data, this.player.polarity)
        : new Hazard(this, data, this.player.polarity);
    this.objects.set(id, { data, entity });
  }

  private collect(item: ActiveObject): void {
    const { gained, combo } = collectEnergy(this.scoreState, this.elapsed);
    item.data.active = false;
    this.objects.delete(item.data.id);
    (item.entity as EnergyParticle).playCollect();

    gameManager.audio.playCollect(combo);
    this.game.events.emit(GameEvents.FEEDBACK, {
      kind: combo >= 3 ? 'combo' : 'energy',
      x: item.data.x,
      y: item.data.y,
      text: combo >= 3 ? `+${gained}  x${combo}` : `+${gained}`,
    });
    this.emitHud();
  }

  private togglePolarity(): void {
    if (this.paused || this.ended) return;
    const polarity = this.player.togglePolarity();
    gameManager.audio.playSwitch(polarity);
    this.game.events.emit(GameEvents.POLARITY_CHANGED, polarity);
    this.emitHud();
  }

  private toggleSpeed(): void {
    if (this.paused || this.ended) return;
    this.speed = this.speed === 1 ? 2 : 1;
    gameManager.audio.playClick();
    this.emitHud();
  }

  private emitHud(): void {
    const payload: HudUpdatePayload = {
      score: this.scoreState.score,
      combo: this.scoreState.combo,
      polarity: this.player.polarity,
      survivalSeconds: this.elapsed,
      difficulty: getDifficulty(this.elapsed),
      speed: this.speed,
    };
    this.game.events.emit(GameEvents.HUD_UPDATE, payload);
  }

  private endRun(): void {
    if (this.ended) return;
    this.ended = true;
    gameManager.audio.playHit();
    this.cameras.main.shake(180, 0.008);
    this.cameras.main.flash(120, 255, 45, 109, false);

    const summary: RunSummary = gameManager.recordRun({
      score: this.scoreState.score,
      energyCollected: this.scoreState.energyCollected,
      bestCombo: this.scoreState.bestCombo,
      survivalSeconds: this.elapsed,
    });
    this.game.events.emit(GameEvents.GAME_OVER, summary);
    this.game.events.emit(GameEvents.FEEDBACK, {
      kind: 'hit',
      x: this.centre.x,
      y: this.centre.y - 70,
      text: 'CONTACT!',
    });

    this.time.delayedCall(360, () => {
      this.scene.stop('UIScene');
      this.scene.start('GameOverScene', summary);
    });
  }

  private cleanup(): void {
    this.inputManager?.destroy();
    this.inputManager = undefined;
    this.game.events.off(GameEvents.PAUSE_CHANGED, this.onPauseChanged);
    this.game.events.off(GameEvents.TOGGLE_SPEED, this.onToggleSpeed);
    this.game.events.off(GameEvents.RESTART_REQUESTED, this.onRestartRequested);
    this.game.events.off(GameEvents.MENU_REQUESTED, this.onMenuRequested);
    for (const item of this.objects.values()) {
      item.entity.destroy();
    }
    this.objects.clear();
  }
}
