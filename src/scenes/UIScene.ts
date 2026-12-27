import Phaser from 'phaser';
import { COLORS, LOGICAL_HEIGHT, LOGICAL_WIDTH } from '../game/constants';
import { GameEvents, type FeedbackPayload, type HudUpdatePayload } from '../game/events';
import { gameManager } from '../game/GameManager';
import type { RunSummary } from '../game/types';
import { Button } from '../ui/Button';
import { drawPanel, uiText } from '../ui/style';
import { HUD } from '../ui/HUD';

/** Transparent overlay scene: HUD, start-of-run instructions, floating feedback, pause menu. */
export class UIScene extends Phaser.Scene {
  static readonly KEY = 'UIScene';

  private hud?: HUD;
  private pauseOverlay?: Phaser.GameObjects.Container;
  private startInstructions?: Phaser.GameObjects.Container;
  private instructionsDismissed = false;
  private instructionsTween?: Phaser.Tweens.Tween;
  private isPaused = false;

  private readonly onHudUpdate = (payload: HudUpdatePayload): void => {
    this.hud?.update(payload);
  };
  private readonly onFeedback = (payload: FeedbackPayload): void => {
    this.showFeedback(payload);
  };
  private readonly onPauseChanged = (paused: boolean): void => {
    this.isPaused = paused;
    this.pauseOverlay?.setVisible(paused);
    if (paused) this.dismissInstructions(true);
  };
  private readonly onPolarityChanged = (): void => {
    // Player has taken control — get the instructions out of the way.
    this.dismissInstructions(false);
  };
  private readonly onGameOver = (_summary: RunSummary): void => {
    this.isPaused = false;
    this.dismissInstructions(true);
  };

  constructor() {
    super({ key: UIScene.KEY });
  }

  create(): void {
    this.isPaused = false;
    this.instructionsDismissed = false;
    this.instructionsTween = undefined;

    this.hud = new HUD(
      this,
      {
        onPause: () => {
          gameManager.audio.playClick();
          this.game.events.emit(GameEvents.PAUSE_CHANGED, !this.isPaused);
        },
        onToggleSound: () => {
          gameManager.unlockAudio();
          const enabled = gameManager.toggleSound();
          if (enabled) gameManager.audio.playClick();
          return enabled;
        },
        onToggleSpeed: () => {
          this.game.events.emit(GameEvents.TOGGLE_SPEED);
        },
      },
      gameManager.getSaveData().soundEnabled,
    );

    this.buildStartInstructions();
    this.buildPauseOverlay();

    const events = this.game.events;
    events.on(GameEvents.HUD_UPDATE, this.onHudUpdate);
    events.on(GameEvents.FEEDBACK, this.onFeedback);
    events.on(GameEvents.PAUSE_CHANGED, this.onPauseChanged);
    events.on(GameEvents.POLARITY_CHANGED, this.onPolarityChanged);
    events.on(GameEvents.GAME_OVER, this.onGameOver);
    events.emit(GameEvents.PAUSE_CHANGED, false);

    // Auto-fade the instructions after a short grace period even if the player is still reading.
    this.instructionsTween = this.tweens.add({
      targets: this.startInstructions,
      alpha: 0,
      delay: 4200,
      duration: 600,
      ease: 'Quad.easeIn',
      onComplete: () => this.dismissInstructions(true),
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.instructionsTween?.remove();
      events.off(GameEvents.HUD_UPDATE, this.onHudUpdate);
      events.off(GameEvents.FEEDBACK, this.onFeedback);
      events.off(GameEvents.PAUSE_CHANGED, this.onPauseChanged);
      events.off(GameEvents.POLARITY_CHANGED, this.onPolarityChanged);
      events.off(GameEvents.GAME_OVER, this.onGameOver);
    });
  }

  /** Crisp, non-blocking controls card shown each time a run begins. */
  private buildStartInstructions(): void {
    const overlay = this.add.container(LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2).setDepth(70);
    const w = 460;
    const h = 188;

    const panel = this.add.graphics();
    drawPanel(panel, -w / 2, -h / 2, w, h, 12, {
      fill: COLORS.PANEL,
      fillAlpha: 0.94,
      border: COLORS.ACCENT,
      borderAlpha: 0.85,
    });

    const title = this.add
      .text(0, -h / 2 + 28, 'HOW TO PLAY', uiText(18, '#c2610e', true, { letterSpacing: 3 }))
      .setOrigin(0.5);

    const divider = this.add.graphics();
    divider.lineStyle(2, COLORS.PANEL_BORDER, 1);
    divider.lineBetween(-w / 2 + 32, -h / 2 + 48, w / 2 - 32, -h / 2 + 48);

    const rules = this.add
      .text(
        0,
        -h / 2 + 66,
        'SPACE / TAP to switch polarity\nSAME polarity repels  ·  OPPOSITE attracts\nCollect glowing energy  ·  Dodge spiked hazards\nESC to pause',
        uiText(14, '#2c1d14', false, { align: 'center', lineSpacing: 7 }),
      )
      .setOrigin(0.5, 0);

    overlay.add([panel, title, divider, rules]);
    this.startInstructions = overlay;
  }

  private dismissInstructions(immediate: boolean): void {
    if (this.instructionsDismissed) return;
    this.instructionsDismissed = true;
    this.instructionsTween?.remove();
    this.instructionsTween = undefined;
    if (immediate) {
      this.startInstructions?.setVisible(false);
      return;
    }
    this.instructionsTween = this.tweens.add({
      targets: this.startInstructions,
      alpha: 0,
      duration: 320,
      ease: 'Quad.easeOut',
      onComplete: () => this.startInstructions?.setVisible(false),
    });
  }

  private buildPauseOverlay(): void {
    const overlay = this.add.container(0, 0).setDepth(80).setVisible(false);
    const shade = this.add.graphics();
    shade.fillStyle(COLORS.PANEL_BORDER, 0.55);
    shade.fillRect(-LOGICAL_WIDTH / 2, -LOGICAL_HEIGHT / 2, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    const panel = this.add.graphics();
    const w = 340;
    const h = 250;
    drawPanel(panel, -w / 2, -h / 2, w, h, 14, {
      fill: COLORS.PANEL,
      fillAlpha: 0.98,
      border: COLORS.PANEL_BORDER,
    });

    const title = this.add
      .text(0, -h / 2 + 38, 'PAUSED', uiText(30, '#2c1d14', true, {
        letterSpacing: 3,
      }))
      .setOrigin(0.5);

    const resume = new Button(this, 0, -26, 'RESUME  [ESC]', () => {
      gameManager.audio.playClick();
      this.game.events.emit(GameEvents.PAUSE_CHANGED, false);
    }, { width: 240, height: 44 });

    const restart = new Button(this, 0, 32, 'RESTART', () => {
      gameManager.audio.playClick();
      this.game.events.emit(GameEvents.RESTART_REQUESTED);
    }, { width: 240, height: 40, fontSize: 15, filled: false, accent: COLORS.ACCENT });

    const menu = new Button(this, 0, 84, 'MAIN MENU', () => {
      gameManager.audio.playClick();
      this.game.events.emit(GameEvents.MENU_REQUESTED);
    }, { width: 240, height: 40, fontSize: 15, filled: false, accent: COLORS.TEXT });

    overlay.add([shade, panel, title, resume, restart, menu]);
    overlay.setPosition(LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2);
    this.pauseOverlay = overlay;
  }

  private showFeedback(payload: FeedbackPayload): void {
    const colors: Record<FeedbackPayload['kind'], string> = {
      energy: '#c2610e',
      combo: '#c2610e',
      milestone: '#177a68',
      switch: '#87694f',
      hit: '#d62839',
    };
    const size = payload.kind === 'milestone' || payload.kind === 'hit' ? 20 : 16;
    const text = this.add
      .text(
        payload.x,
        payload.y,
        payload.text ?? '',
        uiText(size, colors[payload.kind], true, {
          stroke: '#fff8e9',
          strokeThickness: 4,
        }),
      )
      .setOrigin(0.5)
      .setDepth(60);

    this.tweens.add({
      targets: text,
      y: text.y - 36,
      alpha: 0,
      duration: 680,
      ease: 'Quad.easeOut',
      onComplete: () => text.destroy(),
    });
  }
}
