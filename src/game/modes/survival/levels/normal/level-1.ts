/** Configuration for normal-survival level 1, including layout and wave definitions. */

import type { SurvivalLevel, SurvivalWave } from "./types";

const waves: SurvivalWave[] = Array.from({ length: 10 }, (_, index) => {
  const waveNumber = index + 1;
  const usesElite = waveNumber >= 3;

  return {
    waveNumber,
    enemyTypes: usesElite ? ["type_01", "type_02"] : ["type_01"],
    enemyCount: waveNumber >= 7 ? 30 : 20,
    bossRound: waveNumber === 20,
    boss: waveNumber === 10 ? ["type_03"] : [],
    enemySummons: waveNumber === 10 ? ["type_01", "type_02"] : [],
    enemySummonCount: waveNumber === 10 ? 10 : 0,
  };
});

export const level_1: SurvivalLevel = {
  id: "level_1",
  levelNumber: 1,
  planet: "Planet 1",
  map: "game/arena/arena_1.png",
  music: "game/music/battle_1.mp3",
  description: "The first 10 waves of the Normal survival mode.",
  waves,
};
