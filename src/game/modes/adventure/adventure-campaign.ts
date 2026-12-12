export type AdventureGalaxy = {
  id: number;
  name: string;
  environment: string;
  enemies: string;
  arenaAsset: string;
  firstLevel: number;
  lastLevel: number;
};

export type AdventureLevelConfig = {
  level: number;
  galaxy: AdventureGalaxy;
  waveCount: number;
  enemiesPerWave: number[];
  totalEnemies: number;
  isBossLevel: boolean;
  bossName?: string;
  targetTimeSeconds: number;
};

export type AdventureProgress = {
  currentGalaxy: number;
  currentLevel: number;
  completedLevels: number[];
  highestStars: Record<string, number>;
  unlockedGalaxies: number[];
};

export const ADVENTURE_GALAXIES: AdventureGalaxy[] = [
  {
    id: 1,
    name: "Frontier Planet",
    environment: "Rocky wasteland",
    enemies: "Alien bugs · Scout drones · Weak turrets",
    arenaAsset: "game/arena/arena_1.png",
    firstLevel: 1,
    lastLevel: 10,
  },
  {
    id: 2,
    name: "Ice Planet",
    environment: "Frozen frontier",
    enemies: "Ice bugs · Frozen robots · Sniper towers",
    arenaAsset: "game/arena/arena_2.png",
    firstLevel: 11,
    lastLevel: 20,
  },
  {
    id: 3,
    name: "Lava Planet",
    environment: "Volcanic badlands",
    enemies: "Lava creatures · Fire drones · Heavy turrets",
    arenaAsset: "game/arena/arena_3.png",
    firstLevel: 21,
    lastLevel: 30,
  },
  {
    id: 4,
    name: "Toxic Planet",
    environment: "Corrupted frontier",
    enemies: "Mutated bugs · Toxic drones · Acid turrets",
    arenaAsset: "game/arena/arena_4.png",
    firstLevel: 31,
    lastLevel: 40,
  },
  {
    id: 5,
    name: "Machine World",
    environment: "Automated war zone",
    enemies: "Combat robots · Assault drones · Defense cannons",
    arenaAsset: "game/arena/arena_4.png",
    firstLevel: 41,
    lastLevel: 50,
  },
];

const CAMPAIGN_BOSSES: Record<number, string> = {
  5: "Mini Mech Walker",
  10: "Planet Guardian",
  15: "Frost Spider",
  20: "Ice Titan",
  25: "Lava Worm",
  30: "Volcano Beast",
  35: "Toxic Queen",
  40: "Mutant Colossus",
  45: "War Tank",
  50: "AI Core",
};

export function getAdventureGalaxyForLevel(level: number) {
  const safeLevel = Math.min(50, Math.max(1, Math.floor(level)));
  return (
    ADVENTURE_GALAXIES.find(
      (galaxy) =>
        safeLevel >= galaxy.firstLevel && safeLevel <= galaxy.lastLevel,
    ) ?? ADVENTURE_GALAXIES[0]
  );
}

export function getAdventureLevelConfig(level: number): AdventureLevelConfig {
  const safeLevel = Math.min(50, Math.max(1, Math.floor(level)));
  const waveCount =
    safeLevel === 1 ? 1 : safeLevel < 10 ? 2 : safeLevel < 25 ? 3 : safeLevel < 50 ? 4 : 5;
  const totalEnemies =
    safeLevel <= 10
      ? Math.round(10 + ((safeLevel - 1) * 40) / 9)
      : safeLevel <= 25
        ? Math.round(50 + ((safeLevel - 10) * 30) / 15)
        : Math.round(80 + ((safeLevel - 25) * 25) / 25);
  const baseCount = Math.floor(totalEnemies / waveCount);
  const extraEnemies = totalEnemies % waveCount;
  const enemiesPerWave = Array.from({ length: waveCount }, (_, index) =>
    baseCount + (index < extraEnemies ? 1 : 0),
  );
  const bossName = CAMPAIGN_BOSSES[safeLevel];

  return {
    level: safeLevel,
    galaxy: getAdventureGalaxyForLevel(safeLevel),
    waveCount,
    enemiesPerWave,
    totalEnemies,
    isBossLevel: bossName !== undefined,
    bossName,
    targetTimeSeconds: 180 + safeLevel * 3,
  };
}

export function getAdventureRewardBase(level: number) {
  const config = getAdventureLevelConfig(level);
  if (config.isBossLevel) {
    return Math.round(300 + ((config.level - 5) * 700) / 45);
  }
  return Math.round(50 + ((config.level - 1) * 100) / 49);
}

export function getAdventureReward(
  level: number,
  firstCompletion: boolean,
) {
  const base = getAdventureRewardBase(level);
  return firstCompletion ? base + Math.floor(base / 2) : Math.max(1, Math.floor(base / 2));
}

export function calculateAdventureStars(
  elapsedSeconds: number,
  targetTimeSeconds: number,
  died: boolean,
) {
  if (died) return 1;
  return elapsedSeconds <= targetTimeSeconds ? 3 : 2;
}

export function createInitialAdventureProgress(): AdventureProgress {
  return {
    currentGalaxy: 1,
    currentLevel: 1,
    completedLevels: [],
    highestStars: {},
    unlockedGalaxies: [1],
  };
}

export function updateAdventureProgress(
  progress: AdventureProgress,
  level: number,
  stars: number,
): AdventureProgress {
  const completedLevels = [...new Set([...progress.completedLevels, level])].sort(
    (first, second) => first - second,
  );
  const nextLevel = Math.min(
    50,
    Math.max(progress.currentLevel, ...completedLevels.map((completed) => completed + 1)),
  );
  const currentGalaxy = getAdventureGalaxyForLevel(nextLevel).id;
  const highestStars = {
    ...progress.highestStars,
    [level]: Math.max(progress.highestStars[String(level)] ?? 0, stars),
  };

  return {
    currentGalaxy,
    currentLevel: nextLevel,
    completedLevels,
    highestStars,
    unlockedGalaxies: ADVENTURE_GALAXIES.filter(
      (galaxy) => galaxy.id <= currentGalaxy,
    ).map((galaxy) => galaxy.id),
  };
}
