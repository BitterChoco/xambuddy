/** Configuration for normal-survival level 3, including layout and wave definitions. */

import type { SurvivalLevel, SurvivalWave } from "./types";

const waves: SurvivalWave[] = Array.from({ length: 10 }, (_, index) => {
  const waveNumber = index + 21;

  return {
    waveNumber,
    enemyTypes: waveNumber >= 23 ? ["type_01", "type_02"] : ["type_01"],
    enemyCount: waveNumber >= 27 ? 60 : 50,
    bossRound: waveNumber === 50,
    boss: waveNumber === 30 ? ["type_03"] : [],
    enemySummons: waveNumber === 30 ? ["type_01", "type_02"] : [],
    enemySummonCount: waveNumber === 30 ? 14 : 0,
  };
});

export const level_3: SurvivalLevel = {
  id: "level_3",
  levelNumber: 3,
  planet: "Planet 3",
  map: "game/arena/arena_3.png",
  music: "game/music/battle_1.mp3",
  description: "The third 10 waves of the Normal survival mode.",
  waves,
};
