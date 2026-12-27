import Phaser from 'phaser';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from './constants';

const ROTATED_CLASS = 'portrait-rotated';

/**
 * Keeps the fixed 4:3 landscape board large on portrait phones.
 *
 * Phaser's FIT mode is fed swapped parent dimensions so the canvas is scaled to
 * the phone's long edge, the container is rotated 90deg in CSS, and input
 * coordinates are inverse-rotated back into Phaser's logical space. This keeps
 * every button's hit area aligned with what is drawn, without changing any
 * scene or UI logic.
 *
 * All geometry is derived from the *visual viewport* (the visible area above
 * mobile browser chrome) and the rotated container is placed from the top-left
 * corner with an explicit translate, so it never depends on the layout viewport
 * or percentage offsets that shift on real devices.
 */
export function setupResponsiveViewport(game: Phaser.Game): void {
  const container = document.getElementById('game-container');
  if (!container) return;

  const scale = game.scale;
  const input = game.input;

  const originalGetParentBounds = scale.getParentBounds.bind(scale);
  const originalUpdateCenter = scale.updateCenter.bind(scale);

  let rotated = false;
  let viewW = window.innerWidth;
  let viewH = window.innerHeight;
  let offsetX = 0;
  let offsetY = 0;

  const readViewport = (): void => {
    const vv = window.visualViewport;
    viewW = Math.round(vv ? vv.width : window.innerWidth);
    viewH = Math.round(vv ? vv.height : window.innerHeight);
    offsetX = vv ? vv.offsetLeft : 0;
    offsetY = vv ? vv.offsetTop : 0;
  };

  const applyOrientation = (): void => {
    readViewport();
    rotated = viewH > viewW;
    container.classList.toggle(ROTATED_CLASS, rotated);

    if (rotated) {
      // Pre-rotation box is (viewH x viewW); rotating 90deg CW about the
      // top-left then translating +viewW in X places it exactly on [0,viewW] x [0,viewH].
      container.style.width = `${viewH}px`;
      container.style.height = `${viewW}px`;
      container.style.transform = `translateX(${viewW}px) rotate(90deg)`;
    } else {
      container.style.width = '';
      container.style.height = '';
      container.style.transform = '';
    }

    if (scale.canvas) scale.refresh();
  };

  scale.getParentBounds = function (): boolean {
    if (rotated) {
      if (this.parentSize.width !== viewH || this.parentSize.height !== viewW) {
        this.parentSize.setSize(viewH, viewW);
        return true;
      }
      return false;
    }
    return originalGetParentBounds();
  };

  scale.updateCenter = function (): void {
    if (!rotated) return originalUpdateCenter();
    const style = this.canvas.style;
    style.marginLeft = `${Math.floor((this.parentSize.width - this.displaySize.width) / 2)}px`;
    style.marginTop = `${Math.floor((this.parentSize.height - this.displaySize.height) / 2)}px`;
  };

  input.transformPointer = function (
    pointer: Phaser.Input.Pointer,
    pageX: number,
    pageY: number,
    wasMove: boolean,
  ): void {
    const p0 = pointer.position;
    const p1 = pointer.prevPosition;
    p1.x = p0.x;
    p1.y = p0.y;

    let x: number;
    let y: number;
    if (rotated) {
      const s = game.scale.displaySize.width / LOGICAL_WIDTH;
      const px = pageX - offsetX;
      const py = pageY - offsetY;
      x = LOGICAL_WIDTH / 2 + (py - viewH / 2) / s;
      y = LOGICAL_HEIGHT / 2 + (viewW / 2 - px) / s;
    } else {
      x = this.scaleManager.transformX(pageX);
      y = this.scaleManager.transformY(pageY);
    }

    const a = pointer.smoothFactor;
    if (!wasMove || a === 0) {
      p0.x = x;
      p0.y = y;
    } else {
      p0.x = x * a + p1.x * (1 - a);
      p0.y = y * a + p1.y * (1 - a);
    }
  };

  applyOrientation();
  game.events.once(Phaser.Core.Events.READY, applyOrientation);
  window.addEventListener('resize', applyOrientation);
  window.addEventListener('orientationchange', applyOrientation);
  window.visualViewport?.addEventListener('resize', applyOrientation);
  window.visualViewport?.addEventListener('scroll', applyOrientation);
}
