/** Configuration for normal-survival level 2, including layout and wave definitions. */

import type { SurvivalLevel, SurvivalWave } from "./types";

const waves: SurvivalWave[] = Array.from({ length: 10 }, (_, index) => {
  const waveNumber = index + 11;

  return {
    waveNumber,
    enemyTypes: waveNumber >= 13 ? ["type_01", "type_02"] : ["type_01"],
    enemyCount: waveNumber >= 17 ? 22 : 12,
    bossRound: waveNumber === 20,
    boss: waveNumber === 20 ? ["type_03"] : [],
    enemySummons: waveNumber === 20 ? ["type_01", "type_02"] : [],
    enemySummonCount: waveNumber === 20 ? 12 : 0,
  };
});

export const level_2: SurvivalLevel = {
  id: "level_2",
  levelNumber: 2,
  planet: "Planet 2",
  map: "game/arena/arena_2.png",
  music: "game/music/battle_1.mp3",
  description: "The second 10 waves of the Normal survival mode.",
  waves,
};
