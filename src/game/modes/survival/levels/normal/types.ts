/** Type definitions for normal-survival level layouts and wave timing data. */

export type SurvivalWave = {
  waveNumber: number;
  enemyTypes: string[];
  enemyCount: number;
  bossRound: boolean;
  boss: string[];
  enemySummons: string[];
  enemySummonCount: number;
};

export type SurvivalLevel = {
  id: string;
  levelNumber: number;
  map: string;
  music: string;
  planet: string;
  description: string;
  waves: SurvivalWave[];
};
