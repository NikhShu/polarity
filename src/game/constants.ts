/**
 * Central tunables for POLARITY.
 * All gameplay numbers live here — never scatter magic numbers in scenes or systems.
 */

// --- Arena / logical coordinate system ---
export const LOGICAL_WIDTH = 800;
export const LOGICAL_HEIGHT = 600;
export const ARENA_MARGIN = 28;
export const HUD_HEIGHT = 56;
export const ARENA = {
  left: ARENA_MARGIN,
  top: HUD_HEIGHT + 8,
  right: LOGICAL_WIDTH - ARENA_MARGIN,
  bottom: LOGICAL_HEIGHT - ARENA_MARGIN,
} as const;

// --- Player ---
export const PLAYER_RADIUS = 18;
export const PLAYER_PULSE_SPEED = 0.004;
export const POLARITY_SWITCH_COOLDOWN_MS = 90;

// --- Objects ---
export const OBJECT_RADIUS_MIN = 8;
export const OBJECT_RADIUS_MAX = 14;
export const OBJECT_MASS_MIN = 0.8;
export const OBJECT_MASS_MAX = 1.4;
export const MAX_OBJECT_SPEED = 220;
export const MIN_OBJECT_SPEED = 45;
export const INITIAL_SPAWN_INTERVAL = 1.8;
export const MIN_SPAWN_INTERVAL = 0.55;
export const INITIAL_ACTIVE_CAP = 12;
export const MAX_ACTIVE_OBJECTS = 20;
export const OFFSCREEN_CULL_MARGIN = 70;
export const SPAWN_TELEGRAPH_SECONDS = 0.45;
export const MIN_REACTION_SECONDS = 1.0;

// --- Magnetism (arcade approximation of F = k * q1*q2 / (r^2 + eps)) ---
export const MAGNET_STRENGTH = 3_200_000;
export const MAGNET_EPSILON = 100;
export const MAX_MAGNET_ACCELERATION = 180;
export const OBJECT_DAMPING = 0.988; // per 1/60s step
export const FIXED_STEP = 1 / 60;
export const MAX_FRAME_DELTA = 0.1; // seconds; clamp tab-switch spikes

// --- Scoring ---
export const ENERGY_REWARD = 10;
export const COMBO_WINDOW_SECONDS = 3.0;
export const COMBO_BONUS_STEP = 5;
export const COMBO_BONUS_CAP = 10;
export const SURVIVAL_MILESTONE_SECONDS = 15;
export const SURVIVAL_BONUS = 25;
export const PATTERN_COMPLETE_BONUS = 15;

// --- Difficulty ---
export const DIFFICULTY_START = 1;
export const DIFFICULTY_RATE = 1 / 90;
export const DIFFICULTY_MAX = 2.5;
export const DIFFICULTY_SPEED_SCALE = 0.65;
export const DIFFICULTY_SPAWN_SCALE = 0.85;
export const DIFFICULTY_CAP_SCALE = 0.55;

// --- Save data ---
export const SAVE_KEY = 'polarity.save.v1';
export const SAVE_VERSION = 1;

// --- Palette ---
export const COLORS = {
  BACKGROUND: 0xf4e8d1,
  ARENA_FILL: 0xfbf3e2,
  ARENA_BORDER: 0x3d2a1d,
  GRID: 0xe6d4b4,
  TEXT: 0x2c1d14,
  TEXT_MUTED: 0x87694f,
  POSITIVE: 0xe85a3c,
  POSITIVE_DARK: 0xa2321c,
  NEGATIVE: 0x239482,
  NEGATIVE_DARK: 0x135a4e,
  ENERGY_CORE: 0xfff9ec,
  HAZARD_CORE: 0x3d1f16,
  HAZARD_EDGE: 0xd62839,
  ACCENT: 0xf2a532,
  PANEL: 0xfff8e9,
  PANEL_BORDER: 0x3d2a1d,
} as const;

export const CSS_COLORS = {
  BACKGROUND: '#f4e8d1',
  TEXT: '#2c1d14',
  TEXT_MUTED: '#87694f',
  POSITIVE: '#e85a3c',
  NEGATIVE: '#239482',
  ACCENT: '#f2a532',
} as const;

// --- Unlockable orb skins ---
export interface SkinSpec {
  id: string;
  name: string;
  inner: number;
  outer: number;
  unlockScore: number;
}

export const SKINS: readonly SkinSpec[] = [
  { id: 'classic', name: 'Classic', inner: 0xffffff, outer: 0x000000, unlockScore: 0 },
  { id: 'ember', name: 'Ember', inner: 0xffd166, outer: 0xff6b3d, unlockScore: 150 },
  { id: 'frost', name: 'Frost', inner: 0xd6f4ff, outer: 0x3da5ff, unlockScore: 400 },
  { id: 'violet', name: 'Violet', inner: 0xf0d4ff, outer: 0xa05cff, unlockScore: 800 },
  { id: 'jade', name: 'Jade', inner: 0xd6ffe9, outer: 0x2fd99a, unlockScore: 1500 },
  { id: 'solar', name: 'Solar', inner: 0xfff8d6, outer: 0xffd166, unlockScore: 2500 },
] as const;

export const ACHIEVEMENTS: readonly { id: string; name: string; description: string }[] = [
  { id: 'first-energy', name: 'First Spark', description: 'Collect your first energy particle' },
  { id: 'combo-5', name: 'Chain Reaction', description: 'Reach a 5x combo' },
  { id: 'score-500', name: 'Momentum', description: 'Score 500 points in one run' },
  { id: 'survive-60', name: 'Steady Hand', description: 'Survive for 60 seconds' },
] as const;
