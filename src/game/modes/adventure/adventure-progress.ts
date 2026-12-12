import { awardCoins } from "@/constants/coin-wallet";
import { storage } from "@/services/storage";
import {
  ADVENTURE_GALAXIES,
  createInitialAdventureProgress,
  getAdventureGalaxyForLevel,
  getAdventureReward,
  updateAdventureProgress,
  type AdventureProgress,
} from "@/game/modes/adventure/adventure-campaign";

const ADVENTURE_PROGRESS_KEY = "wild-paw.adventure-progress";

function isAdventureProgress(value: unknown): value is AdventureProgress {
  if (!value || typeof value !== "object") return false;
  const progress = value as Partial<AdventureProgress>;
  return (
    Number.isInteger(progress.currentGalaxy) &&
    (progress.currentGalaxy ?? 0) >= 1 &&
    (progress.currentGalaxy ?? 0) <= ADVENTURE_GALAXIES.length &&
    Number.isInteger(progress.currentLevel) &&
    (progress.currentLevel ?? 0) >= 1 &&
    (progress.currentLevel ?? 0) <= 50 &&
    Array.isArray(progress.completedLevels) &&
    progress.completedLevels.every(
      (level) => Number.isInteger(level) && level >= 1 && level <= 50,
    ) &&
    Array.isArray(progress.unlockedGalaxies) &&
    progress.unlockedGalaxies.every(
      (galaxy) =>
        Number.isInteger(galaxy) &&
        galaxy >= 1 &&
        galaxy <= ADVENTURE_GALAXIES.length,
    ) &&
    !!progress.highestStars &&
    typeof progress.highestStars === "object" &&
    Object.entries(progress.highestStars).every(
      ([level, stars]) =>
        Number.isInteger(Number(level)) &&
        Number(level) >= 1 &&
        Number(level) <= 50 &&
        Number.isInteger(stars) &&
        stars >= 1 &&
        stars <= 3,
    )
  );
}

export async function loadAdventureProgress(): Promise<AdventureProgress> {
  const stored = await storage.getItem(ADVENTURE_PROGRESS_KEY);
  if (stored === null) return createInitialAdventureProgress();

  let parsed: unknown;
  try {
    parsed = JSON.parse(stored);
  } catch (error) {
    throw new Error("Saved Adventure progress could not be read.", {
      cause: error,
    });
  }
  if (!isAdventureProgress(parsed)) {
    throw new Error("Saved Adventure progress is invalid.");
  }
  return parsed;
}

export async function completeAdventureLevel(
  level: number,
  stars: number,
): Promise<{ progress: AdventureProgress; coins: number; firstCompletion: boolean }> {
  if (!Number.isInteger(level) || level < 1 || level > 50) {
    throw new RangeError("Adventure level must be between 1 and 50.");
  }
  if (!Number.isInteger(stars) || stars < 1 || stars > 3) {
    throw new RangeError("Adventure stars must be between 1 and 3.");
  }

  const current = await loadAdventureProgress();
  if (!isAdventureLevelUnlocked(current, level)) {
    throw new Error("Adventure level is still locked.");
  }
  const firstCompletion = !current.completedLevels.includes(level);
  const progress = updateAdventureProgress(current, level, stars);
  const coins = getAdventureReward(level, firstCompletion);
  await storage.setItem(ADVENTURE_PROGRESS_KEY, JSON.stringify(progress));
  await awardCoins(coins);
  return { progress, coins, firstCompletion };
}

export function isAdventureLevelUnlocked(
  progress: AdventureProgress,
  level: number,
) {
  return (
    Number.isInteger(level) &&
    level >= 1 &&
    level <= 50 &&
    (progress.completedLevels.includes(level) ||
      level <= progress.currentLevel)
  );
}

export function isAdventureGalaxyUnlocked(
  progress: AdventureProgress,
  galaxyId: number,
) {
  const galaxy = ADVENTURE_GALAXIES.find((entry) => entry.id === galaxyId);
  return !!galaxy && progress.unlockedGalaxies.includes(galaxy.id);
}

export function getCurrentAdventureGalaxy(progress: AdventureProgress) {
  return getAdventureGalaxyForLevel(progress.currentLevel);
}
