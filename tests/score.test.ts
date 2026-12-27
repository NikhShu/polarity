import { describe, expect, test } from 'vitest';
import {
  COMBO_BONUS_CAP,
  COMBO_BONUS_STEP,
  COMBO_WINDOW_SECONDS,
  ENERGY_REWARD,
  PATTERN_COMPLETE_BONUS,
  SURVIVAL_BONUS,
  SURVIVAL_MILESTONE_SECONDS,
} from '../src/game/constants';
import {
  awardPatternBonus,
  checkSurvivalMilestone,
  collectEnergy,
  createScoreState,
} from '../src/systems/ScoreSystem';

describe('ScoreSystem', () => {
  test('first energy awards the base reward', () => {
    const state = createScoreState();
    const result = collectEnergy(state, 2);
    expect(result).toEqual({ gained: ENERGY_REWARD, combo: 1 });
    expect(state.score).toBe(ENERGY_REWARD);
    expect(state.energyCollected).toBe(1);
  });

  test('consecutive pickups within the combo window increase combo and bonus', () => {
    const state = createScoreState();
    collectEnergy(state, 1);
    const second = collectEnergy(state, 1.5);
    const third = collectEnergy(state, 2.0);
    expect(second.combo).toBe(2);
    expect(second.gained).toBe(ENERGY_REWARD + COMBO_BONUS_STEP);
    expect(third.combo).toBe(3);
    expect(third.gained).toBe(ENERGY_REWARD + 2 * COMBO_BONUS_STEP);
    expect(state.bestCombo).toBe(3);
  });

  test('combo resets after the combo window expires', () => {
    const state = createScoreState();
    collectEnergy(state, 1);
    const result = collectEnergy(state, 1 + COMBO_WINDOW_SECONDS + 0.1);
    expect(result.combo).toBe(1);
    expect(result.gained).toBe(ENERGY_REWARD);
    expect(state.bestCombo).toBe(1);
  });

  test('combo bonus is capped', () => {
    const state = createScoreState();
    let last = { gained: 0, combo: 0 };
    for (let i = 0; i < COMBO_BONUS_CAP + 5; i += 1) {
      last = collectEnergy(state, i * 0.2);
    }
    expect(last.combo).toBe(COMBO_BONUS_CAP + 5);
    expect(last.gained).toBe(ENERGY_REWARD + COMBO_BONUS_CAP * COMBO_BONUS_STEP);
  });

  test('survival milestone awards bonus once per interval', () => {
    const state = createScoreState();
    expect(checkSurvivalMilestone(state, SURVIVAL_MILESTONE_SECONDS - 0.1)).toBe(0);
    expect(checkSurvivalMilestone(state, SURVIVAL_MILESTONE_SECONDS)).toBe(SURVIVAL_BONUS);
    expect(checkSurvivalMilestone(state, SURVIVAL_MILESTONE_SECONDS + 0.1)).toBe(0);
    expect(checkSurvivalMilestone(state, SURVIVAL_MILESTONE_SECONDS * 2)).toBe(SURVIVAL_BONUS);
    expect(state.score).toBe(SURVIVAL_BONUS * 2);
  });

  test('pattern bonus is added to score', () => {
    const state = createScoreState();
    expect(awardPatternBonus(state)).toBe(PATTERN_COMPLETE_BONUS);
    expect(awardPatternBonus(state, 40)).toBe(40);
    expect(state.score).toBe(PATTERN_COMPLETE_BONUS + 40);
    expect(awardPatternBonus(state, -10)).toBe(0);
  });
});
