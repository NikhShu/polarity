/** Shared pure-data types for POLARITY. No Phaser imports. */

export type Polarity = 1 | -1;
export type ObjectType = 'energy' | 'hazard';
export type Edge = 'top' | 'bottom' | 'left' | 'right';

export interface Vector2 {
  x: number;
  y: number;
}

export interface MagneticObjectData {
  id: string;
  polarity: Polarity;
  type: ObjectType;
  radius: number;
  mass: number;
  velocityX: number;
  velocityY: number;
  x: number;
  y: number;
  active: boolean;
}

export interface SpawnEntry {
  type: ObjectType;
  polarity: Polarity;
  edge: Edge;
  /** 0..1 position along the chosen edge */
  position: number;
  /** Initial heading in radians, pointing into the arena */
  angle: number;
  speed: number;
  radius: number;
  /** Delay in seconds after the pattern starts */
  delay: number;
}

export interface SpawnPattern {
  id: string;
  name: string;
  minDifficulty: number;
  entries: SpawnEntry[];
}

export interface ScoreState {
  score: number;
  combo: number;
  bestCombo: number;
  energyCollected: number;
  /** Elapsed run time (seconds) of the last energy collection */
  lastCollectionAt: number;
  /** Elapsed run time (seconds) of the last survival bonus */
  lastMilestoneAt: number;
}

export interface SaveData {
  version: number;
  bestScore: number;
  totalGames: number;
  totalEnergy: number;
  unlockedSkins: string[];
  selectedSkin: string;
  soundEnabled: boolean;
  volume: number;
  achievements: string[];
}

export interface RunSummary {
  score: number;
  bestScore: number;
  isNewBest: boolean;
  energyCollected: number;
  bestCombo: number;
  survivalSeconds: number;
  newlyUnlockedSkins: string[];
  newlyUnlockedAchievements: string[];
}
