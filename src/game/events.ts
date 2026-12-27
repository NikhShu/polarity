/** Typed event names for cross-scene communication (GameScene <-> UIScene). */

export const GameEvents = {
  HUD_UPDATE: 'polarity:hud-update',
  POLARITY_CHANGED: 'polarity:changed',
  COMBO_CHANGED: 'polarity:combo-changed',
  GAME_OVER: 'polarity:game-over',
  PAUSE_CHANGED: 'polarity:pause-changed',
  TOGGLE_SPEED: 'polarity:toggle-speed',
  RESTART_REQUESTED: 'polarity:restart-requested',
  MENU_REQUESTED: 'polarity:menu-requested',
  FEEDBACK: 'polarity:feedback',
} as const;

export interface HudUpdatePayload {
  score: number;
  combo: number;
  polarity: 1 | -1;
  survivalSeconds: number;
  difficulty: number;
  speed: 1 | 2;
}

export interface FeedbackPayload {
  kind: 'energy' | 'combo' | 'milestone' | 'switch' | 'hit';
  x: number;
  y: number;
  text?: string;
}
