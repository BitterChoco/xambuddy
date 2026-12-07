/** Pure combat helpers and power-up operations for the survival mode. */

import { getBuddyBonus } from "@/game/character/buddy/buddy-catalog";
import {
  getWeaponAssets,
  type WeaponId,
} from "@/game/character/weapon/weapon-catalog";
import type { TowerRecord } from "@/game/character/tower/tower-catalog";
import {
  applyEnemyHit,
  getEnemyScoreReward,
  isInsideArenaFence,
  makeEnemyDeathEffect,
} from "@/game/character/enemy/enemy-system";
import {
  GRENADE_BLAST_RADIUS,
  GRENADE_DAMAGE,
  GRENADE_SPEED,
  getHeroBaseDamage,
  NORMAL_FIRE_COOLDOWN,
  PLAYER_BASE_DAMAGE,
  RAPID_FIRE_COOLDOWN,
  SPEED_BOOST_MULTIPLIER,
} from "@/game/modes/survival/survival-config";
import type {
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

type StatusBonuses = {
  burn?: number;
  duration?: number;
  freeze?: number;
  poison?: number;
  slow?: number;
};

export const TOWER_EFFECT_TICK_INTERVAL = 0.5;

function applyStatusBonuses(
  enemy: Enemy,
  bonuses: StatusBonuses,
  tickInterval = 1,
) {
  const duration = Math.max(0, bonuses.duration ?? 0);
  if (duration === 0) return enemy;

  const statusEffects = { ...enemy.statusEffects };
  if ((bonuses.burn ?? 0) > 0) {
    const existingEffect = statusEffects.burn;
    statusEffects.burn = {
      remaining: Math.max(existingEffect?.remaining ?? 0, duration),
      damagePerSecond: bonuses.burn ?? 0,
      tickInterval,
      tickTimer:
        existingEffect?.tickInterval === tickInterval
          ? existingEffect.tickTimer
          : tickInterval,
    };
  }
  if ((bonuses.poison ?? 0) > 0) {
    const existingEffect = statusEffects.poison;
    statusEffects.poison = {
      remaining: Math.max(existingEffect?.remaining ?? 0, duration),
      damagePerSecond: bonuses.poison ?? 0,
      tickInterval,
      tickTimer:
        existingEffect?.tickInterval === tickInterval
          ? existingEffect.tickTimer
          : tickInterval,
    };
  }
  if (bonuses.freeze !== undefined) {
    statusEffects.freeze = {
      remaining: Math.max(statusEffects.freeze?.remaining ?? 0, duration),
    };
  }
  if ((bonuses.slow ?? 0) > 0) {
    statusEffects.slow = {
      remaining: Math.max(statusEffects.slow?.remaining ?? 0, duration),
      speedReduction: bonuses.slow ?? 0,
    };
  }

  return { ...enemy, statusEffects };
}

export function applyWeaponStatusEffects(enemy: Enemy, weaponId: WeaponId) {
  return applyStatusBonuses(enemy, getWeaponAssets(weaponId).bonuses);
}

export function applyTowerStatusEffects(
  enemy: Enemy,
  tower: TowerRecord,
  includeFreeze = true,
) {
  const { burn, freeze, poison, slow } = tower.bonuses;
  if (
    (burn ?? 0) <= 0 &&
    (poison ?? 0) <= 0 &&
    (slow ?? 0) <= 0 &&
    (!includeFreeze || freeze === undefined)
  ) {
    return enemy;
  }
  const bonuses = includeFreeze
    ? tower.bonuses
    : { ...tower.bonuses, freeze: undefined };
  const bonusesPerSecond = {
    ...bonuses,
    burn:
      (bonuses.burn ?? 0) / TOWER_EFFECT_TICK_INTERVAL,
    poison:
      (bonuses.poison ?? 0) / TOWER_EFFECT_TICK_INTERVAL,
  };
  return applyStatusBonuses(
    enemy,
    bonusesPerSecond,
    TOWER_EFFECT_TICK_INTERVAL,
  );
}

export function advanceEnemyStatusEffects(enemies: Enemy[], delta: number) {
  const damageNumbers: DamageNumber[] = [];
  const nextEnemies = enemies.map((enemy) => {
    let enemyWithCooldowns = enemy;
    if (enemy.towerFreezeCooldowns) {
      const towerFreezeCooldowns = Object.entries(
        enemy.towerFreezeCooldowns,
      ).reduce<Record<string, number>>((cooldowns, [towerId, remaining]) => {
        const nextRemaining = remaining - delta;
        if (nextRemaining > 0) cooldowns[towerId] = nextRemaining;
        return cooldowns;
      }, {});
      enemyWithCooldowns = {
        ...enemy,
        towerFreezeCooldowns:
          Object.keys(towerFreezeCooldowns).length > 0
            ? towerFreezeCooldowns
            : undefined,
      };
    }

    const currentEffects = enemy.statusEffects;
    if (!currentEffects) return enemyWithCooldowns;

    let health = enemy.health;
    let tookStatusDamage = false;
    const statusEffects = { ...currentEffects };
    for (const kind of ["burn", "poison"] as const) {
      const effect = currentEffects[kind];
      if (!effect) continue;

      const tickInterval = effect.tickInterval ?? 1;
      let tickTimer =
        effect.tickTimer - Math.min(delta, Math.max(0, effect.remaining));
      while (tickTimer <= 0) {
        const tickDamage = effect.damagePerSecond * tickInterval;
        health -= tickDamage;
        tookStatusDamage = true;
        damageNumbers.push({
          id: Date.now() + Math.random(),
          x: enemy.x + (Math.random() - 0.5) * enemy.radius * 0.6,
          y: enemy.y + (Math.random() - 0.5) * enemy.radius * 0.6,
          amount: tickDamage,
          life: 0.75,
          target: "enemy",
        });
        tickTimer += tickInterval;
      }

      const remaining = Math.max(0, effect.remaining - delta);
      if (remaining > 0) {
        statusEffects[kind] = { ...effect, remaining, tickTimer };
      } else {
        delete statusEffects[kind];
      }
    }

    if (currentEffects.freeze) {
      const remaining = Math.max(0, currentEffects.freeze.remaining - delta);
      if (remaining > 0) statusEffects.freeze = { remaining };
      else delete statusEffects.freeze;
    }
    if (currentEffects.slow) {
      const remaining = Math.max(0, currentEffects.slow.remaining - delta);
      if (remaining > 0) statusEffects.slow = { ...currentEffects.slow, remaining };
      else delete statusEffects.slow;
    }

    return {
      ...enemyWithCooldowns,
      health,
      hitFlashTimer: tookStatusDamage ? 0.32 : enemy.hitFlashTimer,
      statusEffects:
        Object.values(statusEffects).some((effect) => effect !== undefined)
          ? statusEffects
          : undefined,
    };
  });

  return { enemies: nextEnemies, damageNumbers };
}

export function advanceGrenadeProjectiles(
  projectiles: GrenadeProjectile[],
  enemies: Enemy[],
  delta: number,
  getDamage: (
    playerId: GrenadeProjectile["playerId"],
  ) => number = () => GRENADE_DAMAGE,
) {
  const remainingProjectiles: GrenadeProjectile[] = [];
  const explosions: GrenadeExplosion[] = [];
  const enemyDeathEffects: EnemyDeathEffect[] = [];
  const defeatedEnemies: Enemy[] = [];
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
    const grenadeDamage = Math.round(getDamage(projectile.playerId));
    for (const enemy of nextEnemies) {
      if (enemy.health <= 0) continue;
      if (!isInsideArenaFence(enemy, enemy.radius)) continue;
      if (
        Math.hypot(enemy.x - nextProjectile.x, enemy.y - nextProjectile.y) >
        GRENADE_BLAST_RADIUS
      )
        continue;
      const hitEnemy = applyEnemyHit(enemy, nextProjectile, 210);
      enemy.health -= grenadeDamage;
      enemy.knockbackX = hitEnemy.knockbackX;
      enemy.knockbackY = hitEnemy.knockbackY;
      enemy.hitFlashTimer = hitEnemy.hitFlashTimer;
      damageNumbers.push({
        id: Date.now() + Math.random(),
        x: enemy.x,
        y: enemy.y - enemy.radius - 12,
        amount: grenadeDamage,
        life: 0.75,
        target: "enemy",
      });
      if (enemy.health <= 0) {
        score += getEnemyScoreReward(enemy);
        enemyDeathEffects.push(makeEnemyDeathEffect(enemy));
        defeatedEnemies.push(enemy);
      }
    }
  }
  return {
    projectiles: remainingProjectiles,
    enemies: nextEnemies.filter((enemy) => enemy.health > 0),
    defeatedEnemies,
    explosions,
    enemyDeathEffects,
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
      getBuddyBonus(previewPlayer.buddyId, "criticalChance") +
      (getWeaponAssets(previewPlayer.equippedWeaponId).bonuses.critical ?? 0),
    100,
  );
  const weapon = getWeaponAssets(previewPlayer.equippedWeaponId);
  const baseDamage =
    weapon.baseDamage +
    getHeroBaseDamage(previewPlayer.level) -
    PLAYER_BASE_DAMAGE;
  return [
    { label: "MAX HEALTH", value: `${Math.round(previewPlayer.maxHealth)}` },
    {
      label: "DAMAGE",
      value: `${Math.round(baseDamage * (1 + getBuddyBonus(previewPlayer.buddyId, "attack") / 100) * (1 + previewPlayer.upgrades.damagePercent / 100))}`,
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
