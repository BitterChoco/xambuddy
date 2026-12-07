/**
 * Shared arena enemy definitions, boss state, wave helpers, spawn rules, and combat vectors.
 * It supplies enemy configuration and runtime helpers to the main game component.
 */

import type { WeaponId } from "@/game/character/weapon/weapon-catalog";
import type { EnemyStatusEffects } from "@/game/modes/survival/survival-types";
import { getSegmentCircleEntryTime } from "@/game/modes/survival/survival-math";
import { getRemoteAssetSource, hasRemoteAsset } from "@/services/assets";

export type Vector = { x: number; y: number };
export type ShieldTowerObstacle = {
  id: number;
  x: number;
  y: number;
  range: number;
  shieldRemaining: number;
};
export type EnemyTowerTarget = { x: number; y: number };
export type TowerCollisionTarget = {
  id: number;
  x: number;
  y: number;
  radius: number;
};
export const TOWER_HUNTER_ATTACK_RADIUS = 20;
export const TOWER_HUNTER_SPAWN_CHANCE = 0.1;

export type Enemy = {
  id: number;
  imageAsset: string;
  x: number;
  y: number;
  radius: number;
  health: number;
  maxHealth: number;
  speed: number;
  damage: number;
  color: string;
  isBoss: boolean;
  isTowerHunter?: boolean;
  level?: number;
  bulletImpactTimer?: number;
  bulletImpactWeaponId?: WeaponId;
  isBossAdd?: boolean;
  arenaBossId?: string;
  repositionTimer?: number;
  repositionTarget?: Vector | null;
  scoreReward?: number;
  hitFlashTimer?: number;
  knockbackX?: number;
  knockbackY?: number;
  towerShieldDamagePopupTimer?: number;
  towerShieldDamagePopupAmount?: number;
  statusEffects?: EnemyStatusEffects;
  towerFreezeCooldowns?: Record<string, number>;
};

export type EnemyDeathEffect = {
  id: number;
  imageAsset: string;
  x: number;
  y: number;
  radius: number;
  life: number;
  isArenaBoss: boolean;
};

export type ArenaSide = "top" | "right" | "bottom" | "left";
export type BossAddSpawnSide = ArenaSide | null;

export type ArenaBossPattern = "artillery" | "charger";
export type BossPhase = "idle" | "warning" | "entrance" | "active";
export type BossAttackPhase = "cooldown" | "telegraph" | "dash";

export type ArenaBossConfig = {
  id: string;
  name: string;
  pattern: ArenaBossPattern;
  color: string;
  fallbackIcon: string;
  imageAsset: string | null;
  health: number;
  contactDamage: number;
  projectileDamage: number;
  areaDamage: number;
  dashDamage: number;
  scoreReward: number;
};

export type BossProjectile = {
  id: number;
  x: number;
  y: number;
  target: Vector;
  vx: number;
  vy: number;
  speed: number;
  radius: number;
  damage: number;
  life: number;
  color: string;
  sourceX?: number;
  sourceY?: number;
  sourceRadius?: number;
};

export type BossAreaEffect = {
  id: number;
  x: number;
  y: number;
  radius: number;
  life: number;
};

export type EnemyTarget = {
  id: "host" | "join";
  x: number;
  y: number;
  radius: number;
  buddyId: string;
};

export type BossAttackState = {
  phase: BossPhase;
  phaseTimer: number;
  entrancePoint: Vector | null;
  configId: string | null;
  name: string;
  health: number;
  healthMax: number;
  attackPhase: BossAttackPhase;
  attackTimer: number;
  telegraphTarget: Vector | null;
  dashDirection: Vector | null;
  dashHasHit: boolean;
  projectiles: BossProjectile[];
  areaEffects: BossAreaEffect[];
};

export type ConsumableDropConfig = {
  stayDurationSeconds: number;
  flickerDurationSeconds: number;
  flickerIntervalSeconds: number;
  pickupRadius: number;
  iconSize: number;
};

export const ARENA_WIDTH = 640;
export const ARENA_HEIGHT = 360;
export const ARENA_FENCE_PADDING = 36;
export const MAX_ACTIVE_ENEMIES = 18;
export const WAVES_PER_ARENA = 10;
export const BOSS_WARNING_DURATION = 5;
export const BOSS_ENTRANCE_DURATION = 2.8;
export const BOSS_REPOSITION_INTERVAL = 5;
export const BOSS_REPOSITION_SPEED = 50;
export const BOSS_CHEST_LIFETIME = 600;
export const BOSS_ATTACK_TELEGRAPH_DURATION = 1.35;
export const BOSS_DASH_DURATION = 0.72;
export const BOSS_DASH_SPEED = 120;
export const BOSS_AREA_RADIUS = 74;
const ARENA_BOSS_RADIUS = 54;
export const NORMAL_ENEMY_RADIUS = 18;

export function isInsideArenaFence(position: Vector, radius = 0) {
  return (
    position.x - radius >= ARENA_FENCE_PADDING &&
    position.x + radius <= ARENA_WIDTH - ARENA_FENCE_PADDING &&
    position.y - radius >= ARENA_FENCE_PADDING &&
    position.y + radius <= ARENA_HEIGHT - ARENA_FENCE_PADDING
  );
}

export const BOSS_CHEST_CONFIG: ConsumableDropConfig = {
  stayDurationSeconds: BOSS_CHEST_LIFETIME,
  flickerDurationSeconds: 0,
  flickerIntervalSeconds: 0.4,
  pickupRadius: 34,
  iconSize: 42,
};

const ENEMY_IMAGE_ASSETS = {
  weak: ["game/enemy/enemy_1-1.png", "game/enemy/enemy_1-2.png"],
  small: ["game/enemy/enemy_1-1.png", "game/enemy/enemy_1-2.png"],
  elite: ["game/enemy/enemy_2-1.png", "game/enemy/enemy_2-2.png"],
  boss: [
    "game/enemy/enemy_3-1.png",
    "game/enemy/enemy_3-2.png",
    "game/enemy/enemy_3-3.png",
  ],
};

export const BOSS_CONFIGS: ArenaBossConfig[] = [
  {
    id: "thorn-titan",
    name: "Thorn Titan",
    pattern: "artillery",
    color: "#fb7185",
    fallbackIcon: "♛",
    imageAsset: null,
    health: 5000,
    contactDamage: 18,
    projectileDamage: 38,
    areaDamage: 46,
    dashDamage: 0,
    scoreReward: 1500,
  },
  {
    id: "bloom-beast",
    name: "Bloom Beast",
    pattern: "charger",
    color: "#c084fc",
    fallbackIcon: "✿",
    imageAsset: null,
    health: 8000,
    contactDamage: 14,
    projectileDamage: 0,
    areaDamage: 0,
    dashDamage: 58,
    scoreReward: 1800,
  },
];

export const ENEMY_HEALTH_PER_LEVEL = 0.25;
export const ENEMY_DEATH_FADE_DURATION = 2.5;

export function clampEnemyValue(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function constrainEnemyMovement(
  current: Vector,
  proposed: Vector,
  radius: number,
  allowEntryFromOutside = false,
): Vector {
  const constrainAxis = (
    currentValue: number,
    proposedValue: number,
    min: number,
    max: number,
  ) => {
    if (allowEntryFromOutside && currentValue < min) {
      return Math.min(max, Math.max(currentValue, proposedValue));
    }
    if (allowEntryFromOutside && currentValue > max) {
      return Math.max(min, Math.min(currentValue, proposedValue));
    }
    return clampEnemyValue(proposedValue, min, max);
  };

  return {
    x: constrainAxis(
      current.x,
      proposed.x,
      ARENA_FENCE_PADDING + radius,
      ARENA_WIDTH - ARENA_FENCE_PADDING - radius,
    ),
    y: constrainAxis(
      current.y,
      proposed.y,
      ARENA_FENCE_PADDING + radius,
      ARENA_HEIGHT - ARENA_FENCE_PADDING - radius,
    ),
  };
}

export function normalizeEnemyVector(vector: Vector): Vector {
  const length = Math.hypot(vector.x, vector.y) || 1;
  return { x: vector.x / length, y: vector.y / length };
}

export function getWaveEnemyCount(wave: number) {
  return 4 + wave;
}

export function createBossEntrancePoint(): Vector {
  const side = Math.floor(Math.random() * 4);
  const inset = 42;
  if (side === 0 || side === 2) {
    return {
      x: side === 0 ? inset : ARENA_WIDTH - inset,
      y: 58 + Math.random() * (ARENA_HEIGHT - 116),
    };
  }
  return {
    x: 58 + Math.random() * (ARENA_WIDTH - 116),
    y: side === 1 ? inset : ARENA_HEIGHT - inset,
  };
}

export function createArtilleryBossPosition(currentPosition: Vector): Vector {
  let nextPosition = currentPosition;
  for (let attempt = 0; attempt < 8; attempt += 1) {
    nextPosition = {
      x: 90 + Math.random() * (ARENA_WIDTH - 180),
      y: 120 + Math.random() * (ARENA_HEIGHT - 160),
    };
    if (
      Math.hypot(
        nextPosition.x - currentPosition.x,
        nextPosition.y - currentPosition.y,
      ) >= 100
    ) {
      break;
    }
  }
  return nextPosition;
}

export function getArenaBossForWave(wave: number): ArenaBossConfig {
  const encounterIndex = Math.max(0, Math.floor(wave / WAVES_PER_ARENA) - 1);
  return BOSS_CONFIGS[encounterIndex % BOSS_CONFIGS.length];
}

export function getArenaBossById(id: string | null | undefined) {
  return BOSS_CONFIGS.find((boss) => boss.id === id);
}

function getRandomEnemyImageAsset(kind: keyof typeof ENEMY_IMAGE_ASSETS) {
  const assets = ENEMY_IMAGE_ASSETS[kind];
  const availableAssets = assets.filter(hasRemoteAsset);
  const candidates = availableAssets.length ? availableAssets : assets;
  return candidates[Math.floor(Math.random() * candidates.length)];
}

export function getEnemyImageSource(enemy: Enemy) {
  return getRemoteAssetSource(enemy.imageAsset);
}

export function getEnemyFacing(enemy: Enemy, target: { x: number } | null) {
  if (!target) return 1;
  return enemy.x < target.x ? 1 : -1;
}

export function getEnemyScoreReward(enemy: Enemy) {
  return enemy.scoreReward ?? (enemy.isBoss ? 50 : 10);
}

export function applyEnemyHit(enemy: Enemy, source: Vector, strength = 130) {
  const directionX = enemy.x - source.x;
  const directionY = enemy.y - source.y;
  const distance = Math.hypot(directionX, directionY) || 1;
  return {
    ...enemy,
    hitFlashTimer: 0.32,
    knockbackX: (enemy.knockbackX ?? 0) + (directionX / distance) * strength,
    knockbackY: (enemy.knockbackY ?? 0) + (directionY / distance) * strength,
  };
}

export function makeEnemy(
  wave: number,
  id: number,
  options: { towerHunter?: boolean } = {},
): Enemy {
  const isTowerHunter = options.towerHunter ?? false;
  const isBoss =
    !isTowerHunter && wave > 1 && wave % 3 === 0 && Math.random() > 0.6;
  const bossBonus = isBoss ? 2.8 : 1;
  const level = getEnemyLevel(wave);
  const levelHealthMultiplier = 1 + (level - 1) * ENEMY_HEALTH_PER_LEVEL;
  const radius = isBoss ? 34 : isTowerHunter ? 24 : NORMAL_ENEMY_RADIUS;
  const side = Math.floor(Math.random() * 4);
  let x = 0;
  let y = 0;

  switch (side) {
    case 0:
      x = Math.random() * ARENA_WIDTH;
      y = -radius;
      break;
    case 1:
      x = ARENA_WIDTH + radius;
      y = Math.random() * ARENA_HEIGHT;
      break;
    case 2:
      x = Math.random() * ARENA_WIDTH;
      y = ARENA_HEIGHT + radius;
      break;
    default:
      x = -radius;
      y = Math.random() * ARENA_HEIGHT;
      break;
  }

  return {
    id,
    imageAsset: getRandomEnemyImageAsset(
      isBoss || isTowerHunter ? "elite" : "weak",
    ),
    x,
    y,
    radius,
    health:
      (isBoss ? 140 : isTowerHunter ? 90 : 28) *
      bossBonus *
      levelHealthMultiplier,
    maxHealth:
      (isBoss ? 140 : isTowerHunter ? 90 : 28) *
      bossBonus *
      levelHealthMultiplier,
    speed: (isBoss ? 18 : isTowerHunter ? 26 : 30) * bossBonus,
    damage: isBoss ? 14 : isTowerHunter ? 18 : 8,
    color: isBoss ? "#f97316" : isTowerHunter ? "#c084fc" : "#34d399",
    isBoss,
    isTowerHunter,
    level,
    ...(isTowerHunter ? { scoreReward: 30 } : {}),
  };
}

export function makeBossAddEnemy(side: BossAddSpawnSide, wave: number): Enemy {
  const enemy = makeEnemy(1, Date.now() + Math.random());
  const level = getEnemyLevel(wave);
  const levelHealthMultiplier = 1 + (level - 1) * ENEMY_HEALTH_PER_LEVEL;
  enemy.level = level;
  enemy.health *= levelHealthMultiplier;
  enemy.maxHealth *= levelHealthMultiplier;
  enemy.isBossAdd = true;
  const minX = enemy.radius;
  const maxX = ARENA_WIDTH - enemy.radius;
  const minY = enemy.radius;
  const maxY = ARENA_HEIGHT - enemy.radius;
  switch (side) {
    case "top":
      enemy.x = minX + Math.random() * (maxX - minX);
      enemy.y = minY;
      break;
    case "right":
      enemy.x = maxX;
      enemy.y = minY + Math.random() * (maxY - minY);
      break;
    case "bottom":
      enemy.x = minX + Math.random() * (maxX - minX);
      enemy.y = maxY;
      break;
    case "left":
      enemy.x = minX;
      enemy.y = minY + Math.random() * (maxY - minY);
      break;
    case null:
      break;
  }
  return enemy;
}

export function makeArenaBoss(
  config: ArenaBossConfig,
  wave: number,
  sideOrEntrance: ArenaSide | Vector,
): Enemy {
  const entrancePoint =
    typeof sideOrEntrance === "string"
      ? getBossEntryStart(sideOrEntrance, ARENA_BOSS_RADIUS)
      : sideOrEntrance;
  const encounterNumber = Math.max(1, Math.floor(wave / WAVES_PER_ARENA));
  const health = config.health + (encounterNumber - 1) * 250;
  return {
    id: Date.now() + Math.random(),
    imageAsset: getRandomEnemyImageAsset("boss"),
    x: entrancePoint.x,
    y: entrancePoint.y,
    radius: ARENA_BOSS_RADIUS,
    health,
    maxHealth: health,
    speed: 0,
    damage: config.contactDamage,
    color: config.color,
    isBoss: true,
    arenaBossId: config.id,
    repositionTimer: BOSS_REPOSITION_INTERVAL,
    repositionTarget: null,
    scoreReward: config.scoreReward,
  };
}

export function distanceToSegment(point: Vector, start: Vector, end: Vector) {
  const segmentX = end.x - start.x;
  const segmentY = end.y - start.y;
  const lengthSquared = segmentX * segmentX + segmentY * segmentY;
  const t =
    lengthSquared === 0
      ? 0
      : clampEnemyValue(
          ((point.x - start.x) * segmentX + (point.y - start.y) * segmentY) /
            lengthSquared,
          0,
          1,
        );
  return Math.hypot(
    point.x - (start.x + t * segmentX),
    point.y - (start.y + t * segmentY),
  );
}

export function advanceEnemyPositions({
  enemies,
  livingPlayers,
  towerTargets,
  delta,
  collisionScale,
  bossPhase,
  previousBossPhase,
  bossPhaseTimer,
  bossAttackPhase,
  bossDashDirection,
  bossDashTarget,
  bossDashHasHit,
  bossEntrancePoint,
  bossEntranceRestPoint,
  entranceWiggleAmplitude,
  timestamp,
  artilleryWiggleAmplitude,
  getDefenseMultiplier,
}: {
  enemies: Enemy[];
  livingPlayers: EnemyTarget[];
  towerTargets: EnemyTowerTarget[];
  delta: number;
  collisionScale: number;
  bossPhase: BossPhase;
  previousBossPhase: BossPhase;
  bossPhaseTimer: number;
  bossAttackPhase: BossAttackPhase;
  bossDashDirection: Vector | null;
  bossDashTarget: Vector | null;
  bossDashHasHit: boolean;
  bossEntrancePoint: Vector | null;
  bossEntranceRestPoint?: Vector;
  entranceWiggleAmplitude?: number;
  timestamp?: number;
  artilleryWiggleAmplitude?: number;
  getDefenseMultiplier: (buddyId: string) => number;
}) {
  let dashHasHit = bossDashHasHit;
  let bossDamageHost = 0;
  let bossDamageJoin = 0;

  const nextEnemies = enemies.map((enemy) => {
    const knockbackX = enemy.knockbackX ?? 0;
    const knockbackY = enemy.knockbackY ?? 0;
    const knockbackDecay = Math.exp(-8 * delta);
    const hitMotion = {
      knockbackX: knockbackX * knockbackDecay,
      knockbackY: knockbackY * knockbackDecay,
      hitFlashTimer: Math.max(0, (enemy.hitFlashTimer ?? 0) - delta),
      bulletImpactTimer: Math.max(0, (enemy.bulletImpactTimer ?? 0) - delta),
    };
    const applyHitMotion = (
      nextEnemy: Enemy,
      allowEntryFromOutside = false,
    ): Enemy => {
      const x = nextEnemy.x + knockbackX * delta;
      const y = nextEnemy.y + knockbackY * delta;
      const position = constrainEnemyMovement(
        enemy,
        { x, y },
        enemy.radius,
        allowEntryFromOutside,
      );
      return {
        ...nextEnemy,
        ...position,
        ...hitMotion,
      };
    };

    if (enemy.arenaBossId) {
      const arenaBossConfig = getArenaBossById(enemy.arenaBossId);
      if ((enemy.statusEffects?.freeze?.remaining ?? 0) > 0) {
        return { ...enemy, ...hitMotion };
      }
      const speedReduction =
        (enemy.statusEffects?.slow?.remaining ?? 0) > 0
          ? (enemy.statusEffects?.slow?.speedReduction ?? 0)
          : 0;
      if (previousBossPhase === "entrance" && bossEntrancePoint) {
        const progress = clampEnemyValue(
          1 - bossPhaseTimer / BOSS_ENTRANCE_DURATION,
          0,
          1,
        );
        const restPoint = bossEntranceRestPoint ?? {
          x: ARENA_WIDTH / 2,
          y: arenaBossConfig?.pattern === "artillery" ? 132 : 58,
        };
        const wiggle =
          Math.sin((BOSS_ENTRANCE_DURATION - bossPhaseTimer) * 22) *
          (entranceWiggleAmplitude ?? 22) *
          (1 - progress);
        return applyHitMotion(
          {
            ...enemy,
            x:
              bossEntrancePoint.x +
              (restPoint.x - bossEntrancePoint.x) * progress +
              wiggle,
            y:
              bossEntrancePoint.y +
              (restPoint.y - bossEntrancePoint.y) * progress,
          },
          true,
        );
      }
      if (
        bossPhase === "active" &&
        bossAttackPhase === "dash" &&
        bossDashDirection
      ) {
        const targetDistance = bossDashTarget
          ? Math.hypot(
              bossDashTarget.x - enemy.x,
              bossDashTarget.y - enemy.y,
            )
          : Number.POSITIVE_INFINITY;
        const dashDistance = Math.min(
          Math.max(0, BOSS_DASH_SPEED - speedReduction) * delta,
          Math.max(0, targetDistance - BOSS_AREA_RADIUS / 2),
        );
        const { x: nextX, y: nextY } = constrainEnemyMovement(
          enemy,
          {
            x: enemy.x + bossDashDirection.x * dashDistance,
            y: enemy.y + bossDashDirection.y * dashDistance,
          },
          enemy.radius,
        );
        const start = { x: enemy.x, y: enemy.y };
        const end = { x: nextX, y: nextY };
        if (!dashHasHit) {
          for (const candidate of livingPlayers) {
            if (
              distanceToSegment(candidate, start, end) <=
              (enemy.radius + candidate.radius * 1.3) * collisionScale
            ) {
              const config = getArenaBossById(enemy.arenaBossId);
              const damage =
                (config?.dashDamage ?? 50) *
                getDefenseMultiplier(candidate.buddyId);
              if (candidate.id === "host") bossDamageHost += damage;
              else bossDamageJoin += damage;
              dashHasHit = true;
              break;
            }
          }
        }
        return applyHitMotion({ ...enemy, x: nextX, y: nextY });
      }
      if (bossPhase === "active" && arenaBossConfig?.pattern === "artillery") {
        let repositionTimer =
          (enemy.repositionTimer ?? BOSS_REPOSITION_INTERVAL) - delta;
        let repositionTarget = enemy.repositionTarget ?? null;
        if (
          repositionTimer <= 0 &&
          !repositionTarget &&
          bossAttackPhase === "cooldown"
        ) {
          repositionTarget = createArtilleryBossPosition(enemy);
          repositionTimer = BOSS_REPOSITION_INTERVAL;
        }

        let x = enemy.x;
        let y = enemy.y;
        if (repositionTarget) {
          const dx = repositionTarget.x - enemy.x;
          const dy = repositionTarget.y - enemy.y;
          const distance = Math.hypot(dx, dy);
          const step =
            Math.max(0, BOSS_REPOSITION_SPEED - speedReduction) * delta;
          if (distance <= step || distance === 0) {
            x = repositionTarget.x;
            y = repositionTarget.y;
            repositionTarget = null;
            repositionTimer = BOSS_REPOSITION_INTERVAL;
          } else {
            const directionX = dx / distance;
            const directionY = dy / distance;
            const wiggle =
              Math.sin((timestamp ?? 0) * 0.018) *
              (artilleryWiggleAmplitude ?? 0);
            x += directionX * step - directionY * wiggle * delta;
            y += directionY * step + directionX * wiggle * delta;
          }
        }
        return applyHitMotion({
          ...enemy,
          x,
          y,
          repositionTimer,
          repositionTarget,
        });
      }
      return applyHitMotion(enemy);
    }

    const playerTarget = livingPlayers.reduce((closest, candidate) =>
      Math.hypot(candidate.x - enemy.x, candidate.y - enemy.y) <
      Math.hypot(closest.x - enemy.x, closest.y - enemy.y)
        ? candidate
        : closest,
    );
    const towerTarget = enemy.isTowerHunter
      ? towerTargets.reduce<EnemyTowerTarget | null>((closest, candidate) => {
          if (!closest) return candidate;
          return Math.hypot(candidate.x - enemy.x, candidate.y - enemy.y) <
            Math.hypot(closest.x - enemy.x, closest.y - enemy.y)
            ? candidate
            : closest;
        }, null)
      : null;
    const enemyInsideFence = isInsideArenaFence(enemy, enemy.radius);
    const target =
      towerTarget ??
      (enemyInsideFence
        ? playerTarget
        : {
            x: clampEnemyValue(
              enemy.x,
              ARENA_FENCE_PADDING + enemy.radius,
              ARENA_WIDTH - ARENA_FENCE_PADDING - enemy.radius,
            ),
            y: clampEnemyValue(
              enemy.y,
              ARENA_FENCE_PADDING + enemy.radius,
              ARENA_HEIGHT - ARENA_FENCE_PADDING - enemy.radius,
            ),
          });
    const dx = target.x - enemy.x;
    const dy = target.y - enemy.y;
    const distance = Math.hypot(dx, dy) || 1;
    if ((enemy.statusEffects?.freeze?.remaining ?? 0) > 0) {
      return { ...enemy, ...hitMotion };
    }
    const speedReduction =
      (enemy.statusEffects?.slow?.remaining ?? 0) > 0
        ? (enemy.statusEffects?.slow?.speedReduction ?? 0)
        : 0;
    const movementSpeed = Math.max(0, enemy.speed - speedReduction);
    const attackDistance = enemyInsideFence && towerTarget
      ? TOWER_HUNTER_ATTACK_RADIUS + enemy.radius * collisionScale
      : 0;
    const travelDistance = Math.min(
      movementSpeed * delta,
      Math.max(0, distance - attackDistance),
    );
    const newX = enemy.x + (dx / distance) * travelDistance;
    const newY = enemy.y + (dy / distance) * travelDistance;
    return applyHitMotion({
      ...enemy,
      x: newX,
      y: newY,
    }, true);
  });

  return { enemies: nextEnemies, dashHasHit, bossDamageHost, bossDamageJoin };
}

export function advanceBossProjectiles({
  projectiles,
  livingPlayers,
  shieldTowers,
  towerTargets,
  delta,
  collisionScale,
  getDefenseMultiplier,
}: {
  projectiles: BossProjectile[];
  livingPlayers: EnemyTarget[];
  shieldTowers: ShieldTowerObstacle[];
  towerTargets: TowerCollisionTarget[];
  delta: number;
  collisionScale: number;
  getDefenseMultiplier: (buddyId: string) => number;
}) {
  let damageHost = 0;
  let damageJoin = 0;
  const hitIds = new Set<number>();
  const remainingShieldByTower = new Map(
    shieldTowers.map((tower) => [tower.id, tower.shieldRemaining]),
  );
  const shieldDamage: {
    towerId: number;
    damage: number;
    sourceX: number;
    sourceY: number;
    sourceRadius: number;
    trailDirection: -1 | 0 | 1;
  }[] = [];
  const towerDamage = new Map<number, number>();

  for (const projectile of projectiles) {
    const start = { x: projectile.x, y: projectile.y };
    const remainingDistance = Math.hypot(
      projectile.target.x - projectile.x,
      projectile.target.y - projectile.y,
    );
    const travelDistance = projectile.speed * delta;
    const reachesTarget = remainingDistance <= travelDistance;
    const end = {
      x: reachesTarget
        ? projectile.target.x
        : projectile.x + projectile.vx * travelDistance,
      y: reachesTarget
        ? projectile.target.y
        : projectile.y + projectile.vy * travelDistance,
    };

    let shieldHit: { towerId: number; time: number } | null = null;
    for (const tower of shieldTowers) {
      if ((remainingShieldByTower.get(tower.id) ?? 0) <= 0) continue;
      const shieldRadius = tower.range + projectile.radius;
      const startDistance = Math.hypot(start.x - tower.x, start.y - tower.y);
      const endDistance = Math.hypot(end.x - tower.x, end.y - tower.y);
      if (startDistance <= shieldRadius && endDistance > startDistance) {
        continue;
      }
      const time = getSegmentCircleEntryTime(
        start,
        end,
        tower,
        shieldRadius,
      );
      if (time !== null && (!shieldHit || time < shieldHit.time)) {
        shieldHit = { towerId: tower.id, time };
      }
    }

    let playerHit: { candidate: EnemyTarget; time: number } | null = null;
    for (const candidate of livingPlayers) {
      const time = getSegmentCircleEntryTime(
        start,
        end,
        candidate,
        (projectile.radius + candidate.radius * 1.3) * collisionScale,
      );
      if (time !== null && (!playerHit || time < playerHit.time)) {
        playerHit = { candidate, time };
      }
    }

    let towerHit: { towerId: number; time: number } | null = null;
    for (const tower of towerTargets) {
      const towerRadius = tower.radius + projectile.radius;
      const startDistance = Math.hypot(start.x - tower.x, start.y - tower.y);
      const endDistance = Math.hypot(end.x - tower.x, end.y - tower.y);
      if (startDistance <= towerRadius && endDistance > startDistance) {
        continue;
      }
      const time = getSegmentCircleEntryTime(start, end, tower, towerRadius);
      if (time !== null && (!towerHit || time < towerHit.time)) {
        towerHit = { towerId: tower.id, time };
      }
    }

    if (
      shieldHit &&
      (!playerHit || shieldHit.time <= playerHit.time) &&
      (!towerHit || shieldHit.time <= towerHit.time)
    ) {
      const remainingShield =
        remainingShieldByTower.get(shieldHit.towerId) ?? 0;
      const absorbedDamage = Math.min(remainingShield, projectile.damage);
      remainingShieldByTower.set(
        shieldHit.towerId,
        remainingShield - absorbedDamage,
      );
      shieldDamage.push({
        towerId: shieldHit.towerId,
        damage: absorbedDamage,
        sourceX: projectile.sourceX ?? projectile.x,
        sourceY: projectile.sourceY ?? projectile.y,
        sourceRadius: projectile.sourceRadius ?? projectile.radius,
        trailDirection:
          projectile.vx > 0 ? 1 : projectile.vx < 0 ? -1 : 0,
      });
      hitIds.add(projectile.id);
      continue;
    }

    if (towerHit && (!playerHit || towerHit.time <= playerHit.time)) {
      towerDamage.set(
        towerHit.towerId,
        (towerDamage.get(towerHit.towerId) ?? 0) + projectile.damage,
      );
      hitIds.add(projectile.id);
      continue;
    }

    if (playerHit) {
      const damage =
        projectile.damage *
        getDefenseMultiplier(playerHit.candidate.buddyId);
      if (playerHit.candidate.id === "host") damageHost += damage;
      else damageJoin += damage;
      hitIds.add(projectile.id);
      continue;
    }

    projectile.x = end.x;
    projectile.y = end.y;
    if (
      reachesTarget ||
      projectile.x < -projectile.radius ||
      projectile.x > ARENA_WIDTH + projectile.radius ||
      projectile.y < -projectile.radius ||
      projectile.y > ARENA_HEIGHT + projectile.radius
    ) {
      hitIds.add(projectile.id);
    }
  }

  return {
    projectiles: projectiles.filter((projectile) => !hitIds.has(projectile.id)),
    damageHost,
    damageJoin,
    shieldDamage,
    towerDamage: Array.from(towerDamage, ([towerId, damage]) => ({
      towerId,
      damage,
    })),
  };
}

export function getEnemyLevel(wave: number) {
  return Math.floor(Math.max(0, wave - 1) / WAVES_PER_ARENA) + 1;
}

export function getBossEntryStart(side: ArenaSide, radius: number): Vector {
  switch (side) {
    case "top":
      return { x: ARENA_WIDTH / 2, y: -radius };
    case "bottom":
      return { x: ARENA_WIDTH / 2, y: ARENA_HEIGHT + radius };
    case "left":
      return { x: -radius, y: ARENA_HEIGHT / 2 };
    case "right":
      return { x: ARENA_WIDTH + radius, y: ARENA_HEIGHT / 2 };
  }
}

export function makeEnemyDeathEffect(enemy: Enemy): EnemyDeathEffect {
  return {
    id: enemy.id,
    imageAsset: enemy.imageAsset,
    x: enemy.x,
    y: enemy.y,
    radius: enemy.radius,
    life: ENEMY_DEATH_FADE_DURATION,
    isArenaBoss: !!enemy.arenaBossId,
  };
}
