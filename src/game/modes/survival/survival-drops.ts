/** Item drop creation, pickup, and reward handling for survival mode. */

import { dropConfig, type DropKind } from "@/constants/game-configuration";
import { getBuddyBonus } from "@/game/character/buddy/buddy-catalog";
import {
  ARENA_FENCE_PADDING,
  ARENA_HEIGHT,
  ARENA_WIDTH,
  BOSS_CHEST_PICKUP_DELAY_MS,
  HIGH_DAMAGE_DURATION,
  RAPID_FIRE_DURATION,
  SPEED_BOOST_DURATION,
  getHeroBaseHealth,
  getHeroExperienceRequired,
} from "@/game/modes/survival/survival-config";
import { clamp } from "@/game/modes/survival/survival-math";
import type {
  ConsumableDrop,
  DamageNumber,
  Enemy,
  PlayerState,
} from "@/game/modes/survival/survival-types";

function addHeroExperience(player: PlayerState, amount: number): PlayerState {
  let level = player.level;
  let experience = player.experience + amount;
  let maxHealth = player.maxHealth;
  let health = player.health;
  const healthMultiplier =
    1 + getBuddyBonus(player.buddyId, "maxHealth") / 100;
  const maxHealthBonus =
    player.maxHealth -
    Math.round(getHeroBaseHealth(level) * healthMultiplier);

  while (experience >= getHeroExperienceRequired(level)) {
    experience -= getHeroExperienceRequired(level);
    level += 1;
    const nextMaxHealth =
      Math.round(getHeroBaseHealth(level) * healthMultiplier) +
      maxHealthBonus;
    health = Math.min(nextMaxHealth, health + nextMaxHealth - maxHealth);
    maxHealth = nextMaxHealth;
  }

  return {
    ...player,
    level,
    experience,
    maxHealth,
    health,
  };
}

export function makeEnemyDrops(
  enemy: Enemy,
  existingDrops: ConsumableDrop[] = [],
): ConsumableDrop[] {
  const placedDrops: ConsumableDrop[] = [...existingDrops];
  const spawnedKinds = (Object.keys(dropConfig) as DropKind[]).filter(
    (kind) =>
      kind === "essence" ||
      (kind !== "chest" &&
        dropConfig[kind].enabled &&
        Math.random() < dropConfig[kind].dropChance),
  );
  const newDrops: ConsumableDrop[] = [];

  for (const kind of spawnedKinds) {
    const config = dropConfig[kind];
    const minX = ARENA_FENCE_PADDING + config.iconSize / 2;
    const maxX = ARENA_WIDTH - ARENA_FENCE_PADDING - config.iconSize / 2;
    const minY = ARENA_FENCE_PADDING + config.iconSize / 2;
    const maxY = ARENA_HEIGHT - ARENA_FENCE_PADDING - config.iconSize / 2;
    let x = clamp(enemy.x, minX, maxX);
    let y = clamp(enemy.y, minY, maxY);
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
      x = clamp(enemy.x + Math.cos(angle) * radius, minX, maxX);
      y = clamp(enemy.y + Math.sin(angle) * radius, minY, maxY);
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
    const minX = ARENA_FENCE_PADDING + chestConfig.iconSize / 2;
    const maxX = ARENA_WIDTH - ARENA_FENCE_PADDING - chestConfig.iconSize / 2;
    const minY = ARENA_FENCE_PADDING + chestConfig.iconSize / 2;
    const maxY = ARENA_HEIGHT - ARENA_FENCE_PADDING - chestConfig.iconSize / 2;
    let x = clamp(enemy.x, minX, maxX);
    let y = clamp(enemy.y, minY, maxY);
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
      x = clamp(enemy.x + Math.cos(angle) * radius, minX, maxX);
      y = clamp(enemy.y + Math.sin(angle) * radius, minY, maxY);
    }
    newDrops.push({
      id: Date.now() + Math.random(),
      kind: "chest",
      x,
      y,
      life: chestConfig.stayDurationSeconds + chestConfig.flickerDurationSeconds,
      pickupAvailableAt: Date.now() + BOSS_CHEST_PICKUP_DELAY_MS,
    });
  }
  return newDrops;
}

export function advanceItemDrops(
  drops: ConsumableDrop[],
  player: PlayerState,
  delta: number,
) {
  const remainingDrops: ConsumableDrop[] = [];
  const damageNumbers: DamageNumber[] = [];
  let nextPlayer = { ...player };
  let rewardPopupTriggered = false;

  for (const drop of drops) {
    const config = dropConfig[drop.kind];
    const life = drop.kind === "chest" ? drop.life : drop.life - delta;
    if (life <= 0) continue;

    const touchingPlayer =
      !player.isDead &&
      Math.hypot(drop.x - player.x, drop.y - player.y) <= config.pickupRadius;
    if (
      touchingPlayer &&
      drop.kind === "chest" &&
      Date.now() >= (drop.pickupAvailableAt ?? 0)
    ) {
      rewardPopupTriggered = true;
      continue;
    }
    if (touchingPlayer && drop.kind === "essence") {
      const experience = dropConfig.essence.experience;
      nextPlayer = addHeroExperience(
        nextPlayer,
        experience,
      );
      damageNumbers.push({
        id: Date.now() + Math.random(),
        x: player.x,
        y: player.y - player.radius - 16,
        amount: experience,
        life: 1,
        target: "heal",
        playerId: player.id,
      });
      continue;
    }
    if (touchingPlayer && drop.kind === "heart") {
      const heartConfig = dropConfig.heart;
      if (nextPlayer.health < player.maxHealth) {
        const buddyHealAmount = Math.round(
          heartConfig.healAmount *
            (1 + getBuddyBonus(player.buddyId, "healingReceived") / 100),
        );
        const healedAmount = Math.min(
          buddyHealAmount,
          player.maxHealth - nextPlayer.health,
        );
        nextPlayer.health += healedAmount;
        damageNumbers.push({
          id: Date.now() + Math.random(),
          x: player.x,
          y: player.y - player.radius - 16,
          amount: healedAmount,
          life: heartConfig.healPopupDurationSeconds,
          target: "heal",
        });
      }
      continue;
    }
    if (touchingPlayer && drop.kind === "grenade") {
      const grenadeConfig = dropConfig.grenade;
      const gained = Math.min(
        grenadeConfig.amount,
        grenadeConfig.inventoryCap - nextPlayer.grenades,
      );
      nextPlayer.grenades = Math.min(
        grenadeConfig.inventoryCap,
        nextPlayer.grenades + gained,
      );
      damageNumbers.push({
        id: Date.now() + Math.random(),
        x: player.x,
        y: player.y - player.radius - 16,
        amount: gained,
        life: 1.2,
        target: "grenadePickup",
      });
      continue;
    }
    if (touchingPlayer && drop.kind === "medkit") {
      const medkitConfig = dropConfig.medkit;
      const gained = Math.min(
        medkitConfig.amount,
        medkitConfig.inventoryCap - nextPlayer.heals,
      );
      nextPlayer.heals = Math.min(
        medkitConfig.inventoryCap,
        nextPlayer.heals + gained,
      );
      damageNumbers.push({
        id: Date.now() + Math.random(),
        x: player.x,
        y: player.y - player.radius - 16,
        amount: gained,
        life: 1.2,
        target: "medkitPickup",
      });
      continue;
    }
    if (touchingPlayer && drop.kind === "boots") {
      nextPlayer.speedBoostTimer = SPEED_BOOST_DURATION;
      damageNumbers.push({
        id: Date.now() + Math.random(),
        x: player.x,
        y: player.y - player.radius - 16,
        amount: 1,
        life: 1.2,
        target: "speedPickup",
      });
      continue;
    }
    if (touchingPlayer && drop.kind === "rapidFire") {
      nextPlayer.rapidFireTimer = RAPID_FIRE_DURATION;
      damageNumbers.push({
        id: Date.now() + Math.random(),
        x: player.x,
        y: player.y - player.radius - 16,
        amount: 1,
        life: 1.2,
        target: "rapidFirePickup",
      });
      continue;
    }
    if (touchingPlayer && drop.kind === "highDamage") {
      nextPlayer.highDamageTimer = HIGH_DAMAGE_DURATION;
      damageNumbers.push({
        id: Date.now() + Math.random(),
        x: player.x,
        y: player.y - player.radius - 16,
        amount: 1,
        life: 1.2,
        target: "highDamagePickup",
      });
      continue;
    }
    remainingDrops.push({ ...drop, life });
  }
  return {
    drops: remainingDrops,
    player: nextPlayer,
    damageNumbers,
    rewardPopupTriggered,
  };
}
