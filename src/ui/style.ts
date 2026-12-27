import Phaser from 'phaser';
import { COLORS } from '../game/constants';

/** Crisp UI font stack shared by every text element. */
export const UI_FONT = '"Arial Rounded MT Bold", "Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Render glyphs at device resolution (capped at 2x) for sharp edges on HiDPI screens. */
export const TEXT_RESOLUTION =
  typeof window === 'undefined' ? 1 : Math.min(Math.max(window.devicePixelRatio || 1, 1), 2);

/** Build a crisp, HiDPI-aware Phaser text style. */
export function uiText(
  size: number,
  color = '#2c1d14',
  bold = false,
  extra: Phaser.Types.GameObjects.Text.TextStyle = {},
): Phaser.Types.GameObjects.Text.TextStyle {
  return {
    fontFamily: UI_FONT,
    fontSize: `${size}px`,
    fontStyle: bold ? 'bold' : 'normal',
    color,
    resolution: TEXT_RESOLUTION,
    ...extra,
  };
}

export interface PanelOptions {
  fill?: number;
  fillAlpha?: number;
  border?: number;
  borderAlpha?: number;
  highlight?: boolean;
}

/**
 * Draw a sharp panel: solid fill, crisp 2px border inset by 1px, and an optional
 * top inner highlight line. Coordinates are top-left based (x, y, w, h).
 */
export function drawPanel(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  w: number,
  h: number,
  radius = 12,
  opts: PanelOptions = {},
): void {
  const fill = opts.fill ?? COLORS.PANEL;
  const fillAlpha = opts.fillAlpha ?? 0.98;
  const border = opts.border ?? COLORS.PANEL_BORDER;
  const borderAlpha = opts.borderAlpha ?? 1;

  g.fillStyle(COLORS.PANEL_BORDER, 0.85);
  g.fillRoundedRect(x + 2, y + 2, w, h, radius);
  g.fillStyle(fill, fillAlpha);
  g.fillRoundedRect(x, y, w, h, radius);
  g.lineStyle(3, border, borderAlpha);
  g.strokeRoundedRect(x + 1.5, y + 1.5, w - 3, h - 3, Math.max(radius - 1, 0));

  if (opts.highlight !== false) {
    g.lineStyle(2, 0xffffff, 0.65);
    g.lineBetween(x + radius + 4, y + 4, x + w - radius - 4, y + 4);
  }
}
