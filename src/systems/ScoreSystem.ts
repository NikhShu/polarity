import {
  COMBO_BONUS_CAP,
  COMBO_BONUS_STEP,
  COMBO_WINDOW_SECONDS,
  ENERGY_REWARD,
  PATTERN_COMPLETE_BONUS,
  SURVIVAL_BONUS,
  SURVIVAL_MILESTONE_SECONDS,
} from '../game/constants';
import type { ScoreState } from '../game/types';

export function createScoreState(): ScoreState {
  return {
    score: 0,
    combo: 0,
    bestCombo: 0,
    energyCollected: 0,
    lastCollectionAt: -999,
    lastMilestoneAt: 0,
  };
}

/** Record an energy pickup, updating the combo window and returning points gained. */
export function collectEnergy(
  state: ScoreState,
  elapsedSeconds: number,
): { gained: number; combo: number } {
  const time = Number.isFinite(elapsedSeconds) ? Math.max(0, elapsedSeconds) : 0;
  const withinWindow =
    state.energyCollected > 0 && time - state.lastCollectionAt <= COMBO_WINDOW_SECONDS;
  const combo = withinWindow ? state.combo + 1 : 1;
  const gained = ENERGY_REWARD + Math.min(combo - 1, COMBO_BONUS_CAP) * COMBO_BONUS_STEP;

  state.score += gained;
  state.combo = combo;
  state.bestCombo = Math.max(state.bestCombo, combo);
  state.energyCollected += 1;
  state.lastCollectionAt = time;

  return { gained, combo };
}

/** Award a small survival bonus once per milestone; returns 0 otherwise. */
export function checkSurvivalMilestone(
  state: ScoreState,
  elapsedSeconds: number,
): number {
  const time = Number.isFinite(elapsedSeconds) ? Math.max(0, elapsedSeconds) : 0;
  const nextMilestone = state.lastMilestoneAt + SURVIVAL_MILESTONE_SECONDS;
  if (time < nextMilestone) return 0;
  state.lastMilestoneAt = nextMilestone;
  state.score += SURVIVAL_BONUS;
  return SURVIVAL_BONUS;
}

export function awardPatternBonus(
  state: ScoreState,
  points: number = PATTERN_COMPLETE_BONUS,
): number {
  const bonus = Number.isFinite(points) ? Math.max(0, Math.round(points)) : 0;
  state.score += bonus;
  return bonus;
}
