import { describe, expect, it } from "vitest";
import {
  ADVENTURE_GALAXIES,
  calculateAdventureStars,
  createInitialAdventureProgress,
  getAdventureLevelConfig,
  getAdventureRewardBase,
  getAdventureReward,
  updateAdventureProgress,
} from "./adventure-campaign";

describe("Adventure campaign progression", () => {
  it("defines five galaxies containing ten levels each", () => {
    expect(ADVENTURE_GALAXIES).toHaveLength(5);
    expect(ADVENTURE_GALAXIES.map((galaxy) => galaxy.lastLevel - galaxy.firstLevel + 1))
      .toEqual([10, 10, 10, 10, 10]);
  });

  it("scales waves and enemy counts to the campaign milestones", () => {
    expect(getAdventureLevelConfig(1)).toMatchObject({
      waveCount: 1,
      totalEnemies: 10,
    });
    expect(getAdventureLevelConfig(10)).toMatchObject({
      waveCount: 3,
      totalEnemies: 50,
    });
    expect(getAdventureLevelConfig(25)).toMatchObject({
      waveCount: 4,
      totalEnemies: 80,
    });
    expect(getAdventureLevelConfig(50)).toMatchObject({
      waveCount: 5,
      totalEnemies: 105,
    });
  });

  it("unlocks the next level and galaxy while preserving the best stars", () => {
    const first = updateAdventureProgress(
      createInitialAdventureProgress(),
      10,
      2,
    );
    const replay = updateAdventureProgress(first, 10, 1);

    expect(first.currentLevel).toBe(11);
    expect(first.currentGalaxy).toBe(2);
    expect(first.unlockedGalaxies).toEqual([1, 2]);
    expect(replay.highestStars["10"]).toBe(2);
  });

  it("starts at level one and advances one level after each completion", () => {
    const initial = createInitialAdventureProgress();
    const firstCompletion = updateAdventureProgress(initial, 1, 1);

    expect(initial.currentLevel).toBe(1);
    expect(initial.unlockedGalaxies).toEqual([1]);
    expect(firstCompletion.currentLevel).toBe(2);
    expect(firstCompletion.completedLevels).toEqual([1]);
  });

  it("marks every fifth level as a boss mission", () => {
    for (let level = 1; level <= 50; level += 1) {
      expect(getAdventureLevelConfig(level).isBossLevel).toBe(level % 5 === 0);
    }
  });

  it("awards stars based on survival and target time and reduces replay coins", () => {
    expect(calculateAdventureStars(100, 120, false)).toBe(3);
    expect(calculateAdventureStars(130, 120, false)).toBe(2);
    expect(calculateAdventureStars(100, 120, true)).toBe(1);
    expect(getAdventureRewardBase(1)).toBe(50);
    expect(getAdventureRewardBase(50)).toBe(1000);
    expect(getAdventureReward(1, false)).toBe(25);
    expect(getAdventureReward(5, true)).toBe(450);
  });
});
