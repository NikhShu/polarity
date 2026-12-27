import Phaser from 'phaser';
import { COLORS, LOGICAL_WIDTH, SKINS } from '../game/constants';
import { GameEvents } from '../game/events';
import { gameManager } from '../game/GameManager';
import { Button } from '../ui/Button';
import { drawPanel, uiText } from '../ui/style';
import { drawBackdrop } from './SceneBackdrop';

/** Title, instructions, skin picker and entry point into a run. */
export class MenuScene extends Phaser.Scene {
  static readonly KEY = 'MenuScene';

  private orbPreview?: Phaser.GameObjects.Graphics;
  private skinButton?: Button;
  private soundButton?: Button;
  private skinToast?: Phaser.GameObjects.Text;
  private pulse = 0;

  constructor() {
    super({ key: MenuScene.KEY });
  }

  create(): void {
    drawBackdrop(this);

    this.add
      .text(LOGICAL_WIDTH / 2, 104, 'POLARITY', uiText(66, '#2c1d14', true, {
        letterSpacing: 6,
        stroke: '#fff8e9',
        strokeThickness: 6,
        shadow: { color: '#e85a3c', fill: true, blur: 0, offsetX: 5, offsetY: 5 },
      }))
      .setOrigin(0.5);

    this.add
      .text(LOGICAL_WIDTH / 2, 156, 'MAGNETIC SURVIVAL', uiText(16, '#87694f', true, {
        letterSpacing: 5,
      }))
      .setOrigin(0.5);

    this.orbPreview = this.add.graphics();
    this.orbPreview.setPosition(LOGICAL_WIDTH / 2, 230);

    const card = this.add.graphics();
    drawPanel(card, LOGICAL_WIDTH / 2 - 270, 274, 540, 82, 10, {
      fill: COLORS.PANEL,
      fillAlpha: 0.92,
      border: COLORS.PANEL_BORDER,
    });

    this.add
      .text(
        LOGICAL_WIDTH / 2,
        315,
        'SPACE / TAP to switch polarity\nSAME polarity repels  ·  OPPOSITE attracts\nCollect glowing energy  ·  Dodge spiked hazards',
        uiText(15, '#2c1d14', false, {
          align: 'center',
          lineSpacing: 8,
        }),
      )
      .setOrigin(0.5);

    const best = gameManager.getSaveData().bestScore;
    this.add
      .text(LOGICAL_WIDTH / 2, 380, `BEST SCORE  ${best}`, uiText(14, '#c2610e', true, {
        letterSpacing: 2,
      }))
      .setOrigin(0.5);

    new Button(this, LOGICAL_WIDTH / 2, 432, 'PLAY  [SPACE / ENTER]', () => {
      gameManager.unlockAudio();
      gameManager.audio.playClick();
      this.scene.start('GameScene');
      this.scene.launch('UIScene');
    }, { width: 300, height: 52 });

    this.skinButton = new Button(
      this,
      LOGICAL_WIDTH / 2 - 98,
      496,
      '',
      () => {
        gameManager.unlockAudio();
        const skin = gameManager.cycleSkin();
        gameManager.audio.playClick();
        this.refreshButtons();
        this.skinToast?.setText(`SKIN: ${skin.name.toUpperCase()}`);
      },
      { width: 172, height: 40, fontSize: 13, filled: false, accent: COLORS.ACCENT },
    );
    this.skinButton.setDepth(2);

    this.soundButton = new Button(
      this,
      LOGICAL_WIDTH / 2 + 98,
      496,
      '',
      () => {
        gameManager.unlockAudio();
        gameManager.toggleSound();
        gameManager.audio.playClick();
        this.refreshButtons();
      },
      { width: 172, height: 40, fontSize: 13, filled: false, accent: COLORS.TEXT },
    );
    this.soundButton.setDepth(2);

    this.skinToast = this.add
      .text(LOGICAL_WIDTH / 2, 538, '', uiText(12, '#c2610e', true, { letterSpacing: 1 }))
      .setOrigin(0.5);

    this.refreshButtons();

    this.input.keyboard?.on('keydown-SPACE', this.handleStart, this);
    this.input.keyboard?.on('keydown-ENTER', this.handleStart, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.keyboard?.off('keydown-SPACE', this.handleStart, this);
      this.input.keyboard?.off('keydown-ENTER', this.handleStart, this);
    });

    this.game.events.emit(GameEvents.PAUSE_CHANGED, false);
  }

  private handleStart(): void {
    gameManager.unlockAudio();
    gameManager.audio.playClick();
    this.scene.start('GameScene');
    this.scene.launch('UIScene');
  }

  private refreshButtons(): void {
    const save = gameManager.getSaveData();
    const skin = gameManager.getSkin();
    const index = SKINS.findIndex((s) => s.id === skin.id) + 1;
    this.skinButton?.setLabel(`SKIN: ${skin.name.toUpperCase()} (${index}/${SKINS.length})`);
    this.soundButton?.setLabel(save.soundEnabled ? 'SOUND: ON' : 'SOUND: OFF');
    this.drawOrbPreview();
  }

  private drawOrbPreview(): void {
    const skin = gameManager.getSkin();
    const g = this.orbPreview;
    if (!g) return;
    g.clear();
    g.fillStyle(COLORS.POSITIVE, 0.14);
    g.fillCircle(0, 0, 46);
    g.fillStyle(COLORS.POSITIVE_DARK, 0.9);
    g.fillCircle(0, 0, 27);
    g.lineStyle(3, COLORS.POSITIVE, 1);
    g.strokeCircle(0, 0, 27);
    g.fillStyle(skin.outer, 0.4);
    g.fillCircle(0, 0, 21);
    g.fillStyle(skin.inner, 0.3);
    g.fillCircle(0, 0, 14);
    g.lineStyle(3, skin.inner, 1);
    g.lineBetween(-8, 0, 8, 0);
    g.lineBetween(0, -8, 0, 8);
  }

  update(_time: number, delta: number): void {
    this.pulse += Math.min(delta, 100) * 0.003;
    this.orbPreview?.setScale(1 + Math.sin(this.pulse) * 0.05);
  }
}
