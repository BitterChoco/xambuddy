/** Normal survival level registry and wave lookup helpers for three configured arena levels. */
import { level_1 } from "./level-1";
import { level_2 } from "./level-2";
import { level_3 } from "./level-3";
import type { SurvivalLevel, SurvivalWave } from "./types";

export { level_1, level_2, level_3 };
export type { SurvivalLevel, SurvivalWave };

export const NORMAL_LEVELS: SurvivalLevel[] = [level_1, level_2, level_3];

function createNormalLevel(levelNumber: number): SurvivalLevel {
  const startWave = (levelNumber - 1) * 10 + 1;
  const endWave = startWave + 9;
  const waves: SurvivalWave[] = Array.from({ length: 10 }, (_, index) => {
    const waveNumber = startWave + index;

    return {
      waveNumber,
      enemyTypes:
        waveNumber >= startWave + 2 ? ["type_01", "type_02"] : ["type_01"],
      enemyCount:
        waveNumber >= endWave - 3 ? 24 + levelNumber * 2 : 14 + levelNumber * 2,
      bossRound: waveNumber === endWave,
      boss: waveNumber === endWave ? ["type_03"] : [],
      enemySummons: waveNumber === endWave ? ["type_01", "type_02"] : [],
      enemySummonCount: waveNumber === endWave ? 10 + levelNumber * 2 : 0,
    };
  });

  return {
    id: `level_${levelNumber}`,
    levelNumber,
    planet: `Planet ${levelNumber}`,
    map: `game/arena/arena_${((levelNumber - 1) % 4) + 1}.png`,
    music: "game/music/battle_1.mp3",
    description: `Waves ${startWave}-${endWave} of the Normal survival mode.`,
    waves,
  };
}

export function getNormalLevelForWave(globalWave: number): SurvivalLevel {
  const levelNumber = Math.floor(Math.max(0, globalWave - 1) / 10) + 1;
  return (
    NORMAL_LEVELS.find((level) => level.levelNumber === levelNumber) ??
    createNormalLevel(levelNumber)
  );
}

export function getNormalWave(globalWave: number): SurvivalWave | undefined {
  const level = getNormalLevelForWave(globalWave);
  return level.waves.find((wave) => wave.waveNumber === globalWave);
}

export function getNormalLevelWaveNumber(globalWave: number): number {
  return ((Math.max(1, globalWave) - 1) % 10) + 1;
}
