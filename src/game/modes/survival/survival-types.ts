/** Shared type definitions for the survival game state and combat entities. */

import type { DropKind } from "@/constants/game-configuration";
import type { TowerId } from "@/game/character/tower/tower-catalog";
import type { WeaponId } from "@/game/character/weapon/weapon-catalog";

export type Vector = { x: number; y: number };
export type ArenaSide = "top" | "right" | "bottom" | "left";
export type BossAddSpawnSide = ArenaSide | null;
export type ArenaBossPattern = "artillery" | "charger";
export type BossPhase = "idle" | "warning" | "entrance" | "active";
export type BossAttackPhase = "cooldown" | "telegraph" | "dash";

export type SurvivalMissionAdapter = {
  level: number;
  waveCount: number;
  enemiesPerWave: number[];
  arenaAsset: string;
  bossName?: string;
  enemyHealthMultiplier: number;
  enemyDamageMultiplier: number;
  bossHealthMultiplier: number;
};

export type TimedEnemyEffect = { remaining: number };
export type DamageOverTimeEnemyEffect = TimedEnemyEffect & {
  damagePerSecond: number;
  tickTimer: number;
  tickInterval?: number;
};
export type SlowEnemyEffect = TimedEnemyEffect & {
  speedReduction: number;
};
export type EnemyStatusEffects = {
  burn?: DamageOverTimeEnemyEffect;
  poison?: DamageOverTimeEnemyEffect;
  freeze?: TimedEnemyEffect;
  slow?: SlowEnemyEffect;
};

export type Enemy = {
  id: number;
  imageAsset: string;
  x: number;
  y: number;
  renderFacing?: 1 | -1;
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
  arenaBossId?: string;
  isBossAdd?: boolean;
  scoreReward?: number;
  hitFlashTimer?: number;
  knockbackX?: number;
  knockbackY?: number;
  repositionTimer?: number;
  repositionTarget?: Vector | null;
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

export type Bullet = {
  id: number;
  playerId: "host" | "join";
  x: number;
  y: number;
  radius: number;
  speed: number;
  damage: number;
  vx: number;
  vy: number;
  isHighDamage?: boolean;
  weaponId: WeaponId;
  isCritical?: boolean;
  piercing?: boolean;
  hitEnemyIds?: number[];
};

export type GrenadeProjectile = {
  id: number;
  playerId?: "host" | "join";
  x: number;
  y: number;
  vx: number;
  vy: number;
  fuse: number;
  elapsed: number;
};

export type GrenadeExplosion = {
  id: number;
  playerId?: "host" | "join";
  x: number;
  y: number;
  radius: number;
  life: number;
};

export type ConsumableDrop = {
  id: number;
  kind: DropKind;
  x: number;
  y: number;
  life: number;
  pickupAvailableAt?: number;
};

export type DamageNumber = {
  id: number;
  x: number;
  y: number;
  amount: number;
  life: number;
  trailDirection?: -1 | 0 | 1;
  target:
    | "player"
    | "enemy"
    | "shield"
    | "heal"
    | "grenadePickup"
    | "medkitPickup"
    | "speedPickup"
    | "rapidFirePickup"
    | "highDamagePickup";
  playerId?: "host" | "join";
  isCritical?: boolean;
};

export type PlayerUpgradeStats = {
  damagePercent: number;
  fireRatePercent: number;
  moveSpeedPercent: number;
  defensePercent: number;
  criticalChancePercent: number;
};

export type PlayerState = {
  id: "host" | "join";
  name: string;
  hero: string;
  skinId: string;
  skinColor: string;
  equippedWeaponId: WeaponId;
  equippedTowerIds: TowerId[];
  profilePicture?: string;
  profileBorder?: string;
  x: number;
  y: number;
  radius: number;
  health: number;
  maxHealth: number;
  level: number;
  experience: number;
  speed: number;
  upgrades: PlayerUpgradeStats;
  speedBoostTimer: number;
  rapidFireTimer: number;
  highDamageTimer: number;
  towerHealTimer?: number;
  movement?: Vector;
  isAiming?: boolean;
  isManualAiming?: boolean;
  facing: Vector;
  visualFacing: -1 | 1;
  orbEquipped: boolean;
  orbSkinId: string;
  buddyId: string;
  orbSide: number;
  orbFacing: -1 | 1;
  orbFireCooldown: number;
  grenades: number;
  heals: number;
  dashCooldown: number;
  dashTimer: number;
  dashDirection: Vector;
  fireCooldown: number;
  pendingDamage: number;
  damageTimer: number;
  hitFlashTimer: number;
  knockbackX: number;
  knockbackY: number;
  isDead: boolean;
};

export type PlayerMovementUpdate = {
  playerId: PlayerState["id"];
  x: number;
  y: number;
  velocityX: number;
  velocityY: number;
  direction: Vector;
  moving: boolean;
};

export type PowerUpId = keyof PlayerUpgradeStats | "maxHealth";
export type PowerUpChoice = {
  id: PowerUpId;
  name: string;
  description: string;
  amount: number;
};

export type OrbBeam = {
  id: number;
  playerId: PlayerState["id"];
  orbSkinId: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  life: number;
};

export type PlacedTower = {
  id: number;
  towerId: TowerId;
  ownerId: PlayerState["id"];
  slot: number;
  x: number;
  y: number;
  health: number;
  maxHealth: number;
  healthHitFlashTimer?: number;
  shieldRemaining: number;
  shieldRechargeTimer: number;
};

export type TowerAction = {
  playerId: PlayerState["id"];
  slot: number;
  towerId: TowerId;
  kind: "place" | "remove";
  remaining: number;
  x?: number;
  y?: number;
  placedTowerId?: number;
};

export type TowerSlotState = {
  ownerId: PlayerState["id"];
  slot: number;
  health: number;
  cooldown: number;
};

export type PlayerInput = {
  aim: Vector;
  movement?: Vector;
  firing: boolean;
  manualAiming: boolean;
  weapon: "gun" | "grenade";
  grenadeAiming: boolean;
  grenadeRange: number;
  grenadeCancelTargeted: boolean;
  towerSlot: number | null;
  reviveTargetId: "host" | "join" | null;
};

export type GameState = {
  player: PlayerState;
  joinPlayer: PlayerState | null;
  reviveState: {
    reviverId: "host" | "join";
    targetId: "host" | "join";
    progress: number;
  } | null;
  grenadeAimPreview: {
    playerId: "host" | "join";
    direction: Vector;
    range: number;
    cancelTargeted: boolean;
  } | null;
  enemies: Enemy[];
  towers: PlacedTower[];
  towerActions: TowerAction[];
  towerSlotStates: TowerSlotState[];
  bullets: Bullet[];
  orbBeams: OrbBeam[];
  itemDrops: ConsumableDrop[];
  grenadeProjectiles: GrenadeProjectile[];
  grenadeExplosions: GrenadeExplosion[];
  enemyDeathEffects: EnemyDeathEffect[];
  damageNumbers: DamageNumber[];
  score: number;
  wave: number;
  arenaBackgroundWave: number;
  waveCountdown: number;
  warpTransitionTimer: number;
  powerUpChoices: PowerUpChoice[];
  warpPending: boolean;
  enemiesToSpawn: number;
  isRunning: boolean;
  isPaused: boolean;
  message: string;
  grenades: number;
  heals: number;
  dashCooldown: number;
  fireCooldown: number;
  pendingPlayerDamage: number;
  playerDamageTimer: number;
  spawnCooldown: number;
  bossSpawnedAtWave: number | null;
  bossHealth: number;
  bossHealthMax: number;
  bossName: string;
  bossConfigId: string | null;
  bossPhase: BossPhase;
  bossPhaseTimer: number;
  bossAttackPhase: BossAttackPhase;
  bossAttackTimer: number;
  bossTelegraphTarget: Vector | null;
  bossDashDirection: Vector | null;
  bossDashHasHit: boolean;
  bossProjectiles: BossProjectile[];
  bossAreaEffects: BossAreaEffect[];
  bossAddSpawnTimer: number;
  bossAddWarningTimer: number;
  bossAddSpawnSide: BossAddSpawnSide;
  bossEntrySide: ArenaSide;
  bossHitId: number;
  missionStatus?: "waves" | "extraction" | "complete";
  extractionPosition?: Vector;
};
