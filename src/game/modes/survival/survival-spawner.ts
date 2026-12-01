/** Pure enemy and consumable-drop spawning helpers for survival waves. */

import { dropConfig, type DropKind } from "@/constants/game-configuration";
import {
    makeArenaBoss,
    makeBossAddEnemy,
    makeEnemy,
} from "@/game/character/enemy/enemy-system";
import { clamp } from "@/game/modes/survival/survival-combat";
import {
    ARENA_HEIGHT,
    ARENA_WIDTH,
    BOSS_CHEST_PICKUP_DELAY_MS,
} from "@/game/modes/survival/survival-config";
import type {
    ConsumableDrop,
    Enemy,
} from "@/game/modes/survival/survival-types";

export { makeArenaBoss, makeBossAddEnemy, makeEnemy };

export function makeEnemyDrops(
  enemy: Enemy,
  existingDrops: ConsumableDrop[] = [],
): ConsumableDrop[] {
  const placedDrops: ConsumableDrop[] = [...existingDrops];
  const spawnedKinds = (Object.keys(dropConfig) as DropKind[]).filter(
    (kind) =>
      kind !== "chest" &&
      dropConfig[kind].enabled &&
      Math.random() < dropConfig[kind].dropChance,
  );
  const newDrops: ConsumableDrop[] = [];

  for (const kind of spawnedKinds) {
    const config = dropConfig[kind];
    let x = enemy.x;
    let y = enemy.y;
    let attempts = 0;
    while (
      attempts < 24 &&
      placedDrops.some(
        (drop) =>
          Math.hypot(drop.x - x, drop.y - y) <=
          (dropConfig[drop.kind].iconSize + config.iconSize) / 2 + 4,
      )
    ) {
      attempts += 1;
      const angle = ((attempts - 1) * Math.PI) / 4;
      const radius = 18 + Math.floor((attempts - 1) / 8) * 8;
      x = clamp(enemy.x + Math.cos(angle) * radius, 0, ARENA_WIDTH);
      y = clamp(enemy.y + Math.sin(angle) * radius, 0, ARENA_HEIGHT);
    }
    const nextDrop: ConsumableDrop = {
      id: Date.now() + Math.random(),
      kind,
      x,
      y,
      life: config.stayDurationSeconds + config.flickerDurationSeconds,
    };
    placedDrops.push(nextDrop);
    newDrops.push(nextDrop);
  }

  if (enemy.arenaBossId) {
    const chestConfig = dropConfig.chest;
    let x = enemy.x;
    let y = enemy.y;
    let attempts = 0;
    while (
      attempts < 24 &&
      placedDrops.some(
        (drop) =>
          Math.hypot(drop.x - x, drop.y - y) <=
          (dropConfig[drop.kind].iconSize + chestConfig.iconSize) / 2 + 4,
      )
    ) {
      attempts += 1;
      const angle = ((attempts - 1) * Math.PI) / 4;
      const radius = 18 + Math.floor((attempts - 1) / 8) * 8;
      x = clamp(enemy.x + Math.cos(angle) * radius, 0, ARENA_WIDTH);
      y = clamp(enemy.y + Math.sin(angle) * radius, 0, ARENA_HEIGHT);
    }
    newDrops.push({
      id: Date.now() + Math.random(),
      kind: "chest",
      x,
      y,
      life:
        chestConfig.stayDurationSeconds + chestConfig.flickerDurationSeconds,
      pickupAvailableAt: Date.now() + BOSS_CHEST_PICKUP_DELAY_MS,
    });
  }
  return newDrops;
}
