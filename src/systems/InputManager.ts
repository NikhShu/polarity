import Phaser from 'phaser';
import { HUD_HEIGHT, POLARITY_SWITCH_COOLDOWN_MS } from '../game/constants';

export interface InputCallbacks {
  onToggle: () => void;
  onPause: () => void;
  onConfirm: () => void;
  onToggleSpeed: () => void;
}

/** Unified keyboard + mouse + touch input with strict teardown on scene shutdown. */
export class InputManager {
  private readonly scene: Phaser.Scene;
  private readonly callbacks: InputCallbacks;
  private lastToggleAt = -Infinity;

  private readonly handleSpace: (event: KeyboardEvent) => void;
  private readonly handleEscape: (event: KeyboardEvent) => void;
  private readonly handleEnter: (event: KeyboardEvent) => void;
  private readonly handleSpeed: (event: KeyboardEvent) => void;
  private readonly handlePointer: (pointer: Phaser.Input.Pointer) => void;

  constructor(scene: Phaser.Scene, callbacks: InputCallbacks) {
    this.scene = scene;
    this.callbacks = callbacks;

    this.handleSpace = (event: KeyboardEvent) => {
      if (event.repeat) return;
      event.preventDefault();
      this.tryToggle();
    };
    this.handleEscape = (event: KeyboardEvent) => {
      if (event.repeat) return;
      event.preventDefault();
      this.callbacks.onPause();
    };
    this.handleEnter = (event: KeyboardEvent) => {
      if (event.repeat) return;
      event.preventDefault();
      this.callbacks.onConfirm();
    };
    this.handleSpeed = (event: KeyboardEvent) => {
      if (event.repeat) return;
      event.preventDefault();
      this.callbacks.onToggleSpeed();
    };
    this.handlePointer = (pointer: Phaser.Input.Pointer) => {
      // Keep HUD buttons (top bar) separate from the gameplay tap area.
      if (pointer.y < HUD_HEIGHT) return;
      this.tryToggle();
    };

    const keyboard = scene.input.keyboard;
    if (keyboard) {
      keyboard.addCapture(['SPACE', 'ESC', 'ENTER', 'F', 'UP', 'DOWN', 'LEFT', 'RIGHT']);
      keyboard.on('keydown-SPACE', this.handleSpace);
      keyboard.on('keydown-ESC', this.handleEscape);
      keyboard.on('keydown-ENTER', this.handleEnter);
      keyboard.on('keydown-F', this.handleSpeed);
    }
    scene.input.on('pointerdown', this.handlePointer);
  }

  private tryToggle(): void {
    const now = this.scene.time.now;
    if (now - this.lastToggleAt < POLARITY_SWITCH_COOLDOWN_MS) return;
    this.lastToggleAt = now;
    this.callbacks.onToggle();
  }

  destroy(): void {
    const keyboard = this.scene.input.keyboard;
    if (keyboard) {
      keyboard.off('keydown-SPACE', this.handleSpace);
      keyboard.off('keydown-ESC', this.handleEscape);
      keyboard.off('keydown-ENTER', this.handleEnter);
      keyboard.off('keydown-F', this.handleSpeed);
    }
    this.scene.input.off('pointerdown', this.handlePointer);
  }
}
