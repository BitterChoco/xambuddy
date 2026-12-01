/** Pure combat helpers and power-up operations for the survival mode. */

import { dropConfig } from "@/constants/game-configuration";
import { getBuddyBonus } from "@/game/character/buddy/buddy-catalog";
import {
  applyEnemyHit,
  getEnemyScoreReward,
  makeEnemyDeathEffect,
} from "@/game/character/enemy/enemy-system";
import {
  GRENADE_BLAST_RADIUS,
  GRENADE_DAMAGE,
  GRENADE_SPEED,
  HIGH_DAMAGE_DURATION,
  NORMAL_FIRE_COOLDOWN,
  RAPID_FIRE_COOLDOWN,
  RAPID_FIRE_DURATION,
  SPEED_BOOST_DURATION,
  SPEED_BOOST_MULTIPLIER,
} from "@/game/modes/survival/survival-config";
import { makeEnemyDrops } from "@/game/modes/survival/survival-spawner";
import type {
  ConsumableDrop,
  DamageNumber,
  Enemy,
  EnemyDeathEffect,
  GrenadeExplosion,
  GrenadeProjectile,
  PlayerState,
  PowerUpChoice,
  PowerUpId,
  Vector,
} from "@/game/modes/survival/survival-types";

export function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export function normalize(vector: Vector): Vector {
  const length = Math.hypot(vector.x, vector.y) || 1;
  return { x: vector.x / length, y: vector.y / length };
}

export type ActiveBuffKind = "speed" | "rapidFire" | "highDamage";
export type ActiveBuff = { kind: ActiveBuffKind; remaining: number };

export function getActiveBuffs(player: PlayerState): ActiveBuff[] {
  return [
    { kind: "speed" as const, remaining: player.speedBoostTimer },
    { kind: "rapidFire" as const, remaining: player.rapidFireTimer },
    { kind: "highDamage" as const, remaining: player.highDamageTimer },
  ]
    .filter((buff) => buff.remaining > 0)
    .sort((a, b) => a.remaining - b.remaining);
}

export function applyPowerUp(
  player: PlayerState,
  powerUp: PowerUpChoice,
): PlayerState {
  if (powerUp.id === "maxHealth") {
    return {
      ...player,
      maxHealth: player.maxHealth + powerUp.amount,
      health: Math.min(
        player.maxHealth + powerUp.amount,
        player.health + powerUp.amount,
      ),
    };
  }
  return {
    ...player,
    upgrades: {
      ...player.upgrades,
      [powerUp.id]: player.upgrades[powerUp.id] + powerUp.amount,
    },
  };
}

export function getPowerUpBonusText(powerUp: PowerUpChoice) {
  switch (powerUp.id) {
    case "damagePercent":
    case "fireRatePercent":
    case "moveSpeedPercent":
    case "defensePercent":
    case "criticalChancePercent":
      return `+${powerUp.amount}%`;
    case "maxHealth":
      return `+${powerUp.amount} max health`;
  }
}

export function createPowerUpChoices(): PowerUpChoice[] {
  const powerUps: Omit<PowerUpChoice, "amount">[] = [
    {
      id: "damagePercent",
      name: "Heavy Hitter",
      description: "Increase gun and orb damage.",
    },
    {
      id: "fireRatePercent",
      name: "Rapid Trigger",
      description: "Fire weapons more frequently.",
    },
    {
      id: "maxHealth",
      name: "Vitality",
      description: "Increase maximum health and restore the same amount.",
    },
    {
      id: "moveSpeedPercent",
      name: "Fleet Footed",
      description: "Move faster around the arena.",
    },
    {
      id: "defensePercent",
      name: "Thorn Guard",
      description: "Reduce damage received.",
    },
    {
      id: "criticalChancePercent",
      name: "Lucky Strike",
      description: "Increase critical hit chance.",
    },
  ];
  const amounts: Record<PowerUpId, number> = {
    damagePercent: 15,
    fireRatePercent: 12,
    maxHealth: 20,
    moveSpeedPercent: 10,
    defensePercent: 10,
    criticalChancePercent: 8,
  };
  const shuffled = [...powerUps];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [
      shuffled[swapIndex],
      shuffled[index],
    ];
  }
  return shuffled
    .slice(0, 2)
    .map((powerUp) => ({ ...powerUp, amount: amounts[powerUp.id] }));
}

export function getEffectivePlayerSpeed(player: PlayerState) {
  return (
    player.speed *
    (1 + getBuddyBonus(player.buddyId, "moveSpeed") / 100) *
    (1 + player.upgrades.moveSpeedPercent / 100) *
    (player.speedBoostTimer > 0 ? SPEED_BOOST_MULTIPLIER : 1)
  );
}

export function getEffectiveFireCooldown(player: PlayerState) {
  const baseCooldown =
    player.rapidFireTimer > 0 ? RAPID_FIRE_COOLDOWN : NORMAL_FIRE_COOLDOWN;
  return (
    baseCooldown /
    (1 +
      getBuddyBonus(player.buddyId, "attackSpeed") / 100 +
      player.upgrades.fireRatePercent / 100)
  );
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

export function advanceGrenadeProjectiles(
  projectiles: GrenadeProjectile[],
  enemies: Enemy[],
  delta: number,
) {
  const remainingProjectiles: GrenadeProjectile[] = [];
  const explosions: GrenadeExplosion[] = [];
  const enemyDeathEffects: EnemyDeathEffect[] = [];
  const itemDrops: ConsumableDrop[] = [];
  const damageNumbers: DamageNumber[] = [];
  const nextEnemies = enemies.map((enemy) => ({ ...enemy }));
  let score = 0;

  for (const projectile of projectiles) {
    const nextProjectile = {
      ...projectile,
      x: projectile.x + projectile.vx * GRENADE_SPEED * delta,
      y: projectile.y + projectile.vy * GRENADE_SPEED * delta,
      fuse: projectile.fuse - delta,
      elapsed: projectile.elapsed + delta,
    };
    if (nextProjectile.fuse > 0) {
      remainingProjectiles.push(nextProjectile);
      continue;
    }
    explosions.push({
      id: projectile.id,
      playerId: projectile.playerId,
      x: nextProjectile.x,
      y: nextProjectile.y,
      radius: GRENADE_BLAST_RADIUS,
      life: 0.3,
    });
    for (const enemy of nextEnemies) {
      if (enemy.health <= 0) continue;
      if (
        Math.hypot(enemy.x - nextProjectile.x, enemy.y - nextProjectile.y) >
        GRENADE_BLAST_RADIUS
      )
        continue;
      const hitEnemy = applyEnemyHit(enemy, nextProjectile, 420);
      enemy.health -= GRENADE_DAMAGE;
      enemy.knockbackX = hitEnemy.knockbackX;
      enemy.knockbackY = hitEnemy.knockbackY;
      enemy.hitFlashTimer = hitEnemy.hitFlashTimer;
      damageNumbers.push({
        id: Date.now() + Math.random(),
        x: enemy.x,
        y: enemy.y - enemy.radius - 12,
        amount: GRENADE_DAMAGE,
        life: 0.75,
        target: "enemy",
      });
      if (enemy.health <= 0) {
        score += getEnemyScoreReward(enemy);
        enemyDeathEffects.push(makeEnemyDeathEffect(enemy));
        itemDrops.push(...makeEnemyDrops(enemy, itemDrops));
      }
    }
  }
  return {
    projectiles: remainingProjectiles,
    enemies: nextEnemies.filter((enemy) => enemy.health > 0),
    explosions,
    enemyDeathEffects,
    itemDrops,
    damageNumbers,
    score,
  };
}

export function getPowerUpStatBonus(
  player: PlayerState,
  powerUp: PowerUpChoice,
  statLabel: string,
) {
  const affectedStat: Record<PowerUpId, string> = {
    maxHealth: "MAX HEALTH",
    damagePercent: "DAMAGE",
    fireRatePercent: "FIRE RATE",
    moveSpeedPercent: "SPEED",
    defensePercent: "DEFENSE",
    criticalChancePercent: "CRIT",
  };
  if (affectedStat[powerUp.id] !== statLabel) return "—";
  if (powerUp.id === "maxHealth")
    return `+${Math.round((powerUp.amount / player.maxHealth) * 100)}%`;
  if (powerUp.id === "defensePercent") return `+${powerUp.amount}`;
  return `+${powerUp.amount}%`;
}

export function getPreviewStats(
  player: PlayerState,
  powerUp: PowerUpChoice | null,
) {
  const previewPlayer = powerUp ? applyPowerUp(player, powerUp) : player;
  const defensePercent = Math.min(
    previewPlayer.upgrades.defensePercent +
      getBuddyBonus(previewPlayer.buddyId, "defense"),
    100,
  );
  const criticalChancePercent = Math.min(
    previewPlayer.upgrades.criticalChancePercent +
      getBuddyBonus(previewPlayer.buddyId, "criticalChance"),
    100,
  );
  return [
    { label: "MAX HEALTH", value: `${Math.round(previewPlayer.maxHealth)}` },
    {
      label: "DAMAGE",
      value: `${Math.round(20 * (1 + getBuddyBonus(previewPlayer.buddyId, "attack") / 100) * (1 + previewPlayer.upgrades.damagePercent / 100))}`,
    },
    {
      label: "FIRE RATE",
      value: `${(1 / getEffectiveFireCooldown(previewPlayer)).toFixed(1)}/s`,
    },
    {
      label: "SPEED",
      value: `${Math.round(getEffectivePlayerSpeed(previewPlayer))}`,
    },
    { label: "DEFENSE", value: `${Math.round(defensePercent)}` },
    { label: "CRIT", value: `${Math.round(criticalChancePercent)}%` },
  ];
}
