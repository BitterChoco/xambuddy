import EntityShadow from "@/components/ui/entity-shadow";
import { Text } from "@/components/ui/pixel-font";
import PlayerSprite from "@/components/ui/player-sprite";
import { SoundPressable as Pressable } from "@/components/ui/sound-pressable";
import { awardCoins } from "@/constants/coin-wallet";
import { coinRewards, dropConfig } from "@/constants/game-configuration";
import { awardPlayerXp } from "@/constants/player-experience";
import { recordPlayerHighScore } from "@/constants/player-high-score";
import {
  loadPlayerInventory,
  subscribeToPlayerInventory,
} from "@/constants/player-inventory";
import {
  DEFAULT_HERO_ID,
  DEFAULT_PROFILE_BORDER,
  DEFAULT_PROFILE_PICTURE,
  PROFILE_PICTURES,
  getProfileBorder,
  getSkinImage,
  isProfilePictureId,
  type ProfilePictureId,
} from "@/constants/player-profile";
import {
  DEFAULT_BATTLE_CONTROLS,
  getBattleControlSettings,
  getSoundEffectsVolume,
  getVibrationEnabled,
  subscribeToSoundEffectsVolume,
  type BattleControlId,
  type BattleControlSettings,
} from "@/constants/player-settings";
import { getBuddy, getBuddyBonus } from "@/game/character/buddy/buddy-catalog";
import {
  ARENA_FENCE_PADDING,
  ARENA_HEIGHT,
  ARENA_WIDTH,
  BOSS_AREA_RADIUS,
  BOSS_ATTACK_TELEGRAPH_DURATION,
  BOSS_DASH_DURATION,
  BOSS_ENTRANCE_DURATION,
  BOSS_WARNING_DURATION,
  MAX_ACTIVE_ENEMIES,
  NORMAL_ENEMY_RADIUS,
  TOWER_HUNTER_SPAWN_CHANCE,
  WAVES_PER_ARENA,
  advanceBossProjectiles,
  advanceEnemyPositions,
  applyEnemyHit,
  getArenaBossById,
  getArenaBossForWave,
  getWaveEnemyCount as getBaseWaveEnemyCount,
  getBossEntryStart,
  getEnemyFacing,
  getEnemyScoreReward,
  isInsideArenaFence,
  makeArenaBoss,
  makeBossAddEnemy,
  makeEnemy,
  makeEnemyDeathEffect,
  type ArenaSide,
  type BossPhase,
  type BossProjectile,
  type Enemy,
  type EnemyDeathEffect,
  type ShieldTowerObstacle,
  type TowerCollisionTarget,
  type Vector,
} from "@/game/character/enemy/enemy-system";
import {
  DEFAULT_ORB_SKIN_ID,
  getOrbSkin,
} from "@/game/character/orb/orb-catalog";
import {
  getTowerById,
  type TowerId,
  type TowerRecord,
} from "@/game/character/tower/tower-catalog";
import {
  DEFAULT_WEAPON_ID,
  getWeaponAssets,
  type WeaponId,
} from "@/game/character/weapon/weapon-catalog";
import {
  getNormalLevelForWave,
  getNormalWave,
} from "@/game/modes/survival/levels/normal";
import { getAfterimageTrail } from "@/game/modes/survival/survival-afterimages";
import { SurvivalArenaFrame } from "@/game/modes/survival/survival-arena-frame";
import {
  TOWER_EFFECT_TICK_INTERVAL,
  advanceEnemyStatusEffects,
  advanceGrenadeProjectiles,
  applyPowerUp,
  applyTowerStatusEffects,
  applyWeaponStatusEffects,
  createPowerUpChoices,
  getActiveBuffs,
  getEffectiveFireCooldown,
  getEffectivePlayerSpeed,
  normalize,
  type ActiveBuff,
} from "@/game/modes/survival/survival-combat";
import {
  AUTO_AIM_RANGE,
  BOSS_ADD_COUNT,
  BOSS_ADD_FIRST_WARNING_DELAY,
  BOSS_ADD_WARNING_DURATION,
  BOSS_ENTRY_REST,
  BOSS_LAUGH_COOLDOWN_MS,
  BOSS_WAVE_COUNTDOWN_DURATION,
  BULLET_IMPACT_DURATION,
  BULLET_SPEED,
  DASH_COOLDOWN,
  DASH_DISTANCE,
  DASH_DURATION,
  DEFAULT_GRENADE_RANGE,
  ENTITY_VISUAL_SCALE,
  GHOST_SIZE,
  GRENADE_BLAST_RADIUS,
  GRENADE_DAMAGE,
  GRENADE_MAX_RANGE,
  GRENADE_MIN_RANGE,
  GRENADE_RANGE_DRAG_DISTANCE,
  GRENADE_SPEED,
  HIGH_DAMAGE_DURATION,
  HIGH_DAMAGE_MULTIPLIER,
  MAX_HEALTH,
  NORMAL_FIRE_COOLDOWN,
  ORB_ATTACK_COOLDOWN,
  ORB_ATTACK_DAMAGE,
  ORB_ATTACK_RANGE,
  ORB_BEAM_DURATION,
  ORB_FLOAT_DISTANCE,
  ORB_FLOAT_SPEED,
  PLAYER_BASE_DAMAGE,
  PLAYER_HURT_SOUND_COOLDOWN_MS,
  PLAYER_RADIUS,
  PLAYER_SPEED,
  RAPID_FIRE_DURATION,
  REGULAR_WAVE_COUNTDOWN_DURATION,
  REVIVE_DURATION,
  REVIVE_HEALTH,
  REVIVE_RANGE,
  SPEED_BOOST_DURATION,
  WARP_TRANSITION_DURATION,
  getHeroBaseDamage,
  getHeroBaseHealth,
} from "@/game/modes/survival/survival-config";
import {
  advanceItemDrops,
  makeEnemyDrops,
} from "@/game/modes/survival/survival-drops";
import {
  clamp,
  getEntityDepthIndex,
  getSegmentCircleEntryTime,
} from "@/game/modes/survival/survival-math";
import {
  SurvivalPowerUpOverlay,
  SurvivalWarpOverlay,
} from "@/game/modes/survival/survival-overlays";
import {
  SurvivalControlPanel,
  SurvivalEnemyLayer,
  SurvivalGameOverOverlay,
  SurvivalHud,
  SurvivalLobbyScreen,
} from "@/game/modes/survival/survival-shared-ui";
import type {
  ConsumableDrop,
  DamageNumber,
  GameState,
  OrbBeam,
  PlacedTower,
  PlayerInput,
  PlayerMovementUpdate,
  PlayerState,
  PowerUpChoice,
  PowerUpId,
  TowerAction,
  TowerSlotState,
  SurvivalMissionAdapter,
} from "@/game/modes/survival/survival-types";
import type { SurvivalUiStyles } from "@/game/modes/survival/survival-ui.types";
import { useSurvivalLoop } from "@/game/modes/survival/use-survival-loop";
import { useSurvivalMultiplayer } from "@/game/modes/survival/use-survival-multiplayer";
import { showRewardedAd } from "@/services/ads";
import { getRemoteAssetSource } from "@/services/assets";
import { createAppAudioPlayer } from "@/services/audio";
import { createMultiplayerSocket } from "@/services/network";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { router } from "expo-router";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import {
  Animated,
  BackHandler,
  Platform,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";
import {
  GestureDetector,
  usePanGesture,
  useTapGesture,
} from "react-native-gesture-handler";
import { SafeAreaView } from "react-native-safe-area-context";

const MULTIPLAYER_SOCKET_OPEN = 1;
const REMOTE_POSITION_SMOOTHING = 14;
const REMOTE_PLAYER_POSITION_SMOOTHING = 60; // About 50 ms to reach 95% of target.
const REMOTE_GUEST_POSITION_SMOOTHING = 80; // About 37 ms to reach 95% of target.
const REMOTE_PLAYER_POSITION_PREDICTION_LEAD_MS = 60;
const REMOTE_MOVEMENT_EXTRAPOLATION_MS = 150;
const REMOTE_MOVEMENT_STALE_MS = 150;
const MULTIPLAYER_STATE_INTERVAL_MS = 50;
const LOCAL_POSITION_RECONCILIATION_THRESHOLD = 48;
const MAX_LOCAL_POSITION_CORRECTION = 4;
const MOVEMENT_PACKET_INTERVAL_MS = 33;
const TOWER_REMOVAL_RANGE = 30;
const TOWER_ACTION_DURATION = 1;
const TOWER_FREEZE_REAPPLY_COOLDOWN = 0.5;

type EntityPositionValues = Map<
  string,
  {
    value: Animated.ValueXY;
    x: number;
    y: number;
    targetX: number;
    targetY: number;
  }
>;

function getEntityPosition(
  positions: EntityPositionValues,
  id: string,
  x: number,
  y: number,
) {
  let position = positions.get(id);
  if (!position) {
    position = {
      value: new Animated.ValueXY({ x, y }),
      x,
      y,
      targetX: x,
      targetY: y,
    };
    positions.set(id, position);
  }
  return position.value;
}

function syncEntityPositions(
  state: GameState,
  positions: EntityPositionValues,
  interpolateEnemies = false,
) {
  const activePositionIds = new Set<string>();
  const update = (
    id: string,
    x: number,
    y: number,
    interpolate = false,
  ) => {
    activePositionIds.add(id);
    const position = positions.get(id);
    if (!position) {
      getEntityPosition(positions, id, x, y);
      return;
    }
    if (interpolate) {
      position.targetX = x;
      position.targetY = y;
      return;
    }
    position.targetX = x;
    position.targetY = y;
    if (position.x !== x || position.y !== y) {
      position.x = x;
      position.y = y;
      position.value.setValue({ x, y });
    }
  };

  update("player:host", state.player.x, state.player.y);
  if (state.joinPlayer) {
    update("player:join", state.joinPlayer.x, state.joinPlayer.y);
  }
  state.enemies.forEach((enemy) =>
    update(`enemy:${enemy.id}`, enemy.x, enemy.y, interpolateEnemies),
  );
  state.bullets.forEach((bullet) =>
    update(`bullet:${bullet.id}`, bullet.x, bullet.y),
  );
  state.grenadeProjectiles.forEach((projectile) =>
    update(`grenade:${projectile.id}`, projectile.x, projectile.y),
  );
  state.bossProjectiles.forEach((projectile) =>
    update(`boss-projectile:${projectile.id}`, projectile.x, projectile.y),
  );

  for (const id of positions.keys()) {
    if (!activePositionIds.has(id)) {
      positions.delete(id);
    }
  }
}

function advanceEnemyPositionInterpolation(
  positions: EntityPositionValues,
  delta: number,
) {
  const amount = 1 - Math.exp(-REMOTE_POSITION_SMOOTHING * delta);
  for (const [id, position] of positions) {
    if (!id.startsWith("enemy:")) continue;
    if (
      Math.abs(position.targetX - position.x) < 0.01 &&
      Math.abs(position.targetY - position.y) < 0.01
    ) {
      continue;
    }
    const x = position.x + (position.targetX - position.x) * amount;
    const y = position.y + (position.targetY - position.y) * amount;
    if (Math.abs(position.targetX - x) < 0.01) {
      position.x = position.targetX;
    } else {
      position.x = x;
    }
    if (Math.abs(position.targetY - y) < 0.01) {
      position.y = position.targetY;
    } else {
      position.y = y;
    }
    position.value.setValue({ x: position.x, y: position.y });
  }
}

function samePlayerRenderState(
  previous: PlayerState | null,
  next: PlayerState | null,
) {
  if (!previous || !next) return previous === next;
  return (
    previous.id === next.id &&
    previous.health === next.health &&
    previous.maxHealth === next.maxHealth &&
    previous.level === next.level &&
    previous.experience === next.experience &&
    previous.hero === next.hero &&
    previous.skinId === next.skinId &&
    previous.skinColor === next.skinColor &&
    previous.radius === next.radius &&
    previous.isDead === next.isDead &&
    previous.isAiming === next.isAiming &&
    previous.isManualAiming === next.isManualAiming &&
    previous.equippedWeaponId === next.equippedWeaponId &&
    previous.equippedTowerIds.length === next.equippedTowerIds.length &&
    previous.equippedTowerIds.every(
      (towerId, index) => towerId === next.equippedTowerIds[index],
    ) &&
    previous.grenades === next.grenades &&
    previous.heals === next.heals &&
    previous.orbEquipped === next.orbEquipped &&
    previous.orbSkinId === next.orbSkinId &&
    previous.buddyId === next.buddyId &&
    previous.orbSide === next.orbSide &&
    previous.orbFacing === next.orbFacing &&
    previous.visualFacing === next.visualFacing &&
    (previous.dashTimer > 0) === (next.dashTimer > 0) &&
    (previous.speedBoostTimer > 0) === (next.speedBoostTimer > 0) &&
    (previous.rapidFireTimer > 0) === (next.rapidFireTimer > 0) &&
    (previous.highDamageTimer > 0) === (next.highDamageTimer > 0) &&
    ((previous.hitFlashTimer > 0 &&
      Math.floor(previous.hitFlashTimer * 24) % 2 === 0) ===
      (next.hitFlashTimer > 0 &&
        Math.floor(next.hitFlashTimer * 24) % 2 === 0)) &&
    (Math.hypot(previous.movement?.x ?? 0, previous.movement?.y ?? 0) >
      0.05) ===
      (Math.hypot(next.movement?.x ?? 0, next.movement?.y ?? 0) > 0.05)
  );
}

function getEnemyRenderFacing(game: GameState, enemy: Enemy) {
  let target: { x: number; y: number } | null = null;
  if (enemy.isTowerHunter && game.towers.length > 0) {
    target = game.towers[0];
    let nearestDistance = Infinity;
    for (const candidate of game.towers) {
      const dx = candidate.x - enemy.x;
      const dy = candidate.y - enemy.y;
      const distance = dx * dx + dy * dy;
      if (distance < nearestDistance) {
        target = candidate;
        nearestDistance = distance;
      }
    }
  } else {
    target = game.player;
    if (game.joinPlayer) {
      const dx = game.joinPlayer.x - enemy.x;
      const dy = game.joinPlayer.y - enemy.y;
      const playerDx = game.player.x - enemy.x;
      const playerDy = game.player.y - enemy.y;
      if (dx * dx + dy * dy < playerDx * playerDx + playerDy * playerDy) {
        target = game.joinPlayer;
      }
    }
  }
  return getEnemyFacing(enemy, target);
}

function sameEnemyRenderState(previous: GameState, next: GameState) {
  if (previous.enemies.length !== next.enemies.length) return false;
  for (let index = 0; index < previous.enemies.length; index += 1) {
    const a = previous.enemies[index];
    const b = next.enemies[index];
    if (
      a.id !== b.id ||
      a.health !== b.health ||
      a.maxHealth !== b.maxHealth ||
      a.radius !== b.radius ||
      a.imageAsset !== b.imageAsset ||
      a.isBoss !== b.isBoss ||
      a.isTowerHunter !== b.isTowerHunter ||
      a.arenaBossId !== b.arenaBossId ||
      a.bulletImpactWeaponId !== b.bulletImpactWeaponId ||
      ((a.hitFlashTimer ?? 0) > 0 &&
        Math.floor((a.hitFlashTimer ?? 0) * 24) % 2 === 0) !==
        ((b.hitFlashTimer ?? 0) > 0 &&
          Math.floor((b.hitFlashTimer ?? 0) * 24) % 2 === 0) ||
      ((a.statusEffects?.burn?.remaining ?? 0) > 0) !==
        ((b.statusEffects?.burn?.remaining ?? 0) > 0) ||
      ((a.statusEffects?.poison?.remaining ?? 0) > 0) !==
        ((b.statusEffects?.poison?.remaining ?? 0) > 0) ||
      ((a.statusEffects?.freeze?.remaining ?? 0) > 0) !==
        ((b.statusEffects?.freeze?.remaining ?? 0) > 0) ||
      ((a.statusEffects?.slow?.remaining ?? 0) > 0) !==
        ((b.statusEffects?.slow?.remaining ?? 0) > 0) ||
      getEnemyRenderFacing(previous, a) !== getEnemyRenderFacing(next, b)
    ) {
      return false;
    }
  }
  return true;
}

function sameEntityIds<T extends { id: string | number }>(
  previous: T[],
  next: T[],
) {
  return (
    previous.length === next.length &&
    previous.every((entity, index) => entity.id === next[index].id)
  );
}

function samePowerUpChoices(
  previous: PowerUpChoice[],
  next: PowerUpChoice[],
) {
  return (
    previous.length === next.length &&
    previous.every(
      (choice, index) =>
        choice.id === next[index].id &&
        choice.name === next[index].name &&
        choice.description === next[index].description &&
        choice.amount === next[index].amount,
    )
  );
}

function sameTowerActions(previous: TowerAction[], next: TowerAction[]) {
  return (
    previous.length === next.length &&
    previous.every((action, index) => {
      const current = next[index];
      return (
        action.playerId === current.playerId &&
        action.slot === current.slot &&
        action.towerId === current.towerId &&
        action.kind === current.kind &&
        action.placedTowerId === current.placedTowerId
      );
    })
  );
}

function shouldPublishGameState(previous: GameState, next: GameState) {
  if (
    !samePlayerRenderState(previous.player, next.player) ||
    !samePlayerRenderState(previous.joinPlayer, next.joinPlayer) ||
    previous.score !== next.score ||
    previous.wave !== next.wave ||
    previous.arenaBackgroundWave !== next.arenaBackgroundWave ||
    Math.ceil(previous.waveCountdown) !== Math.ceil(next.waveCountdown) ||
    Math.ceil(previous.bossPhaseTimer) !== Math.ceil(next.bossPhaseTimer) ||
    previous.isRunning !== next.isRunning ||
    previous.isPaused !== next.isPaused ||
    previous.message !== next.message ||
    !samePowerUpChoices(previous.powerUpChoices, next.powerUpChoices) ||
    previous.grenades !== next.grenades ||
    previous.heals !== next.heals ||
    previous.bossHealth !== next.bossHealth ||
    previous.bossHealthMax !== next.bossHealthMax ||
    previous.bossName !== next.bossName ||
    previous.bossConfigId !== next.bossConfigId ||
    previous.bossPhase !== next.bossPhase ||
    previous.bossAttackPhase !== next.bossAttackPhase ||
    previous.bossSpawnedAtWave !== next.bossSpawnedAtWave ||
    previous.bossAddSpawnSide !== next.bossAddSpawnSide ||
    previous.bossTelegraphTarget?.x !== next.bossTelegraphTarget?.x ||
    previous.bossTelegraphTarget?.y !== next.bossTelegraphTarget?.y ||
    previous.warpPending !== next.warpPending ||
    previous.pendingPlayerDamage !== next.pendingPlayerDamage ||
    previous.reviveState?.reviverId !== next.reviveState?.reviverId ||
    previous.reviveState?.targetId !== next.reviveState?.targetId ||
    Math.round((previous.reviveState?.progress ?? 0) * 10) !==
      Math.round((next.reviveState?.progress ?? 0) * 10) ||
    !sameEnemyRenderState(previous, next) ||
    !sameEntityIds(previous.enemyDeathEffects, next.enemyDeathEffects) ||
    !sameEntityIds(previous.bullets, next.bullets) ||
    !sameEntityIds(previous.grenadeProjectiles, next.grenadeProjectiles) ||
    !sameEntityIds(previous.bossProjectiles, next.bossProjectiles) ||
    !sameEntityIds(previous.itemDrops, next.itemDrops) ||
    !sameEntityIds(previous.grenadeExplosions, next.grenadeExplosions) ||
    !sameEntityIds(previous.bossAreaEffects, next.bossAreaEffects) ||
    !sameEntityIds(previous.orbBeams, next.orbBeams) ||
    previous.towers.length !== next.towers.length ||
    previous.towers.some(
      (tower, index) =>
        tower.id !== next.towers[index]?.id ||
        tower.health !== next.towers[index]?.health ||
        tower.towerId !== next.towers[index]?.towerId,
    ) ||
    !sameTowerActions(previous.towerActions, next.towerActions) ||
    previous.towerSlotStates.some(
      (slot, index) =>
        slot.ownerId !== next.towerSlotStates[index]?.ownerId ||
        slot.slot !== next.towerSlotStates[index]?.slot ||
        slot.health !== next.towerSlotStates[index]?.health ||
        (slot.cooldown > 0) !==
          ((next.towerSlotStates[index]?.cooldown ?? 0) > 0),
    ) ||
    previous.towerSlotStates.length !== next.towerSlotStates.length ||
    previous.damageNumbers.length !== next.damageNumbers.length ||
    previous.damageNumbers.some(
      (number, index) =>
        number.id !== next.damageNumbers[index]?.id ||
        number.amount !== next.damageNumbers[index]?.amount ||
        number.target !== next.damageNumbers[index]?.target,
    )
  ) {
    return true;
  }
  return false;
}

function freezeRenderedPositions(
  next: GameState,
  rendered: GameState,
  preservePositions: boolean,
): GameState {
  if (!preservePositions) return next;

  const previousEnemies = new Map(
    rendered.enemies.map((enemy) => [enemy.id, enemy]),
  );
  const previousBullets = new Map(
    rendered.bullets.map((bullet) => [bullet.id, bullet]),
  );
  const previousGrenades = new Map(
    rendered.grenadeProjectiles.map((projectile) => [
      projectile.id,
      projectile,
    ]),
  );
  const previousBossProjectiles = new Map(
    rendered.bossProjectiles.map((projectile) => [
      projectile.id,
      projectile,
    ]),
  );

  return {
    ...next,
    player: { ...next.player, x: rendered.player.x, y: rendered.player.y },
    joinPlayer:
      next.joinPlayer && rendered.joinPlayer
        ? {
            ...next.joinPlayer,
            x: rendered.joinPlayer.x,
            y: rendered.joinPlayer.y,
          }
        : next.joinPlayer,
    enemies: next.enemies.map((enemy) => {
      const previous = previousEnemies.get(enemy.id);
      return previous ? { ...enemy, x: previous.x, y: previous.y } : enemy;
    }),
    bullets: next.bullets.map((bullet) => {
      const previous = previousBullets.get(bullet.id);
      return previous ? { ...bullet, x: previous.x, y: previous.y } : bullet;
    }),
    grenadeProjectiles: next.grenadeProjectiles.map((projectile) => {
      const previous = previousGrenades.get(projectile.id);
      return previous
        ? { ...projectile, x: previous.x, y: previous.y }
        : projectile;
    }),
    bossProjectiles: next.bossProjectiles.map((projectile) => {
      const previous = previousBossProjectiles.get(projectile.id);
      return previous
        ? { ...projectile, x: previous.x, y: previous.y }
        : projectile;
    }),
  };
}
const TOWER_RANGE_PREVIEW_COLORS = {
  burn: {
    backgroundColor: "rgba(249, 115, 22, 0.12)",
  },
  default: {
    backgroundColor: "rgba(148, 163, 184, 0.12)",
  },
  freeze: {
    backgroundColor: "rgba(56, 189, 248, 0.12)",
  },
  heal: {
    backgroundColor: "rgba(34, 197, 94, 0.12)",
  },
  poison: {
    backgroundColor: "rgba(168, 85, 247, 0.12)",
  },
  shield: {
    backgroundColor: "rgba(59, 130, 246, 0.12)",
  },
  slow: {
    backgroundColor: "rgba(234, 179, 8, 0.12)",
  },
} as const;
const essenceImage = getRemoteAssetSource("game/icons/essence_1.png");
const heartImage = getRemoteAssetSource("game/icons/health_1.png");
const bootsFastImage = getRemoteAssetSource("game/icons/boots_fast_1.png");
const rapidFireIcon = getRemoteAssetSource("game/icons/bullet_fast_1.png");
const highDamageIcon = getRemoteAssetSource(
  "game/icons/bullet_high_damage_1.png",
);
const crosshairImage = getRemoteAssetSource("game/icons/crosshair_1.png");
const medkitIcon = getRemoteAssetSource("game/icons/medkit_1.png");
const bombImage = getRemoteAssetSource("game/icons/bomb_1.png");
const ghostImage = getRemoteAssetSource("game/icons/ghost_1.png");
const playIcon = getRemoteAssetSource("game/icons/play_1.png");
const pauseIcon = getRemoteAssetSource("game/icons/pause_1.png");
const chestImage = getRemoteAssetSource("game/icons/chest_1.png");
const fireballImage = getRemoteAssetSource("game/weapon/fireball_1.png");
const smokeImage = getRemoteAssetSource("game/weapon/smoke_1.png");
const orbLaserSound = getRemoteAssetSource("game/sound/laser_1.mp3");
const playerShotSound = getRemoteAssetSource("game/sound/shoot_1.mp3");
const grenadeExplosionSound = getRemoteAssetSource(
  "game/sound/explosion_1.mp3",
);
const enemyHurtSounds = [
  getRemoteAssetSource("game/sound/enemy_hurt_1.mp3"),
  getRemoteAssetSource("game/sound/enemy_hurt_2.mp3"),
  getRemoteAssetSource("game/sound/enemy_hurt_3.mp3"),
];
const enemyBossHurtSound = getRemoteAssetSource(
  "game/sound/enemy_hurt_boss_1.mp3",
);
const playerHurtSounds = [
  getRemoteAssetSource("game/sound/player_hurt_1.mp3"),
  getRemoteAssetSource("game/sound/player_hurt_2.mp3"),
  getRemoteAssetSource("game/sound/player_hurt_3.mp3"),
];
const bossLaughSound = getRemoteAssetSource(
  "game/sound/enemy_laugh_boss_1.mp3",
);

function getTowerRangePreviewColors(tower: TowerRecord) {
  const bonuses = tower.bonuses;
  if ((bonuses.heal ?? 0) > 0) return TOWER_RANGE_PREVIEW_COLORS.heal;
  if ((bonuses.shield ?? 0) > 0) return TOWER_RANGE_PREVIEW_COLORS.shield;
  if ((bonuses.burn ?? 0) > 0) return TOWER_RANGE_PREVIEW_COLORS.burn;
  if (bonuses.freeze !== undefined) return TOWER_RANGE_PREVIEW_COLORS.freeze;
  if ((bonuses.poison ?? 0) > 0) return TOWER_RANGE_PREVIEW_COLORS.poison;
  if ((bonuses.slow ?? 0) > 0) return TOWER_RANGE_PREVIEW_COLORS.slow;
  return TOWER_RANGE_PREVIEW_COLORS.default;
}

function getTowerEffectParticles(
  towerId: number,
  range: number,
  animationTime: number,
) {
  const particleCount = 6;
  const particleLifetime = 1.8;
  const particleSize = 12;

  return Array.from({ length: particleCount }, (_, index) => {
    const particleTime =
      animationTime + (index * particleLifetime) / particleCount + (towerId % 13) * 0.11;
    const cycle = Math.floor(particleTime / particleLifetime);
    const progress = (particleTime % particleLifetime) / particleLifetime;
    const randomValue = (salt: number) => {
      const value =
        Math.sin(
          ((towerId % 1000) + 1) * 127.1 +
            (cycle * particleCount + index + salt) * 311.7,
        ) * 43758.5453;
      return value - Math.floor(value);
    };
    const angle = randomValue(0) * Math.PI * 2;
    const distance =
      Math.sqrt(randomValue(1)) * Math.max(0, range - particleSize);
    const riseDistance = 16 + randomValue(2) * 24;

    return {
      left:
        range +
        Math.cos(angle) * distance -
        particleSize / 2,
      top:
        range +
        Math.sin(angle) * distance -
        particleSize / 2 -
        riseDistance * progress,
      opacity: 0.8 * (1 - progress),
      scale: 0.65 + progress * 0.35,
    };
  });
}

function getWaveEnemyCount(
  wave: number,
  mission?: SurvivalMissionAdapter,
) {
  if (mission) {
    return mission.enemiesPerWave[wave - 1] ?? 0;
  }
  return getNormalWave(wave)?.enemyCount ?? getBaseWaveEnemyCount(wave);
}

function scaleEnemyForMission(
  enemy: Enemy,
  mission?: SurvivalMissionAdapter,
) {
  if (!mission) return enemy;
  return {
    ...enemy,
    health: enemy.health * mission.enemyHealthMultiplier,
    maxHealth: enemy.maxHealth * mission.enemyHealthMultiplier,
    damage: enemy.damage * mission.enemyDamageMultiplier,
  };
}

function getEncounterBossHealth(
  baseHealth: number,
  wave: number,
  mission?: SurvivalMissionAdapter,
) {
  if (mission) return baseHealth * mission.bossHealthMultiplier;
  return baseHealth + (Math.floor(wave / WAVES_PER_ARENA) - 1) * 250;
}

function getEnemiesRemainingInWave(game: GameState) {
  const pendingBoss =
    game.wave > 1 && game.wave % 3 === 0 && game.bossSpawnedAtWave !== game.wave
      ? 1
      : 0;
  const pendingArenaBoss =
    game.wave % WAVES_PER_ARENA === 0 &&
    game.bossPhase === "warning" &&
    !game.enemies.some((enemy) => enemy.arenaBossId)
      ? 1
      : 0;
  return (
    game.enemies.length + game.enemiesToSpawn + pendingBoss + pendingArenaBoss
  );
}

function replaySoundEffect(
  player: ReturnType<typeof createAppAudioPlayer> | null,
) {
  if (!player) return;
  void player
    .seekTo(0)
    .then(() => player.play())
    .catch(() => undefined);
}

function replayExplosionWithVibration(
  player: ReturnType<typeof createAppAudioPlayer> | null,
  vibrationEnabled: boolean,
  vibrationTimerRef: { current: ReturnType<typeof setInterval> | null },
) {
  if (!player) return;
  if (vibrationTimerRef.current) {
    clearInterval(vibrationTimerRef.current);
    vibrationTimerRef.current = null;
  }

  void player
    .seekTo(0)
    .then(() => {
      player.play();
      if (!vibrationEnabled) return;

      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(
        () => undefined,
      );
      vibrationTimerRef.current = setInterval(() => {
        if (!player.playing) {
          if (vibrationTimerRef.current) {
            clearInterval(vibrationTimerRef.current);
            vibrationTimerRef.current = null;
          }
          return;
        }
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(
          () => undefined,
        );
      }, 240);
    })
    .catch(() => {
      if (vibrationTimerRef.current) {
        clearInterval(vibrationTimerRef.current);
        vibrationTimerRef.current = null;
      }
    });
}

const arenaBackgrounds = [
  getRemoteAssetSource("game/arena/arena_1.png"),
  getRemoteAssetSource("game/arena/arena_2.png"),
  getRemoteAssetSource("game/arena/arena_3.png"),
  getRemoteAssetSource("game/arena/arena_4.jpg"),
];
function getWaveCountdownDuration(wave: number) {
  return wave % WAVES_PER_ARENA === 0
    ? BOSS_WAVE_COUNTDOWN_DURATION
    : REGULAR_WAVE_COUNTDOWN_DURATION;
}
function getPlayerVisualFacing(
  currentFacing: -1 | 1,
  horizontalMovement: number,
) {
  if (horizontalMovement > 0.12) return 1;
  if (horizontalMovement < -0.12) return -1;
  return currentFacing;
}

function getPlayerSpriteRow(player: PlayerState) {
  // Sprite rows and frame timing are derived locally from movement and aim state.
  const direction = player.isAiming
    ? player.facing
    : (player.movement ?? { x: 0, y: 0 });
  const horizontal = Math.abs(direction.x);
  const vertical = Math.abs(direction.y);

  if (Math.max(horizontal, vertical) < 0.1) return 4;
  if (horizontal >= vertical) return direction.x > 0 ? 0 : 1;
  return direction.y > 0 ? 3 : 2;
}

function getPlayerAnimationSpeed(player: PlayerState) {
  // Idle, walk, and run cadence follows local movement state, never network frame data.
  const movement = player.movement ?? { x: 0, y: 0 };
  if (Math.hypot(movement.x, movement.y) < 0.1) return 450;
  if (
    player.dashTimer > 0 ||
    getEffectivePlayerSpeed(player) > PLAYER_SPEED * 1.35
  ) {
    return 150;
  }
  return 250;
}

function getPlayerWeaponDirection(player: PlayerState) {
  const direction = player.isAiming
    ? player.facing
    : (player.movement ?? { x: 0, y: 0 });
  return Math.hypot(direction.x, direction.y) > 0.1
    ? direction
    : player.facing;
}

function isPlayerWeaponBehindSprite(player: PlayerState) {
  const direction = getPlayerWeaponDirection(player);
  return direction.y < 0 && Math.abs(direction.y) > Math.abs(direction.x);
}

function PlayerHeldItem({
  player,
  image,
}: {
  player: PlayerState;
  image?: ReturnType<typeof getRemoteAssetSource>;
}) {
  const weapon = getWeaponAssets(player.equippedWeaponId);
  const direction = getPlayerWeaponDirection(player);
  const isVertical = Math.abs(direction.y) > Math.abs(direction.x);
  const side = isVertical
    ? direction.y > 0
      ? -1
      : 1
    : direction.x < 0
      ? -1
      : 1;
  const isFacingLeft = direction.x < 0;
  const aimAngle = Math.atan2(direction.y, direction.x);
  const rotation = isFacingLeft ? aimAngle - Math.PI : aimAngle;
  const displaySize = player.radius * 1.4;
  const bodyCenter = player.radius * 1.3;
  const sideOffset = player.radius * (isVertical ? 1.05 : 1.25);
  const verticalOffset = isVertical && direction.y < 0 ? 0.4 : 0.8;

  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        width: displaySize,
        height: displaySize,
        left: bodyCenter + side * sideOffset - displaySize / 2,
        top: bodyCenter + player.radius * verticalOffset - displaySize / 2,
        transform: [{ rotate: `${rotation}rad` }],
      }}
    >
      <Image
        source={image ?? weapon.weaponImage}
        contentFit="contain"
        style={{
          width: "100%",
          height: "100%",
          transform: [{ scaleX: isFacingLeft ? -1 : 1 }],
        }}
      />
    </View>
  );
}

function PlayerAfterimages({
  player,
  position,
}: {
  player: PlayerState;
  position?: Animated.ValueXY;
}) {
  const isDashing = player.dashTimer > 0;
  const isSpeedBoosted = player.speedBoostTimer > 0;
  if (player.isDead || (!isDashing && !isSpeedBoosted)) return null;

  const trail = getAfterimageTrail(
    player,
    isDashing ? player.dashDirection : (player.movement ?? { x: 0, y: 0 }),
    player.radius,
    isDashing ? "dash" : "boost",
  );
  if (trail.length === 0) return null;

  return (
    <>
      {trail.map((afterimage, index) => (
        <Animated.View
          key={`${player.id}-afterimage-${index}`}
          pointerEvents="none"
          style={[
            styles.player,
            {
              left: position
                ? Animated.add(
                    position.x,
                    afterimage.x -
                      player.x -
                      player.radius * 1.3,
                  )
                : afterimage.x - player.radius * 1.3,
              top: position
                ? Animated.add(
                    position.y,
                    afterimage.y -
                      player.y -
                      player.radius * 1.3,
                  )
                : afterimage.y - player.radius * 1.3,
              width: player.radius * 2.6,
              height: player.radius * 2.6,
              opacity: afterimage.opacity,
              zIndex: getEntityDepthIndex(afterimage.y, player.radius),
              transform: [{ scale: ENTITY_VISUAL_SCALE }],
            },
          ]}
        >
          <PlayerSprite
            hero={player.hero}
            skinId={player.skinId}
            row={getPlayerSpriteRow(player)}
            displaySize={player.radius * 2.6}
            fallbackScaleX={player.visualFacing > 0 ? -1 : 1}
            animationSpeed={getPlayerAnimationSpeed(player)}
          />
        </Animated.View>
      ))}
    </>
  );
}

function getWarpFadeOpacity(remainingSeconds: number) {
  const progress = clamp(1 - remainingSeconds / WARP_TRANSITION_DURATION, 0, 1);
  return progress <= 0.5 ? progress * 2 : (1 - progress) * 2;
}

function getArenaBackground(wave: number) {
  const configuredMap = getNormalLevelForWave(wave).map;
  return configuredMap
    ? getRemoteAssetSource(configuredMap)
    : arenaBackgrounds[
        Math.floor(Math.max(0, wave - 1) / WAVES_PER_ARENA) %
          arenaBackgrounds.length
      ];
}

function getShieldTowerObstacles(
  towers: PlacedTower[],
): ShieldTowerObstacle[] {
  return towers.flatMap((tower) => {
    const record = getTowerById(tower.towerId);
    if (
      !record ||
      (record.bonuses.shield ?? 0) <= 0 ||
      tower.shieldRemaining <= 0 ||
      tower.shieldRechargeTimer > 0
    ) {
      return [];
    }

    return [
      {
        id: tower.id,
        x: tower.x,
        y: tower.y,
        range: record.range,
        shieldRemaining: tower.shieldRemaining,
      },
    ];
  });
}

const TOWER_COLLISION_RADIUS = 12;

function getTowerCollisionTargets(
  towers: PlacedTower[],
): TowerCollisionTarget[] {
  return towers.map((tower) => ({
    id: tower.id,
    x: tower.x,
    y: tower.y,
    radius: TOWER_COLLISION_RADIUS,
  }));
}

function consumeTowerShield(
  tower: PlacedTower,
  damage: number,
  rechargeDuration: number,
): PlacedTower {
  const shieldRemaining = Math.max(0, tower.shieldRemaining - damage);
  const shieldWasDepleted =
    tower.shieldRemaining > 0 && shieldRemaining === 0;
  return {
    ...tower,
    shieldRemaining,
    shieldRechargeTimer: shieldWasDepleted
      ? rechargeDuration
      : tower.shieldRechargeTimer,
  };
}

function advanceTowerShieldRecharge(towers: PlacedTower[], delta: number) {
  return towers.map((tower) => {
    if (tower.shieldRechargeTimer <= 0) return tower;
    const shieldRechargeTimer = Math.max(0, tower.shieldRechargeTimer - delta);
    if (shieldRechargeTimer > 0) {
      return { ...tower, shieldRechargeTimer };
    }

    return {
      ...tower,
      shieldRemaining: getTowerById(tower.towerId)?.bonuses.shield ?? 0,
      shieldRechargeTimer: 0,
    };
  });
}

function blockEnemiesAtTowers({
  enemies,
  previousEnemies,
  shieldTowers,
  towerTargets,
  livingPlayers,
  delta,
  collisionScale,
  bossDashActive,
}: {
  enemies: Enemy[];
  previousEnemies: Enemy[];
  shieldTowers: ShieldTowerObstacle[];
  towerTargets: TowerCollisionTarget[];
  livingPlayers: PlayerState[];
  delta: number;
  collisionScale: number;
  bossDashActive: boolean;
}) {
  const previousEnemiesById = new Map(
    previousEnemies.map((enemy) => [enemy.id, enemy]),
  );
  const shieldDamageByTower = new Map<number, number>();
  const remainingShieldByTower = new Map(
    shieldTowers.map((tower) => [tower.id, tower.shieldRemaining]),
  );
  const towerDamageByTower = new Map<number, number>();
  const damageNumbers: DamageNumber[] = [];
  const blockedBossDamage = new Set<"host" | "join">();
  const nextEnemies = enemies.map((enemy) => {
    const previousEnemy = previousEnemiesById.get(enemy.id) ?? enemy;
    const start = { x: previousEnemy.x, y: previousEnemy.y };
    const end = { x: enemy.x, y: enemy.y };
    let shieldDamagePopupTimer = enemy.towerShieldDamagePopupTimer ?? 0;
    let shieldDamagePopupAmount = enemy.towerShieldDamagePopupAmount ?? 0;
    const updateShieldDamagePopup = (
      nextEnemy: Enemy,
      damage = 0,
    ): Enemy => {
      if (damage > 0) {
        shieldDamagePopupAmount += damage;
        if (shieldDamagePopupTimer <= 0) shieldDamagePopupTimer = 0.35;
      }
      if (shieldDamagePopupTimer > 0) {
        shieldDamagePopupTimer = Math.max(0, shieldDamagePopupTimer - delta);
      }
      if (shieldDamagePopupAmount > 0 && shieldDamagePopupTimer <= 0) {
        const horizontalMovement = end.x - start.x;
        damageNumbers.push({
          id: Date.now() + Math.random(),
          x: nextEnemy.x,
          y: nextEnemy.y - nextEnemy.radius - 12,
          amount: Math.round(shieldDamagePopupAmount),
          life: 0.75,
          trailDirection:
            Math.abs(horizontalMovement) > 0.05
              ? horizontalMovement > 0
                ? 1
                : -1
              : 0,
          target: "shield",
        });
        shieldDamagePopupAmount = 0;
      }
      if (
        shieldDamagePopupTimer === 0 &&
        shieldDamagePopupAmount === 0 &&
        !enemy.towerShieldDamagePopupTimer &&
        !enemy.towerShieldDamagePopupAmount
      ) {
        return nextEnemy;
      }
      return {
        ...nextEnemy,
        towerShieldDamagePopupTimer: shieldDamagePopupTimer,
        towerShieldDamagePopupAmount: shieldDamagePopupAmount,
      };
    };
    let towerCollision: {
      tower: ShieldTowerObstacle;
      time: number;
      radius: number;
    } | null = null;

    for (const tower of shieldTowers) {
      const radius = tower.range + enemy.radius * collisionScale * 0.5;
      const startDistance = Math.hypot(start.x - tower.x, start.y - tower.y);
      const endDistance = Math.hypot(end.x - tower.x, end.y - tower.y);
      if (startDistance <= radius && endDistance > startDistance) continue;

      const time = getSegmentCircleEntryTime(start, end, tower, radius);
      if (time !== null && (!towerCollision || time < towerCollision.time)) {
        towerCollision = { tower, time, radius };
      }
    }

    if (!towerCollision) {
      let bodyCollision: {
        tower: TowerCollisionTarget;
        time: number;
        radius: number;
      } | null = null;
      for (const candidate of towerTargets) {
        const radius = candidate.radius + enemy.radius * collisionScale;
        const startDistance = Math.hypot(
          start.x - candidate.x,
          start.y - candidate.y,
        );
        const endDistance = Math.hypot(
          end.x - candidate.x,
          end.y - candidate.y,
        );
        if (startDistance <= radius && endDistance > startDistance) continue;

        const time = getSegmentCircleEntryTime(
          start,
          end,
          candidate,
          radius,
        );
        if (time !== null && (!bodyCollision || time < bodyCollision.time)) {
          bodyCollision = { tower: candidate, time, radius };
        }
      }

      if (!bodyCollision) return updateShieldDamagePopup(enemy);

      const { tower, time, radius } = bodyCollision;
      const contactX = start.x + (end.x - start.x) * time;
      const contactY = start.y + (end.y - start.y) * time;
      let directionX = contactX - tower.x;
      let directionY = contactY - tower.y;
      let directionLength = Math.hypot(directionX, directionY);
      if (directionLength === 0) {
        directionX = end.x - tower.x;
        directionY = end.y - tower.y;
        directionLength = Math.hypot(directionX, directionY);
      }
      if (directionLength === 0) {
        directionX = Math.cos(enemy.id);
        directionY = Math.sin(enemy.id);
        directionLength = 1;
      }
      const damage = Math.max(0, enemy.damage * delta);
      if (damage > 0) {
        towerDamageByTower.set(
          tower.id,
          (towerDamageByTower.get(tower.id) ?? 0) + damage,
        );
      }
      return updateShieldDamagePopup({
        ...enemy,
        x: tower.x + (directionX / directionLength) * (radius + 0.25),
        y: tower.y + (directionY / directionLength) * (radius + 0.25),
      });
    }

    const { tower, time, radius } = towerCollision;
    let contactX = start.x + (end.x - start.x) * time;
    let contactY = start.y + (end.y - start.y) * time;
    let directionX = contactX - tower.x;
    let directionY = contactY - tower.y;
    let directionLength = Math.hypot(directionX, directionY);
    if (directionLength === 0) {
      directionX = end.x - tower.x;
      directionY = end.y - tower.y;
      directionLength = Math.hypot(directionX, directionY);
    }
    if (directionLength === 0) {
      const angle = enemy.id;
      directionX = Math.cos(angle);
      directionY = Math.sin(angle);
      directionLength = 1;
    }
    contactX = tower.x + (directionX / directionLength) * (radius + 0.25);
    contactY = tower.y + (directionY / directionLength) * (radius + 0.25);

    const playerWillAbsorbContact = livingPlayers.some((candidate) => {
      const isInsideShield =
        Math.hypot(candidate.x - tower.x, candidate.y - tower.y) <=
        tower.range;
      const isTouchingEnemy =
        Math.hypot(candidate.x - contactX, candidate.y - contactY) <=
        (candidate.radius * 1.3 + enemy.radius) * collisionScale;
      return isInsideShield && isTouchingEnemy;
    });
    let shieldDamage = 0;
    if (!playerWillAbsorbContact && enemy.damage > 0) {
      shieldDamage = Math.min(
        remainingShieldByTower.get(tower.id) ?? 0,
        enemy.damage * delta,
      );
      remainingShieldByTower.set(
        tower.id,
        (remainingShieldByTower.get(tower.id) ?? 0) - shieldDamage,
      );
      shieldDamageByTower.set(
        tower.id,
        (shieldDamageByTower.get(tower.id) ?? 0) + shieldDamage,
      );
    }

    if (bossDashActive && enemy.arenaBossId) {
      for (const candidate of livingPlayers) {
        const playerHitTime = getSegmentCircleEntryTime(
          start,
          end,
          candidate,
          (enemy.radius + candidate.radius * 1.3) * collisionScale,
        );
        if (playerHitTime !== null && time <= playerHitTime) {
          blockedBossDamage.add(candidate.id);
        }
      }
    }

    return updateShieldDamagePopup(
      { ...enemy, x: contactX, y: contactY },
      shieldDamage,
    );
  });

  return {
    enemies: nextEnemies,
    shieldDamage: Array.from(shieldDamageByTower, ([towerId, damage]) => ({
      towerId,
      damage,
    })),
    towerDamage: Array.from(towerDamageByTower, ([towerId, damage]) => ({
      towerId,
      damage,
    })),
    damageNumbers,
    blockedBossDamage,
  };
}

// Shared simulation math and combat helpers live in separate modules.

function getPlayerDamageBuffMultiplier(player: PlayerState) {
  return (
    (1 + getBuddyBonus(player.buddyId, "attack") / 100) *
    (1 + player.upgrades.damagePercent / 100) *
    (player.highDamageTimer > 0 ? HIGH_DAMAGE_MULTIPLIER : 1)
  );
}

function getPlayerLevelDamageBonus(player: PlayerState) {
  return getHeroBaseDamage(player.level) - PLAYER_BASE_DAMAGE;
}

function getPlayerAttackDamage(player: PlayerState, baseDamage: number) {
  return (
    (baseDamage + getPlayerLevelDamageBonus(player)) *
    getPlayerDamageBuffMultiplier(player)
  );
}

function getEffectiveBulletDamage(player: PlayerState) {
  const weapon = getWeaponAssets(player.equippedWeaponId);
  const attackDamage = getPlayerAttackDamage(player, weapon.baseDamage);
  const criticalChance =
    getBuddyBonus(player.buddyId, "criticalChance") +
    player.upgrades.criticalChancePercent +
    (weapon.bonuses.critical ?? 0);
  const isCritical = Math.random() * 100 < criticalChance;
  return {
    damage: Math.round(attackDamage * (isCritical ? 1.5 : 1)),
    isCritical,
  };
}

function getPlayerPopupStats(player: PlayerState) {
  const baseHealth = getHeroBaseHealth(player.level);
  const weapon = getWeaponAssets(player.equippedWeaponId);
  const baseDamage = weapon.baseDamage + getPlayerLevelDamageBonus(player);
  const baseFireRate = Math.round(1 / NORMAL_FIRE_COOLDOWN);
  const fireRate = Math.round(1 / getEffectiveFireCooldown(player));
  const baseSpeed = Math.round(player.speed);
  const speed = Math.round(getEffectivePlayerSpeed(player));
  const defense =
    getBuddyBonus(player.buddyId, "defense") +
    player.upgrades.defensePercent;
  const critical =
    getBuddyBonus(player.buddyId, "criticalChance") +
    player.upgrades.criticalChancePercent +
    (weapon.bonuses.critical ?? 0);
  const bonusText = (base: number, effective: number) =>
    effective > base ? `+${effective - base}` : "";

  return [
    {
      label: "MAX HEALTH",
      value: `${baseHealth}`,
      bonus: bonusText(baseHealth, player.maxHealth),
    },
    {
      label: "DAMAGE",
      value: `${baseDamage}`,
      bonus: bonusText(
        baseDamage,
        Math.round(getPlayerAttackDamage(player, weapon.baseDamage)),
      ),
    },
    {
      label: "FIRE RATE",
      value: `${(1 / NORMAL_FIRE_COOLDOWN).toFixed(1)}/s`,
      bonus: bonusText(baseFireRate, fireRate),
    },
    {
      label: "SPEED",
      value: `${baseSpeed}`,
      bonus: bonusText(baseSpeed, speed),
    },
    {
      label: "DEFENSE",
      value: "0",
      bonus: bonusText(0, Math.round(defense)),
    },
    {
      label: "CRIT",
      value: "0%",
      bonus: bonusText(0, Math.round(critical)),
    },
  ];
}

function ActiveBuffBadge({ buff }: { buff: ActiveBuff }) {
  const badgeStyle =
    buff.kind === "speed"
      ? styles.speedBoostBadge
      : buff.kind === "rapidFire"
        ? styles.rapidFireBuffBadge
        : styles.highDamageBuffBadge;
  const duration =
    buff.kind === "speed"
      ? SPEED_BOOST_DURATION
      : buff.kind === "rapidFire"
        ? RAPID_FIRE_DURATION
        : HIGH_DAMAGE_DURATION;
  const fillColor =
    buff.kind === "speed"
      ? "rgba(34, 211, 238, 0.72)"
      : buff.kind === "rapidFire"
        ? "rgba(251, 146, 60, 0.72)"
        : "rgba(192, 132, 252, 0.72)";
  const remainingPercent = clamp((buff.remaining / duration) * 100, 0, 100);

  return (
    <View style={badgeStyle}>
      <View
        pointerEvents="none"
        style={[
          styles.activeBuffCooldownFill,
          { height: `${remainingPercent}%`, backgroundColor: fillColor },
        ]}
      />
      <Image
        source={
          buff.kind === "speed"
            ? bootsFastImage
            : buff.kind === "rapidFire"
              ? rapidFireIcon
              : highDamageIcon
        }
        style={styles.activeBuffIcon}
        contentFit="contain"
      />
    </View>
  );
}

function PlayerBuffIndicators({ player }: { player: PlayerState }) {
  const activeBuffs = getActiveBuffs(player);
  const badgeWidth = activeBuffs.length * 18 + (activeBuffs.length - 1) * 3;

  return (
    <>
      {activeBuffs.length > 0 && (
        <View
          pointerEvents="none"
          style={[
            styles.playerWorldBuffs,
            { left: player.radius - badgeWidth / 2 },
          ]}
        >
          {activeBuffs.map((buff) => (
            <ActiveBuffBadge key={buff.kind} buff={buff} />
          ))}
        </View>
      )}
      <View
        pointerEvents="none"
        style={[
          styles.playerWorldHealthTrack,
          { left: player.radius - 16 },
        ]}
      >
        <View
          style={[
            styles.playerWorldHealthFill,
            {
              width: `${Math.min(
                100,
                Math.max(
                  0,
                  player.maxHealth > 0
                    ? (player.health / player.maxHealth) * 100
                    : 0,
                ),
              )}%`,
            },
          ]}
        />
      </View>
    </>
  );
}

function DamageNumberLayer({
  damageNumbers,
  behindEntities,
}: {
  damageNumbers: DamageNumber[];
  behindEntities: boolean;
}) {
  return (
    <>
      {damageNumbers.map((damageNumber) => {
        const isHeal = damageNumber.target === "heal";
        const isExperiencePickup = isHeal && damageNumber.playerId !== undefined;
        const isGrenadePickup = damageNumber.target === "grenadePickup";
        const isMedkitPickup = damageNumber.target === "medkitPickup";
        const isSpeedPickup = damageNumber.target === "speedPickup";
        const isRapidFirePickup = damageNumber.target === "rapidFirePickup";
        const isHighDamagePickup = damageNumber.target === "highDamagePickup";
        const isConsumablePickup =
          isGrenadePickup ||
          isMedkitPickup ||
          isSpeedPickup ||
          isRapidFirePickup ||
          isHighDamagePickup;
        const lifetime = isHeal
          ? 1
          : isConsumablePickup
            ? 1.2
            : damageNumber.target === "player"
              ? 0.8
              : 0.75;
        const progress = 1 - damageNumber.life / lifetime;
        const isDamage =
          damageNumber.target === "player" ||
          damageNumber.target === "enemy" ||
          damageNumber.target === "shield";
        if (isDamage !== behindEntities) return null;
        const liftProgress = clamp(progress / 0.32, 0, 1);
        const dropProgress = clamp((progress - 0.32) / 0.68, 0, 1);
        const verticalBounce =
          progress < 0.32
            ? 22 * (1 - (1 - liftProgress) ** 2)
            : 22 - 30 * dropProgress ** 2;
        const trailDistance = (1 - Math.exp(-10 * progress)) * 18;
        const popScale =
          1 + Math.sin(Math.min(1, progress * 4) * Math.PI) * 0.15;

        return (
          <Text
            key={damageNumber.id}
            pointerEvents="none"
            style={[
              styles.damageNumber,
              isExperiencePickup
                ? styles.experienceNumber
                : isHeal
                  ? styles.healNumber
                : isConsumablePickup
                  ? styles.consumablePickupNumber
                  : damageNumber.target === "shield"
                    ? styles.shieldDamageNumber
                  : damageNumber.target === "player"
                    ? styles.playerDamageNumber
                    : styles.enemyDamageNumber,
              damageNumber.isCritical && styles.criticalDamageNumber,
              {
                left:
                  damageNumber.x -
                  (isConsumablePickup ? 76 : 36) -
                  (isDamage
                    ? (damageNumber.trailDirection ?? 0) * trailDistance
                    : 0),
                zIndex: behindEntities ? 0 : 1000,
                top:
                  damageNumber.y +
                  (isDamage
                    ? damageNumber.target === "player"
                      ? 22
                      : 18
                    : -progress * 28 * ENTITY_VISUAL_SCALE),
                opacity: Math.min(1, damageNumber.life * 2),
                transform: [
                  { translateY: isDamage ? -verticalBounce : 0 },
                  {
                    scale: ENTITY_VISUAL_SCALE * (isDamage ? popScale : 1),
                  },
                ],
              },
            ]}
          >
            {isHeal
              ? `+${Math.round(damageNumber.amount)}`
              : isGrenadePickup
                ? `+${damageNumber.amount} grenade`
                : isMedkitPickup
                  ? `+${damageNumber.amount} medkit`
                  : isSpeedPickup
                    ? "+speed"
                    : isRapidFirePickup
                      ? "+rapid fire"
                      : isHighDamagePickup
                        ? "+damage"
                        : `-${damageNumber.amount}`}
          </Text>
        );
      })}
    </>
  );
}

function createPlayer(
  id: PlayerState["id"],
  hero: string,
  x: number,
  y: number,
  name = id === "host" ? "Player 1" : "Player 2",
  skinColor = "#7dd3fc",
  skinId = "",
  orbEquipped = false,
  orbSkinId = DEFAULT_ORB_SKIN_ID,
  buddyId = "",
  weaponId: string = DEFAULT_WEAPON_ID,
  equippedTowerIds: TowerId[] = [],
): PlayerState {
  const maxHealth = Math.round(
    MAX_HEALTH * (1 + getBuddyBonus(buddyId, "maxHealth") / 100),
  );
  return {
    id,
    name,
    hero,
    skinId,
    skinColor,
    equippedWeaponId: getWeaponAssets(weaponId).id,
    equippedTowerIds,
    x,
    y,
    radius: PLAYER_RADIUS,
    health: maxHealth,
    maxHealth,
    level: 1,
    experience: 0,
    speed: PLAYER_SPEED,
    upgrades: {
      damagePercent: 0,
      fireRatePercent: 0,
      moveSpeedPercent: 0,
      defensePercent: 0,
      criticalChancePercent: 0,
    },
    speedBoostTimer: 0,
    rapidFireTimer: 0,
    highDamageTimer: 0,
    movement: { x: 0, y: 0 },
    isAiming: false,
    isManualAiming: false,
    facing: { x: 1, y: 0 },
    visualFacing: -1,
    orbEquipped,
    orbSkinId,
    buddyId: getBuddy(buddyId)?.id ?? "",
    orbSide: 1,
    orbFacing: -1,
    orbFireCooldown: 0,
    grenades: 3,
    heals: 2,
    dashCooldown: 0,
    dashTimer: 0,
    dashDirection: { x: 1, y: 0 },
    fireCooldown: 0,
    pendingDamage: 0,
    damageTimer: 0.45,
    hitFlashTimer: 0,
    knockbackX: 0,
    knockbackY: 0,
    isDead: false,
  };
}

function getOrbSideTarget(player: PlayerState) {
  if (player.facing.x < -0.12) return 1;
  if (player.facing.x > 0.12) return -1;
  return Math.sign(player.orbSide) || 1;
}

function getOrbSideAfterDelta(player: PlayerState, delta: number) {
  const targetSide = getOrbSideTarget(player);
  const smoothing = 1 - Math.exp(-delta * 1.8);
  return player.orbSide + (targetSide - player.orbSide) * smoothing;
}

function getOrbPosition(player: PlayerState, animationTime = 0) {
  const orbitAngle = animationTime * ORB_FLOAT_SPEED - Math.PI / 3;
  const orbitRadius = ORB_FLOAT_DISTANCE * ENTITY_VISUAL_SCALE;

  return {
    x: player.x + Math.cos(orbitAngle) * orbitRadius,
    y: player.y + Math.sin(orbitAngle) * orbitRadius,
  };
}

function getOrbTarget(
  player: PlayerState,
  enemies: Enemy[],
  animationTime = 0,
) {
  const orbPosition = getOrbPosition(player, animationTime);
  return enemies
    .filter(
      (enemy) =>
        enemy.health > 0 &&
        isInsideArenaFence(enemy, enemy.radius) &&
        Math.hypot(enemy.x - orbPosition.x, enemy.y - orbPosition.y) <=
          ORB_ATTACK_RANGE,
    )
    .sort(
      (first, second) =>
        Math.hypot(first.x - orbPosition.x, first.y - orbPosition.y) -
        Math.hypot(second.x - orbPosition.x, second.y - orbPosition.y),
    )[0];
}

function updateOrbFacing(
  player: PlayerState,
  target: Enemy | undefined,
  animationTime: number,
) {
  if (!target) return player;

  const orbPosition = getOrbPosition(player, animationTime);
  if (target.x === orbPosition.x) return player;

  return {
    ...player,
    orbFacing: target.x > orbPosition.x ? (1 as const) : (-1 as const),
  };
}

function getOrbScaleX(player: PlayerState) {
  // Orb artwork faces left by default, so flip it when targeting right.
  return player.orbFacing === 1 ? -1 : 1;
}

function getBuddyPosition(player: PlayerState, animationTime = 0) {
  const stepDuration = 1.8;
  const step = Math.floor(animationTime / stepDuration);
  const stepProgress = (animationTime / stepDuration) % 1;
  const easedProgress = stepProgress * stepProgress * (3 - 2 * stepProgress);
  const seedOffset = player.id === "join" ? 997 : 101;
  const waypoint = (index: number) => {
    const seed = Math.sin((index + seedOffset) * 127.1) * 43758.5453;
    const random = seed - Math.floor(seed);
    const angle = random * Math.PI * 2;
    const radius = (18 + random * 14) * ENTITY_VISUAL_SCALE;
    return {
      x: Math.cos(angle) * radius,
      y: 22 * ENTITY_VISUAL_SCALE + Math.sin(angle) * radius * 0.25,
    };
  };
  const current = waypoint(step);
  const next = waypoint(step + 1);
  return {
    x: player.x + current.x + (next.x - current.x) * easedProgress,
    y: player.y + current.y + (next.y - current.y) * easedProgress,
  };
}

function fireOrbAtNearestEnemy(
  player: PlayerState,
  enemies: Enemy[],
  damageNumbers: DamageNumber[],
  itemDrops: ConsumableDrop[],
  animationTime = 0,
  allowItemDrops = true,
) {
  if (!player.orbEquipped || player.isDead) {
    return {
      player,
      enemies,
      score: 0,
      message: "",
      beam: null as OrbBeam | null,
      deathEffect: null as EnemyDeathEffect | null,
    };
  }

  const orbPosition = getOrbPosition(player, animationTime);
  const target = getOrbTarget(player, enemies, animationTime);
  player = updateOrbFacing(player, target, animationTime);

  if (player.orbFireCooldown > 0) {
    return {
      player,
      enemies,
      score: 0,
      message: "",
      beam: null as OrbBeam | null,
      deathEffect: null as EnemyDeathEffect | null,
    };
  }

  if (!target) {
    return {
      player,
      enemies,
      score: 0,
      message: "",
      beam: null as OrbBeam | null,
      deathEffect: null as EnemyDeathEffect | null,
    };
  }

  const criticalHit =
    Math.random() * 100 <
    getBuddyBonus(player.buddyId, "criticalChance") +
      player.upgrades.criticalChancePercent;
  const damage = Math.round(
    getPlayerAttackDamage(player, ORB_ATTACK_DAMAGE) *
      (criticalHit ? 1.5 : 1),
  );
  const hitTarget = applyEnemyHit(target, orbPosition, 0);
  hitTarget.health -= damage;
  damageNumbers.push({
    id: Date.now() + Math.random(),
    x: hitTarget.x,
    y: hitTarget.y - hitTarget.radius - 12,
    amount: damage,
    life: 0.75,
    target: "enemy",
  });

  const defeated = hitTarget.health <= 0;
  if (defeated && allowItemDrops) {
    itemDrops.push(...makeEnemyDrops(hitTarget, itemDrops));
  }

  return {
    player: { ...player, orbFireCooldown: ORB_ATTACK_COOLDOWN },
    enemies: defeated
      ? enemies.filter((enemy) => enemy.id !== hitTarget.id)
      : enemies.map((enemy) => (enemy.id === hitTarget.id ? hitTarget : enemy)),
    score: defeated ? getEnemyScoreReward(hitTarget) : 0,
    deathEffect: defeated ? makeEnemyDeathEffect(hitTarget) : null,
    message: defeated
      ? hitTarget.arenaBossId
        ? `${getArenaBossById(hitTarget.arenaBossId)?.name ?? "Boss"} defeated!`
        : hitTarget.isBoss
          ? "Boss defeated!"
          : "Plant down!"
      : "",
    beam: {
      id: Date.now() + Math.random(),
      playerId: player.id,
      orbSkinId: player.orbSkinId,
      startX: orbPosition.x,
      startY: orbPosition.y,
      endX: hitTarget.x,
      endY: hitTarget.y,
      life: ORB_BEAM_DURATION,
    } satisfies OrbBeam,
  };
}

function createInitialGame(
  selectedHero: string,
  selectedSkinColor = "#7dd3fc",
  selectedSkinId = "",
  orbEquipped = false,
  orbSkinId = DEFAULT_ORB_SKIN_ID,
  buddyId = "",
  weaponId = DEFAULT_WEAPON_ID,
  equippedTowerIds: TowerId[] = [],
): GameState {
  return {
    player: createPlayer(
      "host",
      selectedHero,
      ARENA_WIDTH / 2,
      ARENA_HEIGHT / 2,
      undefined,
      selectedSkinColor,
      selectedSkinId,
      orbEquipped,
      orbSkinId,
      buddyId,
      weaponId,
      equippedTowerIds,
    ),
    joinPlayer: null,
    reviveState: null,
    grenadeAimPreview: null,
    enemies: [],
    towers: [],
    towerActions: [],
    towerSlotStates: [],
    bullets: [],
    orbBeams: [],
    itemDrops: [],
    grenadeProjectiles: [],
    grenadeExplosions: [],
    enemyDeathEffects: [],
    damageNumbers: [],
    pendingPlayerDamage: 0,
    playerDamageTimer: 0.45,
    score: 0,
    wave: 1,
    arenaBackgroundWave: 1,
    waveCountdown: getWaveCountdownDuration(1),
    warpTransitionTimer: 0,
    powerUpChoices: [],
    warpPending: false,
    enemiesToSpawn: getWaveEnemyCount(1),
    isRunning: true,
    isPaused: false,
    message: "Wave 1",
    grenades: 3,
    heals: 2,
    dashCooldown: 0,
    fireCooldown: 0,
    spawnCooldown: 0,
    bossSpawnedAtWave: null,
    bossHealth: 0,
    bossHealthMax: 0,
    bossName: "Thorn Titan",
    bossConfigId: null,
    bossPhase: "idle",
    bossPhaseTimer: 0,
    bossAttackPhase: "cooldown",
    bossAttackTimer: 0,
    bossTelegraphTarget: null,
    bossDashDirection: null,
    bossDashHasHit: false,
    bossProjectiles: [],
    bossAreaEffects: [],
    bossAddSpawnTimer: 0,
    bossAddWarningTimer: 0,
    bossAddSpawnSide: null,
    bossEntrySide: "top",
    bossHitId: 0,
  };
}

function advancePlayerDash(player: PlayerState, delta: number): PlayerState {
  const dashStep = Math.min(delta, player.dashTimer);
  if (dashStep <= 0) return player;

  const dashSpeed = DASH_DISTANCE / DASH_DURATION;
  return {
    ...player,
    x: clamp(
      player.x + player.dashDirection.x * dashSpeed * dashStep,
      ARENA_FENCE_PADDING + player.radius,
      ARENA_WIDTH - ARENA_FENCE_PADDING - player.radius,
    ),
    y: clamp(
      player.y + player.dashDirection.y * dashSpeed * dashStep,
      ARENA_FENCE_PADDING + player.radius,
      ARENA_HEIGHT - ARENA_FENCE_PADDING - player.radius,
    ),
    dashTimer: Math.max(0, player.dashTimer - delta),
    movement: player.dashDirection,
    facing: player.dashDirection,
    visualFacing: getPlayerVisualFacing(
      player.visualFacing,
      player.dashDirection.x,
    ),
  };
}

type RemotePlayerMovement = Omit<PlayerMovementUpdate, "playerId"> & {
  receivedAt: number;
};

function getPlayerMovementSnapshot(player: PlayerState): RemotePlayerMovement {
  const movement = player.movement ?? { x: 0, y: 0 };
  const moving = Math.hypot(movement.x, movement.y) > 0.05;
  return {
    x: player.x,
    y: player.y,
    velocityX: 0,
    velocityY: 0,
    direction: normalize(moving ? movement : player.facing),
    moving,
    receivedAt: Date.now(),
  };
}

function interpolateRemotePlayer(
  player: PlayerState,
  movement: RemotePlayerMovement,
  delta: number,
  smoothing = REMOTE_PLAYER_POSITION_SMOOTHING,
): PlayerState {
  // Frame-rate-independent smoothing prevents packet updates from stepping between frames.
  const amount = 1 - Math.exp(-smoothing * delta);
  const ageMs = Math.max(0, Date.now() - movement.receivedAt);
  const extrapolationSeconds =
    Math.min(
      ageMs + REMOTE_PLAYER_POSITION_PREDICTION_LEAD_MS,
      REMOTE_MOVEMENT_EXTRAPOLATION_MS,
    ) / 1000;
  const targetX = clamp(
    movement.x + movement.velocityX * extrapolationSeconds,
    ARENA_FENCE_PADDING + player.radius,
    ARENA_WIDTH - ARENA_FENCE_PADDING - player.radius,
  );
  const targetY = clamp(
    movement.y + movement.velocityY * extrapolationSeconds,
    ARENA_FENCE_PADDING + player.radius,
    ARENA_HEIGHT - ARENA_FENCE_PADDING - player.radius,
  );
  const isFresh = ageMs < REMOTE_MOVEMENT_EXTRAPOLATION_MS;
  const isMoving = movement.moving && isFresh;
  const movementVector = isMoving ? movement.direction : { x: 0, y: 0 };
  const visualFacing = isMoving
    ? getPlayerVisualFacing(player.visualFacing, movement.direction.x)
    : player.visualFacing;
  const x = player.x + (targetX - player.x) * amount;
  const y = player.y + (targetY - player.y) * amount;
  if (
    Math.abs(targetX - x) < 0.01 &&
    Math.abs(targetY - y) < 0.01 &&
    player.movement?.x === movementVector.x &&
    player.movement?.y === movementVector.y &&
    player.visualFacing === visualFacing
  ) {
    return player;
  }

  return {
    ...player,
    x,
    y,
    movement: movementVector,
    visualFacing,
  };
}

function getTowerSlotState(
  towerSlotStates: TowerSlotState[],
  ownerId: PlayerState["id"],
  slot: number,
  tower: TowerRecord,
): TowerSlotState {
  return (
    towerSlotStates.find(
      (towerSlot) =>
        towerSlot.ownerId === ownerId && towerSlot.slot === slot,
    ) ?? {
      ownerId,
      slot,
      health: tower.health,
      cooldown: 0,
    }
  );
}

function setTowerSlotState(
  towerSlotStates: TowerSlotState[],
  nextState: TowerSlotState,
): TowerSlotState[] {
  return [
    ...towerSlotStates.filter(
      (towerSlot) =>
        towerSlot.ownerId !== nextState.ownerId ||
        towerSlot.slot !== nextState.slot,
    ),
    nextState,
  ];
}

function advanceTowerActions(
  state: GameState,
  delta: number,
): Pick<GameState, "towers" | "towerActions" | "towerSlotStates"> {
  let towers = state.towers;
  let towerSlotStates = (state.towerSlotStates ?? []).map((towerSlot) => ({
    ...towerSlot,
    cooldown: Math.max(0, towerSlot.cooldown - delta),
  }));
  const towerActions: TowerAction[] = [];

  for (const action of state.towerActions ?? []) {
    const player =
      action.playerId === "host" ? state.player : state.joinPlayer;
    if (
      !player ||
      player.isDead ||
      state.reviveState?.reviverId === action.playerId
    ) {
      continue;
    }

    const remaining = Math.max(0, action.remaining - delta);
    if (remaining > 0) {
      towerActions.push({ ...action, remaining });
      continue;
    }

    const towerRecord = getTowerById(action.towerId);
    if (!towerRecord) continue;

    if (action.kind === "place") {
      const towerSlotState = getTowerSlotState(
        towerSlotStates,
        action.playerId,
        action.slot,
        towerRecord,
      );
      if (
        player.equippedTowerIds[action.slot] !== action.towerId ||
        towerSlotState.cooldown > 0 ||
        towers.some(
          (tower) =>
            tower.ownerId === action.playerId && tower.slot === action.slot,
        )
      ) {
        continue;
      }

      towers = [
        ...towers,
        {
          id: Date.now() + Math.random(),
          towerId: action.towerId,
          ownerId: action.playerId,
          slot: action.slot,
          x: action.x ?? player.x,
          y: action.y ?? player.y,
          health: Math.min(towerSlotState.health, towerRecord.health),
          maxHealth: towerRecord.health,
          shieldRemaining: Math.max(0, towerRecord.bonuses.shield ?? 0),
          shieldRechargeTimer: 0,
        },
      ];
    } else {
      const placedTower = towers.find(
        (tower) =>
          tower.id === action.placedTowerId &&
          tower.ownerId === action.playerId &&
          tower.slot === action.slot,
      );
      if (!placedTower) continue;

      towers = towers.filter((tower) => tower.id !== placedTower.id);
      towerSlotStates = setTowerSlotState(towerSlotStates, {
        ownerId: action.playerId,
        slot: action.slot,
        health: placedTower.health,
        cooldown: 0,
      });
    }
  }

  return { towers, towerActions, towerSlotStates };
}

function applyPlayerAction(
  state: GameState,
  playerId: PlayerState["id"],
  action: string,
  direction: Vector,
  grenadeRange = DEFAULT_GRENADE_RANGE,
  towerSlot?: number,
): GameState {
  const player = playerId === "host" ? state.player : state.joinPlayer;
  const isHost = playerId === "host";
  const grenades = isHost ? state.grenades : (player?.grenades ?? 0);
  const heals = isHost ? state.heals : (player?.heals ?? 0);
  if (action === "cancel-tower-action") {
    const towerActions = (state.towerActions ?? []).filter(
      (towerAction) => towerAction.playerId !== playerId,
    );
    return towerActions.length === (state.towerActions ?? []).length
      ? state
      : { ...state, towerActions, message: "Tower action canceled" };
  }

  if (!player || player.isDead || state.reviveState?.reviverId === playerId) {
    return state;
  }
  if (
    (state.towerActions ?? []).some(
      (towerAction) => towerAction.playerId === playerId,
    ) &&
    (action === "dash" || action === "grenade")
  ) {
    return state;
  }

  if (
    (action === "place-tower" || action === "remove-tower") &&
    towerSlot !== undefined &&
    Number.isInteger(towerSlot) &&
    towerSlot >= 0 &&
    towerSlot < player.equippedTowerIds.length
  ) {
    if (
      (state.towerActions ?? []).some(
        (pending) => pending.playerId === playerId,
      )
    ) {
      return state;
    }

    const placedTower = state.towers.find(
      (tower) => tower.ownerId === playerId && tower.slot === towerSlot,
    );
    if (action === "remove-tower") {
      if (
        !placedTower ||
        Math.hypot(player.x - placedTower.x, player.y - placedTower.y) >
          TOWER_REMOVAL_RANGE
      ) {
        return state;
      }
      return {
        ...state,
        towerActions: [
          ...(state.towerActions ?? []),
          {
            playerId,
            slot: towerSlot,
            towerId: placedTower.towerId,
            kind: "remove",
            placedTowerId: placedTower.id,
            remaining: TOWER_ACTION_DURATION,
          },
        ],
        message: `Retrieving ${getTowerById(placedTower.towerId)?.name ?? "tower"}`,
      };
    }

    const towerRecord = getTowerById(player.equippedTowerIds[towerSlot]);
    if (!towerRecord || placedTower) return state;
    const towerSlotState = getTowerSlotState(
      state.towerSlotStates ?? [],
      playerId,
      towerSlot,
      towerRecord,
    );
    if (towerSlotState.cooldown > 0) return state;

    return {
      ...state,
      towerActions: [
        ...(state.towerActions ?? []),
        {
          playerId,
          slot: towerSlot,
          towerId: towerRecord.id,
          kind: "place",
          x: player.x,
          y: player.y,
          remaining: TOWER_ACTION_DURATION,
        },
      ],
      message: `Placing ${towerRecord.name}`,
    };
  }

  if (action === "dash" && player.dashCooldown <= 0) {
    const dashDirection = normalize(direction);
    const dashCooldownDuration =
      DASH_COOLDOWN *
      (1 - getBuddyBonus(player.buddyId, "dashCooldownReduction") / 100);
    const updatedPlayer = {
      ...player,
      dashTimer: DASH_DURATION,
      dashDirection,
      facing: dashDirection,
      visualFacing: getPlayerVisualFacing(player.visualFacing, dashDirection.x),
      dashCooldown: dashCooldownDuration,
    };
    return {
      ...state,
      player: isHost ? updatedPlayer : state.player,
      joinPlayer: isHost ? state.joinPlayer : updatedPlayer,
      dashCooldown: isHost ? dashCooldownDuration : state.dashCooldown,
    };
  }

  if (action === "heal" && heals > 0 && player.health < player.maxHealth) {
    const healPower = Math.round(
      35 * (1 + getBuddyBonus(player.buddyId, "healingReceived") / 100),
    );
    const healedAmount = Math.min(healPower, player.maxHealth - player.health);
    const updatedPlayer = {
      ...player,
      heals: heals - 1,
      health: player.health + healedAmount,
    };
    return {
      ...state,
      player: isHost ? updatedPlayer : state.player,
      joinPlayer: isHost ? state.joinPlayer : updatedPlayer,
      heals: isHost ? heals - 1 : state.heals,
      damageNumbers: [
        ...state.damageNumbers,
        {
          id: Date.now() + Math.random(),
          x: player.x,
          y: player.y - player.radius - 16,
          amount: healedAmount,
          life: 1,
          target: "heal",
        },
      ],
      message: `+${healedAmount} health`,
    };
  }

  if (action === "grenade" && grenades > 0) {
    const grenadeDirection = normalize(direction);
    const updatedPlayer = { ...player, grenades: grenades - 1 };
    return {
      ...state,
      player: isHost ? updatedPlayer : state.player,
      joinPlayer: isHost ? state.joinPlayer : updatedPlayer,
      grenades: isHost ? grenades - 1 : state.grenades,
      grenadeProjectiles: [
        ...state.grenadeProjectiles,
        {
          id: Date.now() + Math.random(),
          playerId: player.id,
          x: player.x + grenadeDirection.x * (player.radius + 10),
          y: player.y + grenadeDirection.y * (player.radius + 10),
          vx: grenadeDirection.x,
          vy: grenadeDirection.y,
          elapsed: 0,
          fuse:
            Math.max(
              0.08,
              clamp(grenadeRange, GRENADE_MIN_RANGE, GRENADE_MAX_RANGE) -
                (player.radius + 10),
            ) / GRENADE_SPEED,
        },
      ],
      grenadeAimPreview: null,
      message: "Grenade thrown!",
    };
  }

  return state;
}

export type SurvivalGameProps = {
  selectedHero?: string;
  selectedSkinColor?: string;
  selectedSkinId?: string;
  multiplayerMode?: string;
  multiplayerRole?: string;
  roomCode?: string;
  playerName?: string;
  profilePicture?: string;
  profileBorder?: string;
  orbEquipped?: boolean;
  orbSkinId?: string;
  buddyId?: string;
  mission?: SurvivalMissionAdapter;
  onMissionComplete?: () => void;
};

export function SurvivalGame({
  selectedHero = DEFAULT_HERO_ID,
  selectedSkinColor = "#7dd3fc",
  selectedSkinId = "",
  multiplayerMode,
  multiplayerRole,
  roomCode,
  playerName,
  profilePicture,
  profileBorder,
  orbEquipped = false,
  orbSkinId = DEFAULT_ORB_SKIN_ID,
  buddyId = "",
  mission,
  onMissionComplete,
}: SurvivalGameProps) {
  const missionRef = useRef(mission);
  useEffect(() => {
    missionRef.current = mission;
  }, [mission]);
  const isLocalMultiplayer =
    multiplayerMode === "online-host" ||
    multiplayerMode === "online-join";
  const [activeRoomCode, setActiveRoomCode] = useState(roomCode ?? "");
  const [multiplayerRoomMessage, setMultiplayerRoomMessage] = useState("");
  const localProfilePicture = isProfilePictureId(profilePicture)
    ? profilePicture
    : DEFAULT_PROFILE_PICTURE;
  const localProfileBorder = getProfileBorder(profileBorder).id;
  const [equippedWeaponId, setEquippedWeaponId] =
    useState(DEFAULT_WEAPON_ID);
  const [equippedTowerIds, setEquippedTowerIds] = useState<TowerId[]>([]);
  const equippedWeaponIdRef = useRef(equippedWeaponId);
  const [game, setGameState] = useState<GameState>(() => {
    const initial = createInitialGame(
      multiplayerRole === "join" ? DEFAULT_HERO_ID : selectedHero,
      multiplayerRole === "join" ? "#7dd3fc" : selectedSkinColor,
      multiplayerRole === "join" ? "" : selectedSkinId,
      multiplayerRole === "join" ? false : orbEquipped,
      multiplayerRole === "join" ? DEFAULT_ORB_SKIN_ID : orbSkinId,
      multiplayerRole === "join" ? "" : buddyId,
      equippedWeaponId,
      equippedTowerIds,
    );
    if (mission) {
      initial.enemiesToSpawn = getWaveEnemyCount(1, mission);
      initial.itemDrops = [];
      initial.missionStatus = "waves";
      initial.extractionPosition = {
        x: ARENA_WIDTH / 2,
        y: ARENA_HEIGHT - 95,
      };
    }
    if (multiplayerRole !== "join") {
      initial.player.name = playerName ?? initial.player.name;
    }
    initial.player.name = playerName ?? initial.player.name;
    if (
      multiplayerMode === "online-host" ||
      multiplayerMode === "online-join"
    ) {
      initial.isRunning = false;
      initial.message = "Waiting in lobby";
    }
    if (multiplayerRole === "join") {
      initial.joinPlayer = createPlayer(
        "join",
        selectedHero,
        ARENA_WIDTH / 2 + 20,
        ARENA_HEIGHT / 2,
        playerName ?? "Player 2",
        selectedSkinColor,
        selectedSkinId,
        orbEquipped,
        orbSkinId,
        buddyId,
        equippedWeaponId,
        equippedTowerIds,
      );
    }
    return initial;
  });
  const gameRef = useRef(game);
  const renderedGameRef = useRef(game);
  const [warpTransitionOpacity] = useState(
    () => new Animated.Value(getWarpFadeOpacity(game.warpTransitionTimer)),
  );
  const entityPositions = useMemo<EntityPositionValues>(() => new Map(), []);
  const setGame = useCallback<Dispatch<SetStateAction<GameState>>>((action) => {
    const previous = gameRef.current;
    const next = typeof action === "function" ? action(previous) : action;
    if (next === previous) return;

    gameRef.current = next;
    warpTransitionOpacity.setValue(
      getWarpFadeOpacity(next.warpTransitionTimer),
    );
    if (!isLocalMultiplayer) {
      renderedGameRef.current = next;
      setGameState(next);
      return;
    }

    syncEntityPositions(
      next,
      entityPositions,
      isLocalMultiplayer && multiplayerRole === "join",
    );
    if (shouldPublishGameState(previous, next)) {
      const rendered = freezeRenderedPositions(
        next,
        renderedGameRef.current,
        previous.isRunning && next.isRunning,
      );
      renderedGameRef.current = rendered;
      setGameState(rendered);
    }
  }, [
    entityPositions,
    isLocalMultiplayer,
    multiplayerRole,
    warpTransitionOpacity,
  ]);
  const getEntityPositionValue = useCallback(
    (id: string, x: number, y: number) =>
      isLocalMultiplayer
        ? getEntityPosition(entityPositions, id, x, y)
        : undefined,
    [entityPositions, isLocalMultiplayer],
  );
  useEffect(() => {
    if (isLocalMultiplayer) {
      syncEntityPositions(
        gameRef.current,
        entityPositions,
        isLocalMultiplayer && multiplayerRole === "join",
      );
    }
  }, [entityPositions, isLocalMultiplayer, multiplayerRole]);
  const applyEquippedWeapon = useCallback(
    (weaponId: WeaponId) => {
      equippedWeaponIdRef.current = weaponId;
      setEquippedWeaponId(weaponId);
      setGame((previous) => {
        if (multiplayerRole === "join") {
          if (
            !previous.joinPlayer ||
            previous.joinPlayer.equippedWeaponId === weaponId
          ) {
            return previous;
          }
          return {
            ...previous,
            joinPlayer: {
              ...previous.joinPlayer,
              equippedWeaponId: weaponId,
            },
          };
        }
        if (previous.player.equippedWeaponId === weaponId) {
          return previous;
        }
        return {
          ...previous,
          player: {
            ...previous.player,
            equippedWeaponId: weaponId,
          },
        };
      });
    },
    [multiplayerRole, setGame],
  );
  const applyEquippedTowers = useCallback(
    (towerIds: TowerId[]) => {
      setEquippedTowerIds(towerIds);
      setGame((previous) => {
        if (multiplayerRole === "join") {
          if (!previous.joinPlayer) return previous;
          return {
            ...previous,
            joinPlayer: {
              ...previous.joinPlayer,
              equippedTowerIds: towerIds,
            },
          };
        }
        return {
          ...previous,
          player: {
            ...previous.player,
            equippedTowerIds: towerIds,
          },
        };
      });
    },
    [multiplayerRole, setGame],
  );
  useEffect(() => {
    let isMounted = true;
    const unsubscribe = subscribeToPlayerInventory((inventory) => {
      applyEquippedWeapon(inventory.equippedWeapon);
      applyEquippedTowers(inventory.equippedTowers);
    });
    void loadPlayerInventory()
      .then((inventory) => {
        if (isMounted) {
          applyEquippedWeapon(inventory.equippedWeapon);
          applyEquippedTowers(inventory.equippedTowers);
        }
      })
      .catch((error: unknown) => {
        console.error("Could not load equipped weapon.", error);
      });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [applyEquippedTowers, applyEquippedWeapon]);
  const [dismissedBossChestId, setDismissedBossChestId] = useState<
    number | null
  >(null);
  const [joystick, setJoystick] = useState({ x: 0, y: 0, active: false });
  const [battleControlSettings, setBattleControlSettings] =
    useState<BattleControlSettings>(DEFAULT_BATTLE_CONTROLS);
  const [bossAddWarningOpacity] = useState(() => new Animated.Value(1));
  const [bossEntryMarkerOpacity] = useState(() => new Animated.Value(1));
  const [aimDirection, setAimDirection] = useState<Vector>({ x: 1, y: 0 });
  const [earnedCoins, setEarnedCoins] = useState(0);
  const [earnedXp, setEarnedXp] = useState(0);
  const [isDoublingRewards, setIsDoublingRewards] = useState(false);
  const [hasDoubledRewards, setHasDoubledRewards] = useState(false);
  const [doubleRewardsMessage, setDoubleRewardsMessage] = useState("");
  const [doubleRewardsStatus, setDoubleRewardsStatus] = useState<
    "loading" | "success" | "error" | null
  >(null);
  const [isFireHeld, setIsFireHeld] = useState(false);
  const [fireAimJoystick, setFireAimJoystick] = useState({ x: 0, y: 0 });
  const [autoFireEnabled, setAutoFireEnabled] = useState(true);
  const [ghostAnimationTime, setGhostAnimationTime] = useState(0);
  const [autoAimTargetId, setAutoAimTargetId] = useState<number | null>(null);
  const [selectedWeapon, setSelectedWeapon] = useState<"gun" | "grenade">(
    "gun",
  );
  const [selectedTowerSlot, setSelectedTowerSlot] = useState<number | null>(
    null,
  );
  const [powerUpSelection, setPowerUpSelection] = useState<{
    choiceKey: string;
    id: PowerUpId;
  } | null>(null);
  const [statsPopupPlayerId, setStatsPopupPlayerId] = useState<
    PlayerState["id"] | null
  >(null);
  const [grenadeAim, setGrenadeAim] = useState<{
    direction: Vector;
    range: number;
    cancelTargeted: boolean;
  } | null>(null);
  const [reviveTarget, setReviveTarget] = useState<PlayerState["id"] | null>(
    null,
  );
  const multiplayer = useSurvivalMultiplayer(
    game,
    multiplayerMode === "online-host" ||
      multiplayerMode === "online-join",
    gameRef,
  );
  const {
    readiness: multiplayerReadiness,
    setReadiness: setMultiplayerReadiness,
    readinessRef: multiplayerReadinessRef,
    isLobby: isMultiplayerLobby,
    setIsLobby: setIsMultiplayerLobby,
    isLobbyClosed,
    setIsLobbyClosed,
    isConnected: isMultiplayerConnected,
    setIsConnected: setIsMultiplayerConnected,
    connectionStatus: multiplayerConnectionStatus,
    setConnectionStatus: setMultiplayerConnectionStatus,
    players: lobbyPlayers,
    setPlayers: setLobbyPlayers,
    socketRef: multiplayerSocketRef,
  } = multiplayer;
  const { width, height } = useWindowDimensions();
  const [arenaViewport, setArenaViewport] = useState({ width: 0, height: 0 });
  const viewportWidth = arenaViewport.width || width;
  const viewportHeight = arenaViewport.height || height;
  const updateArenaViewport = useCallback(
    ({ width: nextWidth, height: nextHeight }: { width: number; height: number }) => {
      setArenaViewport((current) =>
        current.width === nextWidth && current.height === nextHeight
          ? current
          : { width: nextWidth, height: nextHeight },
      );
    },
    [],
  );
  const controlPositionStyle = (
    controlId: BattleControlId,
    controlWidth: number,
    controlHeight: number,
  ) => {
    const control = battleControlSettings.controls[controlId];
    const horizontalOffset = controlId === "grenade" ? 2 : 0;
    let targetX = width * control.x + horizontalOffset;
    let targetY = height * control.y;
    if (controlId === "tower2" && battleControlSettings.mode !== "custom") {
      const tower1 = battleControlSettings.controls.tower1;
      const direction = battleControlSettings.mode === "lefty" ? -1 : 1;
      const towerButtonGap =
        (controlWidth * tower1.size + controlWidth * control.size) / 2 + 4;
      targetX = width * tower1.x + direction * towerButtonGap;
    }
    const centerX = Math.max(
      (controlWidth * control.size) / 2,
      Math.min(
        width - (controlWidth * control.size) / 2,
        targetX,
      ),
    );
    const centerY = Math.max(
      (controlHeight * control.size) / 2,
      Math.min(height - (controlHeight * control.size) / 2, targetY),
    );
    return {
      left: centerX - controlWidth / 2,
      top: centerY - controlHeight / 2,
      width: controlWidth,
      height: controlHeight,
      opacity: control.opacity,
      transform: [{ scale: control.size }],
    };
  };
  const localPlayerId: PlayerState["id"] =
    multiplayerRole === "join" ? "join" : "host";
  const reviveTargetIsAlive =
    reviveTarget === "host"
      ? !game.player.isDead
      : reviveTarget === "join"
        ? !!game.joinPlayer && !game.joinPlayer.isDead
        : false;
  const localPlayer =
    (localPlayerId === "join" ? game.joinPlayer : game.player) ?? game.player;
  const placedTowerSlots = game.towers
    .filter((tower) => tower.ownerId === localPlayer.id)
    .map((tower) => tower.slot);
  const retrievableTowerSlots = game.towers
    .filter(
      (tower) =>
        tower.ownerId === localPlayer.id &&
        Math.hypot(localPlayer.x - tower.x, localPlayer.y - tower.y) <=
          TOWER_REMOVAL_RANGE,
    )
    .map((tower) => tower.slot);
  const towerCooldowns = [0, 1].map(
    (slot) =>
      game.towerSlotStates?.find(
        (towerSlot) =>
          towerSlot.ownerId === localPlayer.id && towerSlot.slot === slot,
      )?.cooldown ?? 0,
  );
  const towerSlotDetails = [0, 1].map((slot) => {
    const tower = getTowerById(localPlayer.equippedTowerIds[slot]);
    if (!tower) {
      return { status: "EMPTY", healthRatio: 0, shieldRatio: null };
    }

    const placedTower = game.towers.find(
      (candidate) =>
        candidate.ownerId === localPlayer.id && candidate.slot === slot,
    );
    const action = game.towerActions?.find(
      (candidate) =>
        candidate.playerId === localPlayer.id && candidate.slot === slot,
    );
    const savedSlot = game.towerSlotStates?.find(
      (candidate) =>
        candidate.ownerId === localPlayer.id && candidate.slot === slot,
    );
    const cooldown = savedSlot?.cooldown ?? 0;
    const health = placedTower?.health ?? savedSlot?.health ?? tower.health;
    const shieldCapacity = tower.bonuses.shield ?? 0;
    const rechargeDuration = tower.recharge ?? 0;
    const shieldRatio =
      shieldCapacity <= 0
        ? null
        : placedTower
          ? placedTower.shieldRechargeTimer > 0 && rechargeDuration > 0
            ? clamp(
                1 - placedTower.shieldRechargeTimer / rechargeDuration,
                0,
                1,
              )
            : clamp(placedTower.shieldRemaining / shieldCapacity, 0, 1)
          : cooldown > 0
            ? 0
            : 1;
    const status = action
      ? action.kind === "place"
        ? "SETTING"
        : "RETRIEVING"
      : placedTower
        ? placedTower.shieldRechargeTimer > 0 &&
          (tower.bonuses.shield ?? 0) > 0
          ? "CHARGING"
          : retrievableTowerSlots.includes(slot)
            ? "PICKUP"
            : "PLACED"
        : cooldown > 0
          ? `CD ${Math.ceil(cooldown)}s`
          : "READY";
    return {
      status,
      healthRatio: clamp(health / tower.health, 0, 1),
      shieldRatio,
    };
  });
  const activeTowerAction = (game.towerActions ?? []).find(
    (towerAction) => towerAction.playerId === localPlayer.id,
  );
  const towerActionActive = !!activeTowerAction;
  const carriedTower =
    selectedTowerSlot === null || towerActionActive
      ? undefined
      : getTowerById(localPlayer.equippedTowerIds[selectedTowerSlot]);
  const bossChest = game.itemDrops.find((drop) => drop.kind === "chest");
  const showBossChestConversation =
    game.isRunning &&
    !game.isPaused &&
    game.powerUpChoices.length === 0 &&
    !!bossChest &&
    dismissedBossChestId !== bossChest.id;
  const powerUpChoiceKey = `${game.wave}:${game.powerUpChoices
    .map((choice) => choice.id)
    .join("|")}`;
  const selectedPowerUp =
    powerUpSelection?.choiceKey === powerUpChoiceKey
      ? (game.powerUpChoices.find(
          (choice) => choice.id === powerUpSelection.id,
        ) ?? null)
      : null;
  const vibrationEnabledRef = useRef(true);
  const vibrationPreferenceLoadedRef = useRef(false);
  const lastDamageEventIdRef = useRef<number | null>(null);
  const lastPlayerHurtSoundAtRef = useRef(0);
  const lastBossLaughAtRef = useRef(0);
  const knownBossPhaseRef = useRef<BossPhase>("idle");
  const knownBossHitIdRef = useRef(0);
  const bossLaughPlayerRef = useRef<ReturnType<
    typeof createAppAudioPlayer
  > | null>(null);
  const hasDownedPlayer = game.player.isDead || !!game.joinPlayer?.isDead;
  const hasEquippedOrb =
    (game.player.orbEquipped && !game.player.isDead) ||
    (!!game.joinPlayer?.orbEquipped && !game.joinPlayer.isDead);
  const hasActiveTowerEffect = game.towers.some((placedTower) => {
    const tower = getTowerById(placedTower.towerId);
    return (
      !!tower &&
      !(
        placedTower.shieldRechargeTimer > 0 &&
        (tower.bonuses.shield ?? 0) > 0
      )
    );
  });
  const hostAimDirection =
    localPlayerId === "host" ? aimDirection : game.player.facing;
  const joinAimDirection =
    localPlayerId === "join"
      ? aimDirection
      : (game.joinPlayer?.facing ?? { x: 1, y: 0 });
  const isReviveRequested = reviveTarget !== null;
  const isLocalPlayerReviving =
    isReviveRequested || game.reviveState?.reviverId === localPlayerId;
  const otherPlayer = localPlayerId === "host" ? game.joinPlayer : game.player;
  const nearbyDownedPlayer =
    otherPlayer?.isDead &&
    localPlayer &&
    Math.hypot(otherPlayer.x - localPlayer.x, otherPlayer.y - localPlayer.y) <=
      REVIVE_RANGE
      ? otherPlayer
      : null;

  useEffect(() => {
    let isMounted = true;
    void getBattleControlSettings().then((settings) => {
      if (isMounted) setBattleControlSettings(settings);
    });
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!game.bossAddSpawnSide) {
      bossAddWarningOpacity.setValue(1);
      return;
    }

    const flicker = Animated.loop(
      Animated.sequence([
        Animated.timing(bossAddWarningOpacity, {
          toValue: 0.18,
          duration: 180,
          useNativeDriver: true,
        }),
        Animated.timing(bossAddWarningOpacity, {
          toValue: 1,
          duration: 180,
          useNativeDriver: true,
        }),
      ]),
    );
    flicker.start();
    return () => flicker.stop();
  }, [bossAddWarningOpacity, game.bossAddSpawnSide]);

  useEffect(() => {
    if (game.bossPhase !== "warning") {
      bossEntryMarkerOpacity.setValue(1);
      return;
    }

    const flicker = Animated.loop(
      Animated.sequence([
        Animated.timing(bossEntryMarkerOpacity, {
          toValue: 0.15,
          duration: 220,
          useNativeDriver: true,
        }),
        Animated.timing(bossEntryMarkerOpacity, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }),
      ]),
    );
    flicker.start();
    return () => flicker.stop();
  }, [bossEntryMarkerOpacity, game.bossPhase]);

  useEffect(() => {
    let isMounted = true;
    void getVibrationEnabled().then((enabled) => {
      if (isMounted) {
        vibrationEnabledRef.current = enabled;
        vibrationPreferenceLoadedRef.current = true;
      }
    });
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    const playerShotPlayer = createAppAudioPlayer(playerShotSound);
    const orbLaserPlayer = createAppAudioPlayer(orbLaserSound);
    const grenadeExplosionPlayer = createAppAudioPlayer(grenadeExplosionSound);
    const enemyHurtPlayers = enemyHurtSounds.map((sound) =>
      createAppAudioPlayer(sound),
    );
    const enemyBossHurtPlayer = createAppAudioPlayer(enemyBossHurtSound);
    const bossLaughPlayer = createAppAudioPlayer(bossLaughSound);
    bossLaughPlayer.volume = soundEffectsVolumeRef.current;
    bossLaughPlayerRef.current = bossLaughPlayer;
    const playerHurtPlayers = playerHurtSounds.map((sound) =>
      createAppAudioPlayer(sound),
    );
    playerShotPlayer.volume = soundEffectsVolumeRef.current;
    orbLaserPlayer.volume = soundEffectsVolumeRef.current * 0.7;
    grenadeExplosionPlayer.volume = soundEffectsVolumeRef.current;
    for (const player of enemyHurtPlayers) {
      player.volume = soundEffectsVolumeRef.current;
    }
    enemyBossHurtPlayer.volume = soundEffectsVolumeRef.current;
    for (const player of playerHurtPlayers) {
      player.volume = soundEffectsVolumeRef.current;
    }
    playerShotPlayerRef.current = playerShotPlayer;
    orbLaserPlayerRef.current = orbLaserPlayer;
    grenadeExplosionPlayerRef.current = grenadeExplosionPlayer;
    enemyHurtPlayersRef.current = enemyHurtPlayers;
    enemyBossHurtPlayerRef.current = enemyBossHurtPlayer;
    playerHurtPlayersRef.current = playerHurtPlayers;

    return () => {
      playerShotPlayer.pause();
      playerShotPlayer.remove();
      orbLaserPlayer.pause();
      orbLaserPlayer.remove();
      grenadeExplosionPlayer.pause();
      grenadeExplosionPlayer.remove();
      for (const player of enemyHurtPlayers) {
        player.pause();
        player.remove();
      }
      enemyBossHurtPlayer.pause();
      enemyBossHurtPlayer.remove();
      bossLaughPlayer.pause();
      bossLaughPlayer.remove();
      bossLaughPlayerRef.current = null;
      for (const player of playerHurtPlayers) {
        player.pause();
        player.remove();
      }
      playerShotPlayerRef.current = null;
      orbLaserPlayerRef.current = null;
      grenadeExplosionPlayerRef.current = null;
      enemyHurtPlayersRef.current = [];
      enemyBossHurtPlayerRef.current = null;
      playerHurtPlayersRef.current = [];
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    const unsubscribe = subscribeToSoundEffectsVolume((volume) => {
      soundEffectsVolumeRef.current = volume;
      if (playerShotPlayerRef.current)
        playerShotPlayerRef.current.volume = volume;
      if (orbLaserPlayerRef.current) {
        orbLaserPlayerRef.current.volume = volume * 0.7;
      }
      if (grenadeExplosionPlayerRef.current) {
        grenadeExplosionPlayerRef.current.volume = volume;
      }
      for (const player of enemyHurtPlayersRef.current) {
        player.volume = volume;
      }
      if (enemyBossHurtPlayerRef.current) {
        enemyBossHurtPlayerRef.current.volume = volume;
      }
      if (bossLaughPlayerRef.current) {
        bossLaughPlayerRef.current.volume = volume;
      }
      for (const player of playerHurtPlayersRef.current) {
        player.volume = volume;
      }
    });
    void getSoundEffectsVolume().then((volume) => {
      if (isMounted) {
        soundEffectsVolumeRef.current = volume;
        soundEffectsLoadedRef.current = true;
        if (playerShotPlayerRef.current) {
          playerShotPlayerRef.current.volume = volume;
        }
        if (orbLaserPlayerRef.current) {
          orbLaserPlayerRef.current.volume = volume * 0.7;
        }
        if (grenadeExplosionPlayerRef.current) {
          grenadeExplosionPlayerRef.current.volume = volume;
        }
        for (const player of enemyHurtPlayersRef.current) {
          player.volume = volume;
        }
        if (enemyBossHurtPlayerRef.current) {
          enemyBossHurtPlayerRef.current.volume = volume;
        }
        for (const player of playerHurtPlayersRef.current) {
          player.volume = volume;
        }
      }
    });
    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    const bullets = game.bullets;
    const currentIds = new Set(bullets.map((bullet) => bullet.id));
    if (knownBulletIdsRef.current === null) {
      knownBulletIdsRef.current = currentIds;
      return;
    }

    const firedByLocalPlayer = bullets.some(
      (bullet) =>
        !knownBulletIdsRef.current?.has(bullet.id) &&
        bullet.playerId === localPlayerId,
    );
    knownBulletIdsRef.current = currentIds;
    if (
      firedByLocalPlayer &&
      soundEffectsLoadedRef.current &&
      soundEffectsVolumeRef.current > 0
    ) {
      replaySoundEffect(playerShotPlayerRef.current);
    }
  }, [game.bullets, localPlayerId]);

  useEffect(() => {
    const beams = game.orbBeams;
    const currentIds = new Set(beams.map((beam) => beam.id));
    if (knownOrbBeamIdsRef.current === null) {
      knownOrbBeamIdsRef.current = currentIds;
      return;
    }

    const firedByLocalOrb = beams.some(
      (beam) =>
        !knownOrbBeamIdsRef.current?.has(beam.id) &&
        beam.playerId === localPlayerId,
    );
    knownOrbBeamIdsRef.current = currentIds;
    if (
      firedByLocalOrb &&
      soundEffectsLoadedRef.current &&
      soundEffectsVolumeRef.current > 0
    ) {
      replaySoundEffect(orbLaserPlayerRef.current);
    }
  }, [game.orbBeams, localPlayerId]);

  useEffect(() => {
    const effects = game.enemyDeathEffects;
    const currentIds = new Set(effects.map((effect) => effect.id));
    if (knownEnemyDeathIdsRef.current === null) {
      knownEnemyDeathIdsRef.current = currentIds;
      return;
    }

    const newDeathEffects = effects.filter(
      (effect) => !knownEnemyDeathIdsRef.current?.has(effect.id),
    );
    knownEnemyDeathIdsRef.current = currentIds;
    if (!soundEffectsLoadedRef.current || soundEffectsVolumeRef.current <= 0) {
      return;
    }

    for (const effect of newDeathEffects) {
      if (effect.isArenaBoss) {
        replaySoundEffect(enemyBossHurtPlayerRef.current);
      } else if (enemyHurtPlayersRef.current.length > 0) {
        const soundIndex = Math.floor(
          Math.random() * enemyHurtPlayersRef.current.length,
        );
        replaySoundEffect(enemyHurtPlayersRef.current[soundIndex]);
      }
    }
  }, [game.enemyDeathEffects]);

  useEffect(() => {
    const explosions = game.grenadeExplosions;
    const currentIds = new Set(explosions.map((explosion) => explosion.id));
    if (knownGrenadeExplosionIdsRef.current === null) {
      knownGrenadeExplosionIdsRef.current = currentIds;
      return;
    }

    const explodedByLocalPlayer = explosions.some(
      (explosion) =>
        !knownGrenadeExplosionIdsRef.current?.has(explosion.id) &&
        explosion.playerId === localPlayerId,
    );
    knownGrenadeExplosionIdsRef.current = currentIds;
    if (explodedByLocalPlayer) {
      replayExplosionWithVibration(
        grenadeExplosionPlayerRef.current,
        vibrationPreferenceLoadedRef.current && vibrationEnabledRef.current,
        explosionVibrationTimerRef,
      );
    }
  }, [game.grenadeExplosions, localPlayerId]);

  useEffect(() => {
    const effects = game.bossAreaEffects;
    const currentIds = new Set(effects.map((effect) => effect.id));
    if (knownBossAreaEffectIdsRef.current === null) {
      knownBossAreaEffectIdsRef.current = currentIds;
      return;
    }

    const hasNewExplosion = effects.some(
      (effect) => !knownBossAreaEffectIdsRef.current?.has(effect.id),
    );
    knownBossAreaEffectIdsRef.current = currentIds;
    if (!hasNewExplosion) return;

    replayExplosionWithVibration(
      grenadeExplosionPlayerRef.current,
      vibrationPreferenceLoadedRef.current && vibrationEnabledRef.current,
      explosionVibrationTimerRef,
    );
  }, [game.bossAreaEffects]);

  useEffect(() => {
    const localDamageEvent = [...game.damageNumbers]
      .reverse()
      .find(
        (damageNumber) =>
          damageNumber.target === "player" &&
          damageNumber.playerId === localPlayerId,
      );

    if (
      !localDamageEvent ||
      localDamageEvent.id === lastDamageEventIdRef.current
    ) {
      return;
    }

    lastDamageEventIdRef.current = localDamageEvent.id;
    const now = Date.now();
    if (
      soundEffectsLoadedRef.current &&
      soundEffectsVolumeRef.current > 0 &&
      now - lastPlayerHurtSoundAtRef.current >= PLAYER_HURT_SOUND_COOLDOWN_MS &&
      playerHurtPlayersRef.current.length > 0
    ) {
      const soundIndex = Math.floor(
        Math.random() * playerHurtPlayersRef.current.length,
      );
      replaySoundEffect(playerHurtPlayersRef.current[soundIndex]);
      lastPlayerHurtSoundAtRef.current = now;
    }
    if (vibrationPreferenceLoadedRef.current && vibrationEnabledRef.current) {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(
        () => undefined,
      );
    }
  }, [game.damageNumbers, localPlayerId]);

  useEffect(() => {
    const enteredPhase =
      game.bossPhase === "entrance" && knownBossPhaseRef.current !== "entrance";
    const wasHit = game.bossHitId > knownBossHitIdRef.current;
    knownBossPhaseRef.current = game.bossPhase;
    knownBossHitIdRef.current = game.bossHitId;
    if (!enteredPhase && !wasHit) return;

    const now = Date.now();
    if (
      !soundEffectsLoadedRef.current ||
      soundEffectsVolumeRef.current <= 0 ||
      now - lastBossLaughAtRef.current < BOSS_LAUGH_COOLDOWN_MS
    ) {
      return;
    }
    lastBossLaughAtRef.current = now;
    replaySoundEffect(bossLaughPlayerRef.current);
  }, [game.bossPhase, game.bossHitId]);

  useEffect(() => {
    if (
      !hasDownedPlayer &&
      !hasEquippedOrb &&
      !localPlayer.buddyId &&
      !hasActiveTowerEffect
    ) {
      return;
    }

    let animationFrame = 0;
    let lastUpdate = 0;
    const animateGhost = (timestamp: number) => {
      if (timestamp - lastUpdate >= 1000 / 30) {
        const animationTime = timestamp / 1000;
        setGhostAnimationTime(animationTime);
        lastUpdate = timestamp;
      }
      animationFrame = requestAnimationFrame(animateGhost);
    };

    animationFrame = requestAnimationFrame(animateGhost);
    return () => cancelAnimationFrame(animationFrame);
  }, [
    hasDownedPlayer,
    hasEquippedOrb,
    hasActiveTowerEffect,
    localPlayer.buddyId,
  ]);

  useEffect(() => {
    if (Platform.OS !== "android" || !game.isRunning) {
      return;
    }

    const backSubscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => true,
    );
    return () => backSubscription.remove();
  }, [game.isRunning]);

  const playerNumber = multiplayerRole === "join" ? 2 : 1;
  const playerBadge = `P${playerNumber}`;
  const multiplayerPeerRole = multiplayerRole === "join" ? "guest" : "host";
  const makeHudPlayer = (
    id: string,
    badge: string,
    role: "host" | "guest",
    player: PlayerState,
  ) => {
    const lobbyProfile = lobbyPlayers.find((entry) => entry.role === role);
    const isLocalProfile = role === multiplayerPeerRole;
    return {
      id,
      badge,
      role,
      player,
      profilePicture: isProfilePictureId(lobbyProfile?.profilePicture)
        ? lobbyProfile.profilePicture
        : isLocalProfile
          ? localProfilePicture
          : DEFAULT_PROFILE_PICTURE,
      profileBorder: lobbyProfile?.profileBorder
        ? getProfileBorder(lobbyProfile.profileBorder).id
        : isLocalProfile
          ? localProfileBorder
          : DEFAULT_PROFILE_BORDER,
    };
  };
  const hudPlayers: {
    id: string;
    badge: string;
    role: "host" | "guest";
    player: PlayerState;
    profilePicture: ProfilePictureId;
    profileBorder: string;
  }[] = [
    makeHudPlayer(
      localPlayerId,
      playerBadge,
      localPlayerId === "host" ? "host" : "guest",
      localPlayer,
    ),
  ];
  const guestIsReady = lobbyPlayers.some(
    (player) => player.role !== "host" && player.ready,
  );
  const reviveCountdown = game.reviveState
    ? Math.max(0, Math.ceil(REVIVE_DURATION - game.reviveState.progress))
    : isReviveRequested
      ? REVIVE_DURATION
      : 0;
  const arenaScale = useMemo(() => {
    return (
      Math.max(viewportWidth / ARENA_WIDTH, viewportHeight / ARENA_HEIGHT) * 1.55
    );
  }, [viewportHeight, viewportWidth]);
  const fenceGlow = {
    top:
      localPlayer.y <=
      ARENA_FENCE_PADDING + localPlayer.radius + 24,
    right:
      localPlayer.x >=
      ARENA_WIDTH - ARENA_FENCE_PADDING - localPlayer.radius - 24,
    bottom:
      localPlayer.y >=
      ARENA_HEIGHT - ARENA_FENCE_PADDING - localPlayer.radius - 24,
    left:
      localPlayer.x <=
      ARENA_FENCE_PADDING + localPlayer.radius + 24,
  };
  const fencePulseOpacity =
    0.22 + (Math.sin(ghostAnimationTime * 6) + 1) * 0.09;
  const arenaCamera = useMemo(() => {
    const scaledArenaWidth = ARENA_WIDTH * arenaScale;
    const scaledArenaHeight = ARENA_HEIGHT * arenaScale;
    return {
      x: clamp(
        viewportWidth / 2 - localPlayer.x * arenaScale,
        viewportWidth - scaledArenaWidth - 2,
        2,
      ),
      y: clamp(
        viewportHeight / 2 - localPlayer.y * arenaScale,
        viewportHeight - scaledArenaHeight - 2,
        2,
      ),
    };
  }, [arenaScale, localPlayer.x, localPlayer.y, viewportHeight, viewportWidth]);
  const [arenaCameraPosition] = useState(
    () => new Animated.ValueXY({ x: arenaCamera.x, y: arenaCamera.y }),
  );
  const arenaCameraCoordsRef = useRef(arenaCamera);
  const updateArenaCameraPosition = useCallback((x: number, y: number) => {
    if (
      arenaCameraCoordsRef.current.x === x &&
      arenaCameraCoordsRef.current.y === y
    ) {
      return;
    }
    arenaCameraCoordsRef.current = { x, y };
    arenaCameraPosition.setValue({ x, y });
  }, [arenaCameraPosition]);
  useEffect(() => {
    if (!isLocalMultiplayer) return;
    const player =
      (localPlayerId === "join"
        ? gameRef.current.joinPlayer
        : gameRef.current.player) ?? gameRef.current.player;
    const scaledArenaWidth = ARENA_WIDTH * arenaScale;
    const scaledArenaHeight = ARENA_HEIGHT * arenaScale;
    updateArenaCameraPosition(
      clamp(
        viewportWidth / 2 - player.x * arenaScale,
        viewportWidth - scaledArenaWidth - 2,
        2,
      ),
      clamp(
        viewportHeight / 2 - player.y * arenaScale,
        viewportHeight - scaledArenaHeight - 2,
        2,
      ),
    );
  }, [
    arenaScale,
    gameRef,
    isLocalMultiplayer,
    localPlayerId,
    updateArenaCameraPosition,
    viewportHeight,
    viewportWidth,
  ]);
  const towerActionCancelControl =
    battleControlSettings.controls.towerActionCancel;
  const towerActionCancelSize = towerActionCancelControl.size;
  const towerActionCancelCenterX = clamp(
    arenaCamera.x +
      localPlayer.x * arenaScale +
      width * (towerActionCancelControl.x - 0.5),
    (120 * towerActionCancelSize) / 2,
    width - (120 * towerActionCancelSize) / 2,
  );
  const towerActionCancelCenterY = clamp(
    arenaCamera.y +
      localPlayer.y * arenaScale +
      height * (towerActionCancelControl.y - 0.5),
    (44 * towerActionCancelSize) / 2,
    height - (44 * towerActionCancelSize) / 2,
  );
  const towerActionCancelPositionStyle = {
    ...controlPositionStyle("towerActionCancel", 120, 44),
    left: towerActionCancelCenterX - 60,
    top: towerActionCancelCenterY - 22,
  };
  const movementRef = useRef<Vector>({ x: 0, y: 0 });
  const lastJoystickVisualUpdateRef = useRef(0);
  const lastFireAimVisualUpdateRef = useRef(0);
  const aimRef = useRef<Vector>({ x: 1, y: 0 });
  const autoFireTargetRef = useRef<Vector | null>(null);
  const autoAimTargetIdRef = useRef<number | null>(null);
  const autoAimCrosshairTarget =
    autoFireEnabled &&
    selectedWeapon === "gun" &&
    selectedTowerSlot === null &&
    game.isRunning &&
    !game.isPaused &&
    game.powerUpChoices.length === 0 &&
    !localPlayer.isDead &&
    !isLocalPlayerReviving
      ? game.enemies.find((enemy) => enemy.id === autoAimTargetId) ?? null
      : null;
  const selectedWeaponRef = useRef<"gun" | "grenade">("gun");
  const selectedTowerSlotRef = useRef<number | null>(null);
  const grenadeAimRef = useRef<{
    active: boolean;
    direction: Vector;
    range: number;
    cancelTargeted: boolean;
  }>({
    active: false,
    direction: { x: 1, y: 0 },
    range: DEFAULT_GRENADE_RANGE,
    cancelTargeted: false,
  });
  const grenadeAimOriginRef = useRef<Vector>({ x: 0, y: 0 });
  const remoteInputRef = useRef<PlayerInput>({
    aim: { x: 1, y: 0 },
    movement: { x: 0, y: 0 },
    firing: false,
    manualAiming: false,
    weapon: "gun",
    grenadeAiming: false,
    grenadeRange: DEFAULT_GRENADE_RANGE,
    grenadeCancelTargeted: false,
    towerSlot: null,
    reviveTargetId: null,
  });
  const remoteInputReceivedAtRef = useRef(0);
  const remoteMovementRef = useRef<
    Partial<Record<PlayerState["id"], RemotePlayerMovement>>
  >({});
  const lastRemoteMovementPacketAtRef = useRef<
    Partial<Record<PlayerState["id"], number>>
  >({});
  const lastSentMovementRef = useRef<{
    x: number;
    y: number;
    timestamp: number;
  } | null>(null);
  const [remoteTowerSlot, setRemoteTowerSlot] = useState<number | null>(null);

  useEffect(() => {
    if (game.isRunning && !game.isPaused) return;

    movementRef.current = { x: 0, y: 0 };
  }, [game.isPaused, game.isRunning]);

  const coinsAwardedRef = useRef(false);
  const xpAwardedRef = useRef(false);
  const doubleRewardsClaimedRef = useRef(false);
  const highScoreRecordedRef = useRef(false);
  const soundEffectsVolumeRef = useRef(0.75);
  const soundEffectsLoadedRef = useRef(false);
  const knownBulletIdsRef = useRef<Set<number> | null>(null);
  const knownOrbBeamIdsRef = useRef<Set<number> | null>(null);
  const knownEnemyDeathIdsRef = useRef<Set<number> | null>(null);
  const knownGrenadeExplosionIdsRef = useRef<Set<number> | null>(null);
  const knownBossAreaEffectIdsRef = useRef<Set<number> | null>(null);
  const explosionVibrationTimerRef = useRef<ReturnType<
    typeof setInterval
  > | null>(null);
  const playerShotPlayerRef = useRef<ReturnType<
    typeof createAppAudioPlayer
  > | null>(null);
  const orbLaserPlayerRef = useRef<
    ReturnType<typeof createAppAudioPlayer> | null
  >(
    null,
  );
  const grenadeExplosionPlayerRef = useRef<ReturnType<
    typeof createAppAudioPlayer
  > | null>(null);
  const enemyHurtPlayersRef = useRef<
    ReturnType<typeof createAppAudioPlayer>[]
  >([]);
  const enemyBossHurtPlayerRef = useRef<ReturnType<
    typeof createAppAudioPlayer
  > | null>(null);
  const playerHurtPlayersRef = useRef<
    ReturnType<typeof createAppAudioPlayer>[]
  >([]);

  useEffect(() => () => {
    if (explosionVibrationTimerRef.current) {
      clearInterval(explosionVibrationTimerRef.current);
      explosionVibrationTimerRef.current = null;
    }
  });
  const grenadePreview = game.grenadeAimPreview;
  const grenadePreviewPlayer = grenadePreview
    ? grenadePreview.playerId === "join"
      ? game.joinPlayer
      : game.player
    : null;
  const grenadeLanding =
    grenadePreview && grenadePreviewPlayer
      ? {
          x: clamp(
            grenadePreviewPlayer.x +
              grenadePreview.direction.x * grenadePreview.range,
            0,
            ARENA_WIDTH,
          ),
          y: clamp(
            grenadePreviewPlayer.y +
              grenadePreview.direction.y * grenadePreview.range,
            0,
            ARENA_HEIGHT,
          ),
        }
      : null;
  const towerCarryPreviews = [game.player, game.joinPlayer].flatMap((player) => {
    if (!player) return [];
    const slot =
      player.id === localPlayerId
        ? selectedTowerSlot
        : player.id === "join" && multiplayerRole === "host"
          ? remoteTowerSlot
          : null;
    if (
      slot === null ||
      game.towers.some(
        (tower) => tower.ownerId === player.id && tower.slot === slot,
      )
    ) {
      return [];
    }
    const tower = getTowerById(player.equippedTowerIds[slot]);
    return tower ? [{ player, tower }] : [];
  });
  const carriedTowerForHost = towerCarryPreviews.find(
    ({ player }) => player.id === game.player.id,
  )?.tower;
  const carriedTowerForJoin = game.joinPlayer
    ? towerCarryPreviews.find(
        ({ player }) => player.id === game.joinPlayer?.id,
      )?.tower
    : undefined;

  useEffect(() => {
    if (!reviveTarget) return;
    if (reviveTargetIsAlive) {
      const completed = setTimeout(() => setReviveTarget(null), 0);
      return () => clearTimeout(completed);
    }
    const timeout = setTimeout(
      () => setReviveTarget(null),
      (REVIVE_DURATION + 2) * 1000,
    );
    return () => clearTimeout(timeout);
  }, [reviveTarget, reviveTargetIsAlive]);

  const sendPlayerAction = useCallback(
    (
      action:
        | "dash"
        | "heal"
        | "grenade"
        | "place-tower"
        | "remove-tower"
        | "cancel-tower-action",
      direction: Vector = aimRef.current,
      grenadeRange = DEFAULT_GRENADE_RANGE,
      towerSlot?: number,
    ) => {
      if (multiplayerRole === "join") {
        const socket = multiplayerSocketRef.current;
        if (socket?.readyState === MULTIPLAYER_SOCKET_OPEN) {
          socket.send(
            JSON.stringify({
              type: "action",
              action,
              direction,
              grenadeRange,
              towerSlot,
            }),
          );
        }
        return;
      }

      setGame((previous) =>
        applyPlayerAction(
          previous,
          localPlayerId,
          action,
          direction,
          grenadeRange,
          towerSlot,
        ),
      );
    },
    [localPlayerId, multiplayerRole, multiplayerSocketRef, setGame],
  );

  const applyPowerUpAndStartWarp = useCallback(
    (powerUpId: string) => {
      setGame((previous) => {
        const powerUp = previous.powerUpChoices.find(
          (choice) => choice.id === powerUpId,
        );
        if (!powerUp) {
          return previous;
        }

        return {
          ...previous,
          player: applyPowerUp(previous.player, powerUp),
          joinPlayer: previous.joinPlayer
            ? applyPowerUp(previous.joinPlayer, powerUp)
            : null,
          wave: previous.wave + 1,
          waveCountdown: getWaveCountdownDuration(previous.wave + 1),
          warpTransitionTimer: WARP_TRANSITION_DURATION,
          enemiesToSpawn: getWaveEnemyCount(
            previous.wave + 1,
            missionRef.current,
          ),
          spawnCooldown: 0,
          bullets: [],
          bossPhase: "idle",
          bossPhaseTimer: 0,
          bossConfigId: null,
          bossAttackPhase: "cooldown",
          bossAttackTimer: 0,
          bossTelegraphTarget: null,
          bossDashDirection: null,
          bossDashHasHit: false,
          bossProjectiles: [],
          bossAreaEffects: [],
          bossAddSpawnTimer: 0,
          bossAddWarningTimer: 0,
          bossAddSpawnSide: null,
          powerUpChoices: [],
          warpPending: false,
          message: `${powerUp.name} selected! Warping to another location`,
        };
      });
    },
    [setGame],
  );

  const confirmPowerUpSelection = useCallback(
    (powerUp: PowerUpChoice) => {
      if (multiplayerRole === "join") {
        const socket = multiplayerSocketRef.current;
        if (socket?.readyState === MULTIPLAYER_SOCKET_OPEN) {
          socket.send(
            JSON.stringify({
              type: "command",
              action: "choose-power-up",
              powerUpId: powerUp.id,
            }),
          );
        }
        return;
      }

      applyPowerUpAndStartWarp(powerUp.id);
    },
    [applyPowerUpAndStartWarp, multiplayerRole, multiplayerSocketRef],
  );

  const skipWaveCountdown = useCallback(
    (broadcast = true) => {
      setGame((previous) =>
        previous.waveCountdown > 0 && previous.powerUpChoices.length === 0
          ? {
              ...previous,
              waveCountdown: 0,
              message: `Wave ${previous.wave} started!`,
            }
          : previous,
      );

      if (broadcast && isLocalMultiplayer && multiplayerRole === "host") {
        const socket = multiplayerSocketRef.current;
        if (socket?.readyState === MULTIPLAYER_SOCKET_OPEN) {
          socket.send(JSON.stringify({ type: "command", action: "skip-wave" }));
        }
      }
    },
    [isLocalMultiplayer, multiplayerRole, multiplayerSocketRef, setGame],
  );

  const resetGameLocally = useCallback(() => {
    coinsAwardedRef.current = false;
    xpAwardedRef.current = false;
    highScoreRecordedRef.current = false;
    doubleRewardsClaimedRef.current = false;
    setEarnedCoins(0);
    setEarnedXp(0);
    setIsDoublingRewards(false);
    setHasDoubledRewards(false);
    setDoubleRewardsMessage("");
    setDoubleRewardsStatus(null);
    setGame((previous) => {
      const restarted = createInitialGame(
        previous.player.hero || selectedHero,
        selectedSkinColor,
        selectedSkinId,
        orbEquipped,
        orbSkinId,
        buddyId,
        equippedWeaponId,
        equippedTowerIds,
      );
      if (mission) {
        restarted.enemiesToSpawn = getWaveEnemyCount(1, mission);
        restarted.itemDrops = [];
        restarted.missionStatus = "waves";
        restarted.extractionPosition = {
          x: ARENA_WIDTH / 2,
          y: ARENA_HEIGHT - 95,
        };
      }
      restarted.player.name = playerName ?? restarted.player.name;
      if (isLocalMultiplayer && previous.joinPlayer) {
        restarted.joinPlayer = createPlayer(
          "join",
          previous.joinPlayer.hero,
          ARENA_WIDTH / 2 + 20,
          ARENA_HEIGHT / 2,
          previous.joinPlayer.name,
          previous.joinPlayer.skinColor,
          previous.joinPlayer.skinId,
          previous.joinPlayer.orbEquipped,
          previous.joinPlayer.orbSkinId,
          previous.joinPlayer.buddyId,
          previous.joinPlayer.equippedWeaponId,
          previous.joinPlayer.equippedTowerIds,
        );
      }
      return restarted;
    });
    setJoystick({ x: 0, y: 0, active: false });
    setIsFireHeld(false);
    setSelectedWeapon("gun");
    selectedWeaponRef.current = "gun";
    setSelectedTowerSlot(null);
    selectedTowerSlotRef.current = null;
    remoteInputRef.current.towerSlot = null;
    setRemoteTowerSlot(null);
    grenadeAimRef.current.active = false;
    setGrenadeAim(null);
    movementRef.current = { x: 0, y: 0 };
    aimRef.current = { x: 1, y: 0 };
    setAimDirection({ x: 1, y: 0 });
    setReviveTarget(null);
  }, [
    isLocalMultiplayer,
    playerName,
    selectedHero,
    selectedSkinColor,
    selectedSkinId,
    orbEquipped,
    orbSkinId,
    buddyId,
    equippedWeaponId,
    equippedTowerIds,
    mission,
    setEarnedCoins,
    setEarnedXp,
    setIsDoublingRewards,
    setHasDoubledRewards,
    setDoubleRewardsMessage,
    setDoubleRewardsStatus,
    setGame,
    setJoystick,
    setIsFireHeld,
    setSelectedWeapon,
    setSelectedTowerSlot,
    setGrenadeAim,
    setAimDirection,
    setReviveTarget,
  ]);

  useEffect(() => {
    if (!isLocalMultiplayer) {
      return;
    }

    setIsMultiplayerConnected(false);
    setMultiplayerConnectionStatus("connecting");
    const socket = createMultiplayerSocket();
    multiplayerSocketRef.current = socket;

    socket.onopen = () => {
      setIsLobbyClosed(false);
      setIsMultiplayerConnected(true);
      setMultiplayerConnectionStatus("connected");
      setMultiplayerRoomMessage("");
      socket.send(
        JSON.stringify({
          type: "register",
          role: multiplayerRole === "host" ? "host" : "join",
          roomCode,
          hero: selectedHero,
          skinId: selectedSkinId,
          skinColor: selectedSkinColor,
          profilePicture: localProfilePicture,
          profileBorder: localProfileBorder,
          orbEquipped,
          orbSkinId,
          buddyId,
          weaponId: equippedWeaponIdRef.current,
          equippedTowerIds,
          name:
            playerName ??
            (multiplayerRole === "host" ? "Player 1" : "Player 2"),
        }),
      );

      if (multiplayerRole === "join") {
        socket.send(
          JSON.stringify({
            type: "ready",
            ready: multiplayerReadinessRef.current.join,
          }),
        );
      }
    };

    socket.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data as string) as {
          type?: string;
          message?: string;
          roomCode?: string;
          roomId?: string;
          room?: {
            id?: string;
            players?: {
              id: string;
              role?: string;
              ready?: boolean;
              hero?: string;
              skinId?: string;
              skinColor?: string;
              name?: string;
              profilePicture?: string;
              profileBorder?: string;
              orbEquipped?: boolean;
              orbSkinId?: string;
              buddyId?: string;
              weaponId?: string;
              equippedTowerIds?: string[];
            }[];
            gameState?: GameState | null;
          };
          payload?: GameState;
          action?: string;
          powerUpId?: string;
          playerId?: string;
          x?: number;
          y?: number;
          velocityX?: number;
          velocityY?: number;
          direction?: Vector;
          moving?: boolean;
          grenadeRange?: number;
          towerSlot?: number;
          sourceRole?: string;
          input?: Partial<PlayerInput>;
        };

        if (
          message.type === "host-accepted" ||
          message.type === "join-accepted"
        ) {
          setActiveRoomCode(message.roomCode ?? message.roomId ?? "");
          setMultiplayerRoomMessage("");
          return;
        }

        if (message.type === "room-error") {
          setMultiplayerRoomMessage(
            message.message ?? "Could not join this room.",
          );
          return;
        }

        if (message.type === "lobby-closed" && multiplayerRole === "join") {
          setIsLobbyClosed(true);
          setMultiplayerRoomMessage(
            "The host closed the lobby. Press EXIT LOBBY to return to the menu.",
          );
          return;
        }

        if (message.type === "room-state" && message.room) {
          setActiveRoomCode(message.room.id ?? "");
          setMultiplayerRoomMessage("");
          setLobbyPlayers(message.room.players ?? []);
          const roomGameState = message.room.gameState;
          if (multiplayerRole === "join" && roomGameState?.isRunning) {
            setIsMultiplayerLobby(false);
            if (!remoteMovementRef.current.host) {
              remoteMovementRef.current.host = getPlayerMovementSnapshot(
                roomGameState.player,
              );
            }
          }
          const readyMap = {
            host: false,
            join: false,
          };

          for (const player of message.room.players ?? []) {
            if (player.role === "host") {
              readyMap.host = !!player.ready;
            }
            if (player.role === "guest") {
              readyMap.join = !!player.ready;
            }
          }

          const nextReadiness = {
            host: readyMap.host,
            join: readyMap.join,
          };
          multiplayerReadinessRef.current = nextReadiness;
          setMultiplayerReadiness((previous) => ({
            ...previous,
            ...nextReadiness,
          }));

          const remotePlayer = message.room.players?.find(
            (player) => player.role === "guest",
          );
          const hostPlayer = message.room.players?.find(
            (player) => player.role === "host",
          );
          if (remotePlayer || hostPlayer) {
            setGame((previous) => {
              let nextState = previous;
              if (multiplayerRole === "host" && remotePlayer) {
                nextState = {
                  ...nextState,
                  joinPlayer: nextState.joinPlayer
                    ? {
                        ...nextState.joinPlayer,
                        hero: remotePlayer.hero ?? nextState.joinPlayer.hero,
                        skinId:
                          remotePlayer.skinId ?? nextState.joinPlayer.skinId,
                        skinColor:
                          remotePlayer.skinColor ??
                          nextState.joinPlayer.skinColor,
                        name: remotePlayer.name ?? nextState.joinPlayer.name,
                        orbEquipped:
                          remotePlayer.orbEquipped ??
                          nextState.joinPlayer.orbEquipped,
                        orbSkinId:
                          remotePlayer.orbSkinId ??
                          nextState.joinPlayer.orbSkinId,
                        buddyId:
                          remotePlayer.buddyId ?? nextState.joinPlayer.buddyId,
                        equippedWeaponId: getWeaponAssets(
                          remotePlayer.weaponId,
                        ).id,
                        equippedTowerIds:
                          remotePlayer.equippedTowerIds ??
                          nextState.joinPlayer.equippedTowerIds,
                      }
                    : createPlayer(
                        "join",
                        remotePlayer.hero ?? "dog",
                        ARENA_WIDTH / 2 + 20,
                        ARENA_HEIGHT / 2,
                        remotePlayer.name ?? "Player 2",
                        remotePlayer.skinColor ?? "#f9a8d4",
                        remotePlayer.skinId ?? "",
                        remotePlayer.orbEquipped ?? false,
                        remotePlayer.orbSkinId ?? DEFAULT_ORB_SKIN_ID,
                        remotePlayer.buddyId ?? "",
                        remotePlayer.weaponId ?? DEFAULT_WEAPON_ID,
                        remotePlayer.equippedTowerIds ?? [],
                      ),
                };
              }
              if (multiplayerRole === "host" && hostPlayer) {
                nextState = {
                  ...nextState,
                  player: {
                    ...nextState.player,
                    hero: hostPlayer.hero ?? nextState.player.hero,
                    skinId: hostPlayer.skinId ?? nextState.player.skinId,
                    skinColor:
                      hostPlayer.skinColor ?? nextState.player.skinColor,
                    name:
                      playerName ?? hostPlayer.name ?? nextState.player.name,
                    orbEquipped:
                      hostPlayer.orbEquipped ?? nextState.player.orbEquipped,
                    orbSkinId:
                      hostPlayer.orbSkinId ?? nextState.player.orbSkinId,
                    buddyId: hostPlayer.buddyId ?? nextState.player.buddyId,
                    equippedWeaponId: getWeaponAssets(
                      hostPlayer.weaponId,
                    ).id,
                    equippedTowerIds:
                      hostPlayer.equippedTowerIds ??
                      nextState.player.equippedTowerIds,
                  },
                };
              }
              if (multiplayerRole === "join") {
                if (multiplayerRole === "join" && hostPlayer?.hero) {
                  nextState = {
                    ...nextState,
                    player: {
                      ...nextState.player,
                      hero: hostPlayer.hero,
                      skinId: hostPlayer.skinId ?? nextState.player.skinId,
                      skinColor:
                        hostPlayer.skinColor ?? nextState.player.skinColor,
                      name: hostPlayer.name ?? nextState.player.name,
                      orbSkinId:
                        hostPlayer.orbSkinId ?? nextState.player.orbSkinId,
                      buddyId: hostPlayer.buddyId ?? nextState.player.buddyId,
                      equippedWeaponId: getWeaponAssets(
                        hostPlayer.weaponId,
                      ).id,
                      equippedTowerIds:
                        hostPlayer.equippedTowerIds ??
                        nextState.player.equippedTowerIds,
                    },
                  };
                }
                nextState = {
                  ...nextState,
                  joinPlayer:
                    nextState.joinPlayer ??
                    createPlayer(
                      "join",
                      selectedHero,
                      ARENA_WIDTH / 2 + 20,
                      ARENA_HEIGHT / 2,
                      playerName ?? "Player 2",
                      selectedSkinColor,
                      selectedSkinId,
                      orbEquipped,
                      orbSkinId,
                      buddyId,
                      equippedWeaponIdRef.current,
                      equippedTowerIds,
                    ),
                };
              }

              if (multiplayerRole !== "join" || !roomGameState) {
                return nextState;
              }

              const preservePositions =
                nextState.isRunning && roomGameState.isRunning;
              return {
                ...nextState,
                ...roomGameState,
                player: preservePositions
                  ? {
                      ...roomGameState.player,
                      x: nextState.player.x,
                      y: nextState.player.y,
                      movement: nextState.player.movement,
                      visualFacing: nextState.player.visualFacing,
                    }
                  : roomGameState.player,
                joinPlayer:
                  preservePositions &&
                  nextState.joinPlayer &&
                  roomGameState.joinPlayer
                    ? {
                        ...roomGameState.joinPlayer,
                        x: nextState.joinPlayer.x,
                        y: nextState.joinPlayer.y,
                        movement: nextState.joinPlayer.movement,
                        facing: nextState.joinPlayer.facing,
                        visualFacing: nextState.joinPlayer.visualFacing,
                      }
                    : roomGameState.joinPlayer,
              };
            });
          }

          return;
        }

        if (message.type === "player-movement") {
          const direction = message.direction;
          if (
            (message.playerId === "host" || message.playerId === "join") &&
            typeof message.x === "number" &&
            Number.isFinite(message.x) &&
            typeof message.y === "number" &&
            Number.isFinite(message.y) &&
            typeof message.velocityX === "number" &&
            Number.isFinite(message.velocityX) &&
            typeof message.velocityY === "number" &&
            Number.isFinite(message.velocityY) &&
            direction &&
            Number.isFinite(direction.x) &&
            Number.isFinite(direction.y) &&
            typeof message.moving === "boolean"
          ) {
            const localPlayerId = multiplayerRole === "join" ? "join" : "host";
            if (message.playerId !== localPlayerId) {
              const receivedAt = Date.now();
              const previousMovement =
                remoteMovementRef.current[message.playerId];
              const movementDelta = previousMovement
                ? clamp(
                    (receivedAt - previousMovement.receivedAt) / 1000,
                    1 / 60,
                    0.1,
                  )
                : MOVEMENT_PACKET_INTERVAL_MS / 1000;
              const movementUpdate: RemotePlayerMovement = {
                x: message.x,
                y: message.y,
                velocityX: message.velocityX,
                velocityY: message.velocityY,
                direction,
                moving: message.moving,
                receivedAt,
              };
              remoteMovementRef.current[message.playerId] = movementUpdate;
              lastRemoteMovementPacketAtRef.current[message.playerId] =
                receivedAt;
              if (multiplayerRole === "host" && message.playerId === "join") {
                setGame((previous) => {
                  const joinPlayer = previous.joinPlayer;
                  if (
                    !previous.isRunning ||
                    previous.isPaused ||
                    !joinPlayer ||
                    joinPlayer.isDead
                  ) {
                    return previous;
                  }
                  const updatedJoinPlayer = interpolateRemotePlayer(
                    joinPlayer,
                    movementUpdate,
                    movementDelta,
                    REMOTE_GUEST_POSITION_SMOOTHING,
                  );
                  return updatedJoinPlayer === joinPlayer
                    ? previous
                    : { ...previous, joinPlayer: updatedJoinPlayer };
                });
              }
            }
          }
          return;
        }

        if (message.type === "remote-sync" && message.payload) {
          if (multiplayerRole === "join") {
            const authoritativeState = message.payload;
            const lastMovementPacketAt =
              lastRemoteMovementPacketAtRef.current.host ?? 0;
            if (
              Date.now() - lastMovementPacketAt >=
              REMOTE_MOVEMENT_STALE_MS
            ) {
              // Full snapshots are a fallback; fresh movement packets carry velocity for prediction.
              remoteMovementRef.current.host = getPlayerMovementSnapshot(
                authoritativeState.player,
              );
            }
            setGame((previous) => {
              const predictedPlayer = previous.joinPlayer;
              const authoritativePlayer = authoritativeState.joinPlayer;
              const preserveRemoteHostPosition =
                previous.isRunning && authoritativeState.isRunning;
              const remoteHostPlayer = preserveRemoteHostPosition
                ? {
                    ...authoritativeState.player,
                    x: previous.player.x,
                    y: previous.player.y,
                    movement: previous.player.movement,
                    visualFacing: previous.player.visualFacing,
                  }
                : authoritativeState.player;
              if (
                !authoritativeState.isRunning ||
                authoritativeState.isPaused ||
                authoritativeState.powerUpChoices.length > 0 ||
                !predictedPlayer ||
                !authoritativePlayer ||
                predictedPlayer.isDead ||
                authoritativePlayer.isDead
              ) {
                return {
                  ...authoritativeState,
                  player: remoteHostPlayer,
                };
              }

              const positionError = Math.hypot(
                authoritativePlayer.x - predictedPlayer.x,
                authoritativePlayer.y - predictedPlayer.y,
              );
              // Keep normal prediction untouched and cap recovery after large drift.
              const correctionAmount =
                positionError > LOCAL_POSITION_RECONCILIATION_THRESHOLD
                  ? Math.min(1, MAX_LOCAL_POSITION_CORRECTION / positionError)
                  : 0;

              return {
                ...authoritativeState,
                player: remoteHostPlayer,
                joinPlayer: {
                  ...authoritativePlayer,
                  x:
                    predictedPlayer.x +
                    (authoritativePlayer.x - predictedPlayer.x) *
                      correctionAmount,
                  y:
                    predictedPlayer.y +
                    (authoritativePlayer.y - predictedPlayer.y) *
                      correctionAmount,
                  movement: predictedPlayer.movement,
                  facing: predictedPlayer.facing,
                  visualFacing: predictedPlayer.visualFacing,
                  isAiming: predictedPlayer.isAiming,
                  isManualAiming: predictedPlayer.isManualAiming,
                  orbSide: predictedPlayer.orbSide,
                  orbFacing: predictedPlayer.orbFacing,
                },
              };
            });
            if (message.payload.isRunning) {
              setIsMultiplayerLobby(false);
            }
          }
          return;
        }

        if (message.type === "remote-input" && multiplayerRole === "host") {
          const input = message.input ?? {};
          remoteInputRef.current = {
            ...remoteInputRef.current,
            ...input,
          };
          if ("movement" in input) {
            const movement = input.movement;
            remoteInputRef.current.movement =
              movement &&
              Number.isFinite(movement.x) &&
              Number.isFinite(movement.y)
                ? normalize({
                    x: clamp(movement.x, -1, 1),
                    y: clamp(movement.y, -1, 1),
                  })
                : { x: 0, y: 0 };
          }
          remoteInputReceivedAtRef.current = Date.now();
          if ("towerSlot" in input) {
            setRemoteTowerSlot(input.towerSlot ?? null);
          }
          return;
        }

        if (
          message.type === "player-action" &&
          message.sourceRole === "guest" &&
          multiplayerRole === "host" &&
          message.action
        ) {
          setGame((previous) =>
            applyPlayerAction(
              previous,
              "join",
              message.action ?? "",
              message.direction ?? remoteInputRef.current.aim,
              message.grenadeRange ?? DEFAULT_GRENADE_RANGE,
              message.towerSlot,
            ),
          );
          return;
        }

        if (
          message.type === "room-command" &&
          message.action === "choose-power-up" &&
          multiplayerRole === "host" &&
          message.powerUpId
        ) {
          applyPowerUpAndStartWarp(message.powerUpId);
          return;
        }

        if (message.type === "room-command" && message.action === "skip-wave") {
          skipWaveCountdown(false);
          return;
        }

        if (
          message.type === "room-command" &&
          message.action === "start-game"
        ) {
          setIsMultiplayerLobby(false);
          setGame((previous) => ({
            ...previous,
            isRunning: true,
            isPaused: false,
            message: "Wave 1",
          }));
          return;
        }

        if (message.type === "room-command" && message.action === "restart") {
          resetGameLocally();
          return;
        }

        if (
 message.type === "room-command" &&
          message.action === "pause-toggle"
        ) {
          movementRef.current = { x: 0, y: 0 };
          setJoystick({ x: 0, y: 0, active: false });
          setGame((previous) => ({
            ...previous,
            isPaused: !previous.isPaused,
            message: previous.isPaused ? "Back in the fight!" : "Paused",
          }));
          return;
        }

        if (message.type === "room-command" && message.action === "give-up") {
          setGame((previous) => ({
            ...previous,
            isRunning: false,
            isPaused: false,
            message: "You gave up!",
          }));
          return;
        }
      } catch {
        // ignore malformed multiplayer messages until the room state arrives
      }
    };

    socket.onerror = (error) => {
      setIsMultiplayerConnected(false);
      setMultiplayerConnectionStatus("disconnected");
      if (error.message) setMultiplayerRoomMessage(error.message);
    };
    socket.onclose = () => {
      setIsMultiplayerConnected(false);
      setMultiplayerConnectionStatus("disconnected");
    };

    return () => {
      setIsMultiplayerConnected(false);
      setMultiplayerConnectionStatus("disconnected");
      socket.close();
      if (multiplayerSocketRef.current === socket) {
        multiplayerSocketRef.current = null;
      }
    };
  }, [
    roomCode,
    isLocalMultiplayer,
    multiplayerRole,
    playerName,
    localProfileBorder,
    localProfilePicture,
    selectedHero,
    selectedSkinColor,
    selectedSkinId,
    orbEquipped,
    orbSkinId,
    buddyId,
    equippedTowerIds,
    skipWaveCountdown,
    resetGameLocally,
    applyPowerUpAndStartWarp,
    multiplayerReadinessRef,
    multiplayerSocketRef,
    setIsMultiplayerConnected,
    setMultiplayerConnectionStatus,
    setIsMultiplayerLobby,
    setIsLobbyClosed,
    setLobbyPlayers,
    setMultiplayerReadiness,
    setGame,
  ]);

  useEffect(() => {
    if (!isLocalMultiplayer) return;
    const socket = multiplayerSocketRef.current;
    if (socket?.readyState === MULTIPLAYER_SOCKET_OPEN) {
      socket.send(
        JSON.stringify({
          type: "profile-update",
          weaponId: equippedWeaponId,
          equippedTowerIds,
        }),
      );
    }
  }, [
    equippedTowerIds,
    equippedWeaponId,
    isLocalMultiplayer,
    multiplayerSocketRef,
  ]);

  // Local movement is predicted by the frame loop; only the latest compact state is sent at 30 Hz.
  useEffect(() => {
    if (!isLocalMultiplayer) return;

    lastSentMovementRef.current = null;
    const interval = setInterval(() => {
      const socket = multiplayerSocketRef.current;
      const state = gameRef.current;
      const player =
        multiplayerRole === "join" ? state.joinPlayer : state.player;
      if (!socket || socket.readyState !== MULTIPLAYER_SOCKET_OPEN || !player) {
        return;
      }

      const timestamp = Date.now();
      const previous = lastSentMovementRef.current;
      const elapsedSeconds = previous
        ? Math.max((timestamp - previous.timestamp) / 1000, 0.001)
        : 0;
      const movement = player.movement ?? { x: 0, y: 0 };
      const moving =
        state.isRunning &&
        !state.isPaused &&
        !player.isDead &&
        Math.hypot(movement.x, movement.y) > 0.05;
      const direction = normalize(moving ? movement : player.facing);

      socket.send(
        JSON.stringify({
          type: "player-movement",
          playerId: localPlayerId,
          x: player.x,
          y: player.y,
          velocityX:
            moving && previous
              ? (player.x - previous.x) / elapsedSeconds
              : 0,
          velocityY:
            moving && previous
              ? (player.y - previous.y) / elapsedSeconds
              : 0,
          direction,
          moving,
        }),
      );
      lastSentMovementRef.current = {
        x: player.x,
        y: player.y,
        timestamp,
      };
    }, MOVEMENT_PACKET_INTERVAL_MS);

    return () => {
      clearInterval(interval);
      lastSentMovementRef.current = null;
    };
  }, [
    gameRef,
    isLocalMultiplayer,
    localPlayerId,
    multiplayerRole,
    multiplayerSocketRef,
  ]);

  useEffect(() => {
    if (!isLocalMultiplayer || multiplayerRole !== "host") {
      return;
    }

    const interval = setInterval(() => {
      const socket = multiplayerSocketRef.current;
      if (!socket || socket.readyState !== MULTIPLAYER_SOCKET_OPEN) {
        return;
      }

      socket.send(
        JSON.stringify({
          type: "sync",
          payload: gameRef.current,
        }),
      );
    }, MULTIPLAYER_STATE_INTERVAL_MS);

    return () => {
      clearInterval(interval);
    };
  }, [gameRef, isLocalMultiplayer, multiplayerRole, multiplayerSocketRef]);

  useEffect(() => {
    if (!isLocalMultiplayer || multiplayerRole !== "join") {
      return;
    }

    const interval = setInterval(() => {
      const socket = multiplayerSocketRef.current;
      if (!socket || socket.readyState !== MULTIPLAYER_SOCKET_OPEN) {
        return;
      }

      const state = gameRef.current;
      const player = state.joinPlayer;
      const movement =
        !towerActionActive &&
        state.isRunning &&
        !state.isPaused &&
        player &&
        !player.isDead
          ? normalize(movementRef.current)
          : { x: 0, y: 0 };
      socket.send(
        JSON.stringify({
          type: "input",
          input: {
            aim: aimRef.current,
            movement,
            firing:
              !towerActionActive &&
              selectedWeaponRef.current === "gun" &&
              selectedTowerSlotRef.current === null &&
              (isFireHeld ||
                (autoFireEnabled && autoFireTargetRef.current !== null)),
            manualAiming:
              !towerActionActive &&
              selectedWeaponRef.current === "gun" &&
              selectedTowerSlotRef.current === null &&
              isFireHeld,
            weapon: selectedWeaponRef.current,
            grenadeAiming: grenadeAimRef.current.active,
            grenadeRange: grenadeAimRef.current.range,
            grenadeCancelTargeted: grenadeAimRef.current.cancelTargeted,
            towerSlot: selectedTowerSlotRef.current,
            reviveTargetId: reviveTarget,
          } satisfies PlayerInput,
        }),
      );
    }, MULTIPLAYER_STATE_INTERVAL_MS);

    return () => clearInterval(interval);
  }, [
    isFireHeld,
    autoFireEnabled,
    isLocalMultiplayer,
    multiplayerRole,
    multiplayerSocketRef,
    reviveTarget,
    selectedTowerSlot,
    selectedWeapon,
    towerActionActive,
  ]);

  useEffect(() => {
    if (!isLocalMultiplayer || multiplayerRole !== "join") {
      return;
    }

    const socket = multiplayerSocketRef.current;
    if (socket && socket.readyState === MULTIPLAYER_SOCKET_OPEN) {
      socket.send(
        JSON.stringify({
          type: "ready",
          ready: multiplayerReadiness.join,
        }),
      );
    }
  }, [
    isLocalMultiplayer,
    multiplayerReadiness.join,
    multiplayerRole,
    multiplayerSocketRef,
  ]);

  useEffect(() => {
    if (!isLocalMultiplayer || multiplayerRole !== "host") {
      return;
    }

    const socket = multiplayerSocketRef.current;
    if (socket && socket.readyState === MULTIPLAYER_SOCKET_OPEN) {
      socket.send(
        JSON.stringify({
          type: "ready",
          ready: multiplayerReadiness.host,
        }),
      );
    }
  }, [
    isLocalMultiplayer,
    multiplayerReadiness.host,
    multiplayerRole,
    multiplayerSocketRef,
  ]);

  useEffect(() => {
    if (mission) return;
    if (
      game.isRunning ||
      game.isPaused ||
      highScoreRecordedRef.current ||
      isMultiplayerLobby ||
      (isLocalMultiplayer && multiplayerRole === "join")
    ) {
      return;
    }

    highScoreRecordedRef.current = true;
    void recordPlayerHighScore(game.score, localPlayer.name).catch(
      () => undefined,
    );
  }, [
    game.isPaused,
    game.isRunning,
    game.score,
    isLocalMultiplayer,
    isMultiplayerLobby,
    localPlayer.name,
    multiplayerRole,
    mission,
  ]);

  useEffect(() => {
    if (mission) return;
    if (
      game.isRunning ||
      game.isPaused ||
      coinsAwardedRef.current ||
      (isLocalMultiplayer && multiplayerRole === "join")
    ) {
      return;
    }

    coinsAwardedRef.current = true;
    const pointsPerCoin = Math.max(1, coinRewards.pointsPerCoin);
    const reward = Math.floor(
      (game.score / pointsPerCoin) *
        (1 + getBuddyBonus(localPlayer.buddyId, "coinGain") / 100),
    );
    if (reward <= 0) {
      return;
    }

    void awardCoins(reward)
      .then(() => setEarnedCoins(reward))
      .catch(() => setEarnedCoins(0));
  }, [
    game.isPaused,
    game.isRunning,
    game.score,
    isLocalMultiplayer,
    multiplayerRole,
    localPlayer.buddyId,
    mission,
  ]);

  useEffect(() => {
    if (mission) return;
    if (
      isMultiplayerLobby ||
      game.isRunning ||
      game.isPaused ||
      xpAwardedRef.current
    ) {
      return;
    }

    xpAwardedRef.current = true;
    const reward = Math.max(
      0,
      Math.floor(
        game.score * (1 + getBuddyBonus(localPlayer.buddyId, "xpGain") / 100),
      ),
    );
    if (reward === 0) {
      return;
    }

    void awardPlayerXp(reward)
      .then(() => setEarnedXp(reward))
      .catch(() => setEarnedXp(0));
  }, [
    game.isPaused,
    game.isRunning,
    game.score,
    isMultiplayerLobby,
    localPlayer.buddyId,
    mission,
  ]);

  useEffect(() => {
    if (game.missionStatus === "complete") {
      onMissionComplete?.();
    }
  }, [game.missionStatus, onMissionComplete]);

  const doubleGameOverRewards = async () => {
    if (
      isDoublingRewards ||
      doubleRewardsClaimedRef.current ||
      (earnedCoins <= 0 && earnedXp <= 0)
    ) {
      return;
    }

    setIsDoublingRewards(true);
    setDoubleRewardsMessage("Checking for an available adÃ¢â‚¬Â¦");
    setDoubleRewardsStatus("loading");
    const adResult = await showRewardedAd().catch(() => "unavailable" as const);
    if (adResult !== "earned") {
      setDoubleRewardsMessage(
        adResult === "dismissed"
          ? "Watch the full ad to double your rewards."
          : "No ads are available right now. Please try again later.",
      );
      setDoubleRewardsStatus("error");
      setIsDoublingRewards(false);
      return;
    }

    // Lock this run before awarding so a storage error cannot permit a duplicate.
    doubleRewardsClaimedRef.current = true;
    setHasDoubledRewards(true);
    try {
      if (earnedCoins > 0) await awardCoins(earnedCoins);
      if (earnedXp > 0) await awardPlayerXp(earnedXp);
      setEarnedCoins((amount) => amount * 2);
      setEarnedXp((amount) => amount * 2);
      setDoubleRewardsMessage("Rewards doubled!");
      setDoubleRewardsStatus("success");
    } catch {
      setDoubleRewardsMessage(
        "The ad was completed, but the bonus could not be saved.",
      );
      setDoubleRewardsStatus("error");
    } finally {
      setIsDoublingRewards(false);
    }
  };

  const togglePause = useCallback(() => {
    movementRef.current = { x: 0, y: 0 };
    setJoystick({ x: 0, y: 0, active: false });
    const socket = multiplayerSocketRef.current;
    if (isLocalMultiplayer && multiplayerRole === "join") {
      if (socket?.readyState === MULTIPLAYER_SOCKET_OPEN) {
        socket.send(
          JSON.stringify({ type: "command", action: "pause-toggle" }),
        );
      }
      return;
    }

    setGame((previous) => ({
      ...previous,
      isPaused: !previous.isPaused,
      message: previous.isPaused ? "Back in the fight!" : "Paused",
    }));
    if (
      isLocalMultiplayer &&
      multiplayerRole === "host" &&
      socket?.readyState === MULTIPLAYER_SOCKET_OPEN
    ) {
      socket.send(JSON.stringify({ type: "command", action: "pause-toggle" }));
    }
  }, [
    isLocalMultiplayer,
    multiplayerRole,
    multiplayerSocketRef,
    setGame,
    setJoystick,
  ]);

  const giveUp = useCallback(() => {
    const socket = multiplayerSocketRef.current;
    if (isLocalMultiplayer && multiplayerRole === "join") {
      if (socket?.readyState === MULTIPLAYER_SOCKET_OPEN) {
        socket.send(JSON.stringify({ type: "command", action: "give-up" }));
      }
      return;
    }

    setGame((previous) => ({
      ...previous,
      isRunning: false,
      isPaused: false,
      message: "You gave up!",
    }));
    if (
      isLocalMultiplayer &&
      multiplayerRole === "host" &&
      socket?.readyState === MULTIPLAYER_SOCKET_OPEN
    ) {
      socket.send(JSON.stringify({ type: "command", action: "give-up" }));
    }
  }, [isLocalMultiplayer, multiplayerRole, multiplayerSocketRef, setGame]);

  const resetGame = useCallback(() => {
    const socket = multiplayerSocketRef.current;
    if (isLocalMultiplayer && multiplayerRole === "join") {
      if (socket?.readyState === MULTIPLAYER_SOCKET_OPEN) {
        socket.send(JSON.stringify({ type: "command", action: "restart" }));
      }
      return;
    }

    resetGameLocally();
    if (
      isLocalMultiplayer &&
      multiplayerRole === "host" &&
      socket?.readyState === MULTIPLAYER_SOCKET_OPEN
    ) {
      socket.send(JSON.stringify({ type: "command", action: "restart" }));
    }
  }, [
    isLocalMultiplayer,
    multiplayerRole,
    multiplayerSocketRef,
    resetGameLocally,
  ]);

  const goToMenu = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace("/");
  }, []);

  const leaveMultiplayerLobby = useCallback(() => {
    multiplayerSocketRef.current?.close();
    multiplayerSocketRef.current = null;
    goToMenu();
  }, [goToMenu, multiplayerSocketRef]);

  const toggleMultiplayerReady = useCallback(() => {
    setMultiplayerReadiness((previous) => ({
      ...previous,
      join: !previous.join,
    }));
  }, [setMultiplayerReadiness]);

  const startMultiplayerGame = () => {
    if (multiplayerRole !== "host" || !guestIsReady) {
      return;
    }

    setIsMultiplayerLobby(false);
    setGame((previous) => ({
      ...previous,
      isRunning: true,
      isPaused: false,
      message: "Wave 1",
    }));

    const socket = multiplayerSocketRef.current;
    if (socket?.readyState === MULTIPLAYER_SOCKET_OPEN) {
      socket.send(JSON.stringify({ type: "command", action: "start-game" }));
    }
  };

  const selectWeaponRef = useRef<(weapon: "gun" | "grenade") => void>(
    () => undefined,
  );
  const selectWeapon = (weapon: "gun" | "grenade") => {
    selectedTowerSlotRef.current = null;
    setSelectedTowerSlot(null);
    selectedWeaponRef.current = weapon;
    setSelectedWeapon(weapon);
    setIsFireHeld(false);
    if (weapon === "gun" && autoFireEnabled && autoFireTargetRef.current) {
      const state = gameRef.current;
      const player =
        (localPlayerId === "join" ? state.joinPlayer : state.player) ??
        state.player;
      const direction = normalize({
        x: autoFireTargetRef.current.x - player.x,
        y: autoFireTargetRef.current.y - player.y,
      });
      aimRef.current = direction;
      setAimDirection(direction);
    }
    if (grenadeAimRef.current.active) {
      grenadeAimRef.current.active = false;
      setGrenadeAim(null);
    }
  };
  const selectTowerSlot = (slot: number) => {
    if (towerActionActive) return;
    if (selectedTowerSlotRef.current === slot) {
      selectedTowerSlotRef.current = null;
      setSelectedTowerSlot(null);
      setIsFireHeld(false);
      return;
    }

    const state = gameRef.current;
    const player =
      (localPlayerId === "join" ? state.joinPlayer : state.player) ??
      state.player;
    const placedTower = state.towers.find(
      (tower) => tower.ownerId === player.id && tower.slot === slot,
    );
    if (placedTower) {
      if (
        Math.hypot(
          player.x - placedTower.x,
          player.y - placedTower.y,
        ) <= TOWER_REMOVAL_RANGE
      ) {
        sendPlayerAction("remove-tower", aimRef.current, undefined, slot);
      }
      return;
    }

    const cooldown = state.towerSlotStates.find(
      (towerSlot) =>
        towerSlot.ownerId === player.id && towerSlot.slot === slot,
    )?.cooldown;
    if ((cooldown ?? 0) > 0) return;
    if (!getTowerById(player.equippedTowerIds[slot])) return;
    selectedTowerSlotRef.current = slot;
    setSelectedTowerSlot(slot);
    selectedWeaponRef.current = "gun";
    setSelectedWeapon("gun");
    setIsFireHeld(false);
    if (grenadeAimRef.current.active) {
      grenadeAimRef.current.active = false;
      setGrenadeAim(null);
    }
  };
  useEffect(() => {
    selectWeaponRef.current = selectWeapon;
  });

  const cancelGrenadeThrow = () => {
    if (!grenadeAimRef.current.active) return;
    grenadeAimRef.current.active = false;
    grenadeAimRef.current.cancelTargeted = true;
    setGrenadeAim(null);
    setIsFireHeld(false);
  };

  const triggerDash = useCallback(() => {
    const state = gameRef.current;
    const player =
      (localPlayerId === "join" ? state.joinPlayer : state.player) ??
      state.player;
    if (player.isDead || player.dashCooldown > 0) {
      return;
    }
    const movement = movementRef.current;
    const direction =
      Math.hypot(movement.x, movement.y) > 0.05
        ? normalize(movement)
        : aimRef.current;
    sendPlayerAction("dash", direction);
  }, [gameRef, localPlayerId, sendPlayerAction]);
  const triggerHeal = useCallback(() => {
    const state = gameRef.current;
    const player =
      (localPlayerId === "join" ? state.joinPlayer : state.player) ??
      state.player;
    if (player.heals <= 0) {
      return;
    }
    sendPlayerAction("heal");
  }, [gameRef, localPlayerId, sendPlayerAction]);

  const toggleRevive = () => {
    if (isLocalPlayerReviving) {
      setReviveTarget(null);
      movementRef.current = { x: 0, y: 0 };
      setJoystick({ x: 0, y: 0, active: false });
      setIsFireHeld(false);
      return;
    }

    if (nearbyDownedPlayer && !localPlayer?.isDead) {
      setReviveTarget(nearbyDownedPlayer.id);
      movementRef.current = { x: 0, y: 0 };
      setJoystick({ x: 0, y: 0, active: false });
      setIsFireHeld(false);
    }
  };

  const lastSimulationFrameRef = useRef(0);
  // Solo keeps its direct 60 FPS state/render path; multiplayer excludes position
  // updates from React state and drives animated positions at 60 FPS.
  useSurvivalLoop((timestamp: number) => {
    const lastFrame = lastSimulationFrameRef.current;
    const delta = Math.min((timestamp - lastFrame) / 1000 || 0.016, 0.033);
    lastSimulationFrameRef.current = timestamp;
    if (isLocalMultiplayer && multiplayerRole === "join") {
      // The host simulates enemies; smooth its snapshots locally between packets.
      advanceEnemyPositionInterpolation(entityPositions, delta);
    }
    const game = gameRef.current;
    const localPlayer =
      (localPlayerId === "join" ? game.joinPlayer : game.player) ?? game.player;
    if (isLocalMultiplayer) {
      const scaledArenaWidth = ARENA_WIDTH * arenaScale;
      const scaledArenaHeight = ARENA_HEIGHT * arenaScale;
      updateArenaCameraPosition(
        clamp(
          viewportWidth / 2 - localPlayer.x * arenaScale,
          viewportWidth - scaledArenaWidth - 2,
          2,
        ),
        clamp(
          viewportHeight / 2 - localPlayer.y * arenaScale,
          viewportHeight - scaledArenaHeight - 2,
          2,
        ),
      );
    }

    const canAutoFire =
      autoFireEnabled &&
      game.isRunning &&
      !game.isPaused &&
      game.powerUpChoices.length === 0 &&
      !localPlayer.isDead &&
      !isLocalPlayerReviving;
    const autoAimRangeSquared = AUTO_AIM_RANGE * AUTO_AIM_RANGE;
    const autoAimTarget = canAutoFire
      ? game.enemies.reduce<Enemy | null>((nearest, enemy) => {
          if (
            enemy.health <= 0 ||
            !isInsideArenaFence(enemy, enemy.radius)
          ) {
            return nearest;
          }
          const dx = enemy.x - localPlayer.x;
          const dy = enemy.y - localPlayer.y;
          const distanceSquared = dx * dx + dy * dy;
          if (distanceSquared > autoAimRangeSquared) return nearest;
          if (!nearest) return enemy;
          const nearestX = nearest.x - localPlayer.x;
          const nearestY = nearest.y - localPlayer.y;
          return distanceSquared < nearestX * nearestX + nearestY * nearestY
            ? enemy
            : nearest;
        }, null)
      : null;
    autoFireTargetRef.current = autoAimTarget
      ? { x: autoAimTarget.x, y: autoAimTarget.y }
      : null;
    const nextAutoAimTargetId = autoAimTarget?.id ?? null;
    if (autoAimTargetIdRef.current !== nextAutoAimTargetId) {
      autoAimTargetIdRef.current = nextAutoAimTargetId;
      setAutoAimTargetId(nextAutoAimTargetId);
    }
    if (
      autoAimTarget &&
      selectedWeaponRef.current === "gun" &&
      selectedTowerSlotRef.current === null &&
      !isFireHeld
    ) {
      const direction = normalize({
        x: autoAimTarget.x - localPlayer.x,
        y: autoAimTarget.y - localPlayer.y,
      });
      aimRef.current = direction;
    }
    const shouldAutoFire =
      autoFireEnabled &&
      !towerActionActive &&
      selectedWeaponRef.current === "gun" &&
      selectedTowerSlotRef.current === null &&
      autoFireTargetRef.current !== null;
    const isAiming =
      !towerActionActive &&
      selectedTowerSlotRef.current === null &&
      (selectedWeaponRef.current === "gun"
        ? isFireHeld || shouldAutoFire
        : grenadeAimRef.current.active);
    const isManualAiming =
      !towerActionActive &&
      selectedWeaponRef.current === "gun" &&
      selectedTowerSlotRef.current === null &&
      isFireHeld;

    if (isLocalMultiplayer && multiplayerRole === "join") {
      setGame((previous) => {
        const player = previous.joinPlayer;
        const remoteHostMovement = remoteMovementRef.current.host;
        const remoteHostPlayer =
          previous.isRunning && !previous.isPaused && remoteHostMovement
            ? interpolateRemotePlayer(
                previous.player,
                remoteHostMovement,
                delta,
              )
            : previous.player;
        if (
          !previous.isRunning ||
          previous.isPaused ||
          previous.powerUpChoices.length > 0 ||
          !player ||
          player.isDead ||
          previous.reviveState?.reviverId === "join"
        ) {
          return remoteHostPlayer === previous.player
            ? previous
            : { ...previous, player: remoteHostPlayer };
        }

        const isPerformingTowerAction = (previous.towerActions ?? []).some(
          (towerAction) => towerAction.playerId === "join",
        );
        const movement = isPerformingTowerAction
          ? { x: 0, y: 0 }
          : normalize(movementRef.current);
        const playerIsAiming = !isPerformingTowerAction && isAiming;
        const playerIsManualAiming =
          !isPerformingTowerAction && isManualAiming;
        const facing = normalize(aimRef.current);
        // Predict local movement immediately; server snapshots only apply small drift corrections.
        const orbTarget = player.orbEquipped
          ? getOrbTarget(player, previous.enemies, timestamp / 1000)
          : undefined;
        const playerWithOrbFacing = updateOrbFacing(
          player,
          orbTarget,
          timestamp / 1000,
        );
        const targetOrbSide =
          facing.x < -0.12 ? 1 : facing.x > 0.12 ? -1 : player.orbSide;
        const knockbackX = player.knockbackX ?? 0;
        const knockbackY = player.knockbackY ?? 0;
        if (
          movement.x === 0 &&
          movement.y === 0 &&
          Math.hypot(facing.x - player.facing.x, facing.y - player.facing.y) <
            0.01 &&
          Math.hypot(
            player.movement?.x ?? 0,
            player.movement?.y ?? 0,
          ) < 0.1 &&
          Math.abs(targetOrbSide - player.orbSide) < 0.01 &&
          playerWithOrbFacing.orbFacing === player.orbFacing &&
          (player.isAiming ?? false) === playerIsAiming &&
          (player.isManualAiming ?? false) === playerIsManualAiming &&
          player.dashTimer <= 0 &&
          Math.hypot(knockbackX, knockbackY) < 1 &&
          (player.hitFlashTimer ?? 0) <= 0 &&
          remoteHostPlayer === previous.player
        ) {
          return previous;
        }

        const effectiveSpeed = getEffectivePlayerSpeed(player);
        const knockbackDecay = Math.exp(-8 * delta);
        const movedPlayer =
          isPerformingTowerAction
            ? {
                ...playerWithOrbFacing,
                dashTimer: 0,
                movement: { x: 0, y: 0 },
              }
            : player.dashTimer > 0
            ? advancePlayerDash(playerWithOrbFacing, delta)
            : {
                ...playerWithOrbFacing,
                x: clamp(
                  player.x +
                    movement.x * effectiveSpeed * delta +
                    knockbackX * delta,
                  ARENA_FENCE_PADDING + player.radius,
                  ARENA_WIDTH - ARENA_FENCE_PADDING - player.radius,
                ),
                y: clamp(
                  player.y +
                    movement.y * effectiveSpeed * delta +
                    knockbackY * delta,
                  ARENA_FENCE_PADDING + player.radius,
                  ARENA_HEIGHT - ARENA_FENCE_PADDING - player.radius,
                ),
                facing,
                movement,
                visualFacing: getPlayerVisualFacing(
                  player.visualFacing,
                  movement.x,
                ),
              };
        return {
          ...previous,
          player: remoteHostPlayer,
          joinPlayer: {
            ...movedPlayer,
            isAiming: playerIsAiming,
            isManualAiming: playerIsManualAiming,
            facing: playerIsAiming ? facing : movedPlayer.facing,
            speedBoostTimer: Math.max(0, player.speedBoostTimer - delta),
            rapidFireTimer: Math.max(0, player.rapidFireTimer - delta),
            highDamageTimer: Math.max(0, player.highDamageTimer - delta),
            orbFireCooldown: Math.max(0, player.orbFireCooldown - delta),
            hitFlashTimer: Math.max(0, (player.hitFlashTimer ?? 0) - delta),
            knockbackX: knockbackX * knockbackDecay,
            knockbackY: knockbackY * knockbackDecay,
            orbSide: getOrbSideAfterDelta(movedPlayer, delta),
          },
        };
      });
      return;
    }

    setGame((previous) => {
      if (
        !previous.isRunning ||
        previous.isPaused ||
        previous.powerUpChoices.length > 0
      ) {
        return previous;
      }

      const towerActionUpdate = advanceTowerActions(previous, delta);
      let towerActions = towerActionUpdate.towerActions;
      let towerSlotStates = towerActionUpdate.towerSlotStates;
      const hostIsPerformingTowerAction = (previous.towerActions ?? []).some(
        (towerAction) => towerAction.playerId === "host",
      );
      const joinIsPerformingTowerAction = (previous.towerActions ?? []).some(
        (towerAction) => towerAction.playerId === "join",
      );

      let player = {
        ...previous.player,
        grenades: previous.grenades,
        heals: previous.heals,
        dashCooldown: previous.dashCooldown,
        fireCooldown: previous.fireCooldown,
        speedBoostTimer: Math.max(0, previous.player.speedBoostTimer - delta),
        rapidFireTimer: Math.max(0, previous.player.rapidFireTimer - delta),
        highDamageTimer: Math.max(0, previous.player.highDamageTimer - delta),
        orbFireCooldown: Math.max(0, previous.player.orbFireCooldown - delta),
        hitFlashTimer: Math.max(
          0,
          (previous.player.hitFlashTimer ?? 0) - delta,
        ),
        knockbackX: previous.player.knockbackX ?? 0,
        knockbackY: previous.player.knockbackY ?? 0,
      };
      let joinPlayer = previous.joinPlayer
        ? {
            ...previous.joinPlayer,
            speedBoostTimer: Math.max(
              0,
              previous.joinPlayer.speedBoostTimer - delta,
            ),
            rapidFireTimer: Math.max(
              0,
              previous.joinPlayer.rapidFireTimer - delta,
            ),
            highDamageTimer: Math.max(
              0,
              previous.joinPlayer.highDamageTimer - delta,
            ),
            orbFireCooldown: Math.max(
              0,
              previous.joinPlayer.orbFireCooldown - delta,
            ),
            hitFlashTimer: Math.max(
              0,
              (previous.joinPlayer.hitFlashTimer ?? 0) - delta,
            ),
            knockbackX: previous.joinPlayer.knockbackX ?? 0,
            knockbackY: previous.joinPlayer.knockbackY ?? 0,
          }
        : null;
      const hostIsReviving = previous.reviveState?.reviverId === "host";
      const joinIsReviving = previous.reviveState?.reviverId === "join";
      const knockbackDecay = Math.exp(-8 * delta);
      const moveVector = hostIsPerformingTowerAction
        ? { x: 0, y: 0 }
        : normalize(movementRef.current);
      player.isAiming =
        !player.isDead &&
        !hostIsReviving &&
        !hostIsPerformingTowerAction &&
        isAiming;
      player.isManualAiming =
        !player.isDead &&
        !hostIsReviving &&
        !hostIsPerformingTowerAction &&
        isManualAiming;

      if (
        !player.isDead &&
        !hostIsReviving &&
        !hostIsPerformingTowerAction
      ) {
        if (player.dashTimer > 0) {
          player = advancePlayerDash(player, delta);
        } else {
          const effectiveSpeed = getEffectivePlayerSpeed(player);
          player.x = clamp(
            player.x +
              moveVector.x * effectiveSpeed * delta +
              (player.knockbackX ?? 0) * delta,
            ARENA_FENCE_PADDING + player.radius,
            ARENA_WIDTH - ARENA_FENCE_PADDING - player.radius,
          );
          player.y = clamp(
            player.y +
              moveVector.y * effectiveSpeed * delta +
              (player.knockbackY ?? 0) * delta,
            ARENA_FENCE_PADDING + player.radius,
            ARENA_HEIGHT - ARENA_FENCE_PADDING - player.radius,
          );
          player.movement = moveVector;
          player.facing = normalize(aimRef.current);
          player.visualFacing = getPlayerVisualFacing(
            player.visualFacing,
            moveVector.x,
          );
        }
        player.orbSide = getOrbSideAfterDelta(player, delta);
      }
      if (hostIsPerformingTowerAction && player.dashTimer > 0) {
        player.dashTimer = 0;
      }
      if (player.isDead || hostIsReviving || hostIsPerformingTowerAction) {
        player.movement = { x: 0, y: 0 };
      }
      if (player.isAiming) {
        player.facing = normalize(aimRef.current);
      }
      player.knockbackX = (player.knockbackX ?? 0) * knockbackDecay;
      player.knockbackY = (player.knockbackY ?? 0) * knockbackDecay;
      if (joinPlayer && !joinPlayer.isDead && !joinIsReviving) {
        // Prefer validated positions; guest input keeps movement flowing if packets go stale.
        const remoteMovement = remoteMovementRef.current.join;
        const now = Date.now();
        const hasFreshPosition =
          !!remoteMovement &&
          now - remoteMovement.receivedAt < REMOTE_MOVEMENT_STALE_MS;
        const hasFreshInput =
          now - remoteInputReceivedAtRef.current <
          MULTIPLAYER_STATE_INTERVAL_MS * 2;
        const inputMovement = hasFreshInput
          ? normalize(remoteInputRef.current.movement ?? { x: 0, y: 0 })
          : { x: 0, y: 0 };
        const guestMove = joinIsPerformingTowerAction
          ? { x: 0, y: 0 }
          : hasFreshPosition && remoteMovement
            ? remoteMovement.moving
              ? remoteMovement.direction
              : { x: 0, y: 0 }
            : inputMovement;
        joinPlayer.isAiming =
          !joinIsPerformingTowerAction &&
          remoteInputRef.current.towerSlot === null &&
          (remoteInputRef.current.firing ||
            remoteInputRef.current.grenadeAiming);
        joinPlayer.isManualAiming =
          !joinIsPerformingTowerAction &&
          remoteInputRef.current.towerSlot === null &&
          remoteInputRef.current.manualAiming;
        if (joinIsPerformingTowerAction) {
          joinPlayer.dashTimer = 0;
          joinPlayer.movement = { x: 0, y: 0 };
        } else {
          if (joinPlayer.dashTimer > 0) {
            joinPlayer.dashTimer = Math.max(0, joinPlayer.dashTimer - delta);
          }
          if (hasFreshPosition && remoteMovement) {
            joinPlayer = interpolateRemotePlayer(
              joinPlayer,
              remoteMovement,
              delta,
              REMOTE_GUEST_POSITION_SMOOTHING,
            );
          } else if (hasFreshInput) {
            const effectiveSpeed = getEffectivePlayerSpeed(joinPlayer);
            joinPlayer.x = clamp(
              joinPlayer.x +
                inputMovement.x * effectiveSpeed * delta +
                (joinPlayer.knockbackX ?? 0) * delta,
              ARENA_FENCE_PADDING + joinPlayer.radius,
              ARENA_WIDTH - ARENA_FENCE_PADDING - joinPlayer.radius,
            );
            joinPlayer.y = clamp(
              joinPlayer.y +
                inputMovement.y * effectiveSpeed * delta +
                (joinPlayer.knockbackY ?? 0) * delta,
              ARENA_FENCE_PADDING + joinPlayer.radius,
              ARENA_HEIGHT - ARENA_FENCE_PADDING - joinPlayer.radius,
            );
          }
          joinPlayer.movement = guestMove;
          joinPlayer.facing = normalize(remoteInputRef.current.aim);
          joinPlayer.visualFacing = getPlayerVisualFacing(
            joinPlayer.visualFacing,
            guestMove.x,
          );
        }
        if (joinPlayer.isAiming) {
          joinPlayer.facing = normalize(remoteInputRef.current.aim);
        }
        joinPlayer.orbSide = getOrbSideAfterDelta(joinPlayer, delta);
      } else if (joinPlayer) {
        joinPlayer.movement = { x: 0, y: 0 };
        joinPlayer.isAiming = false;
        joinPlayer.isManualAiming = false;
      }
      if (joinPlayer) {
        joinPlayer.knockbackX = (joinPlayer.knockbackX ?? 0) * knockbackDecay;
        joinPlayer.knockbackY = (joinPlayer.knockbackY ?? 0) * knockbackDecay;
      }

      const grenadeAimPreview =
        selectedWeaponRef.current === "grenade" && grenadeAimRef.current.active
          ? {
              playerId: "host" as const,
              direction: grenadeAimRef.current.direction,
              range: grenadeAimRef.current.range,
              cancelTargeted: grenadeAimRef.current.cancelTargeted,
            }
          : joinPlayer &&
            remoteInputRef.current.weapon === "grenade" &&
            remoteInputRef.current.grenadeAiming
            ? {
                playerId: "join" as const,
                direction: remoteInputRef.current.aim,
                range: remoteInputRef.current.grenadeRange,
                cancelTargeted: remoteInputRef.current.grenadeCancelTargeted,
              }
            : null;

      if (previous.waveCountdown > 0 || previous.warpTransitionTimer > 0) {
        const warpTransitionTimer = Math.max(
          0,
          previous.warpTransitionTimer - delta,
        );
        const arenaBackgroundWave =
          previous.warpTransitionTimer > WARP_TRANSITION_DURATION / 2 &&
          warpTransitionTimer <= WARP_TRANSITION_DURATION / 2
            ? previous.wave
            : previous.arenaBackgroundWave;
        const waveCountdown =
          previous.warpTransitionTimer > 0
            ? previous.waveCountdown
            : Math.max(0, previous.waveCountdown - delta);
        let bullets = previous.bullets
          .map((bullet) => ({
            ...bullet,
            x: bullet.x + bullet.vx * bullet.speed * delta,
            y: bullet.y + bullet.vy * bullet.speed * delta,
          }))
          .filter(
            (bullet) =>
              bullet.x > -20 &&
              bullet.x < ARENA_WIDTH + 20 &&
              bullet.y > -20 &&
              bullet.y < ARENA_HEIGHT + 20,
          );
        let fireCooldown = Math.max(0, previous.fireCooldown - delta);

        if (
          (isFireHeld || shouldAutoFire) &&
          selectedWeaponRef.current === "gun" &&
          selectedTowerSlotRef.current === null &&
          !player.isDead &&
          !hostIsReviving &&
          !hostIsPerformingTowerAction &&
          fireCooldown <= 0
        ) {
          const direction = normalize(aimRef.current);
          bullets = [
            ...bullets,
            {
              id: Date.now() + Math.random(),
              playerId: player.id,
              x: player.x + direction.x * (player.radius + 10),
              y: player.y + direction.y * (player.radius + 10),
              radius: 5,
              speed: BULLET_SPEED,
              ...getEffectiveBulletDamage(player),
              isHighDamage: player.highDamageTimer > 0,
              weaponId: player.equippedWeaponId,
              piercing:
                getWeaponAssets(player.equippedWeaponId).bonuses.pierce !==
                undefined,
              hitEnemyIds: [],
              vx: direction.x,
              vy: direction.y,
            },
          ];
          fireCooldown = getEffectiveFireCooldown(player);
        }
        if (
          joinPlayer &&
          !joinPlayer.isDead &&
          !joinIsReviving &&
          !joinIsPerformingTowerAction &&
          remoteInputRef.current.weapon === "gun" &&
          remoteInputRef.current.towerSlot === null &&
          remoteInputRef.current.firing
        ) {
          joinPlayer.fireCooldown = Math.max(0, joinPlayer.fireCooldown - delta);
          if (joinPlayer.fireCooldown <= 0) {
            const direction = normalize(remoteInputRef.current.aim);
            bullets = [
              ...bullets,
              {
                id: Date.now() + Math.random(),
                playerId: joinPlayer.id,
                x: joinPlayer.x + direction.x * (joinPlayer.radius + 10),
                y: joinPlayer.y + direction.y * (joinPlayer.radius + 10),
                radius: 5,
                speed: BULLET_SPEED,
                ...getEffectiveBulletDamage(joinPlayer),
                isHighDamage: joinPlayer.highDamageTimer > 0,
                weaponId: joinPlayer.equippedWeaponId,
                piercing:
                  getWeaponAssets(
                    joinPlayer.equippedWeaponId,
                  ).bonuses.pierce !== undefined,
                hitEnemyIds: [],
                vx: direction.x,
                vy: direction.y,
              },
            ];
            joinPlayer.fireCooldown = getEffectiveFireCooldown(joinPlayer);
          }
        } else if (joinPlayer) {
          joinPlayer.fireCooldown = Math.max(0, joinPlayer.fireCooldown - delta);
        }

        const grenadeUpdate = advanceGrenadeProjectiles(
          previous.grenadeProjectiles,
          [],
          delta,
        );
        const damageNumbers = previous.damageNumbers
          .map((damageNumber) => ({
            ...damageNumber,
            life: damageNumber.life - delta,
          }))
          .filter((damageNumber) => damageNumber.life > 0)
          .concat(grenadeUpdate.damageNumbers);
        const grenadeExplosions = [
          ...previous.grenadeExplosions
            .map((explosion) => ({
              ...explosion,
              life: explosion.life - delta,
            }))
            .filter((explosion) => explosion.life > 0),
          ...grenadeUpdate.explosions,
        ];
        const enemyDeathEffects = [
          ...previous.enemyDeathEffects
            .map((effect) => ({ ...effect, life: effect.life - delta }))
            .filter((effect) => effect.life > 0),
          ...grenadeUpdate.enemyDeathEffects,
        ];
        let itemDrops = previous.itemDrops;
        let powerUpChoices = previous.powerUpChoices;
        let warpPending = previous.warpPending;
        let message = previous.message;
        if (!player.isDead) {
          const pickup = advanceItemDrops(itemDrops, player, delta);
          player = pickup.player;
          itemDrops = pickup.drops;
          damageNumbers.push(...pickup.damageNumbers);
          if (pickup.rewardPopupTriggered) {
            powerUpChoices = createPowerUpChoices();
            warpPending = true;
            message = "Choose your chest reward";
          }
        }
        if (joinPlayer && !joinPlayer.isDead) {
          const pickup = advanceItemDrops(itemDrops, joinPlayer, delta);
          joinPlayer = pickup.player;
          itemDrops = pickup.drops;
          damageNumbers.push(...pickup.damageNumbers);
          if (pickup.rewardPopupTriggered) {
            powerUpChoices = createPowerUpChoices();
            warpPending = true;
            message = "Choose your chest reward";
          }
        }

        return {
          ...previous,
          towers: towerActionUpdate.towers,
          towerActions,
          towerSlotStates,
          orbBeams: previous.orbBeams
            .map((beam) => ({ ...beam, life: beam.life - delta }))
            .filter((beam) => beam.life > 0),
          grenadeAimPreview,
          player: {
            ...player,
            fireCooldown,
            dashCooldown: Math.max(0, player.dashCooldown - delta),
          },
          joinPlayer,
          grenades: player.grenades,
          heals: player.heals,
          bullets,
          itemDrops,
          grenadeProjectiles: grenadeUpdate.projectiles,
          grenadeExplosions,
          enemyDeathEffects,
          damageNumbers,
          powerUpChoices,
          warpPending,
          arenaBackgroundWave,
          waveCountdown,
          warpTransitionTimer,
          fireCooldown,
          dashCooldown: Math.max(0, player.dashCooldown - delta),
          pendingPlayerDamage: 0,
          playerDamageTimer: Math.max(0, previous.playerDamageTimer - delta),
          message:
            powerUpChoices.length > 0
              ? message
              : warpTransitionTimer > 0
                ? `Warping to another location · ${Math.ceil(warpTransitionTimer)}`
                : waveCountdown > 0
                  ? `Wave ${previous.wave} starts in ${Math.ceil(waveCountdown)}`
                  : `Wave ${previous.wave} started!`,
        };
      }

      const livingPlayers = [player, joinPlayer].filter(
        (candidate): candidate is PlayerState =>
          !!candidate && !candidate.isDead,
      );
      let message = previous.message;
      let bossPhase = previous.bossPhase;
      let bossPhaseTimer = previous.bossPhaseTimer;
      let bossConfigId = previous.bossConfigId;
      let bossAttackPhase = previous.bossAttackPhase;
      let bossAttackTimer = previous.bossAttackTimer;
      let bossTelegraphTarget = previous.bossTelegraphTarget;
      let bossDashDirection = previous.bossDashDirection;
      let bossDashHasHit = previous.bossDashHasHit;
      let bossHealth = previous.bossHealth;
      let bossHealthMax = previous.bossHealthMax;
      let bossName = previous.bossName;
      let bossAddSpawnTimer = previous.bossAddSpawnTimer;
      let bossAddWarningTimer = previous.bossAddWarningTimer;
      let bossAddSpawnSide = previous.bossAddSpawnSide;
      let bossEntrySide = previous.bossEntrySide;
      let bossAddEnemies: Enemy[] = [];
      let bossProjectiles: BossProjectile[] = previous.bossProjectiles
        .map((projectile) => ({
          ...projectile,
          life: projectile.life - delta,
        }))
        .filter((projectile) => projectile.life > 0);
      let bossAreaEffects = previous.bossAreaEffects
        .map((effect) => ({ ...effect, life: effect.life - delta }))
        .filter((effect) => effect.life > 0);
      let bossDamageHost = 0;
      let bossDamageJoin = 0;
      const bossAreaImpacts: { x: number; y: number; damage: number }[] = [];
      let bossDefeatedThisTick = false;

      if (bossPhase === "warning") {
        bossPhaseTimer = Math.max(0, bossPhaseTimer - delta);
        if (bossPhaseTimer === 0) {
          const config = getArenaBossForWave(previous.wave);
          bossConfigId = config.id;
          bossName = missionRef.current?.bossName ?? config.name;
          bossHealth = getEncounterBossHealth(
            config.health,
            previous.wave,
            missionRef.current,
          );
          bossHealthMax = bossHealth;
          bossPhase = "entrance";
          bossPhaseTimer = BOSS_ENTRANCE_DURATION;
          bossAttackPhase = "cooldown";
          bossAttackTimer = 0;
          bossTelegraphTarget = null;
          bossDashDirection = null;
          bossDashHasHit = false;
        }
      } else if (bossPhase === "entrance") {
        bossPhaseTimer = Math.max(0, bossPhaseTimer - delta);
        if (bossPhaseTimer === 0) {
          bossPhase = "active";
          bossAttackPhase = "cooldown";
          bossAttackTimer = 2.5;
          bossAddSpawnTimer = BOSS_ADD_FIRST_WARNING_DELAY;
          bossAddWarningTimer = 0;
          bossAddSpawnSide = null;
          message = `${bossName} is ready to attack!`;
        }
      } else if (bossPhase === "active") {
        const config = getArenaBossById(bossConfigId);
        const arenaBoss = previous.enemies.find(
          (enemy) => enemy.arenaBossId === bossConfigId,
        );
        if (config && arenaBoss && bossAttackPhase === "cooldown") {
          bossAttackTimer = Math.max(0, bossAttackTimer - delta);
          if (bossAttackTimer === 0) {
            const target = livingPlayers.reduce((closest, candidate) =>
              Math.hypot(candidate.x - arenaBoss.x, candidate.y - arenaBoss.y) <
              Math.hypot(closest.x - arenaBoss.x, closest.y - arenaBoss.y)
                ? candidate
                : closest,
            );
            bossTelegraphTarget = { x: target.x, y: target.y };
            if (config.pattern === "artillery") {
              const direction = normalize({
                x: target.x - arenaBoss.x,
                y: target.y - arenaBoss.y,
              });
              bossProjectiles.push({
                id: Date.now() + Math.random(),
                x: arenaBoss.x,
                y: arenaBoss.y,
                target: { x: target.x, y: target.y },
                vx: direction.x,
                vy: direction.y,
                speed: 210,
                radius: 15,
                damage: config.projectileDamage,
                life: 5,
                color: config.color,
                sourceX: arenaBoss.x,
                sourceY: arenaBoss.y,
                sourceRadius: arenaBoss.radius,
              });
            } else {
              bossDashDirection = normalize({
                x: target.x - arenaBoss.x,
                y: target.y - arenaBoss.y,
              });
            }
            bossAttackPhase = "telegraph";
            bossAttackTimer = BOSS_ATTACK_TELEGRAPH_DURATION;
          }
        } else if (config && bossAttackPhase === "telegraph") {
          bossAttackTimer = Math.max(0, bossAttackTimer - delta);
          if (bossAttackTimer === 0 && config.pattern === "artillery") {
            const target = bossTelegraphTarget;
            if (target) {
              bossAreaEffects.push({
                id: Date.now() + Math.random(),
                x: target.x,
                y: target.y,
                radius: BOSS_AREA_RADIUS,
                life: 2,
              });
              for (const candidate of livingPlayers) {
                if (
                  Math.hypot(candidate.x - target.x, candidate.y - target.y) <=
                  BOSS_AREA_RADIUS +
                    candidate.radius * 1.3 * ENTITY_VISUAL_SCALE
                ) {
                  const damage =
                    config.areaDamage *
                    (1 - getBuddyBonus(candidate.buddyId, "defense") / 100);
                  if (candidate.id === "host") bossDamageHost += damage;
                  else bossDamageJoin += damage;
                }
              }
              bossAreaImpacts.push({
                x: target.x,
                y: target.y,
                damage: config.areaDamage,
              });
            }
            bossAttackPhase = "cooldown";
            bossAttackTimer = 1.65;
            bossTelegraphTarget = null;
          } else if (bossAttackTimer === 0 && config?.pattern === "charger") {
            bossAttackPhase = "dash";
            bossAttackTimer = BOSS_DASH_DURATION;
            bossDashHasHit = false;
          }
        } else if (config && bossAttackPhase === "dash") {
          bossAttackTimer = Math.max(0, bossAttackTimer - delta);
          if (bossAttackTimer === 0) {
            bossAttackPhase = "cooldown";
            bossAttackTimer = 3;
            bossDashDirection = null;
            bossTelegraphTarget = null;
            bossDashHasHit = false;
          }
        }
      }

      if (
        bossPhase === "active" &&
        previous.enemies.some((enemy) => enemy.arenaBossId === bossConfigId)
      ) {
        const warningSide = bossAddSpawnSide;
        if (warningSide !== null) {
          bossAddWarningTimer = Math.max(0, bossAddWarningTimer - delta);
          if (bossAddWarningTimer === 0) {
            bossAddEnemies = Array.from({ length: BOSS_ADD_COUNT }, () =>
              scaleEnemyForMission(
                makeBossAddEnemy(warningSide, previous.wave),
                missionRef.current,
              ),
            );
            bossAddSpawnSide = null;
            bossAddSpawnTimer = BOSS_ADD_FIRST_WARNING_DELAY;
            message = "Enemies are joining the boss fight!";
          }
        } else {
          bossAddSpawnTimer = Math.max(0, bossAddSpawnTimer - delta);
          if (bossAddSpawnTimer === 0) {
            const sides: ArenaSide[] = ["top", "right", "bottom", "left"];
            bossAddSpawnSide = sides[Math.floor(Math.random() * sides.length)];
            bossAddWarningTimer = BOSS_ADD_WARNING_DURATION;
          }
        }
      } else if (bossPhase !== "active") {
        bossAddSpawnTimer = 0;
        bossAddWarningTimer = 0;
        bossAddSpawnSide = null;
      } else {
        bossAddSpawnTimer = 0;
        bossAddWarningTimer = 0;
        bossAddSpawnSide = null;
      }

      const entranceBoss = previous.enemies.find((enemy) => enemy.arenaBossId);
      const enemyStatusUpdate = advanceEnemyStatusEffects(
        previous.enemies,
        delta,
      );
      const enemyPositionUpdate = advanceEnemyPositions({
        enemies: enemyStatusUpdate.enemies,
        livingPlayers,
        towerTargets: towerActionUpdate.towers.map(({ x, y }) => ({ x, y })),
        delta,
        collisionScale: ENTITY_VISUAL_SCALE,
        bossPhase,
        previousBossPhase: previous.bossPhase,
        bossPhaseTimer,
        bossAttackPhase,
        bossDashDirection,
        bossDashTarget: bossTelegraphTarget,
        bossDashHasHit,
        bossEntrancePoint:
          previous.bossPhase === "entrance" && entranceBoss
            ? getBossEntryStart(previous.bossEntrySide, entranceBoss.radius)
            : null,
        bossEntranceRestPoint: BOSS_ENTRY_REST,
        entranceWiggleAmplitude: 8,
        timestamp,
        artilleryWiggleAmplitude: 11,
        getDefenseMultiplier: (buddyId) =>
          1 - getBuddyBonus(buddyId, "defense") / 100,
      });
      let enemies = enemyPositionUpdate.enemies;
      let towers: PlacedTower[] = advanceTowerShieldRecharge(
        towerActionUpdate.towers,
        delta,
      ).map((tower) => ({
        ...tower,
        healthHitFlashTimer: Math.max(
          0,
          (tower.healthHitFlashTimer ?? 0) - delta,
        ),
      }));
      const towerShieldDamagePopups: DamageNumber[] = [];
      const applyTowerShieldDamage = (
        impacts: {
          towerId: number;
          damage: number;
          sourceX?: number;
          sourceY?: number;
          sourceRadius?: number;
          trailDirection?: -1 | 0 | 1;
        }[],
      ) => {
        if (impacts.length === 0) return;
        const damageByTower = new Map<number, number>();
        for (const impact of impacts) {
          damageByTower.set(
            impact.towerId,
            (damageByTower.get(impact.towerId) ?? 0) + impact.damage,
          );
          if (
            impact.damage > 0 &&
            impact.sourceX !== undefined &&
            impact.sourceY !== undefined
          ) {
            towerShieldDamagePopups.push({
              id: Date.now() + Math.random(),
              x: impact.sourceX,
              y: impact.sourceY - (impact.sourceRadius ?? 0) - 12,
              amount: Math.round(impact.damage),
              life: 0.75,
              trailDirection: impact.trailDirection,
              target: "shield",
            });
          }
        }
        towers = towers.map((tower) => {
          const damage = damageByTower.get(tower.id) ?? 0;
          if (damage <= 0) return tower;
          return consumeTowerShield(
            tower,
            damage,
            getTowerById(tower.towerId)?.recharge ?? 0,
          );
        });
      };
      const applyTowerHealthDamage = (
        impacts: { towerId: number; damage: number }[],
      ) => {
        if (impacts.length === 0) return;
        const damageByTower = new Map<number, number>();
        for (const impact of impacts) {
          damageByTower.set(
            impact.towerId,
            (damageByTower.get(impact.towerId) ?? 0) + impact.damage,
          );
        }
        const damagedTowers = towers.map((tower) => {
          const healthDamage = damageByTower.get(tower.id) ?? 0;
          if (healthDamage <= 0) return tower;
          return {
            ...tower,
            health: Math.max(0, tower.health - healthDamage),
            healthHitFlashTimer:
              (tower.healthHitFlashTimer ?? 0) <= 0
                ? 0.32
                : tower.healthHitFlashTimer,
          };
        });
        const destroyedTowers = damagedTowers.filter(
          (tower) => tower.health <= 0,
        );
        towers = damagedTowers.filter((tower) => tower.health > 0);
        for (const destroyedTower of destroyedTowers) {
          const towerRecord = getTowerById(destroyedTower.towerId);
          towerSlotStates = setTowerSlotState(towerSlotStates, {
            ownerId: destroyedTower.ownerId,
            slot: destroyedTower.slot,
            health: towerRecord?.health ?? destroyedTower.maxHealth,
            cooldown: towerRecord?.cooldown ?? 0,
          });
          towerActions = towerActions.filter(
            (towerAction) =>
              towerAction.playerId !== destroyedTower.ownerId ||
              towerAction.slot !== destroyedTower.slot,
          );
        }
        if (destroyedTowers.length > 0) {
          message = "A tower was destroyed!";
        }
      };
      const bossAreaShieldDamage: { towerId: number; damage: number }[] = [];
      const bossAreaHealthDamage: { towerId: number; damage: number }[] = [];
      for (const impact of bossAreaImpacts) {
        for (const tower of towers) {
          const towerRecord = getTowerById(tower.towerId);
          if (
            !towerRecord ||
            Math.hypot(tower.x - impact.x, tower.y - impact.y) >
              BOSS_AREA_RADIUS + TOWER_COLLISION_RADIUS
          ) {
            continue;
          }
          const hasActiveShield =
            tower.shieldRemaining > 0 && tower.shieldRechargeTimer <= 0;
          if (
            hasActiveShield &&
            Math.hypot(tower.x - impact.x, tower.y - impact.y) <=
              BOSS_AREA_RADIUS + towerRecord.range
          ) {
            bossAreaShieldDamage.push({
              towerId: tower.id,
              damage: impact.damage,
            });
          } else {
            bossAreaHealthDamage.push({
              towerId: tower.id,
              damage: impact.damage,
            });
          }
        }
      }
      bossDashHasHit = enemyPositionUpdate.dashHasHit;
      bossDamageHost += enemyPositionUpdate.bossDamageHost;
      bossDamageJoin += enemyPositionUpdate.bossDamageJoin;

      enemies.push(...bossAddEnemies);

      if (previous.bossPhase === "warning" && bossPhase === "entrance") {
        const config = getArenaBossById(bossConfigId);
        if (config) {
          const boss = makeArenaBoss(
            config,
            previous.wave,
            previous.bossEntrySide,
          );
          if (missionRef.current) {
            boss.health = getEncounterBossHealth(
              config.health,
              previous.wave,
              missionRef.current,
            );
            boss.maxHealth = boss.health;
            boss.damage *= missionRef.current.enemyDamageMultiplier;
          }
          enemies.push(boss);
        }
      }

      const enemyShieldUpdate = blockEnemiesAtTowers({
        enemies,
        previousEnemies: previous.enemies,
        shieldTowers: getShieldTowerObstacles(towers),
        towerTargets: getTowerCollisionTargets(towers),
        livingPlayers,
        delta,
        collisionScale: ENTITY_VISUAL_SCALE,
        bossDashActive: bossPhase === "active" && bossAttackPhase === "dash",
      });
      enemies = enemyShieldUpdate.enemies;
      towerShieldDamagePopups.push(...enemyShieldUpdate.damageNumbers);
      if (enemyShieldUpdate.blockedBossDamage.has("host")) {
        bossDamageHost = 0;
      }
      if (enemyShieldUpdate.blockedBossDamage.has("join")) {
        bossDamageJoin = 0;
      }
      applyTowerShieldDamage(enemyShieldUpdate.shieldDamage);
      applyTowerHealthDamage(enemyShieldUpdate.towerDamage);

      const projectileUpdate = advanceBossProjectiles({
        projectiles: bossProjectiles,
        livingPlayers,
        shieldTowers: getShieldTowerObstacles(towers),
        towerTargets: getTowerCollisionTargets(towers),
        delta,
        collisionScale: ENTITY_VISUAL_SCALE,
        getDefenseMultiplier: (buddyId) =>
          1 - getBuddyBonus(buddyId, "defense") / 100,
      });
      bossProjectiles = projectileUpdate.projectiles;
      bossDamageHost += projectileUpdate.damageHost;
      bossDamageJoin += projectileUpdate.damageJoin;
      applyTowerShieldDamage([
        ...projectileUpdate.shieldDamage,
        ...bossAreaShieldDamage,
      ]);
      applyTowerHealthDamage(projectileUpdate.towerDamage);
      applyTowerHealthDamage(bossAreaHealthDamage);

      let bullets = previous.bullets
        .map((bullet) => ({
          ...bullet,
          x: bullet.x + bullet.vx * bullet.speed * delta,
          y: bullet.y + bullet.vy * bullet.speed * delta,
        }))
        .filter(
          (bullet) =>
            bullet.x > -20 &&
            bullet.x < ARENA_WIDTH + 20 &&
            bullet.y > -20 &&
            bullet.y < ARENA_HEIGHT + 20,
        );

      let fireCooldown = Math.max(0, player.fireCooldown - delta);
      if (
        (isFireHeld || shouldAutoFire) &&
        selectedWeaponRef.current === "gun" &&
        selectedTowerSlotRef.current === null &&
        previous.isRunning &&
        !previous.isPaused &&
        !player.isDead &&
        !hostIsReviving &&
        !hostIsPerformingTowerAction &&
        fireCooldown <= 0
      ) {
        const direction = normalize(aimRef.current);
        bullets = [
          ...bullets,
          {
            id: Date.now() + Math.random(),
            playerId: player.id,
            x: player.x + direction.x * (player.radius + 10),
            y: player.y + direction.y * (player.radius + 10),
            radius: 5,
            speed: BULLET_SPEED,
            ...getEffectiveBulletDamage(player),
            isHighDamage: player.highDamageTimer > 0,
            weaponId: player.equippedWeaponId,
            piercing:
              getWeaponAssets(player.equippedWeaponId).bonuses.pierce !==
              undefined,
            hitEnemyIds: [],
            vx: direction.x,
            vy: direction.y,
          },
        ];
        fireCooldown = getEffectiveFireCooldown(player);
      }
      if (
        joinPlayer &&
        !joinPlayer.isDead &&
        !joinIsReviving &&
        !joinIsPerformingTowerAction &&
        remoteInputRef.current.weapon === "gun" &&
        remoteInputRef.current.towerSlot === null &&
        remoteInputRef.current.firing
      ) {
        joinPlayer.fireCooldown = Math.max(0, joinPlayer.fireCooldown - delta);
        if (joinPlayer.fireCooldown <= 0) {
          const direction = normalize(remoteInputRef.current.aim);
          bullets = [
            ...bullets,
            {
              id: Date.now() + Math.random(),
              playerId: joinPlayer.id,
              x: joinPlayer.x + direction.x * (joinPlayer.radius + 10),
              y: joinPlayer.y + direction.y * (joinPlayer.radius + 10),
              radius: 5,
              speed: BULLET_SPEED,
              ...getEffectiveBulletDamage(joinPlayer),
              isHighDamage: joinPlayer.highDamageTimer > 0,
              weaponId: joinPlayer.equippedWeaponId,
              piercing:
                getWeaponAssets(joinPlayer.equippedWeaponId).bonuses.pierce !==
                undefined,
              hitEnemyIds: [],
              vx: direction.x,
              vy: direction.y,
            },
          ];
          joinPlayer.fireCooldown = getEffectiveFireCooldown(joinPlayer);
        }
      } else if (joinPlayer) {
        joinPlayer.fireCooldown = Math.max(0, joinPlayer.fireCooldown - delta);
      }

      let score = previous.score;
      let spawnCooldown = previous.spawnCooldown - delta;
      let wave = previous.wave;
      let waveCountdown = previous.waveCountdown;
      let warpTransitionTimer = Math.max(
        0,
        previous.warpTransitionTimer - delta,
      );
      let powerUpChoices = previous.powerUpChoices;
      let warpPending = previous.warpPending;
      let missionStatus = previous.missionStatus;
      let extractionPosition = previous.extractionPosition;
      let enemiesToSpawn = previous.enemiesToSpawn;
      let bossSpawnedAtWave = previous.bossSpawnedAtWave;
      let damageNumbers = previous.damageNumbers
        .map((damageNumber) => ({
          ...damageNumber,
          life: damageNumber.life - delta,
        }))
        .filter((damageNumber) => damageNumber.life > 0);
      damageNumbers.push(...towerShieldDamagePopups);
      damageNumbers.push(...enemyStatusUpdate.damageNumbers);
      let orbBeams = previous.orbBeams
        .map((beam) => ({ ...beam, life: beam.life - delta }))
        .filter((beam) => beam.life > 0);
      let itemDrops = [...previous.itemDrops];
      let grenadeExplosions = previous.grenadeExplosions
        .map((explosion) => ({ ...explosion, life: explosion.life - delta }))
        .filter((explosion) => explosion.life > 0);
      let enemyDeathEffects = previous.enemyDeathEffects
        .map((effect) => ({ ...effect, life: effect.life - delta }))
        .filter((effect) => effect.life > 0);

      const statusDefeatedEnemies = enemies.filter(
        (enemy) => enemy.health <= 0,
      );
      for (const enemy of statusDefeatedEnemies) {
        score += getEnemyScoreReward(enemy);
        enemyDeathEffects.push(makeEnemyDeathEffect(enemy));
        if (!missionRef.current) {
          itemDrops.push(...makeEnemyDrops(enemy, itemDrops));
        }
        if (enemy.arenaBossId) {
          const config = getArenaBossById(enemy.arenaBossId);
          message = `${config?.name ?? "Boss"} defeated! +${getEnemyScoreReward(enemy)} points`;
          bossDefeatedThisTick = true;
        } else {
          message = enemy.isTowerHunter
            ? "Tower hunter defeated!"
            : enemy.isBoss
              ? "Boss defeated!"
              : "Plant down!";
        }
      }
      enemies = enemies.filter((enemy) => enemy.health > 0);

      const bulletHitIds = new Set<number>();
      const survivingEnemies: Enemy[] = [];
      const explosionDamageByEnemy = new Map<
        number,
        {
          damage: number;
          x: number;
          y: number;
          weaponId: WeaponId;
          playerId: "host" | "join";
          knockback: number;
        }
      >();
      const healShooter = (playerId: "host" | "join", amount: number) => {
        const shooter = playerId === "join" ? joinPlayer : player;
        if (!shooter || shooter.isDead || amount <= 0) return;
        const healedAmount = Math.min(
          amount,
          shooter.maxHealth - shooter.health,
        );
        if (healedAmount <= 0) return;
        shooter.health += healedAmount;
        damageNumbers.push({
          id: Date.now() + Math.random(),
          x: shooter.x,
          y: shooter.y - shooter.radius - 10,
          amount: healedAmount,
          life: 1,
          target: "heal",
        });
      };

      for (let enemy of enemies) {
        let enemyHit = false;
        let enemyAlive = true;

        for (const bullet of bullets) {
          if (bulletHitIds.has(bullet.id)) {
            continue;
          }
          if (bullet.hitEnemyIds?.includes(enemy.id)) {
            continue;
          }
          if (!isInsideArenaFence(enemy, enemy.radius)) {
            continue;
          }

          const dx = bullet.x - enemy.x;
          const dy = bullet.y - enemy.y;
          const hitDistanceSquared = dx * dx + dy * dy;
          const radiusSum =
            (bullet.radius + enemy.radius) * ENTITY_VISUAL_SCALE;

          if (hitDistanceSquared <= radiusSum * radiusSum) {
            const weapon = getWeaponAssets(bullet.weaponId);
            const knockback =
              (enemy.isBoss ? 20 : 130) + (weapon.bonuses.knockback ?? 0);
            enemy = applyEnemyHit(enemy, bullet, knockback);
            enemy = applyWeaponStatusEffects(enemy, bullet.weaponId);
            enemy.health -= bullet.damage;
            enemy.bulletImpactTimer = BULLET_IMPACT_DURATION;
            enemy.bulletImpactWeaponId = bullet.weaponId;
            if (bullet.piercing) {
              bullet.hitEnemyIds = [...(bullet.hitEnemyIds ?? []), enemy.id];
            } else {
              bulletHitIds.add(bullet.id);
            }
            enemyHit = true;
            const previousEnemy = previous.enemies.find(
              (candidate) => candidate.id === enemy.id,
            );
            const horizontalMovement = previousEnemy
              ? enemy.x - previousEnemy.x
              : 0;
            damageNumbers.push({
              id: Date.now() + Math.random(),
              x: enemy.x,
              y: enemy.y - enemy.radius - 12,
              amount: bullet.damage,
              life: 0.75,
              trailDirection:
                Math.abs(horizontalMovement) > 0.05
                  ? horizontalMovement > 0
                    ? 1
                    : -1
                  : 0,
              target: "enemy",
              isCritical: bullet.isCritical,
            });

            healShooter(bullet.playerId, weapon.bonuses.lifesteal ?? 0);
            if ((weapon.bonuses.explosion ?? 0) > 0) {
              // Catalog radius values are scaled by the struck enemy's radius.
              const blastRadius =
                Math.max(1, weapon.bonuses.radius ?? 1) * enemy.radius;
              grenadeExplosions.push({
                id: Date.now() + Math.random(),
                playerId: bullet.playerId,
                x: enemy.x,
                y: enemy.y,
                radius: blastRadius,
                life: 0.3,
              });
              for (const target of enemies) {
                if (
                  target.id === enemy.id ||
                  target.health <= 0 ||
                  !isInsideArenaFence(target, target.radius) ||
                  Math.hypot(target.x - enemy.x, target.y - enemy.y) >
                    blastRadius
                ) {
                  continue;
                }
                const pending = explosionDamageByEnemy.get(target.id);
                explosionDamageByEnemy.set(target.id, {
                  damage:
                    (pending?.damage ?? 0) + (weapon.bonuses.explosion ?? 0),
                  x: enemy.x,
                  y: enemy.y,
                  weaponId: bullet.weaponId,
                  playerId: bullet.playerId,
                  knockback,
                });
              }
            }

            if (enemy.health <= 0) {
              enemyAlive = false;
              score += getEnemyScoreReward(enemy);
              enemyDeathEffects.push(makeEnemyDeathEffect(enemy));
              if (enemy.arenaBossId) {
                const config = getArenaBossById(enemy.arenaBossId);
                message = `${config?.name ?? "Boss"} defeated! +${getEnemyScoreReward(enemy)} points`;
                bossDefeatedThisTick = true;
              } else {
                message = enemy.isTowerHunter
                  ? "Tower hunter defeated!"
                  : enemy.isBoss
                    ? "Boss defeated!"
                    : "Plant down!";
              }
              if (!missionRef.current) {
                itemDrops.push(...makeEnemyDrops(enemy, itemDrops));
              }
            }
            break;
          }
        }

        if (enemyAlive && enemy.health > 0 && !enemyHit) {
          survivingEnemies.push(enemy);
        }

        if (enemyAlive && enemy.health > 0 && enemyHit) {
          survivingEnemies.push(enemy);
        }
      }

      bullets = bullets.filter((bullet) => !bulletHitIds.has(bullet.id));
      enemies = [];
      for (let enemy of survivingEnemies) {
        const explosion = explosionDamageByEnemy.get(enemy.id);
        if (!explosion) {
          enemies.push(enemy);
          continue;
        }

        enemy = applyEnemyHit(
          enemy,
          { x: explosion.x, y: explosion.y },
          explosion.knockback,
        );
        enemy = applyWeaponStatusEffects(enemy, explosion.weaponId);
        enemy.health -= explosion.damage;
        enemy.bulletImpactTimer = BULLET_IMPACT_DURATION;
        enemy.bulletImpactWeaponId = explosion.weaponId;
        damageNumbers.push({
          id: Date.now() + Math.random(),
          x: enemy.x,
          y: enemy.y - enemy.radius - 12,
          amount: explosion.damage,
          life: 0.75,
          target: "enemy",
        });
        healShooter(
          explosion.playerId,
          getWeaponAssets(explosion.weaponId).bonuses.lifesteal ?? 0,
        );
        if (enemy.health <= 0) {
          score += getEnemyScoreReward(enemy);
          enemyDeathEffects.push(makeEnemyDeathEffect(enemy));
          if (!missionRef.current) {
            itemDrops.push(...makeEnemyDrops(enemy, itemDrops));
          }
          if (enemy.arenaBossId) {
            const config = getArenaBossById(enemy.arenaBossId);
            message = `${config?.name ?? "Boss"} defeated! +${getEnemyScoreReward(enemy)} points`;
            bossDefeatedThisTick = true;
          } else {
            message = enemy.isTowerHunter
              ? "Tower hunter defeated!"
              : enemy.isBoss
                ? "Boss defeated!"
                : "Plant down!";
          }
        } else {
          enemies.push(enemy);
        }
      }

      const grenadeUpdate = advanceGrenadeProjectiles(
        previous.grenadeProjectiles,
        enemies,
        delta,
        (projectilePlayerId) =>
          getPlayerAttackDamage(
            projectilePlayerId === "join" ? (joinPlayer ?? player) : player,
            GRENADE_DAMAGE,
          ),
      );
      enemies = grenadeUpdate.enemies;
      for (const defeatedEnemy of grenadeUpdate.defeatedEnemies) {
        if (!missionRef.current) {
          itemDrops.push(...makeEnemyDrops(defeatedEnemy, itemDrops));
        }
      }
      enemyDeathEffects.push(...grenadeUpdate.enemyDeathEffects);
      grenadeExplosions = [...grenadeExplosions, ...grenadeUpdate.explosions];
      damageNumbers.push(...grenadeUpdate.damageNumbers);
      score += grenadeUpdate.score;

      const hostOrbAttack = fireOrbAtNearestEnemy(
        player,
        enemies,
        damageNumbers,
        itemDrops,
        timestamp / 1000,
        !missionRef.current,
      );
      player = hostOrbAttack.player;
      enemies = hostOrbAttack.enemies;
      score += hostOrbAttack.score;
      if (hostOrbAttack.message) message = hostOrbAttack.message;
      if (hostOrbAttack.beam) orbBeams.push(hostOrbAttack.beam);
      if (hostOrbAttack.deathEffect) {
        enemyDeathEffects.push(hostOrbAttack.deathEffect);
      }

      if (joinPlayer) {
        const guestOrbAttack = fireOrbAtNearestEnemy(
          joinPlayer,
          enemies,
          damageNumbers,
          itemDrops,
          timestamp / 1000,
          !missionRef.current,
        );
        joinPlayer = guestOrbAttack.player;
        enemies = guestOrbAttack.enemies;
        score += guestOrbAttack.score;
        if (guestOrbAttack.message) message = guestOrbAttack.message;
        if (guestOrbAttack.beam) orbBeams.push(guestOrbAttack.beam);
        if (guestOrbAttack.deathEffect) {
          enemyDeathEffects.push(guestOrbAttack.deathEffect);
        }
      }

      const arenaBossDefeated =
        previous.enemies.some((enemy) => enemy.arenaBossId) &&
        !enemies.some((enemy) => enemy.arenaBossId);
      if (arenaBossDefeated) {
        bossDefeatedThisTick = true;
        const defeatedBossAdds = enemies.filter((enemy) => enemy.isBossAdd);
        enemyDeathEffects.push(...defeatedBossAdds.map(makeEnemyDeathEffect));
        enemies = enemies.filter((enemy) => !enemy.isBossAdd);
        bossAddSpawnTimer = 0;
        bossAddWarningTimer = 0;
        bossAddSpawnSide = null;
      }

      if (
        !missionRef.current &&
        wave > 1 &&
        wave % 3 === 0 &&
        bossSpawnedAtWave !== wave
      ) {
        const bossEnemy = makeEnemy(wave, Date.now() + Math.random());
        const bossBoost = bossEnemy.isBoss ? 1.5 : 1;
        bossEnemy.health *= bossBoost;
        bossEnemy.maxHealth *= bossBoost;
        bossEnemy.speed *= 1.2;
        enemies.push(bossEnemy);
        message = `Boss wave: ${bossEnemy.isBoss ? "Thorn Titan" : "Bloom Beast"}`;
        bossSpawnedAtWave = wave;
        bossHealth = bossEnemy.maxHealth;
        bossHealthMax = bossEnemy.maxHealth;
        bossName = bossEnemy.isBoss ? "Thorn Titan" : "Bloom Beast";
      }

      const currentBoss =
        enemies.find((enemy) => enemy.arenaBossId) ??
        enemies.find((enemy) => enemy.isBoss);
      if (currentBoss) {
        bossHealth = currentBoss.health;
        bossHealthMax = currentBoss.maxHealth;
        if (currentBoss.arenaBossId) {
          bossName =
            missionRef.current?.bossName ??
            getArenaBossById(currentBoss.arenaBossId)?.name ??
            bossName;
        }
      } else {
        bossHealth = 0;
        bossHealthMax = 0;
      }

      if (
        spawnCooldown <= 0 &&
        enemiesToSpawn > 0 &&
        enemies.length < MAX_ACTIVE_ENEMIES
      ) {
        const nextEnemy = scaleEnemyForMission(
          makeEnemy(wave, Date.now() + Math.random(), {
            towerHunter: Math.random() < TOWER_HUNTER_SPAWN_CHANCE,
          }),
          missionRef.current,
        );
        enemies.push(nextEnemy);
        enemiesToSpawn -= 1;
        spawnCooldown = Math.max(0.75, 1.4 - wave * 0.08);
      }

      let bossHit = false;
      const healPlayerFromTowers = (
        currentPlayer: PlayerState | null,
      ): PlayerState | null => {
        if (!currentPlayer || currentPlayer.isDead) return currentPlayer;
        const healingTowers = towers.flatMap((tower) => {
          const record = getTowerById(tower.towerId);
          const healAmount = record?.bonuses.heal ?? 0;
          if (
            !record ||
            healAmount <= 0 ||
            Math.hypot(currentPlayer.x - tower.x, currentPlayer.y - tower.y) >
              record.range
          ) {
            return [];
          }
          return [{ healAmount }];
        });
        if (healingTowers.length === 0) {
          if (
            currentPlayer.towerHealTimer === undefined ||
            currentPlayer.towerHealTimer === TOWER_EFFECT_TICK_INTERVAL
          ) {
            return currentPlayer;
          }
          return {
            ...currentPlayer,
            towerHealTimer: TOWER_EFFECT_TICK_INTERVAL,
          };
        }

        let health = currentPlayer.health;
        let towerHealTimer =
          (currentPlayer.towerHealTimer ?? TOWER_EFFECT_TICK_INTERVAL) - delta;
        const healingMultiplier =
          1 + getBuddyBonus(currentPlayer.buddyId, "healingReceived") / 100;
        while (towerHealTimer <= 0) {
          for (const { healAmount } of healingTowers) {
            health = Math.min(
              currentPlayer.maxHealth,
              health + healAmount * healingMultiplier,
            );
          }
          towerHealTimer += TOWER_EFFECT_TICK_INTERVAL;
        }

        return {
          ...currentPlayer,
          health,
          towerHealTimer,
        };
      };
      player = healPlayerFromTowers(player) ?? player;
      joinPlayer = healPlayerFromTowers(joinPlayer);
      const damageOnePlayer = (
        currentPlayer: PlayerState | null,
        hostPlayer: boolean,
        arenaBossDamage: number,
      ) => {
        if (!currentPlayer || currentPlayer.isDead) return currentPlayer;
        let damageTaken = arenaBossDamage;
        if (arenaBossDamage > 0) bossHit = true;
        for (const enemy of enemies) {
          const dx = currentPlayer.x - enemy.x;
          const dy = currentPlayer.y - enemy.y;
          const hitRange =
            (currentPlayer.radius * 1.3 + enemy.radius) *
            ENTITY_VISUAL_SCALE;
          if (dx * dx + dy * dy < hitRange * hitRange) {
            if (
              Math.random() * 100 >=
              getBuddyBonus(currentPlayer.buddyId, "dodgeChance")
            ) {
              if (enemy.arenaBossId) bossHit = true;
              damageTaken +=
                enemy.damage *
                (1 - getBuddyBonus(currentPlayer.buddyId, "defense") / 100) *
                delta;
            }
          }
        }
        for (const tower of towers) {
          const towerRange = getTowerById(tower.towerId)?.range ?? 0;
          if (
            damageTaken <= 0 ||
            tower.shieldRemaining <= 0 ||
            Math.hypot(currentPlayer.x - tower.x, currentPlayer.y - tower.y) >
              towerRange
          ) {
            continue;
          }
          const absorbed = Math.min(damageTaken, tower.shieldRemaining);
          damageTaken -= absorbed;
          towers = towers.map((currentTower) =>
            currentTower.id === tower.id
              ? consumeTowerShield(
                  currentTower,
                  absorbed,
                  getTowerById(currentTower.towerId)?.recharge ?? 0,
                )
              : currentTower,
          );
        }
        let health = clamp(
          currentPlayer.health - damageTaken,
          0,
          currentPlayer.maxHealth,
        );
        let pendingDamage = hostPlayer
          ? previous.pendingPlayerDamage + damageTaken
          : currentPlayer.pendingDamage + damageTaken;
        let damageTimer = Math.max(
          0,
          (hostPlayer
            ? previous.playerDamageTimer
            : currentPlayer.damageTimer) - delta,
        );
        let hitFlashTimer = currentPlayer.hitFlashTimer;
        let knockbackX = currentPlayer.knockbackX;
        let knockbackY = currentPlayer.knockbackY;
        if (damageTimer === 0 && pendingDamage >= 1) {
          damageNumbers.push({
            id: Date.now() + Math.random(),
            x: currentPlayer.x,
            y: currentPlayer.y - currentPlayer.radius - 16,
            amount: Math.max(1, Math.round(pendingDamage)),
            life: 0.8,
            target: "player",
            playerId: currentPlayer.id,
          });
          const nearestEnemy = enemies.reduce<Enemy | null>(
            (closest, enemy) =>
              !closest ||
              Math.hypot(enemy.x - currentPlayer.x, enemy.y - currentPlayer.y) <
              Math.hypot(
                closest.x - currentPlayer.x,
                closest.y - currentPlayer.y,
              )
                ? enemy
                : closest,
            null,
          );
          if (nearestEnemy) {
            const direction = normalize({
              x: currentPlayer.x - nearestEnemy.x,
              y: currentPlayer.y - nearestEnemy.y,
            });
            knockbackX += direction.x * 150;
            knockbackY += direction.y * 150;
          }
          hitFlashTimer = 0.32;
          pendingDamage = 0;
          damageTimer = 0.45;
        }
        const isDead = health <= 0;
        if (isDead) {
          health = 0;
          pendingDamage = 0;
          message = `${currentPlayer.name} is down!`;
        }
        return {
          ...currentPlayer,
          health,
          isDead,
          pendingDamage,
          damageTimer,
          hitFlashTimer,
          knockbackX,
          knockbackY,
        };
      };
      player = damageOnePlayer(player, true, bossDamageHost) ?? player;
      joinPlayer = damageOnePlayer(joinPlayer, false, bossDamageJoin);

      if (!player.isDead) {
        const pickup = advanceItemDrops(itemDrops, player, delta);
        player = pickup.player;
        itemDrops = pickup.drops;
        damageNumbers.push(...pickup.damageNumbers);
        if (pickup.rewardPopupTriggered) {
          powerUpChoices = createPowerUpChoices();
          warpPending = true;
          message = "Choose your chest reward";
        }
      }
      if (joinPlayer && !joinPlayer.isDead) {
        const pickup = advanceItemDrops(itemDrops, joinPlayer, delta);
        joinPlayer = pickup.player;
        itemDrops = pickup.drops;
        damageNumbers.push(...pickup.damageNumbers);
        if (pickup.rewardPopupTriggered) {
          powerUpChoices = createPowerUpChoices();
          warpPending = true;
          message = "Choose your chest reward";
        }
      }

      let reviveState = previous.reviveState;
      const requestedReviveTarget = (reviverId: PlayerState["id"]) =>
        reviverId === "host"
          ? reviveTarget
          : remoteInputRef.current.reviveTargetId;
      if (
        reviveState &&
        requestedReviveTarget(reviveState.reviverId) !== reviveState.targetId
      ) {
        reviveState = null;
      }
      if (!reviveState) {
        for (const reviverId of ["host", "join"] as const) {
          const targetId = requestedReviveTarget(reviverId);
          const reviver = reviverId === "host" ? player : joinPlayer;
          const target = targetId === "host" ? player : joinPlayer;
          if (
            targetId &&
            reviver &&
            target &&
            !reviver.isDead &&
            target.isDead &&
            Math.hypot(target.x - reviver.x, target.y - reviver.y) <=
              REVIVE_RANGE
          ) {
            reviveState = { reviverId, targetId, progress: 0 };
            break;
          }
        }
      }
      if (reviveState) {
        const reviver = reviveState.reviverId === "host" ? player : joinPlayer;
        const target = reviveState.targetId === "host" ? player : joinPlayer;
        if (
          !reviver ||
          !target ||
          reviver.isDead ||
          !target.isDead ||
          Math.hypot(target.x - reviver.x, target.y - reviver.y) > REVIVE_RANGE
        ) {
          reviveState = null;
        } else {
          const progress = reviveState.progress + delta;
          if (progress >= REVIVE_DURATION) {
            const revivedPlayer = {
              ...target,
              health: Math.min(
                target.maxHealth,
                Math.round(
                  REVIVE_HEALTH *
                    (1 +
                      getBuddyBonus(target.buddyId, "healingReceived") / 100),
                ),
              ),
              isDead: false,
              pendingDamage: 0,
              damageTimer: 0.45,
            };
            if (reviveState.targetId === "host") {
              player = revivedPlayer;
            } else {
              joinPlayer = revivedPlayer;
            }
            reviveState = null;
            message = `${target.name} revived!`;
          } else {
            reviveState = { ...reviveState, progress };
          }
        }
      }
      const dashCooldown = Math.max(0, player.dashCooldown - delta);
      player = { ...player, dashCooldown, fireCooldown };
      if (joinPlayer) {
        joinPlayer = {
          ...joinPlayer,
          dashCooldown: Math.max(0, joinPlayer.dashCooldown - delta),
        };
      }
      const pendingPlayerDamage = player.pendingDamage;
      const playerDamageTimer = player.damageTimer;

      const advanceWaveAfterClear = () => {
        wave += 1;
        waveCountdown = getWaveCountdownDuration(wave);
        warpTransitionTimer = 0;
        powerUpChoices = [];
        warpPending = false;
        enemiesToSpawn = getWaveEnemyCount(wave, missionRef.current);
        bullets = [];
        spawnCooldown = 0;
        bossHealth = 0;
        bossHealthMax = 0;
        bossPhase = "idle";
        bossPhaseTimer = 0;
        bossConfigId = null;
        bossAttackPhase = "cooldown";
        bossAttackTimer = 0;
        bossTelegraphTarget = null;
        bossDashDirection = null;
        bossDashHasHit = false;
        bossProjectiles = [];
        bossAreaEffects = [];
        bossAddSpawnTimer = 0;
        bossAddWarningTimer = 0;
        bossAddSpawnSide = null;
        message = `Wave ${wave - 1} cleared! Prepare for wave ${wave}`;
      };

      if (
        enemies.length === 0 &&
        enemiesToSpawn === 0 &&
        !previous.warpPending &&
        (!missionRef.current || missionStatus === "waves")
      ) {
        const mission = missionRef.current;
        const isMissionBossWave =
          mission !== undefined && previous.wave === mission.waveCount;
        const majorBossAlive = enemies.some((enemy) => enemy.arenaBossId);
        const majorBossWasDefeated =
          previous.bossPhase === "active" &&
          (!majorBossAlive || bossDefeatedThisTick);
        if (
          (isMissionBossWave ||
            (!mission && previous.wave % WAVES_PER_ARENA === 0)) &&
          previous.bossPhase === "idle" &&
          bossSpawnedAtWave !== previous.wave
        ) {
          const config = getArenaBossForWave(previous.wave);
          bossPhase = "warning";
          bossEntrySide = (["top", "right", "bottom", "left"] as const)[
            Math.floor(Math.random() * 4)
          ];
          bossPhaseTimer = BOSS_WARNING_DURATION;
          bossConfigId = config.id;
          bossName = mission?.bossName ?? config.name;
          bossSpawnedAtWave = previous.wave;
          bossHealth = 0;
          bossHealthMax = getEncounterBossHealth(
            config.health,
            previous.wave,
            mission,
          );
          bossAttackPhase = "cooldown";
          bossAttackTimer = 0;
          bossProjectiles = [];
          bossAreaEffects = [];
          bossAddSpawnTimer = 0;
          bossAddWarningTimer = 0;
          bossAddSpawnSide = null;
          message = `WARNING! ${mission?.bossName ?? config.name} is coming!`;
        } else if (majorBossWasDefeated && isMissionBossWave) {
          missionStatus = "extraction";
          extractionPosition = {
            x: ARENA_WIDTH / 2,
            y: ARENA_HEIGHT - 95,
          };
          waveCountdown = 0;
          bossPhase = "idle";
          bossPhaseTimer = 0;
          bossConfigId = null;
          bossHealth = 0;
          bossHealthMax = 0;
          bossAttackPhase = "cooldown";
          bossAttackTimer = 0;
          bossTelegraphTarget = null;
          bossDashDirection = null;
          bossDashHasHit = false;
          bossProjectiles = [];
          bossAreaEffects = [];
          bossAddSpawnTimer = 0;
          bossAddWarningTimer = 0;
          bossAddSpawnSide = null;
          message = "Boss defeated! Reach the extraction zone";
        } else if (
          majorBossWasDefeated &&
          previous.wave % WAVES_PER_ARENA === 0
        ) {
          waveCountdown = 0;
          warpPending = true;
          bossPhase = "idle";
          bossPhaseTimer = 0;
          bossConfigId = null;
          bossHealth = 0;
          bossHealthMax = 0;
          bossAttackPhase = "cooldown";
          bossAttackTimer = 0;
          bossTelegraphTarget = null;
          bossDashDirection = null;
          bossDashHasHit = false;
          bossProjectiles = [];
          bossAreaEffects = [];
          bossAddSpawnTimer = 0;
          bossAddWarningTimer = 0;
          bossAddSpawnSide = null;
          message = "Boss defeated! Collect the chest to warp";
        } else if (majorBossWasDefeated) {
          bossHealth = 0;
          bossHealthMax = 0;
          advanceWaveAfterClear();
        } else if (previous.bossPhase === "idle") {
          advanceWaveAfterClear();
        }
      }

      enemies = enemies.map((enemy) => {
        let nextEnemy = enemy;
        for (const placedTower of towers) {
          const tower = getTowerById(placedTower.towerId);
          if (
            !tower ||
            Math.hypot(enemy.x - placedTower.x, enemy.y - placedTower.y) >
              tower.range
          ) {
            continue;
          }
          const freezeCooldownKey = String(placedTower.id);
          const freezeCooldown =
            nextEnemy.towerFreezeCooldowns?.[freezeCooldownKey] ?? 0;
          const canApplyFreeze =
            tower.bonuses.freeze === undefined || freezeCooldown <= 0;
          nextEnemy = applyTowerStatusEffects(
            nextEnemy,
            tower,
            canApplyFreeze,
          );
          const freezeDuration = Math.max(0, tower.bonuses.duration ?? 0);
          if (
            tower.bonuses.freeze !== undefined &&
            canApplyFreeze &&
            freezeDuration > 0
          ) {
            nextEnemy = {
              ...nextEnemy,
              towerFreezeCooldowns: {
                ...nextEnemy.towerFreezeCooldowns,
                [freezeCooldownKey]:
                  freezeDuration + TOWER_FREEZE_REAPPLY_COOLDOWN,
              },
            };
          }
        }
        return nextEnemy;
      });

      if (
        missionStatus === "extraction" &&
        extractionPosition &&
        [player, joinPlayer].some(
          (candidate) =>
            !!candidate &&
            !candidate.isDead &&
            Math.hypot(
              candidate.x - extractionPosition.x,
              candidate.y - extractionPosition.y,
            ) <= 52,
        )
      ) {
        missionStatus = "complete";
        message = "Mission complete!";
      }

      const nextState: GameState = {
        ...previous,
        grenadeAimPreview,
        player,
        joinPlayer,
        reviveState,
        enemies,
        towers,
        towerActions,
        towerSlotStates,
        bullets,
        orbBeams,
        itemDrops,
        grenades: player.grenades,
        heals: player.heals,
        grenadeProjectiles: grenadeUpdate.projectiles,
        grenadeExplosions,
        enemyDeathEffects,
        damageNumbers,
        pendingPlayerDamage,
        playerDamageTimer,
        score,
        wave,
        waveCountdown,
        warpTransitionTimer,
        powerUpChoices,
        warpPending,
        enemiesToSpawn,
        isRunning:
          missionStatus !== "complete" &&
          (!player.isDead || (!!joinPlayer && !joinPlayer.isDead)),
        message:
          missionStatus === "complete"
            ? "Mission complete!"
            : player.isDead && (!joinPlayer || joinPlayer.isDead)
            ? "The garden wins this round"
            : message,
        dashCooldown,
        fireCooldown,
        spawnCooldown,
        bossSpawnedAtWave,
        bossHealth,
        bossHealthMax,
        bossName,
        bossConfigId,
        bossPhase,
        bossPhaseTimer,
        bossAttackPhase,
        bossAttackTimer,
        bossTelegraphTarget,
        bossDashDirection,
        bossDashHasHit,
        bossProjectiles,
        bossAreaEffects,
        bossAddSpawnTimer,
        bossAddWarningTimer,
        bossAddSpawnSide,
        bossEntrySide,
        bossHitId: previous.bossHitId + (bossHit ? 1 : 0),
        missionStatus,
        extractionPosition,
      };

      return nextState;
    });
  }, 60);

  const updateJoystick = (x: number, y: number) => {
    const dx = x - 45;
    const dy = y - 45;
    const distance = Math.hypot(dx, dy);
    const maxRadius = 30;
    const limitedX = distance > maxRadius ? (dx / distance) * maxRadius : dx;
    const limitedY = distance > maxRadius ? (dy / distance) * maxRadius : dy;
    const nextVector = { x: limitedX / maxRadius, y: limitedY / maxRadius };

    movementRef.current = nextVector;
    const now = Date.now();
    if (now - lastJoystickVisualUpdateRef.current >= 1000 / 30) {
      lastJoystickVisualUpdateRef.current = now;
      setJoystick({ ...nextVector, active: true });
    }
  };

  const updateFireAimRef = useRef<(deltaX: number, deltaY: number) => void>(
    () => undefined,
  );
  const updateFireAim = (deltaX: number, deltaY: number) => {
    const distance = Math.hypot(deltaX, deltaY);
    if (distance > 0) {
      const now = Date.now();
      if (now - lastFireAimVisualUpdateRef.current >= 1000 / 30) {
        lastFireAimVisualUpdateRef.current = now;
        const scale = Math.min(15 / distance, 1);
        setFireAimJoystick({
          x: deltaX * scale,
          y: deltaY * scale,
        });
      }
    }
    if (distance > 2) {
      const direction = normalize({ x: deltaX, y: deltaY });
      aimRef.current = direction;
      setAimDirection(direction);
    }
  };
  useEffect(() => {
    updateFireAimRef.current = updateFireAim;
  });

  const isOverGrenadeCancel = useCallback(
    (x: number, y: number) => x >= width - 150 && y >= 48 && y <= 132,
    [width],
  );

  const updateFireAimGesture = useCallback(
    (event: {
      translationX: number;
      translationY: number;
      absoluteX: number;
      absoluteY: number;
    }) => {
      updateFireAimRef.current(event.translationX, event.translationY);
      if (
        selectedWeaponRef.current !== "grenade" ||
        !grenadeAimRef.current.active
      ) {
        return;
      }

      const dragDistance = Math.hypot(event.translationX, event.translationY);
      let aimedRange = grenadeAimRef.current.range;
      if (dragDistance > 2) {
        const dragDirection = normalize({
          x: event.translationX,
          y: event.translationY,
        });
        const origin = grenadeAimOriginRef.current;
        const horizontalDistance =
          dragDirection.x > 0
            ? (width - origin.x) / dragDirection.x
            : dragDirection.x < 0
              ? origin.x / -dragDirection.x
              : Number.POSITIVE_INFINITY;
        const verticalDistance =
          dragDirection.y > 0
            ? (height - origin.y) / dragDirection.y
            : dragDirection.y < 0
              ? origin.y / -dragDirection.y
              : Number.POSITIVE_INFINITY;
        const availableDragDistance = Math.max(
          1,
          Math.min(horizontalDistance, verticalDistance),
        );
        const rangeDragDistance = Math.min(
          availableDragDistance,
          GRENADE_RANGE_DRAG_DISTANCE,
        );
        const rangeProgress = clamp(dragDistance / rangeDragDistance, 0, 1);
        aimedRange =
          GRENADE_MIN_RANGE +
          (GRENADE_MAX_RANGE - GRENADE_MIN_RANGE) * rangeProgress;
      }
      const cancelTargeted = isOverGrenadeCancel(
        event.absoluteX,
        event.absoluteY,
      );
      grenadeAimRef.current = {
        ...grenadeAimRef.current,
        direction: aimRef.current,
        range: aimedRange,
        cancelTargeted,
      };
      setGrenadeAim({
        direction: aimRef.current,
        range: aimedRange,
        cancelTargeted,
      });
    },
    [height, isOverGrenadeCancel, width, setGrenadeAim],
  );

  const beginFireAim = useCallback(
    (event: { absoluteX: number; absoluteY: number }) => {
      if (towerActionActive) {
        setIsFireHeld(false);
        return;
      }
      if (selectedTowerSlotRef.current !== null) {
        setIsFireHeld(false);
        return;
      }
      setFireAimJoystick({ x: 0, y: 0 });
      if (selectedWeaponRef.current === "grenade") {
        setIsFireHeld(false);
        grenadeAimOriginRef.current = {
          x: event.absoluteX,
          y: event.absoluteY,
        };
        grenadeAimRef.current = {
          active: true,
          direction: aimRef.current,
          range: DEFAULT_GRENADE_RANGE,
          cancelTargeted: isOverGrenadeCancel(event.absoluteX, event.absoluteY),
        };
        setGrenadeAim({
          direction: aimRef.current,
          range: DEFAULT_GRENADE_RANGE,
          cancelTargeted: isOverGrenadeCancel(event.absoluteX, event.absoluteY),
        });
        return;
      }

      setIsFireHeld(true);
    },
    [
      isOverGrenadeCancel,
      setIsFireHeld,
      setGrenadeAim,
      towerActionActive,
    ],
  );

  const finishFireAim = useCallback(
    (event: { absoluteX: number; absoluteY: number }) => {
      setFireAimJoystick({ x: 0, y: 0 });
      if (towerActionActive) {
        setIsFireHeld(false);
        return;
      }
      const towerSlot = selectedTowerSlotRef.current;
      if (towerSlot !== null) {
        selectedTowerSlotRef.current = null;
        setSelectedTowerSlot(null);
        sendPlayerAction("place-tower", aimRef.current, undefined, towerSlot);
        setIsFireHeld(false);
        return;
      }
      if (
        selectedWeaponRef.current === "grenade" &&
        grenadeAimRef.current.active
      ) {
        const finalAim = grenadeAimRef.current;
        grenadeAimRef.current = { ...finalAim, active: false };
        setGrenadeAim(null);
        if (
          !finalAim.cancelTargeted &&
          !isOverGrenadeCancel(event.absoluteX, event.absoluteY)
        ) {
          sendPlayerAction("grenade", finalAim.direction, finalAim.range);
          if (localPlayer.grenades <= 1) {
            selectWeaponRef.current("gun");
          }
        }
      }
      setIsFireHeld(false);
    },
    [
      isOverGrenadeCancel,
      localPlayer.grenades,
      sendPlayerAction,
      setIsFireHeld,
      setSelectedTowerSlot,
      setGrenadeAim,
      setFireAimJoystick,
      towerActionActive,
    ],
  );

  const endJoystickTouch = () => {
    movementRef.current = { x: 0, y: 0 };
    setJoystick({ x: 0, y: 0, active: false });
  };

  const joystickGesture = usePanGesture({
    runOnJS: true,
    onActivate: (event) => updateJoystick(event.x, event.y),
    onUpdate: (event) => updateJoystick(event.x, event.y),
    onFinalize: endJoystickTouch,
  });
  const pauseGesture = useTapGesture({
    runOnJS: true,
    simultaneousWith: joystickGesture,
    onActivate: togglePause,
  });
  const fireHoldGesture = usePanGesture({
    runOnJS: true,
    minDistance: 10,
    simultaneousWith: joystickGesture,
    onBegin: beginFireAim,
    onUpdate: updateFireAimGesture,
    onFinalize: finishFireAim,
  });
  const gunSelectGesture = useTapGesture({
    runOnJS: true,
    simultaneousWith: joystickGesture,
    onActivate: () => selectWeapon("gun"),
  });
  const grenadeSelectGesture = useTapGesture({
    runOnJS: true,
    simultaneousWith: joystickGesture,
    onActivate: () => selectWeapon("grenade"),
  });
  const healGesture = useTapGesture({
    runOnJS: true,
    simultaneousWith: joystickGesture,
    onActivate: triggerHeal,
  });
  const dashGesture = useTapGesture({
    runOnJS: true,
    simultaneousWith: joystickGesture,
    onActivate: triggerDash,
  });
  const autoFireGesture = useTapGesture({
    runOnJS: true,
    simultaneousWith: joystickGesture,
    onActivate: () => setAutoFireEnabled((enabled) => !enabled),
  });

  const arenaBossConfig = getArenaBossById(game.bossConfigId);
  const arenaBoss = game.enemies.find(
    (enemy) => enemy.arenaBossId === game.bossConfigId,
  );
  const bossTelegraphDistance =
    arenaBoss && game.bossTelegraphTarget
      ? Math.hypot(
          game.bossTelegraphTarget.x - arenaBoss.x,
          game.bossTelegraphTarget.y - arenaBoss.y,
        )
      : 0;
  const bossTelegraphAngle =
    arenaBoss && game.bossTelegraphTarget
      ? Math.atan2(
          game.bossTelegraphTarget.y - arenaBoss.y,
          game.bossTelegraphTarget.x - arenaBoss.x,
        )
      : 0;

  if (isMultiplayerLobby && isLocalMultiplayer) {
    const isHost = multiplayerRole === "host";

    return (
      <SafeAreaView style={styles.safeArea} edges={[]}>
        <SurvivalLobbyScreen
          styles={styles as unknown as SurvivalUiStyles}
          isHost={isHost}
          players={lobbyPlayers}
          isLobbyClosed={isLobbyClosed}
          connected={isMultiplayerConnected}
          connectionStatus={multiplayerConnectionStatus}
          name={playerName}
          role={multiplayerRole === "join" ? "join" : "host"}
          localProfilePicture={localProfilePicture}
          localProfileBorder={localProfileBorder}
          roomCode={activeRoomCode}
          roomMessage={multiplayerRoomMessage}
          isReady={multiplayerReadiness.join}
          onStart={startMultiplayerGame}
          onToggleReady={toggleMultiplayerReady}
          onLeave={leaveMultiplayerLobby}
        />
      </SafeAreaView>
    );
  }

  const hostPosition = getEntityPositionValue(
    "player:host",
    game.player.x,
    game.player.y,
  );
  const joinPosition = game.joinPlayer
    ? getEntityPositionValue(
        "player:join",
        game.joinPlayer.x,
        game.joinPlayer.y,
      )
    : undefined;

  return (
    <SafeAreaView style={styles.safeArea} edges={[]}>
      <View style={styles.container}>
        <SurvivalArenaFrame
          styles={styles as unknown as SurvivalUiStyles}
          scale={arenaScale}
          cameraX={arenaCamera.x}
          cameraY={arenaCamera.y}
          cameraPosition={isLocalMultiplayer ? arenaCameraPosition : undefined}
          onViewportLayout={updateArenaViewport}
        >
          <Image
            source={
              mission
                ? getRemoteAssetSource(mission.arenaAsset)
                : getArenaBackground(game.arenaBackgroundWave)
            }
            style={styles.arenaBackground}
            contentFit="fill"
            pointerEvents="none"
          />
          {mission &&
            game.missionStatus === "extraction" &&
            game.extractionPosition && (
              <View
                pointerEvents="none"
                style={[
                  styles.extractionZone,
                  {
                    left: game.extractionPosition.x - 42,
                    top: game.extractionPosition.y - 42,
                  },
                ]}
              >
                <Text style={styles.extractionZoneLabel}>EXTRACT</Text>
              </View>
            )}
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            {game.enemies.map((enemy) => {
              const isArenaBoss = !!enemy.arenaBossId;
              const enemyVerticalOffset = isArenaBoss
                ? 10
                : enemy.isBoss
                  ? 5
                  : 0;
              return (
                <EntityShadow
                  key={`enemy-${enemy.id}`}
                  position={getEntityPositionValue(
                    `enemy:${enemy.id}`,
                    enemy.x,
                    enemy.y,
                  )}
                  x={enemy.x}
                  y={
                    enemy.y +
                    (enemy.radius * -0.2 +
                      Math.max(0, enemy.radius - NORMAL_ENEMY_RADIUS)) *
                      ENTITY_VISUAL_SCALE +
                    (enemy.arenaBossId ? 7 : enemy.isBoss ? 2 : 0) -
                    enemyVerticalOffset * ENTITY_VISUAL_SCALE
                  }
                  offsetY={
                    (enemy.radius * -0.2 +
                      Math.max(0, enemy.radius - NORMAL_ENEMY_RADIUS)) *
                      ENTITY_VISUAL_SCALE +
                    (enemy.arenaBossId ? 7 : enemy.isBoss ? 2 : 0) -
                    enemyVerticalOffset * ENTITY_VISUAL_SCALE
                  }
                  width={enemy.radius * 1.20 * ENTITY_VISUAL_SCALE}
                  height={enemy.radius * 0.42 * ENTITY_VISUAL_SCALE}
                  opacity={enemy.arenaBossId ? 0.34 : 0.24}
                />
              );
            })}
            {game.player.orbEquipped && !game.player.isDead && (
              <EntityShadow
                x={getOrbPosition(game.player, ghostAnimationTime).x}
                y={
                  getOrbPosition(game.player, ghostAnimationTime).y +
                  20 * ENTITY_VISUAL_SCALE
                }
                width={20 * ENTITY_VISUAL_SCALE}
                height={4 * ENTITY_VISUAL_SCALE}
                opacity={0.18}
                position={hostPosition}
                offsetX={
                  getOrbPosition(game.player, ghostAnimationTime).x -
                  game.player.x
                }
                offsetY={
                  getOrbPosition(game.player, ghostAnimationTime).y -
                  game.player.y +
                  20 * ENTITY_VISUAL_SCALE
                }
              />
            )}
            {game.player.buddyId && !game.player.isDead && (
              <EntityShadow
                x={getBuddyPosition(game.player, ghostAnimationTime).x}
                y={
                  getBuddyPosition(game.player, ghostAnimationTime).y +
                  10 * ENTITY_VISUAL_SCALE
                }
                width={16 * ENTITY_VISUAL_SCALE}
                height={4 * ENTITY_VISUAL_SCALE}
                opacity={0.18}
                position={getEntityPositionValue(
                  "player:host",
                  game.player.x,
                  game.player.y,
                )}
                offsetX={
                  getBuddyPosition(game.player, ghostAnimationTime).x -
                  game.player.x
                }
                offsetY={
                  getBuddyPosition(game.player, ghostAnimationTime).y -
                  game.player.y +
                  10 * ENTITY_VISUAL_SCALE
                }
              />
            )}
            <EntityShadow
              position={getEntityPositionValue(
                "player:host",
                game.player.x,
                game.player.y,
              )}
              x={game.player.x}
              y={
                game.player.y +
                game.player.radius * 1.15 * ENTITY_VISUAL_SCALE
              }
              offsetY={
                game.player.radius * 1.15 * ENTITY_VISUAL_SCALE
              }
              width={game.player.radius * 1.9 * ENTITY_VISUAL_SCALE}
              height={game.player.radius * 0.45 * ENTITY_VISUAL_SCALE}
              opacity={game.player.isDead ? 0.14 : 0.28}
            />
            {game.joinPlayer && (
              <>
                {game.joinPlayer.orbEquipped && !game.joinPlayer.isDead && (
                  <EntityShadow
                    x={getOrbPosition(game.joinPlayer, ghostAnimationTime).x}
                    y={
                      getOrbPosition(game.joinPlayer, ghostAnimationTime).y +
                      10 * ENTITY_VISUAL_SCALE
                    }
                    width={14 * ENTITY_VISUAL_SCALE}
                    height={4 * ENTITY_VISUAL_SCALE}
                    opacity={0.18}
                    position={getEntityPositionValue(
                      "player:join",
                      game.joinPlayer.x,
                      game.joinPlayer.y,
                    )}
                    offsetX={
                      getOrbPosition(
                        game.joinPlayer,
                        ghostAnimationTime,
                      ).x - game.joinPlayer.x
                    }
                    offsetY={
                      getOrbPosition(
                        game.joinPlayer,
                        ghostAnimationTime,
                      ).y -
                      game.joinPlayer.y +
                      10 * ENTITY_VISUAL_SCALE
                    }
                  />
                )}
                {game.joinPlayer.buddyId && !game.joinPlayer.isDead && (
                  <EntityShadow
                    x={getBuddyPosition(game.joinPlayer, ghostAnimationTime).x}
                    y={
                      getBuddyPosition(
                        game.joinPlayer,
                        ghostAnimationTime,
                      ).y +
                      10 * ENTITY_VISUAL_SCALE
                    }
                    width={16 * ENTITY_VISUAL_SCALE}
                    height={4 * ENTITY_VISUAL_SCALE}
                    opacity={0.18}
                    position={getEntityPositionValue(
                      "player:join",
                      game.joinPlayer.x,
                      game.joinPlayer.y,
                    )}
                    offsetX={
                      getBuddyPosition(
                        game.joinPlayer,
                        ghostAnimationTime,
                      ).x - game.joinPlayer.x
                    }
                    offsetY={
                      getBuddyPosition(
                        game.joinPlayer,
                        ghostAnimationTime,
                      ).y -
                      game.joinPlayer.y +
                      10 * ENTITY_VISUAL_SCALE
                    }
                  />
                )}
                <EntityShadow
                  position={getEntityPositionValue(
                    "player:join",
                    game.joinPlayer.x,
                    game.joinPlayer.y,
                  )}
                  x={game.joinPlayer.x}
                  y={
                    game.joinPlayer.y +
                    game.joinPlayer.radius * 1.15 * ENTITY_VISUAL_SCALE
                  }
                  offsetY={
                    game.joinPlayer.radius * 1.15 * ENTITY_VISUAL_SCALE
                  }
                  width={game.joinPlayer.radius * 1.9 * ENTITY_VISUAL_SCALE}
                  height={game.joinPlayer.radius * 0.45 * ENTITY_VISUAL_SCALE}
                  opacity={game.joinPlayer.isDead ? 0.14 : 0.28}
                />
              </>
            )}
            {game.itemDrops.map((drop) => {
              const dropItemConfig = dropConfig[drop.kind];
              const isFlickering =
                drop.life <= dropItemConfig.flickerDurationSeconds;
              const flickerInterval = Math.max(
                dropItemConfig.flickerIntervalSeconds,
                0.01,
              );
              const isVisible =
                !isFlickering ||
                Math.floor(
                  (dropItemConfig.flickerDurationSeconds - drop.life) /
                    flickerInterval,
                ) %
                  2 ===
                  0;

              return isVisible ? (
                <EntityShadow
                  key={`drop-${drop.id}`}
                  x={drop.x}
                  y={drop.y + dropItemConfig.iconSize * 0.20}
                  width={dropItemConfig.iconSize * 0.5}
                  height={dropItemConfig.iconSize * 0.24}
                  opacity={isFlickering ? 0.14 : 0.22}
                />
              ) : null;
            })}
            {game.bullets.map((bullet) => (
              <EntityShadow
                key={`bullet-${bullet.id}`}
                position={getEntityPositionValue(
                  `bullet:${bullet.id}`,
                  bullet.x,
                  bullet.y,
                )}
                x={bullet.x}
                y={bullet.y + 20 * ENTITY_VISUAL_SCALE}
                offsetY={20 * ENTITY_VISUAL_SCALE}
                width={15 * ENTITY_VISUAL_SCALE}
                height={4 * ENTITY_VISUAL_SCALE}
                opacity={0.2}
              />
            ))}
            {game.grenadeProjectiles.map((projectile) => (
              <EntityShadow
                key={`grenade-${projectile.id}`}
                position={getEntityPositionValue(
                  `grenade:${projectile.id}`,
                  projectile.x,
                  projectile.y,
                )}
                x={projectile.x}
                y={projectile.y + 10 * ENTITY_VISUAL_SCALE}
                offsetY={10 * ENTITY_VISUAL_SCALE}
                width={16 * ENTITY_VISUAL_SCALE}
                height={5 * ENTITY_VISUAL_SCALE}
                opacity={0.22}
              />
            ))}
            {game.bossProjectiles.map((projectile) => (
              <EntityShadow
                key={`boss-projectile-${projectile.id}`}
                position={getEntityPositionValue(
                  `boss-projectile:${projectile.id}`,
                  projectile.x,
                  projectile.y,
                )}
                x={projectile.x}
                y={projectile.y + projectile.radius * 0.8 * ENTITY_VISUAL_SCALE}
                offsetY={
                  projectile.radius * 0.8 * ENTITY_VISUAL_SCALE
                }
                width={projectile.radius * 2.2 * ENTITY_VISUAL_SCALE}
                height={projectile.radius * 0.55 * ENTITY_VISUAL_SCALE}
                opacity={
                  0.24 *
                  clamp(
                    Math.hypot(
                      projectile.target.x - projectile.x,
                      projectile.target.y - projectile.y,
                    ) / 56,
                    0,
                    1,
                  )
                }
              />
            ))}
          </View>
          <View
            pointerEvents="none"
            style={[
              styles.arenaFenceEdge,
              styles.arenaFenceTop,
              { opacity: fenceGlow.top ? fencePulseOpacity : 0 },
            ]}
          />
          <View
            pointerEvents="none"
            style={[
              styles.arenaFenceEdge,
              styles.arenaFenceRight,
              { opacity: fenceGlow.right ? fencePulseOpacity : 0 },
            ]}
          />
          <View
            pointerEvents="none"
            style={[
              styles.arenaFenceEdge,
              styles.arenaFenceBottom,
              { opacity: fenceGlow.bottom ? fencePulseOpacity : 0 },
            ]}
          />
          <View
            pointerEvents="none"
            style={[
              styles.arenaFenceEdge,
              styles.arenaFenceLeft,
              { opacity: fenceGlow.left ? fencePulseOpacity : 0 },
            ]}
          />
          {game.bossPhase === "warning" && game.isRunning && (
            <View
              pointerEvents="none"
              accessibilityLiveRegion="assertive"
              accessibilityLabel={`${game.bossName} is coming in ${Math.ceil(game.bossPhaseTimer)} seconds`}
              style={styles.bossWarningOverlay}
            >
              <Animated.View
                style={[
                  styles.bossEntryMarker,
                  game.bossEntrySide === "top"
                    ? styles.bossEntryMarkerTop
                    : game.bossEntrySide === "right"
                      ? styles.bossEntryMarkerRight
                      : game.bossEntrySide === "bottom"
                        ? styles.bossEntryMarkerBottom
                        : styles.bossEntryMarkerLeft,
                  { opacity: bossEntryMarkerOpacity },
                ]}
              >
                <Text style={styles.bossEntryMarkerText}>!</Text>
              </Animated.View>
              <Text style={styles.bossWarningEyebrow}>
                WAVE {game.wave} CLEARED
              </Text>
              <Text style={styles.bossWarningTitle}>BOSS INCOMING!</Text>
              <Text style={styles.bossWarningName}>{game.bossName}</Text>
              <Text style={styles.bossWarningCountdown}>
                {Math.ceil(game.bossPhaseTimer)}
              </Text>
              <Text style={styles.bossWarningHint}>GET READY TO FIGHT</Text>
            </View>
          )}

          {game.bossPhase === "active" &&
            game.bossAddSpawnSide &&
            game.bossAddWarningTimer > 0 && (
              <Animated.View
                pointerEvents="none"
                accessibilityLiveRegion="assertive"
                accessibilityLabel={`10 enemies incoming from the ${game.bossAddSpawnSide}`}
                style={[
                  styles.bossAddsWarning,
                  game.bossAddSpawnSide === "top"
                    ? styles.bossAddsWarningTop
                    : game.bossAddSpawnSide === "right"
                      ? styles.bossAddsWarningRight
                      : game.bossAddSpawnSide === "bottom"
                        ? styles.bossAddsWarningBottom
                        : styles.bossAddsWarningLeft,
                  { opacity: bossAddWarningOpacity },
                ]}
              >
                <Text style={styles.bossAddsWarningMark}>!</Text>
                <Text style={styles.bossAddsWarningLabel}>
                  MORE ENEMIES INCOMING
                </Text>
              </Animated.View>
            )}

          {game.bossPhase === "active" &&
            game.bossAttackPhase === "telegraph" &&
            game.bossTelegraphTarget && (
              <View pointerEvents="none" style={styles.bossTelegraphLayer}>
                {arenaBossConfig?.pattern === "artillery" ? (
                  <View
                    style={[
                      styles.bossAreaTelegraph,
                      {
                        left: game.bossTelegraphTarget.x - BOSS_AREA_RADIUS,
                        top: game.bossTelegraphTarget.y - BOSS_AREA_RADIUS,
                      },
                    ]}
                  />
                ) : arenaBoss ? (
                  <>
                    <View
                      style={[
                        styles.bossDashTelegraph,
                        {
                          left:
                            (arenaBoss.x + game.bossTelegraphTarget.x) / 2 -
                            bossTelegraphDistance / 2,
                          top:
                            (arenaBoss.y + game.bossTelegraphTarget.y) / 2 - 22,
                          width: bossTelegraphDistance,
                          transform: [{ rotate: `${bossTelegraphAngle}rad` }],
                        },
                      ]}
                    />
                    <View
                      style={[
                        styles.bossAreaTelegraph,
                        {
                          left:
                            game.bossTelegraphTarget.x - BOSS_AREA_RADIUS / 2,
                          top:
                            game.bossTelegraphTarget.y - BOSS_AREA_RADIUS / 2,
                          width: BOSS_AREA_RADIUS,
                          height: BOSS_AREA_RADIUS,
                          borderRadius: BOSS_AREA_RADIUS / 2,
                        },
                      ]}
                    />
                  </>
                ) : null}
                <Text
                  style={[
                    styles.bossTelegraphLabel,
                    {
                      left: clamp(
                        game.bossTelegraphTarget.x - 56,
                        4,
                        ARENA_WIDTH - 116,
                      ),
                      top: clamp(
                        game.bossTelegraphTarget.y - BOSS_AREA_RADIUS - 22,
                        4,
                        ARENA_HEIGHT - 24,
                      ),
                    },
                  ]}
                >
                  MOVE!
                </Text>
              </View>
            )}

          {game.bossAreaEffects.map((effect) => (
            <View
              key={effect.id}
              pointerEvents="none"
              style={StyleSheet.absoluteFill}
            >
              <Image
                source={smokeImage}
                style={[
                  styles.bossAreaImpactImage,
                  {
                    left: effect.x - effect.radius,
                    top: effect.y - effect.radius,
                    width: effect.radius * 2,
                    height: effect.radius * 2,
                    opacity: Math.min(1, effect.life / 2),
                  },
                ]}
                contentFit="contain"
              />
            </View>
          ))}

          {game.bossProjectiles.map((projectile) => {
            const projectileAngle =
              Math.atan2(projectile.vy, projectile.vx) + Math.PI / 2;
            const projectileOpacity = clamp(
              Math.hypot(
                projectile.target.x - projectile.x,
                projectile.target.y - projectile.y,
              ) / 56,
              0,
              1,
            );

            return (
              <Animated.View
                key={projectile.id}
                pointerEvents="none"
                style={(() => {
                  const position = getEntityPositionValue(
                    `boss-projectile:${projectile.id}`,
                    projectile.x,
                    projectile.y,
                  );
                  return {
                    position: "absolute" as const,
                    left: -projectile.radius,
                    top: -projectile.radius,
                    width: projectile.radius * 2,
                    height: projectile.radius * 2,
                    zIndex: getEntityDepthIndex(
                      projectile.y,
                      projectile.radius,
                    ),
                    opacity: projectileOpacity,
                    transform: position?.getTranslateTransform() ?? [
                      { translateX: projectile.x },
                      { translateY: projectile.y },
                    ],
                  };
                })()}
              >
                  <View
                    pointerEvents="none"
                    style={[
                      StyleSheet.absoluteFill,
                      {
                        transform: [
                          { rotate: `${projectileAngle}rad` },
                          { scaleY: -1 },
                          { scale: ENTITY_VISUAL_SCALE },
                        ],
                      },
                    ]}
                  >
                    <Image
                      source={fireballImage}
                      style={StyleSheet.absoluteFill}
                      contentFit="contain"
                    />
                  </View>
              </Animated.View>
            );
          })}

          {grenadePreview && grenadePreviewPlayer && grenadeLanding && (
            <View pointerEvents="none">
              {Array.from({ length: 10 }, (_, index) => {
                const step = (index + 0.5) / 10;
                const x =
                  grenadePreviewPlayer.x +
                  grenadePreview.direction.x * grenadePreview.range * step;
                const y =
                  grenadePreviewPlayer.y +
                  grenadePreview.direction.y * grenadePreview.range * step;
                return (
                  <View
                    key={`grenade-aim-${index}`}
                    style={[
                      styles.grenadeAimDash,
                      {
                        left: x - 5,
                        top: y - 0.75,
                        transform: [
                          {
                            rotate: `${Math.atan2(grenadePreview.direction.y, grenadePreview.direction.x)}rad`,
                          },
                        ],
                        backgroundColor: grenadePreview.cancelTargeted
                          ? "#ef4444"
                          : "#1e3a8a",
                      },
                    ]}
                  />
                );
              })}
              <View
                style={[
                  styles.grenadeAimBlastArea,
                  {
                    left: grenadeLanding.x - GRENADE_BLAST_RADIUS,
                    top: grenadeLanding.y - GRENADE_BLAST_RADIUS,
                    backgroundColor: grenadePreview.cancelTargeted
                      ? "rgba(239, 68, 68, 0.12)"
                      : "rgba(30, 58, 138, 0.2)",
                  },
                ]}
              />
              {Array.from({ length: 18 }, (_, index) => {
                const angle = (index / 18) * Math.PI * 2;
                const x =
                  grenadeLanding.x + Math.cos(angle) * GRENADE_BLAST_RADIUS;
                const y =
                  grenadeLanding.y + Math.sin(angle) * GRENADE_BLAST_RADIUS;
                return (
                  <View
                    key={`grenade-area-${index}`}
                    style={[
                      styles.grenadeAimAreaDash,
                      {
                        left: x - 5,
                        top: y - 0.75,
                        transform: [{ rotate: `${angle + Math.PI / 2}rad` }],
                        backgroundColor: grenadePreview.cancelTargeted
                          ? "#ef4444"
                          : "#1e3a8a",
                      },
                    ]}
                  />
                );
              })}
            </View>
          )}

          {game.towers.map((placedTower) => {
            const tower = getTowerById(placedTower.towerId);
            if (
              !tower ||
              (placedTower.shieldRechargeTimer > 0 &&
                (tower.bonuses.shield ?? 0) > 0)
            ) {
              return null;
            }
            return (
              <View key={`tower-${placedTower.id}`} pointerEvents="none">
                <View
                  style={[
                    styles.towerRangePreview,
                    getTowerRangePreviewColors(tower),
                    {
                      left: placedTower.x - tower.range,
                      top: placedTower.y - tower.range,
                      width: tower.range * 2,
                      height: tower.range * 2,
                      borderRadius: tower.range,
                    },
                  ]}
                />
              </View>
            );
          })}
          {game.towers.map((placedTower) => {
            const tower = getTowerById(placedTower.towerId);
            if (
              !tower ||
              (placedTower.shieldRechargeTimer > 0 &&
                (tower.bonuses.shield ?? 0) > 0)
            ) {
              return null;
            }
            const particles = getTowerEffectParticles(
              placedTower.id,
              tower.range,
              ghostAnimationTime,
            );
            return (
              <View
                key={`tower-effect-${placedTower.id}`}
                pointerEvents="none"
                style={[
                  styles.towerEffectRange,
                  {
                    left: placedTower.x - tower.range,
                    top: placedTower.y - tower.range,
                    width: tower.range * 2,
                    height: tower.range * 2,
                    borderRadius: tower.range,
                    zIndex: getEntityDepthIndex(placedTower.y, 19),
                  },
                ]}
              >
                {particles.map((particle, index) => (
                  <Image
                    key={index}
                    source={tower.effectImage}
                    contentFit="contain"
                    style={[
                      styles.towerEffectParticle,
                      {
                        left: particle.left,
                        top: particle.top,
                        opacity: particle.opacity,
                        transform: [{ scale: particle.scale }],
                      },
                    ]}
                  />
                ))}
              </View>
            );
          })}
          {game.towers.map((placedTower) => {
            const tower = getTowerById(placedTower.towerId);
            if (!tower) return null;
            const healthHitFlashTimer =
              placedTower.healthHitFlashTimer ?? 0;
            const isHealthHitFlashOn =
              healthHitFlashTimer > 0 &&
              Math.floor(healthHitFlashTimer * 24) % 2 === 0;
            return (
              <View
                key={`tower-image-${placedTower.id}`}
                pointerEvents="none"
                style={[
                  styles.placedTowerImage,
                  {
                    left: placedTower.x - 20,
                    top: placedTower.y - 20,
                    zIndex: getEntityDepthIndex(placedTower.y, 20),
                  },
                ]}
              >
                <Image
                  source={tower.towerImage}
                  contentFit="contain"
                  style={StyleSheet.absoluteFill}
                />
                {isHealthHitFlashOn && (
                  <Image
                    source={tower.towerImage}
                    contentFit="contain"
                    style={[
                      StyleSheet.absoluteFill,
                      styles.towerHealthHitFlashMask,
                    ]}
                  />
                )}
              </View>
            );
          })}
          {towerCarryPreviews.map(({ player, tower }) => {
            const rangeColors = getTowerRangePreviewColors(tower);
            const position = getEntityPositionValue(
              `player:${player.id}`,
              player.x,
              player.y,
            );
            return (
              <Animated.View
                key={`tower-preview-${player.id}`}
                pointerEvents="none"
                style={[
                  styles.towerRangePreview,
                  rangeColors,
                  {
                    left: -tower.range,
                    top: -tower.range,
                    width: tower.range * 2,
                    height: tower.range * 2,
                    borderRadius: tower.range,
                    transform: position?.getTranslateTransform() ?? [
                      { translateX: player.x },
                      { translateY: player.y },
                    ],
                  },
                ]}
              />
            );
          })}
          {game.bullets.map((bullet) => (
            <Animated.View
              key={bullet.id}
              pointerEvents="none"
              style={(() => {
                const position = getEntityPositionValue(
                  `bullet:${bullet.id}`,
                  bullet.x,
                  bullet.y,
                );
                return {
                  position: "absolute" as const,
                  left: -8,
                  top: -6,
                  width: 16,
                  height: 12,
                  zIndex: getEntityDepthIndex(bullet.y),
                  transform: position?.getTranslateTransform() ?? [
                    { translateX: bullet.x },
                    { translateY: bullet.y },
                  ],
                };
              })()}
            >
              <Image
                source={
                  bullet.isHighDamage
                    ? getWeaponAssets(bullet.weaponId)
                        .highDamageProjectileImage
                    : getWeaponAssets(bullet.weaponId).projectileImage
                }
                contentFit="contain"
                style={[
                  styles.bullet,
                  {
                    transform: [
                      { rotate: `${Math.atan2(bullet.vy, bullet.vx)}rad` },
                      { scale: ENTITY_VISUAL_SCALE },
                    ],
                  },
                ]}
              />
            </Animated.View>
          ))}

          {game.grenadeExplosions.map((explosion) => (
            <View
              key={explosion.id}
              pointerEvents="none"
              style={StyleSheet.absoluteFill}
            >
              <View
                style={[
                  styles.grenadeExplosion,
                  {
                    left: explosion.x - explosion.radius,
                    top: explosion.y - explosion.radius,
                    width: explosion.radius * 2,
                    height: explosion.radius * 2,
                    opacity: explosion.life / 0.3,
                  },
                ]}
              />
              <Image
                source={smokeImage}
                contentFit="contain"
                style={[
                  styles.grenadeSmokeImage,
                  {
                    left: explosion.x - explosion.radius,
                    top: explosion.y - explosion.radius,
                    width: explosion.radius * 2,
                    height: explosion.radius * 2,
                    opacity: Math.min(0.9, explosion.life / 0.3),
                  },
                ]}
              />
            </View>
          ))}

          {game.grenadeProjectiles.map((projectile) => (
            <Animated.View
              key={projectile.id}
              pointerEvents="none"
              style={(() => {
                const position = getEntityPositionValue(
                  `grenade:${projectile.id}`,
                  projectile.x,
                  projectile.y,
                );
                return {
                  position: "absolute" as const,
                  left: -12,
                  top: -12,
                  width: 24,
                  height: 24,
                  zIndex: getEntityDepthIndex(projectile.y, 12),
                  transform: position?.getTranslateTransform() ?? [
                    { translateX: projectile.x },
                    { translateY: projectile.y },
                  ],
                };
              })()}
            >
              <Image
                source={bombImage}
                contentFit="contain"
                style={[
                  styles.grenadeProjectile,
                  {
                    transform: [
                      { rotate: `${projectile.elapsed * 2}rad` },
                      { scale: ENTITY_VISUAL_SCALE },
                    ],
                  },
                ]}
              />
            </Animated.View>
          ))}

          <DamageNumberLayer
            damageNumbers={game.damageNumbers}
            behindEntities
          />

          <SurvivalEnemyLayer
            styles={styles as unknown as SurvivalUiStyles}
            game={game}
            animationTime={ghostAnimationTime}
            positions={
              isLocalMultiplayer
                ? Object.fromEntries(
                    game.enemies.map((enemy) => {
                      const id = `enemy:${enemy.id}`;
                      const value = getEntityPositionValue(
                        id,
                        enemy.x,
                        enemy.y,
                      );
                      const position = entityPositions.get(id);
                      return [
                        String(enemy.id),
                        {
                          value,
                          x: position?.x ?? enemy.x,
                          y: position?.y ?? enemy.y,
                        },
                      ];
                    }),
                  )
                : undefined
            }
          />

          {autoAimCrosshairTarget && (
            <Image
              pointerEvents="none"
              accessibilityLabel="Auto-aim target"
              source={crosshairImage}
              contentFit="contain"
              style={{
                position: "absolute",
                left:
                  autoAimCrosshairTarget.x -
                  autoAimCrosshairTarget.radius *
                    ENTITY_VISUAL_SCALE *
                    0.75,
                top:
                  autoAimCrosshairTarget.y -
                  autoAimCrosshairTarget.radius *
                    ENTITY_VISUAL_SCALE *
                    0.75 -
                  10 * ENTITY_VISUAL_SCALE,
                width:
                  autoAimCrosshairTarget.radius *
                  2 *
                  ENTITY_VISUAL_SCALE *
                  0.75,
                height:
                  autoAimCrosshairTarget.radius *
                  2 *
                  ENTITY_VISUAL_SCALE *
                  0.75,
                zIndex:
                  getEntityDepthIndex(
                    autoAimCrosshairTarget.y,
                    autoAimCrosshairTarget.radius,
                  ) + 1,
              }}
            />
          )}

          {game.itemDrops.map((drop) => {
            const dropItemConfig = dropConfig[drop.kind];
            const dropAge = Math.max(
              0,
              dropItemConfig.stayDurationSeconds +
                dropItemConfig.flickerDurationSeconds -
                drop.life,
            );
            const bounceOffset =
              Math.sin(dropAge * 12) *
              Math.exp(-dropAge * 5) *
              10 *
              ENTITY_VISUAL_SCALE;
            const isFlickering =
              drop.life <= dropItemConfig.flickerDurationSeconds;
            const flickerInterval = Math.max(
              dropItemConfig.flickerIntervalSeconds,
              0.01,
            );
            const isVisible =
              !isFlickering ||
              Math.floor(
                (dropItemConfig.flickerDurationSeconds - drop.life) /
                  flickerInterval,
              ) %
                2 ===
                0;

            if (!isVisible) {
              return null;
            }

            return (
              <View
                key={drop.id}
                pointerEvents="none"
                accessibilityLabel={`${drop.kind} pickup`}
                style={[
                  styles.consumableDrop,
                  {
                    left: drop.x - dropItemConfig.iconSize / 2,
                    top: drop.y - dropItemConfig.iconSize / 2,
                    width: dropItemConfig.iconSize,
                    height: dropItemConfig.iconSize,
                    zIndex: getEntityDepthIndex(
                      drop.y,
                      dropItemConfig.iconSize / 2,
                    ),
                    transform: [
                      { translateY: -bounceOffset },
                      { scale: ENTITY_VISUAL_SCALE },
                    ],
                  },
                ]}
              >
                {drop.kind === "grenade" ? (
                  <Image
                    source={bombImage}
                    contentFit="contain"
                    style={styles.consumableDropImage}
                  />
                ) : drop.kind === "chest" ? (
                  <Image
                    source={chestImage}
                    contentFit="contain"
                    style={styles.consumableDropImage}
                  />
                ) : drop.kind === "essence" ? (
                  <Image
                    source={essenceImage}
                    contentFit="contain"
                    style={styles.consumableDropImage}
                  />
                ) : drop.kind === "rapidFire" ? (
                  <Image
                    source={rapidFireIcon}
                    contentFit="contain"
                    style={styles.consumableDropImage}
                  />
                ) : drop.kind === "highDamage" ? (
                  <Image
                    source={highDamageIcon}
                    contentFit="contain"
                    style={styles.consumableDropImage}
                  />
                ) : drop.kind === "medkit" ? (
                  <Image
                    source={medkitIcon}
                    contentFit="contain"
                    style={styles.consumableDropImage}
                  />
                ) : drop.kind === "boots" ? (
                  <Image
                    source={bootsFastImage}
                    contentFit="contain"
                    style={styles.consumableDropImage}
                  />
                ) : (
                  <Image
                    source={heartImage}
                    contentFit="contain"
                    style={styles.consumableDropImage}
                  />
                )}
              </View>
            );
          })}

          {game.orbBeams.map((beam) => {
            const distance = Math.hypot(
              beam.endX - beam.startX,
              beam.endY - beam.startY,
            );
            const angle = Math.atan2(
              beam.endY - beam.startY,
              beam.endX - beam.startX,
            );
            return (
              <Image
                key={beam.id}
                pointerEvents="none"
                source={getOrbSkin(beam.orbSkinId).laserImage}
                contentFit="fill"
                style={[
                  styles.orbLaser,
                  {
                    left: (beam.startX + beam.endX) / 2 - distance / 2,
                    top: (beam.startY + beam.endY) / 2 - 7,
                    width: distance,
                    zIndex: getEntityDepthIndex(
                      (beam.startY + beam.endY) / 2,
                    ),
                    opacity: beam.life / ORB_BEAM_DURATION,
                    transform: [
                      { rotate: `${angle}rad` },
                      { scaleY: ENTITY_VISUAL_SCALE },
                    ],
                  },
                ]}
              />
            );
          })}

          {game.player.orbEquipped && !game.player.isDead && (
            (() => {
              const playerPosition = hostPosition;
              const orbPosition = getOrbPosition(
                game.player,
                ghostAnimationTime,
              );
              return (
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.orbCompanion,
                    {
                      left: playerPosition
                        ? Animated.add(
                            playerPosition.x,
                            orbPosition.x - game.player.x - 10,
                          )
                        : orbPosition.x - 10,
                      top: playerPosition
                        ? Animated.add(
                            playerPosition.y,
                            orbPosition.y - game.player.y - 10,
                          )
                        : orbPosition.y - 10,
                      zIndex: getEntityDepthIndex(orbPosition.y, 10),
                      transform: [
                        { scaleX: getOrbScaleX(game.player) },
                        { scale: ENTITY_VISUAL_SCALE },
                      ],
                    },
                  ]}
                >
                  <Image
                    source={getOrbSkin(game.player.orbSkinId).orbImage}
                    contentFit="contain"
                    style={StyleSheet.absoluteFill}
                  />
                </Animated.View>
              );
            })()
          )}

          {game.player.buddyId && !game.player.isDead && (
            (() => {
              const playerPosition = hostPosition;
              const buddyPosition = getBuddyPosition(
                game.player,
                ghostAnimationTime,
              );
              return (
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.buddyCompanion,
                    {
                      left: playerPosition
                        ? Animated.add(
                            playerPosition.x,
                            buddyPosition.x - game.player.x - 12,
                          )
                        : buddyPosition.x - 12,
                      top: playerPosition
                        ? Animated.add(
                            playerPosition.y,
                            buddyPosition.y - game.player.y - 12,
                          )
                        : buddyPosition.y - 12,
                      zIndex: getEntityDepthIndex(buddyPosition.y, 12),
                      transform: [
                        {
                          translateY:
                            Math.sin(ghostAnimationTime * 8) *
                            1.5 *
                            ENTITY_VISUAL_SCALE,
                        },
                        { scale: ENTITY_VISUAL_SCALE },
                      ],
                    },
                  ]}
                >
                  <Image
                    source={getBuddy(game.player.buddyId)?.source}
                    contentFit="contain"
                    style={StyleSheet.absoluteFill}
                  />
                </Animated.View>
              );
            })()
          )}

          <PlayerAfterimages
            player={game.player}
            position={getEntityPositionValue(
              "player:host",
              game.player.x,
              game.player.y,
            )}
          />
          <Animated.View
            style={[
              styles.player,
              {
                width: game.player.radius * 2.6,
                height: game.player.radius * 2.6,
                zIndex: getEntityDepthIndex(
                  game.player.y,
                  game.player.radius,
                ),
                shadowColor: game.player.skinColor,
                opacity: game.player.isDead ? 0.45 : 1,
                left: hostPosition
                  ? Animated.add(
                      hostPosition.x,
                      -game.player.radius * 1.3,
                    )
                  : game.player.x - game.player.radius * 1.3,
                top: hostPosition
                  ? Animated.add(
                      hostPosition.y,
                      -game.player.radius * 1.3,
                    )
                  : game.player.y - game.player.radius * 1.3,
                transform: [{ scale: ENTITY_VISUAL_SCALE }],
              },
            ]}
          >
            {isLocalMultiplayer && (
              <PlayerBuffIndicators player={game.player} />
            )}
            {isPlayerWeaponBehindSprite(game.player) && (
              <PlayerHeldItem
                player={game.player}
                image={carriedTowerForHost?.towerImage}
              />
            )}
            <PlayerSprite
              hero={game.player.hero}
              skinId={game.player.skinId}
              row={getPlayerSpriteRow(game.player)}
              displaySize={game.player.radius * 2.6}
              fallbackScaleX={game.player.visualFacing > 0 ? -1 : 1}
              animationSpeed={getPlayerAnimationSpeed(game.player)}
              style={
                game.player.hitFlashTimer > 0 &&
                Math.floor(game.player.hitFlashTimer * 24) % 2 === 0
                  ? styles.playerHitFlash
                  : undefined
              }
            />
            {!isPlayerWeaponBehindSprite(game.player) && (
              <PlayerHeldItem
                player={game.player}
                image={carriedTowerForHost?.towerImage}
              />
            )}
            {game.player.isManualAiming && (
              <View
                pointerEvents="none"
                style={[
                  styles.playerAimArrow,
                  {
                    left:
                      game.player.radius * 1.3 +
                      hostAimDirection.x * game.player.radius * 2 -
                      5,
                    top:
                      game.player.radius * 1.3 +
                      hostAimDirection.y * game.player.radius * 2 -
                      6,
                    transform: [
                      {
                        rotate: `${Math.atan2(hostAimDirection.y, hostAimDirection.x)}rad`,
                      },
                    ],
                  },
                ]}
              />
            )}
          </Animated.View>

          {game.player.isDead && (
            <Image
              pointerEvents="none"
              source={ghostImage}
              contentFit="contain"
              style={[
                styles.playerGhost,
                {
                  left: game.player.x - GHOST_SIZE / 2,
                  top:
                    game.player.y -
                    (game.player.radius + GHOST_SIZE - 2) *
                      ENTITY_VISUAL_SCALE,
                  zIndex:
                    getEntityDepthIndex(
                      game.player.y,
                      game.player.radius,
                    ) + 1,
                  transform: [
                    {
                      translateX:
                        Math.sin(ghostAnimationTime * 2.4) *
                        12 *
                        ENTITY_VISUAL_SCALE,
                    },
                    {
                      translateY:
                        Math.sin(ghostAnimationTime * 4.2) *
                        3 *
                        ENTITY_VISUAL_SCALE,
                    },
                    {
                      scaleX: Math.cos(ghostAnimationTime * 2.4) >= 0 ? -1 : 1,
                    },
                    { scale: ENTITY_VISUAL_SCALE },
                  ],
                },
              ]}
            />
          )}
          {game.player.isDead && (
            <Text
              style={[
                styles.playerDownLabel,
                {
                  left: game.player.x - 24,
                  top: game.player.y + 20 * ENTITY_VISUAL_SCALE,
                  zIndex:
                    getEntityDepthIndex(
                      game.player.y,
                      game.player.radius,
                    ) + 2,
                },
              ]}
            >
              DOWN
            </Text>
          )}

          {game.joinPlayer && (
            <>
              {game.joinPlayer.orbEquipped && !game.joinPlayer.isDead && (
                (() => {
                  const playerPosition = joinPosition;
                  const orbPosition = getOrbPosition(
                    game.joinPlayer,
                    ghostAnimationTime,
                  );
                  return (
                    <Animated.View
                      pointerEvents="none"
                      style={[
                        styles.orbCompanion,
                        {
                          left: playerPosition
                            ? Animated.add(
                                playerPosition.x,
                                orbPosition.x - game.joinPlayer.x - 10,
                              )
                            : orbPosition.x - 10,
                          top: playerPosition
                            ? Animated.add(
                                playerPosition.y,
                                orbPosition.y - game.joinPlayer.y - 10,
                              )
                            : orbPosition.y - 10,
                          zIndex: getEntityDepthIndex(orbPosition.y, 10),
                          transform: [
                            { scaleX: getOrbScaleX(game.joinPlayer) },
                            { scale: ENTITY_VISUAL_SCALE },
                          ],
                        },
                      ]}
                    >
                      <Image
                        source={getOrbSkin(game.joinPlayer.orbSkinId).orbImage}
                        contentFit="contain"
                        style={StyleSheet.absoluteFill}
                      />
                    </Animated.View>
                  );
                })()
              )}
              {game.joinPlayer.buddyId && !game.joinPlayer.isDead && (
                (() => {
                  const playerPosition = joinPosition;
                  const buddyPosition = getBuddyPosition(
                    game.joinPlayer,
                    ghostAnimationTime,
                  );
                  return (
                    <Animated.View
                      pointerEvents="none"
                      style={[
                        styles.buddyCompanion,
                        {
                          left: playerPosition
                            ? Animated.add(
                                playerPosition.x,
                                buddyPosition.x - game.joinPlayer.x - 12,
                              )
                            : buddyPosition.x - 12,
                          top: playerPosition
                            ? Animated.add(
                                playerPosition.y,
                                buddyPosition.y - game.joinPlayer.y - 12,
                              )
                            : buddyPosition.y - 12,
                          zIndex: getEntityDepthIndex(buddyPosition.y, 12),
                          transform: [
                            {
                              translateY:
                                Math.sin(ghostAnimationTime * 8 + 1) *
                                1.5 *
                                ENTITY_VISUAL_SCALE,
                            },
                            { scale: ENTITY_VISUAL_SCALE },
                          ],
                        },
                      ]}
                    >
                      <Image
                        source={getBuddy(game.joinPlayer.buddyId)?.source}
                        contentFit="contain"
                        style={StyleSheet.absoluteFill}
                      />
                    </Animated.View>
                  );
                })()
              )}
              <PlayerAfterimages
                player={game.joinPlayer}
                position={joinPosition}
              />
              <Animated.View
                style={[
                  styles.player,
                  {
                    width: game.joinPlayer.radius * 2.6,
                    height: game.joinPlayer.radius * 2.6,
                    zIndex: getEntityDepthIndex(
                      game.joinPlayer.y,
                      game.joinPlayer.radius,
                    ),
                    shadowColor: game.joinPlayer.skinColor,
                    opacity: game.joinPlayer.isDead ? 0.45 : 1,
                    left: joinPosition
                      ? Animated.add(
                          joinPosition.x,
                          -game.joinPlayer.radius * 1.3,
                        )
                      : game.joinPlayer.x - game.joinPlayer.radius * 1.3,
                    top: joinPosition
                      ? Animated.add(
                          joinPosition.y,
                          -game.joinPlayer.radius * 1.3,
                        )
                      : game.joinPlayer.y - game.joinPlayer.radius * 1.3,
                    transform: [{ scale: ENTITY_VISUAL_SCALE }],
                  },
                ]}
              >
                {isLocalMultiplayer && (
                  <PlayerBuffIndicators player={game.joinPlayer} />
                )}
                {isPlayerWeaponBehindSprite(game.joinPlayer) && (
                  <PlayerHeldItem
                    player={game.joinPlayer}
                    image={carriedTowerForJoin?.towerImage}
                  />
                )}
                <PlayerSprite
                  hero={game.joinPlayer.hero}
                  skinId={game.joinPlayer.skinId}
                  row={getPlayerSpriteRow(game.joinPlayer)}
                  displaySize={game.joinPlayer.radius * 2.6}
                  fallbackScaleX={
                    game.joinPlayer.visualFacing > 0 ? -1 : 1
                  }
                  animationSpeed={getPlayerAnimationSpeed(game.joinPlayer)}
                  style={
                    game.joinPlayer.hitFlashTimer > 0 &&
                    Math.floor(game.joinPlayer.hitFlashTimer * 24) % 2 === 0
                      ? styles.playerHitFlash
                      : undefined
                  }
                />
                {!isPlayerWeaponBehindSprite(game.joinPlayer) && (
                  <PlayerHeldItem
                    player={game.joinPlayer}
                    image={carriedTowerForJoin?.towerImage}
                  />
                )}
                {game.joinPlayer.isManualAiming && (
                  <View
                    pointerEvents="none"
                    style={[
                      styles.playerAimArrow,
                      {
                        left:
                          game.joinPlayer.radius * 1.3 +
                          joinAimDirection.x * game.joinPlayer.radius * 1.35 -
                          5,
                        top:
                          game.joinPlayer.radius * 1.3 +
                          joinAimDirection.y * game.joinPlayer.radius * 1.35 -
                          6,
                        transform: [
                          {
                            rotate: `${Math.atan2(joinAimDirection.y, joinAimDirection.x)}rad`,
                          },
                        ],
                      },
                    ]}
                  />
                )}
              </Animated.View>
            </>
          )}
          {game.joinPlayer?.isDead && (
            <Image
              pointerEvents="none"
              source={ghostImage}
              contentFit="contain"
              style={[
                styles.playerGhost,
                {
                  left: game.joinPlayer.x - GHOST_SIZE / 2,
                  top:
                    game.joinPlayer.y -
                    (game.joinPlayer.radius + GHOST_SIZE - 2) *
                      ENTITY_VISUAL_SCALE,
                  zIndex:
                    getEntityDepthIndex(
                      game.joinPlayer.y,
                      game.joinPlayer.radius,
                    ) + 1,
                  transform: [
                    {
                      translateX:
                        Math.sin(ghostAnimationTime * 2.4 + Math.PI) *
                        12 *
                        ENTITY_VISUAL_SCALE,
                    },
                    {
                      translateY:
                        Math.sin(ghostAnimationTime * 4.2 + Math.PI) *
                        3 *
                        ENTITY_VISUAL_SCALE,
                    },
                    {
                      scaleX:
                        Math.cos(ghostAnimationTime * 2.4 + Math.PI) >= 0
                          ? -1
                          : 1,
                    },
                    { scale: ENTITY_VISUAL_SCALE },
                  ],
                },
              ]}
            />
          )}
          {game.joinPlayer?.isDead && (
            <Text
              style={[
                styles.playerDownLabel,
                {
                  left: game.joinPlayer.x - 24,
                  top:
                    game.joinPlayer.y + 20 * ENTITY_VISUAL_SCALE,
                  zIndex:
                    getEntityDepthIndex(
                      game.joinPlayer.y,
                      game.joinPlayer.radius,
                    ) + 2,
                },
              ]}
            >
              DOWN
            </Text>
          )}
          <DamageNumberLayer
            damageNumbers={game.damageNumbers}
            behindEntities={false}
          />
          {game.reviveState && (
            <Text
              style={[
                styles.reviveTimerLabel,
                {
                  left:
                    (game.reviveState.targetId === "host"
                      ? game.player.x
                      : (game.joinPlayer?.x ?? 0)) - 30,
                  top:
                    (game.reviveState.targetId === "host"
                      ? game.player.y
                      : (game.joinPlayer?.y ?? 0)) +
                    36 * ENTITY_VISUAL_SCALE,
                  zIndex:
                    getEntityDepthIndex(
                      game.reviveState.targetId === "host"
                        ? game.player.y
                        : (game.joinPlayer?.y ?? 0),
                      game.reviveState.targetId === "host"
                        ? game.player.radius
                        : (game.joinPlayer?.radius ?? 0),
                    ) + 2,
                },
              ]}
            >
              {reviveCountdown}s
            </Text>
          )}
          {(game.towers.length > 0 || game.towerActions.length > 0) && (
            <View
              pointerEvents="none"
              style={[StyleSheet.absoluteFill, { zIndex: 1000 }]}
            >
              {game.towers.map((placedTower) => {
                const tower = getTowerById(placedTower.towerId);
                if (!tower) return null;
                const shieldCapacity = tower.bonuses.shield ?? 0;
                const rechargeDuration = tower.recharge ?? 0;
                const shieldRatio =
                  shieldCapacity <= 0
                    ? 0
                    : placedTower.shieldRechargeTimer > 0 &&
                        rechargeDuration > 0
                      ? clamp(
                          1 -
                            placedTower.shieldRechargeTimer /
                              rechargeDuration,
                          0,
                          1,
                        )
                      : clamp(
                          placedTower.shieldRemaining / shieldCapacity,
                          0,
                          1,
                        );
                return (
                  <View
                    key={`tower-bars-${placedTower.id}`}
                    style={StyleSheet.absoluteFill}
                  >
                    <View
                      style={[
                        styles.enemyHealthBarOuter,
                        {
                          left: placedTower.x - 22,
                          top: placedTower.y - 25,
                          width: 44,
                          transform: [{ scale: ENTITY_VISUAL_SCALE }],
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.enemyHealthBarInner,
                          styles.towerHealthBarInner,
                          {
                            width: `${clamp(
                              placedTower.health / placedTower.maxHealth,
                              0,
                              1,
                            ) * 100}%`,
                          },
                        ]}
                      />
                    </View>
                    {shieldCapacity > 0 && (
                      <View
                        style={[
                          styles.enemyHealthBarOuter,
                          {
                            left: placedTower.x - 22,
                            top: placedTower.y - 28,
                            width: 44,
                            transform: [{ scale: ENTITY_VISUAL_SCALE }],
                          },
                        ]}
                      >
                        <View
                          style={[
                            styles.enemyHealthBarInner,
                            styles.towerShieldBarInner,
                            {
                              width: `${shieldRatio * 100}%`,
                            },
                          ]}
                        />
                      </View>
                    )}
                  </View>
                );
              })}
              {game.towerActions.map((action) => {
                const placedTower =
                  action.kind === "remove"
                    ? game.towers.find(
                        (tower) => tower.id === action.placedTowerId,
                      )
                    : undefined;
                const actor =
                  action.playerId === "host" ? game.player : game.joinPlayer;
                const x =
                  action.kind === "place"
                    ? (action.x ?? actor?.x)
                    : placedTower?.x;
                const y =
                  action.kind === "place"
                    ? (action.y ?? actor?.y)
                    : placedTower?.y;
                if (x === undefined || y === undefined) return null;

                const progress = clamp(
                  1 - action.remaining / TOWER_ACTION_DURATION,
                  0,
                  1,
                );
                return (
                  <View
                    key={`tower-action-progress-${action.playerId}-${action.slot}`}
                    accessibilityLabel={`Tower ${action.kind} progress ${Math.round(progress * 100)} percent`}
                    style={[
                      styles.towerActionProgressTrack,
                      {
                        left: x - 22,
                        top: y + 24,
                        width: 44,
                        zIndex: getEntityDepthIndex(y, 20) + 2,
                        transform: [{ scale: ENTITY_VISUAL_SCALE }],
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.towerActionProgressFill,
                        { width: `${progress * 100}%` },
                      ]}
                    />
                  </View>
                );
              })}
            </View>
          )}

        </SurvivalArenaFrame>

        {showBossChestConversation && bossChest && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Look at that! The boss dropped a chest. Let's pick it up to see what's inside. Dismiss conversation."
            onPress={() => setDismissedBossChestId(bossChest.id)}
            style={styles.bossChestConversation}
          >
            <Image
              source={
                PROFILE_PICTURES[localPlayer.hero] ??
                getSkinImage(localPlayer.hero, localPlayer.skinId)
              }
              contentFit="cover"
              style={styles.bossChestConversationPortrait}
              accessibilityLabel={`${localPlayer.name}'s hero`}
            />
            <Text style={styles.bossChestConversationText}>
              Look at that! The boss dropped a chest. Let&apos;s pick it up to
              see what&apos;s inside.
            </Text>
          </Pressable>
        )}

        {grenadeAim?.cancelTargeted && (
          <View pointerEvents="none" style={styles.grenadeCancelHint}>
            <Text style={styles.grenadeCancelText}>RELEASE TO CANCEL</Text>
          </View>
        )}
        {grenadeAim && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cancel grenade throw"
            onPress={cancelGrenadeThrow}
            style={[
              styles.grenadeCancelButton,
              grenadeAim.cancelTargeted && styles.grenadeCancelButtonActive,
            ]}
          >
            <Text style={styles.grenadeCancelText}>
              {grenadeAim.cancelTargeted ? "RELEASE TO CANCEL" : "CANCEL"}
            </Text>
          </Pressable>
        )}
        {activeTowerAction && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Cancel tower ${activeTowerAction.kind}`}
            onPress={() => sendPlayerAction("cancel-tower-action")}
            style={[
              styles.towerActionCancelButton,
              towerActionCancelPositionStyle,
            ]}
          >
            <Text style={styles.grenadeCancelText}>
              CANCEL {activeTowerAction.kind.toUpperCase()}
            </Text>
          </Pressable>
        )}

        {(game.isRunning === false || game.isPaused) && (
          <SurvivalGameOverOverlay
            styles={styles as unknown as SurvivalUiStyles}
            paused={game.isPaused}
            score={game.score}
            earnedCoins={earnedCoins}
            earnedXp={earnedXp}
            doubled={hasDoubledRewards}
            doubling={isDoublingRewards}
            rewardMessage={doubleRewardsMessage}
            rewardStatus={doubleRewardsStatus}
            onResume={togglePause}
            onMenu={goToMenu}
            onGiveUp={giveUp}
            onRetry={resetGame}
            onDoubleRewards={() => void doubleGameOverRewards()}
          />
        )}

        <SurvivalHud
          styles={styles as unknown as SurvivalUiStyles}
          players={hudPlayers}
          wave={game.wave}
          score={game.score}
          enemiesRemaining={getEnemiesRemainingInWave(game)}
          localMultiplayer={isLocalMultiplayer}
          showConnectionLost={
            game.isRunning && multiplayerConnectionStatus === "disconnected"
          }
          simultaneousGestures={[joystickGesture, fireHoldGesture]}
          statsPopupPlayerId={statsPopupPlayerId}
          onToggleStats={(playerId) =>
            setStatsPopupPlayerId((current) =>
              current === playerId ? null : playerId,
            )
          }
          onCloseStats={() => setStatsPopupPlayerId(null)}
          getStats={getPlayerPopupStats}
          bootsImage={bootsFastImage}
          rapidFireImage={rapidFireIcon}
          highDamageImage={highDamageIcon}
        />

        {isLocalMultiplayer &&
          multiplayerRole === "host" &&
          !isMultiplayerLobby && (
            <View pointerEvents="none" style={styles.hostInfoFooter}>
              <Text style={styles.hostInfoFooterText}>
                ROOM CODE · {activeRoomCode || "CONNECTING…"}
              </Text>
            </View>
          )}

        <View
          style={styles.topRow}
          pointerEvents={isLocalPlayerReviving ? "none" : "box-none"}
        >
          <View style={styles.topRowContent}>
            <View style={styles.topRowActions}>
              <GestureDetector gesture={pauseGesture}>
                <View
                  style={styles.pauseButtonTop}
                  accessibilityRole="button"
                  accessibilityLabel={game.isPaused ? "Play" : "Pause"}
                >
                  <Image
                    source={game.isPaused ? playIcon : pauseIcon}
                    style={styles.topActionIcon}
                    contentFit="contain"
                  />
                </View>
              </GestureDetector>
            </View>
          </View>
        </View>

        <SurvivalControlPanel
          styles={styles as unknown as SurvivalUiStyles}
          active={
            game.isRunning &&
            !game.isPaused &&
            !localPlayer.isDead &&
            !isLocalPlayerReviving
          }
          revivePanel={
            game.isRunning &&
            !game.isPaused &&
            (localPlayer.isDead ||
              isLocalPlayerReviving ||
              !!nearbyDownedPlayer)
          }
          player={localPlayer}
          joystick={joystick}
          fireAimJoystick={fireAimJoystick}
          selectedWeapon={selectedWeapon}
          equippedTowerIds={localPlayer.equippedTowerIds}
          placedTowerSlots={placedTowerSlots}
          retrievableTowerSlots={retrievableTowerSlots}
          towerCooldowns={towerCooldowns}
          towerSlotDetails={towerSlotDetails}
          towerActionActive={towerActionActive}
          selectedTowerSlot={selectedTowerSlot}
          carriedTower={carriedTower}
          gestures={{
            joystick: joystickGesture,
            fire: fireHoldGesture,
            gun: gunSelectGesture,
            grenade: grenadeSelectGesture,
            heal: healGesture,
            dash: dashGesture,
            autoFire: autoFireGesture,
          }}
          autoFireEnabled={autoFireEnabled}
          controlPositionStyle={controlPositionStyle}
          onSelectWeapon={selectWeapon}
          onTowerSlotPress={selectTowerSlot}
          onToggleRevive={toggleRevive}
          isReviving={isLocalPlayerReviving}
          reviveCountdown={reviveCountdown}
          nearbyPlayerName={nearbyDownedPlayer?.name}
        />
        {game.powerUpChoices.length > 0 && game.isRunning && (
          <SurvivalPowerUpOverlay
            styles={styles as unknown as SurvivalUiStyles}
            height={height}
            game={game}
            localPlayer={localPlayer}
            multiplayerRole={multiplayerRole}
            selectedPowerUpId={selectedPowerUp?.id ?? null}
            choiceKey={powerUpChoiceKey}
            onSelect={setPowerUpSelection}
            onConfirm={confirmPowerUpSelection}
          />
        )}
        <SurvivalWarpOverlay
          styles={styles as unknown as SurvivalUiStyles}
          game={game}
          opacity={warpTransitionOpacity}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#07110d",
  },
  container: {
    flex: 1,
    position: "relative",
    overflow: "hidden",
  },
  lobbyScreen: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingVertical: 16,
    backgroundColor: "rgba(4, 15, 11, 0.72)",
    zIndex: 2,
  },
  lobbyTitle: {
    color: "#f0fdf4",
    fontSize: 30,
    textTransform: "uppercase",
  },
  lobbySubtitle: {
    color: "#bbf7d0",
    fontSize: 13,
    marginTop: 4,
    textAlign: "center",
  },
  lobbyConnectionStatus: {
    color: "#bbf7d0",
    fontSize: 13,
    textAlign: "center",
  },
  lobbyConnectionLostText: {
    color: "#fca5a5",
  },
  lobbyHostAddress: {
    alignItems: "center",
    marginTop: 4,
  },
  lobbyAddressText: {
    color: "#fff",
    fontSize: 18,
    marginTop: 4,
    textAlign: "center",
  },
  lobbyAddressHint: {
    color: "#bbf7d0",
    fontSize: 11,
    marginTop: 2,
  },
  lobbyPlayerList: {
    width: "100%",
    maxWidth: 480,
    marginTop: 20,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "rgba(167, 243, 208, 0.28)",
    backgroundColor: "rgba(6, 28, 20, 0.9)",
    gap: 10,
  },
  lobbySectionTitle: {
    color: "#a7f3d0",
    fontSize: 12,
    marginBottom: 2,
  },
  lobbyPlayerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 10,
    borderRadius: 12,
    backgroundColor: "rgba(15, 48, 34, 0.9)",
  },
  lobbyPlayerAvatar: {
    width: 36,
    height: 36,
    padding: 2,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(5, 18, 14, 0.9)",
    overflow: "hidden",
  },
  lobbyPlayerAvatarImage: {
    width: 28,
    height: 28,
    borderRadius: 8,
  },
  lobbyPlayerDetails: {
    flex: 1,
  },
  lobbyPlayerName: {
    color: "#f8fafc",
    fontSize: 15,
  },
  lobbyPlayerRole: {
    color: "#86efac",
    fontSize: 10,
    marginTop: 2,
    textTransform: "uppercase",
  },
  lobbyPlayerStatus: {
    color: "#86efac",
    fontSize: 10,
  },
  lobbyStartButton: {
    minWidth: 220,
    marginTop: 18,
    paddingHorizontal: 28,
    paddingVertical: 13,
    alignItems: "center",
    borderRadius: 14,
    borderWidth: 2,
    borderColor: "#d9f99d",
    backgroundColor: "#65a30d",
  },
  lobbyStartButtonDisabled: {
    opacity: 0.55,
  },
  lobbyStartButtonPressed: {
    transform: [{ scale: 0.97 }],
    backgroundColor: "#4d7c0f",
  },
  lobbyStartButtonText: {
    color: "#f7fee7",
    fontSize: 16,
  },
  lobbyLeaveButton: {
    marginTop: 10,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(252, 165, 165, 0.6)",
    backgroundColor: "rgba(127, 29, 29, 0.55)",
  },
  lobbyLeaveButtonPressed: {
    backgroundColor: "rgba(153, 27, 27, 0.8)",
  },
  lobbyLeaveButtonText: {
    color: "#fecaca",
    fontSize: 12,
  },
  arenaBackground: {
    position: "absolute",
    left: 0,
    top: 0,
    width: ARENA_WIDTH,
    height: ARENA_HEIGHT,
    zIndex: 0,
  },
  extractionZone: {
    position: "absolute",
    width: 84,
    height: 84,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderStyle: "dashed",
    borderColor: "#bef264",
    borderRadius: 42,
    backgroundColor: "rgba(77, 124, 15, 0.3)",
    zIndex: 2,
  },
  extractionZoneLabel: {
    color: "#ecfccb",
    fontSize: 8,
  },
  arenaFenceEdge: {
    position: "absolute",
    backgroundColor: "rgba(103, 232, 249, 0.72)",
    borderWidth: 1,
    borderColor: "#cffafe",
    borderRadius: 2,
    shadowColor: "#22d3ee",
    shadowOpacity: 1,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
    elevation: 12,
    zIndex: 4,
  },
  arenaFenceTop: {
    left: ARENA_FENCE_PADDING,
    top: ARENA_FENCE_PADDING,
    width: ARENA_WIDTH - ARENA_FENCE_PADDING * 2,
    height: 2,
  },
  arenaFenceRight: {
    left: ARENA_WIDTH - ARENA_FENCE_PADDING - 2,
    top: ARENA_FENCE_PADDING,
    width: 2,
    height: ARENA_HEIGHT - ARENA_FENCE_PADDING * 2,
  },
  arenaFenceBottom: {
    left: ARENA_FENCE_PADDING,
    top: ARENA_HEIGHT - ARENA_FENCE_PADDING - 2,
    width: ARENA_WIDTH - ARENA_FENCE_PADDING * 2,
    height: 2,
  },
  arenaFenceLeft: {
    left: ARENA_FENCE_PADDING,
    top: ARENA_FENCE_PADDING,
    width: 2,
    height: ARENA_HEIGHT - ARENA_FENCE_PADDING * 2,
  },
  arenaStage: {
    ...StyleSheet.absoluteFill,
    overflow: "hidden",
    zIndex: 1,
  },
  arena: {
    position: "absolute",
    width: ARENA_WIDTH,
    height: ARENA_HEIGHT,
    backgroundColor: "transparent",
    borderRadius: 0,
    borderWidth: 0,
    borderColor: "#2b5d46",
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0,
    shadowRadius: 0,
    shadowOffset: { width: 0, height: 0 },
  },
  player: {
    position: "absolute",
    justifyContent: "center",
    alignItems: "center",
    overflow: "visible",
    transform: [{ scale: ENTITY_VISUAL_SCALE }],
  },
  playerImage: {
    width: "100%",
    height: "100%",
  },
  playerHitFlash: {
    tintColor: "#ef4444",
  },
  playerAimArrow: {
    position: "absolute",
    width: 0,
    height: 0,
    borderTopWidth: 6,
    borderBottomWidth: 6,
    borderLeftWidth: 10,
    borderTopColor: "transparent",
    borderBottomColor: "transparent",
    borderLeftColor: "#fef3c7",
    zIndex: 3,
  },
  playerGhost: {
    position: "absolute",
    width: GHOST_SIZE,
    height: GHOST_SIZE,
    opacity: 0.95,
    zIndex: 5,
    transform: [{ scale: ENTITY_VISUAL_SCALE }],
  },
  playerDownLabel: {
    position: "absolute",
    zIndex: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: "rgba(127, 29, 29, 0.95)",
    color: "#fff",
    fontSize: 9,
    textTransform: "uppercase",
    transform: [{ scale: ENTITY_VISUAL_SCALE }],
  },
  reviveTimerLabel: {
    position: "absolute",
    zIndex: 7,
    minWidth: 42,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: "rgba(22, 101, 52, 0.95)",
    color: "#fff",
    fontSize: 11,
    textAlign: "center",
    transform: [{ scale: ENTITY_VISUAL_SCALE }],
  },
  orbCompanion: {
    position: "absolute",
    width: 20,
    height: 20,
    zIndex: 2,
    transform: [{ scale: ENTITY_VISUAL_SCALE }],
  },
  buddyCompanion: {
    position: "absolute",
    width: 24,
    height: 24,
    zIndex: 2,
    transform: [{ scale: ENTITY_VISUAL_SCALE }],
  },
  orbLaser: {
    position: "absolute",
    height: 9,
    zIndex: 1,
  },
  hud: {
    position: "absolute",
    top: 8,
    left: 12,
    right: 12,
    zIndex: 2,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingHorizontal: 4,
    paddingVertical: 4,
  },
  playerHudGroup: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
  },
  playerHudPlayer: {
    position: "relative",
    alignItems: "flex-start",
    gap: 2,
    maxWidth: 170,
  },
  playerHudTouchable: {
    alignItems: "flex-start",
    gap: 2,
    maxWidth: 170,
  },
  playerHudCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  playerHudCardCompact: {
    paddingHorizontal: 5,
    paddingVertical: 5,
  },
  playerHudCardImage: {
    position: "absolute",
    width: "115%",
    height: "140%",
    left: -2,
    opacity: 0.72,
  },
  playerHudPlayerName: {
    maxWidth: 74,
    color: "#d9f5dc",
    fontSize: 8,
  },
  playerStatsPopup: {
    position: "absolute",
    top: "100%",
    left: 0,
    zIndex: 30,
    elevation: 30,
    width: 150,
    marginTop: 4,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: "rgba(187, 247, 208, 0.28)",
    backgroundColor: "rgba(5, 15, 11, 0.68)",
  },
  playerStatsPopupTitle: {
    marginBottom: 3,
    color: "#bbf7d0",
    fontSize: 8,
  },
  playerStatsPopupRow: {
    minHeight: 15,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 4,
  },
  playerStatsPopupLabel: {
    color: "#d8e3dc",
    fontSize: 8,
  },
  playerStatsPopupValue: {
    color: "#fff",
    fontSize: 8,
  },
  playerStatsPopupValues: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  playerStatsPopupBonus: {
    color: "#facc15",
    fontSize: 8,
  },
  playerAvatarWrap: {
    position: "relative",
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "rgba(125, 211, 252, 0.9)",
    backgroundColor: "rgba(22, 39, 36, 0.95)",
    overflow: "visible",
  },
  playerAvatarBadge: {
    position: "absolute",
    top: -5,
    left: -5,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 999,
    backgroundColor: "#facc15",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#0b120d",
    zIndex: 2,
  },
  playerAvatarBadgeText: {
    color: "#0b120d",
    fontSize: 8,
  },
  playerAvatarImage: {
    width: 34,
    height: 34,
    borderRadius: 10,
  },
  playerAvatarWrapCompact: {
    width: 38,
    height: 38,
  },
  playerAvatarImageCompact: {
    width: 32,
    height: 32,
  },
  playerAvatarColumn: {
    width: 40,
    alignItems: "center",
    gap: 2,
  },
  playerExperienceRow: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  playerLevelText: {
    width: 22,
    color: "#7dd3fc",
    fontSize: 7,
  },
  playerExperienceTrack: {
    flex: 1,
    height: 5,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.18)",
    overflow: "hidden",
  },
  playerExperienceFill: {
    height: "100%",
    borderRadius: 999,
    backgroundColor: "#38bdf8",
  },
  playerHealthColumn: {
    width: 94,
    flexDirection: "column",
    alignItems: "stretch",
    gap: 2,
  },
  playerHealthColumnCompact: {
    width: 74,
  },
  playerHealthBarRow: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  playerHealthTrack: {
    position: "relative",
    flex: 1,
    height: 8,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.16)",
    overflow: "visible",
    borderWidth: 1,
    borderColor: "rgba(255, 224, 160, 0.6)",
  },
  playerHealthFill: {
    height: "100%",
    borderRadius: 999,
    backgroundColor: "#ef4444",
    overflow: "hidden",
  },
  speedBoostBadge: {
    width: 18,
    height: 18,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 5,
    backgroundColor: "rgba(14, 116, 144, 0.72)",
    borderWidth: 1,
    borderColor: "rgba(125, 211, 252, 0.9)",
    overflow: "hidden",
    zIndex: 5,
  },
  playerWorldBuffs: {
    position: "absolute",
    top: -25,
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    zIndex: 8,
  },
  playerWorldHealthTrack: {
    position: "absolute",
    top: -4,
    width: 32,
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(15, 23, 42, 0.85)",
    overflow: "hidden",
    zIndex: 8,
  },
  playerWorldHealthFill: {
    height: "100%",
    borderRadius: 2,
    backgroundColor: "#4ade80",
  },
  rapidFireBuffBadge: {
    width: 18,
    height: 18,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 5,
    backgroundColor: "rgba(180, 83, 9, 0.72)",
    borderWidth: 1,
    borderColor: "rgba(253, 186, 116, 0.95)",
    overflow: "hidden",
  },
  highDamageBuffBadge: {
    width: 18,
    height: 18,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 5,
    backgroundColor: "rgba(126, 34, 206, 0.72)",
    borderWidth: 1,
    borderColor: "rgba(216, 180, 254, 0.95)",
    overflow: "hidden",
  },
  activeBuffCooldownFill: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
  },
  activeBuffIcon: {
    width: 12,
    height: 12,
    zIndex: 1,
  },
  playerHealthValue: {
    position: "absolute",
    left: 0,
    right: 0,
    top: -3,
    color: "#fff",
    fontSize: 8,
    lineHeight: 12,
    textAlign: "center",
    textShadowColor: "rgba(0, 0, 0, 0.9)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
    zIndex: 2,
  },
  playerHostBadge: {
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  playerHostBadgeFrame: {
    backgroundColor: "rgba(120, 83, 10, 0.92)",
    borderColor: "#facc15",
  },
  playerHostBadgeText: {
    color: "#fff",
    fontSize: 8,
  },
  playerHostCrown: {
    color: "#fde68a",
    fontSize: 13,
    lineHeight: 14,
  },
  hudWaveBanner: {
    width: 80,
    height: 42,
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
  },
  hudWaveText: {
    color: "#ffffff",
    fontSize: 36,
    lineHeight: 38,
    textAlign: "center",
    textShadowColor: "rgba(27, 79, 170, 0.95)",
    textShadowOffset: { width: 0, height: 3 },
    textShadowRadius: 5,
    fontStyle: "italic",
  },
  hudWaveStack: {
    position: "absolute",
    top: 0,
    left: "50%",
    width: 80,
    marginLeft: -40,
    alignItems: "center",
  },
  hudActiveBuffs: {
    position: "absolute",
    top: 40,
    left: "25%",
    right: "25%",
    zIndex: 6,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  hudActiveBuffPlayerGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  hudActiveBuffPlayerLabel: {
    color: "#d9f5dc",
    fontSize: 9,
    textShadowColor: "rgba(0, 0, 0, 0.9)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  hudActiveBuffsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  hudSpeedBoostBadge: {
    width: 26,
    height: 26,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 7,
    backgroundColor: "rgba(14, 116, 144, 0.9)",
    borderWidth: 2,
    borderColor: "rgba(125, 211, 252, 0.95)",
    overflow: "hidden",
    zIndex: 5,
  },
  hudRapidFireBuffBadge: {
    width: 26,
    height: 26,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 7,
    backgroundColor: "rgba(180, 83, 9, 0.9)",
    borderWidth: 2,
    borderColor: "rgba(253, 186, 116, 0.95)",
    overflow: "hidden",
  },
  hudHighDamageBuffBadge: {
    width: 26,
    height: 26,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 7,
    backgroundColor: "rgba(126, 34, 206, 0.9)",
    borderWidth: 2,
    borderColor: "rgba(216, 180, 254, 0.95)",
    overflow: "hidden",
  },
  hudActiveBuffIcon: {
    width: 18,
    height: 18,
    zIndex: 1,
  },
  hudStatPanel: {
    position: "relative",
    width: "44%",
    maxWidth: 190,
    minHeight: 32,
    paddingHorizontal: 8,
    paddingVertical: 4,
    justifyContent: "center",
  },
  hudStatPanelImage: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    opacity: 0.72,
  },
  hudStatsStack: {
    position: "absolute",
    top: 6,
    left: "25%",
    right: "25%",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 48,
  },
  hudText: {
    color: "#ffffff",
    fontSize: 13,
    textShadowColor: "rgba(0, 0, 0, 0.8)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  hudEnemyText: {
    marginLeft: 14,
    fontSize: 12,
  },
  hostInfoFooter: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 4,
    zIndex: 4,
    alignItems: "center",
  },
  hostInfoFooterText: {
    color: "#d9f5dc",
    fontSize: 9,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: "rgba(7, 15, 13, 0.72)",
  },
  multiplayerDisconnectedBanner: {
    position: "absolute",
    top: 56,
    left: 24,
    right: 24,
    zIndex: 19,
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(252, 165, 165, 0.85)",
    backgroundColor: "rgba(69, 10, 10, 0.9)",
  },
  multiplayerDisconnectedBannerText: {
    color: "#fee2e2",
    fontSize: 12,
  },
  topRow: {
    position: "absolute",
    top: 8,
    left: 16,
    right: 16,
    zIndex: 5,
    alignItems: "stretch",
  },
  topRowContent: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    gap: 8,
  },
  topRowActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  topActionIcon: {
    width: 40,
    height: 40,
  },
  bossBarWrap: {
    position: "absolute",
    top: 12,
    left: "25%",
    right: "25%",
    alignItems: "center",
    zIndex: 18,
  },
  bossLabel: {
    color: "#ef4444",
    fontSize: 11,
    marginBottom: 4,
    textTransform: "uppercase",
    textShadowColor: "rgba(0, 0, 0, 0.9)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  bossBarOuter: {
    width: "100%",
    height: 13,
    backgroundColor: "rgba(15, 23, 42, 0.92)",
    borderRadius: 999,
    overflow: "hidden",
    borderWidth: 1.5,
    borderColor: "#fb7185",
  },
  bossBarInner: {
    height: "100%",
    backgroundColor: "#ef4444",
  },
  bossHealthText: {
    marginTop: 2,
    color: "#ffe4e6",
    fontSize: 8,
    textShadowColor: "rgba(0, 0, 0, 0.9)",
    textShadowRadius: 3,
  },
  bossWarningOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 18,
    backgroundColor: "transparent",
    zIndex: 25,
  },
  bossEntryMarker: {
    position: "absolute",
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 3,
    borderColor: "#ef4444",
    backgroundColor: "rgba(69, 10, 10, 0.85)",
    alignItems: "center",
    justifyContent: "center",
    transform: [{ scale: ENTITY_VISUAL_SCALE }],
  },
  bossEntryMarkerTop: { top: 6, left: ARENA_WIDTH / 2 - 22 },
  bossEntryMarkerBottom: { bottom: 6, left: ARENA_WIDTH / 2 - 22 },
  bossEntryMarkerLeft: { left: 6, top: ARENA_HEIGHT / 2 - 22 },
  bossEntryMarkerRight: { right: 6, top: ARENA_HEIGHT / 2 - 22 },
  bossEntryMarkerText: {
    color: "#fca5a5",
    fontSize: 28,
    lineHeight: 32,
    transform: [{ scale: ENTITY_VISUAL_SCALE }],
  },
  bossAddsWarning: {
    position: "absolute",
    zIndex: 30,
    elevation: 30,
    minWidth: 92,
    height: 38,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingHorizontal: 8,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#ef4444",
    backgroundColor: "rgba(69, 10, 10, 0.9)",
    transform: [{ scale: ENTITY_VISUAL_SCALE }],
  },
  bossAddsWarningTop: {
    top: 6,
    left: ARENA_WIDTH / 2 - 46,
  },
  bossAddsWarningRight: {
    top: ARENA_HEIGHT / 2 - 19,
    right: 6,
  },
  bossAddsWarningBottom: {
    bottom: 6,
    left: ARENA_WIDTH / 2 - 46,
  },
  bossAddsWarningLeft: {
    top: ARENA_HEIGHT / 2 - 19,
    left: 6,
  },
  bossAddsWarningMark: {
    color: "#fca5a5",
    fontSize: 26,
    lineHeight: 30,
    textShadowColor: "#ef4444",
    textShadowRadius: 8,
    transform: [{ scale: ENTITY_VISUAL_SCALE }],
  },
  bossAddsWarningLabel: {
    color: "#fee2e2",
    fontSize: 8,
    transform: [{ scale: ENTITY_VISUAL_SCALE }],
  },
  bossWarningEyebrow: {
    color: "#fecdd3",
    fontSize: 10,
    transform: [{ scale: ENTITY_VISUAL_SCALE }],
  },
  bossWarningTitle: {
    marginTop: 4,
    color: "#fff",
    fontSize: 30,
    textAlign: "center",
    textShadowColor: "#dc2626",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 12,
    transform: [{ scale: ENTITY_VISUAL_SCALE }],
  },
  bossWarningName: {
    marginTop: 3,
    color: "#ef4444",
    fontSize: 18,
    textAlign: "center",
    transform: [{ scale: ENTITY_VISUAL_SCALE }],
  },
  bossWarningCountdown: {
    marginTop: 2,
    color: "#fff",
    fontSize: 42,
    textShadowColor: "rgba(0, 0, 0, 0.9)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
    transform: [{ scale: ENTITY_VISUAL_SCALE }],
  },
  bossWarningHint: {
    color: "#ffe4e6",
    fontSize: 9,
    transform: [{ scale: ENTITY_VISUAL_SCALE }],
  },
  bossTelegraphLayer: {
    ...StyleSheet.absoluteFill,
    zIndex: 14,
  },
  bossAreaTelegraph: {
    position: "absolute",
    width: BOSS_AREA_RADIUS * 2,
    height: BOSS_AREA_RADIUS * 2,
    borderRadius: BOSS_AREA_RADIUS,
    borderWidth: 3,
    borderColor: "rgba(255, 35, 55, 0.95)",
    backgroundColor: "rgba(239, 35, 55, 0.2)",
  },
  bossDashTelegraph: {
    position: "absolute",
    height: 44,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: "rgba(255, 35, 55, 0.95)",
    backgroundColor: "rgba(239, 35, 55, 0.24)",
  },
  bossTelegraphLabel: {
    position: "absolute",
    color: "#fff",
    fontSize: 11,
    textShadowColor: "#dc2626",
    textShadowRadius: 6,
    transform: [{ scale: ENTITY_VISUAL_SCALE }],
  },
  bossAreaImpact: {
    position: "absolute",
    borderRadius: 999,
    borderWidth: 4,
    borderColor: "#fb7185",
    backgroundColor: "rgba(239, 35, 55, 0.42)",
    zIndex: 11,
  },
  bossProjectile: {
    position: "absolute",
    borderRadius: 999,
    borderWidth: 3,
    borderColor: "#fff1f2",
    shadowOpacity: 0.95,
    shadowRadius: 24,
    zIndex: 12,
  },
  arenaBossEnemy: {
    zIndex: 10,
    shadowColor: "#fb7185",
    shadowOpacity: 0.95,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 0 },
    elevation: 12,
  },
  arenaBossHealthFill: {
    backgroundColor: "#9333ea",
  },
  eliteEnemyHealthFill: {
    backgroundColor: "#f97316",
  },
  towerHunterHealthFill: {
    backgroundColor: "#c084fc",
  },
  enemy: {
    position: "absolute",
    justifyContent: "flex-end",
    alignItems: "center",
    overflow: "visible",
  },
  enemySprite: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  enemyDeathSprite: {
    zIndex: 5,
    position: "absolute",
    justifyContent: "flex-end",
    alignItems: "center",
    overflow: "visible",
  },
  enemyImpact: {
    position: "absolute",
    left: "15%",
    top: "15%",
    width: "70%",
    height: "70%",
    zIndex: 3,
  },
  enemyHitFlash: {
    tintColor: "#ef4444",
  },
  towerHunterPurpleMask: {
    tintColor: "#c084fc",
    opacity: 0.28,
  },
  enemyStatusLowOpacity: {
    opacity: 0.24,
  },
  enemyBurnStatus: {
    tintColor: "#ef4444",
  },
  enemyPoisonStatus: {
    tintColor: "#22c55e",
  },
  enemyFreezeStatus: {
    tintColor: "#60a5fa",
  },
  enemySlowStatus: {
    tintColor: "#38bdf8",
  },
  enemyFenceFlicker: {
    tintColor: "#fff",
  },
  enemyHealthText: {
    position: "absolute",
    inset: 0,
    color: "#fef2f2",
    fontSize: 6,
    textAlign: "center",
    lineHeight: 6,
    zIndex: 5,
    textShadowColor: "rgba(0, 0, 0, 0.9)",
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  shine: {
    position: "absolute",
    top: 1,
    left: 1,
    right: 1,
    height: 2,
    backgroundColor: "rgba(255,255,255,0.45)",
    borderRadius: 1,
    opacity: 0.5,
  },
  enemyLevelBadge: {
    position: "absolute",
    width: 12,
    height: 12,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: "black",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#2563eb",
    zIndex: 2,
    marginTop: 0.5,
    marginLeft: 1,
    overflow: "hidden", // important
  },
  enemyLevelText: {
    color: "#fff",
    fontSize: 8,
    lineHeight: 10,
    textAlign: "center",
  },
  enemyHealthBarOuter: {
    position: "absolute",
    height: 5,
    borderRadius: 2,
    backgroundColor: "rgba(15, 23, 42, 0.82)",
    borderWidth: 1,
    borderColor: "black",
    overflow: "hidden",
    zIndex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  enemyHealthBarInner: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    borderRadius: 2,
    backgroundColor: "#ef4444",
  },
  damageNumber: {
    position: "absolute",
    width: 72,
    textAlign: "center",
    fontSize: 20,
    textShadowColor: "rgba(0, 0, 0, 0.9)",
    textShadowOffset: { width: 1, height: 2 },
    textShadowRadius: 4,
    zIndex: 0,
    transform: [{ scale: ENTITY_VISUAL_SCALE }],
  },
  playerDamageNumber: {
    color: "#ff3b30",
  },
  enemyDamageNumber: {
    color: "#ff3b30",
  },
  shieldDamageNumber: {
    color: "#1e3a8a",
  },
  criticalDamageNumber: {
    color: "#facc15",
  },
  consumableDrop: {
    position: "absolute",
    zIndex: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  consumableDropImage: {
    position: "absolute",
    width: "82%",
    height: "82%",
    zIndex: 1,
  },
  healNumber: {
    color: "#4ade80",
    textShadowColor: "rgba(0, 0, 0, 0.95)",
    textShadowOffset: { width: 1, height: 2 },
    textShadowRadius: 6,
    zIndex: 8,
    elevation: 8,
  },
  experienceNumber: {
    color: "#38bdf8",
    textShadowColor: "rgba(0, 0, 0, 0.95)",
    textShadowOffset: { width: 1, height: 2 },
    textShadowRadius: 6,
    zIndex: 8,
    elevation: 8,
  },
  bossAreaImpactImage: {
    position: "absolute",
    zIndex: 11,
  },
  bossProjectileImage: {
    position: "absolute",
    zIndex: 12,
  },
  consumablePickupNumber: {
    width: 152,
    color: "#fff3a3",
    fontSize: 16,
    textShadowColor: "rgba(0, 0, 0, 0.95)",
    textShadowOffset: { width: 1, height: 2 },
    textShadowRadius: 6,
  },
  powerUpOverlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 110,
    elevation: 110,
  },
  powerUpBackdrop: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: "rgba(2, 8, 6, 0.9)",
  },
  powerUpPanel: {
    width: "100%",
    maxWidth: 620,
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(134, 239, 172, 0.55)",
    backgroundColor: "#0b1b14",
  },
  powerUpPanelCompact: {
    paddingVertical: 8,
  },
  powerUpEyebrow: {
    color: "#86efac",
    fontSize: 9,
    textAlign: "center",
  },
  powerUpTitle: {
    marginTop: 2,
    color: "#fff",
    fontSize: 20,
    textAlign: "center",
  },
  powerUpCards: {
    width: "100%",
    flexDirection: "row",
    alignItems: "stretch",
    gap: 7,
    marginTop: 7,
  },
  powerUpCard: {
    flex: 1,
    minWidth: 0,
    justifyContent: "flex-start",
    paddingHorizontal: 7,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: "#42644f",
    borderRadius: 11,
    backgroundColor: "#13271d",
  },
  powerUpCardCompact: {
    paddingHorizontal: 5,
    paddingVertical: 5,
  },
  powerUpCardSelected: {
    borderWidth: 2,
    borderColor: "#86efac",
    backgroundColor: "#1c3b2a",
  },
  powerUpCardIndex: {
    color: "#9db6a5",
    fontSize: 7,
    textAlign: "center",
  },
  powerUpCardTitle: {
    marginTop: 1,
    color: "#fff",
    fontSize: 12,
  },
  powerUpCardBonus: {
    marginTop: 1,
    color: "#86efac",
    fontSize: 9,
  },
  powerUpPreviewLabel: {
    position: "absolute",
    top: 6,
    right: 6,
    color: "#bbf7d0",
    fontSize: 6,
  },
  powerUpCardStats: {
    marginTop: 5,
    paddingTop: 3,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.12)",
  },
  powerUpCardStatsHeader: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 13,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.13)",
  },
  powerUpCardStatHeading: {
    width: 91,
    color: "#82948a",
    fontSize: 6,
    textAlign: "right",
  },
  powerUpCardStatName: {
    flex: 1,
    minWidth: 44,
    textAlign: "left",
  },
  powerUpCardStatBonus: {
    width: 34,
  },
  powerUpCardSectionTitle: {
    paddingTop: 2,
    paddingBottom: 0,
    color: "#87988e",
    fontSize: 6,
  },
  powerUpCardStatRow: {
    minHeight: 14,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 2,
  },
  powerUpStatRowAlternate: {
    backgroundColor: "rgba(148, 163, 184, 0.12)",
  },
  powerUpStatLabel: {
    color: "#f1f5f9",
    fontSize: 7,
  },
  powerUpCardStatCurrent: {
    width: 91,
    color: "#e2e8f0",
    fontSize: 7,
    textAlign: "right",
  },
  powerUpStatBonus: {
    width: 34,
    color: "#84cc16",
    fontSize: 7,
    textAlign: "right",
  },
  powerUpStatBonusEmpty: {
    color: "#64746a",
  },
  powerUpTeamNote: {
    marginTop: 4,
    color: "#9db6a5",
    fontSize: 7,
    textAlign: "center",
  },
  powerUpConfirmButton: {
    width: "100%",
    minHeight: 36,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: "#22c55e",
  },
  powerUpConfirmButtonDisabled: {
    opacity: 0.45,
  },
  powerUpConfirmText: {
    color: "#052e16",
    fontSize: 11,
    textAlign: "center",
  },
  warpTransitionOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "#020617",
    zIndex: 100,
  },
  warpTransitionMessage: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    zIndex: 101,
  },
  warpTransitionTitle: {
    color: "#e0f2fe",
    fontSize: 28,
    textAlign: "center",
    textShadowColor: "rgba(0, 0, 0, 0.95)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  warpTransitionCountdown: {
    marginTop: 10,
    color: "#ffffff",
    fontSize: 48,
    textShadowColor: "rgba(0, 0, 0, 0.95)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  grenadeAimDash: {
    position: "absolute",
    width: 10,
    height: 1.5,
    borderRadius: 999,
    zIndex: 8,
  },
  grenadeAimBlastArea: {
    position: "absolute",
    width: GRENADE_BLAST_RADIUS * 2,
    height: GRENADE_BLAST_RADIUS * 2,
    borderRadius: 999,
    zIndex: 7,
  },
  grenadeAimAreaDash: {
    position: "absolute",
    width: 10,
    height: 1.5,
    borderRadius: 999,
    zIndex: 8,
  },
  grenadeCancelButton: {
    position: "absolute",
    top: 58,
    right: 16,
    width: 120,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 999,
    borderWidth: 2,
    borderColor: "#fecaca",
    backgroundColor: "rgba(153, 27, 27, 0.96)",
    zIndex: 30,
    elevation: 30,
  },
  towerActionCancelButton: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 999,
    borderWidth: 2,
    borderColor: "#fecaca",
    backgroundColor: "rgba(153, 27, 27, 0.96)",
    zIndex: 30,
    elevation: 30,
  },
  grenadeCancelButtonActive: {
    backgroundColor: "rgba(239, 68, 68, 0.98)",
    borderColor: "#fff",
  },
  grenadeCancelHint: {
    position: "absolute",
    top: 108,
    right: 16,
    zIndex: 29,
  },
  grenadeCancelText: {
    color: "#fff",
    fontSize: 10,
    textAlign: "center",
  },
  bossChestConversation: {
    position: "absolute",
    left: "25%",
    width: "45%",
    top: 15,
    minHeight: 68,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(187, 247, 208, 0.65)",
    backgroundColor: "rgba(5, 18, 14, 0.58)",
    zIndex: 45,
    elevation: 45,
  },
  bossChestConversationPortrait: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(5, 18, 14, 0.45)",
  },
  bossChestConversationText: {
    flex: 1,
    color: "#fff",
    fontSize: 13,
    lineHeight: 18,
    textShadowColor: "rgba(0, 0, 0, 0.95)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  reviveActionPanel: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 22,
    zIndex: 12,
    alignItems: "center",
  },
  reviveButton: {
    minWidth: 190,
    alignItems: "center",
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: "#bbf7d0",
    backgroundColor: "rgba(21, 128, 61, 0.95)",
  },
  stopReviveButton: {
    borderColor: "#fecaca",
    backgroundColor: "rgba(153, 27, 27, 0.96)",
  },
  reviveButtonText: {
    color: "#fff",
    fontSize: 12,
  },
  reviveHelpText: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: "rgba(127, 29, 29, 0.95)",
    color: "#fff",
    fontSize: 11,
  },
  towerRangePreview: {
    position: "absolute",
    zIndex: 2,
  },
  towerEffectRange: {
    position: "absolute",
    overflow: "hidden",
  },
  towerEffectParticle: {
    position: "absolute",
    width: 12,
    height: 12,
  },
  placedTowerImage: {
    position: "absolute",
    width: 40,
    height: 40,
    zIndex: 4,
  },
  towerHealthHitFlashMask: {
    tintColor: "#ef4444",
    opacity: 0.5,
  },
  towerHealthBarInner: {
    backgroundColor: "#4ade80",
  },
  towerShieldBarInner: {
    backgroundColor: "#38bdf8",
  },
  towerActionProgressTrack: {
    position: "absolute",
    height: 6,
    overflow: "hidden",
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#7dd3fc",
    backgroundColor: "rgba(12, 74, 110, 0.9)",
    elevation: 3,
  },
  towerActionProgressFill: {
    height: "100%",
    borderRadius: 999,
    backgroundColor: "#38bdf8",
  },
  bullet: {
    position: "absolute",
    width: 16,
    height: 12,
  },
  grenadeProjectile: {
    position: "absolute",
    width: 24,
    height: 24,
    zIndex: 4,
  },
  grenadeExplosion: {
    position: "absolute",
    borderRadius: 999,
    backgroundColor: "rgba(255, 140, 0, 0.3)",
    borderWidth: 3,
    borderColor: "#ffd166",
    shadowColor: "#ff8c00",
    shadowOpacity: 1,
    shadowRadius: 16,
    zIndex: 3,
  },
  grenadeSmokeImage: {
    position: "absolute",
    zIndex: 4,
  },
  overlay: {
    position: "absolute",
    inset: 0,
    backgroundColor: "rgba(7, 17, 13, 0.7)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
    zIndex: 20,
  },
  overlayTitle: {
    color: "#fefce8",
    fontSize: 28,
    marginBottom: 8,
  },
  overlayText: {
    color: "#d1fae5",
    fontSize: 18,
  },
  gameOverStat: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginBottom: 18,
  },
  gameOverStatIcon: {
    width: 30,
    height: 30,
  },
  overlayActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    justifyContent: "center",
  },
  doubleRewardsButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#7c3aed",
    borderWidth: 1,
    borderColor: "#c4b5fd",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
  },
  doubleRewardsIcon: {
    width: 22,
    height: 22,
  },
  doubleRewardsButtonText: {
    color: "#fff",
    fontSize: 14,
  },
  doubleRewardsMessage: {
    marginTop: 8,
    fontSize: 13,
    textAlign: "center",
  },
  doubleRewardsMessageSuccess: {
    color: "#bef264",
  },
  doubleRewardsMessageLoading: {
    color: "#e2e8f0",
  },
  doubleRewardsMessageError: {
    color: "#fca5a5",
  },
  restartButton: {
    backgroundColor: "#22c55e",
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
  },
  menuButton: {
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "#7dd3fc",
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
  },
  giveUpButton: {
    backgroundColor: "#7f1d1d",
    borderWidth: 1,
    borderColor: "#fca5a5",
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
  },
  giveUpButtonText: {
    color: "#fff",
    fontSize: 16,
  },
  menuButtonText: {
    color: "#dbeafe",
    fontSize: 16,
  },
  restartText: {
    color: "#052e16",
    fontSize: 16,
  },
  controls: {
    ...StyleSheet.absoluteFill,
    zIndex: 1,
  },
  joystickControl: {
    position: "absolute",
    width: 90,
    height: 90,
  },
  actionStack: {
    ...StyleSheet.absoluteFill,
  },
  joystickPad: {
    width: 90,
    height: 90,
    borderRadius: 999,
    backgroundColor: "rgba(15, 23, 42, 0.6)",
    borderWidth: 2,
    borderColor: "#7dd3fc",
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
  },
  joystickStick: {
    width: 89,
    height: 89,
    borderRadius: 999,
    backgroundColor: "#bfdbfe",
    position: "absolute",
    left: 0,
    top: 0,
  },
  fireAimJoystickFrame: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
    width: 84,
    height: 84,
  },
  actionTopRow: {
    ...StyleSheet.absoluteFill,
  },
  actionButtonFrame: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  pauseButtonTop: {
    borderRadius: 999,
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
  },
  fireAimJoystickPad: {
    position: "relative",
    width: 84,
    height: 84,
    borderRadius: 999,
    backgroundColor: "transparent",
    borderWidth: 2,
    borderColor: "#7dd3fc",
    justifyContent: "center",
    alignItems: "center",
  },
  fireAimDraggableButton: {
    position: "absolute",
    width: 84,
    height: 84,
    zIndex: 1,
  },
  secondaryRow: {
    ...StyleSheet.absoluteFill,
  },
  secondaryButton: {
    position: "relative",
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 0,
    backgroundColor: "transparent",
  },
  secondaryButtonText: {
    color: "#dcfce7",
    fontSize: 11,
    textTransform: "uppercase",
    textAlign: "center",
  },
  imageBorder: {
    width: "100%",
    height: "100%",
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  weaponBackground: {
    width: "100%",
    height: "100%",
  },
  actionCircleButton: {
    width: 60,
    height: 60,
  },
  towerButtonIcon: {
    position: "absolute",
    width: "68%",
    height: "68%",
    alignSelf: "center",
    zIndex: 1,
  },
  towerSlotNumberBadge: {
    position: "absolute",
    top: -2,
    left: -1,
    width: 20,
    height: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#fef08a",
    backgroundColor: "#172554",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 4,
  },
  towerSlotNumberText: {
    color: "#fef9c3",
    fontSize: 8,
  },
  towerSlotStatus: {
    position: "absolute",
    top: 60,
    left: 5,
    width: 50,
    alignItems: "center",
    gap: 1,
  },
  towerSlotStatusLabel: {
    width: 50,
    height: 14,
    paddingHorizontal: 3,
    borderWidth: 1,
    borderColor: "#94a3b8",
    borderRadius: 6,
    backgroundColor: "#334155",
    alignItems: "center",
    justifyContent: "center",
  },
  towerStatusAction: {
    backgroundColor: "#075985",
    borderColor: "#7dd3fc",
  },
  towerStatusCharging: {
    backgroundColor: "#164e63",
    borderColor: "#67e8f9",
  },
  towerStatusReady: {
    backgroundColor: "#14532d",
    borderColor: "#86efac",
  },
  towerStatusBusy: {
    backgroundColor: "#78350f",
    borderColor: "#fcd34d",
  },
  towerStatusPlaced: {
    backgroundColor: "#334155",
    borderColor: "#cbd5e1",
  },
  towerStatusUnavailable: {
    backgroundColor: "#374151",
    borderColor: "#9ca3af",
  },
  towerSlotStatusText: {
    width: "100%",
    color: "#ffffff",
    fontSize: 8,
    textAlign: "center",
    includeFontPadding: false,
  },
  towerSlotMetricRow: {
    width: 50,
    height: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  towerSlotMetricLabel: {
    width: 16,
    height: 10,
    borderRadius: 3,
    alignItems: "center",
    justifyContent: "center",
  },
  towerSlotMetricHealthLabel: {
    backgroundColor: "#166534",
  },
  towerSlotMetricShieldLabel: {
    backgroundColor: "#075985",
  },
  towerSlotMetricLabelText: {
    color: "#ffffff",
    fontSize: 8,
    textAlign: "center",
    includeFontPadding: false,
    lineHeight: 9,
  },
  towerSlotHealthTrack: {
    width: 32,
    height: 5,
    overflow: "hidden",
    borderRadius: 3,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    backgroundColor: "#0f172a",
  },
  towerSlotHealthFill: {
    height: "100%",
    borderRadius: 2,
  },
  towerSlotShieldFill: {
    height: "100%",
    borderRadius: 2,
    backgroundColor: "#38bdf8",
  },
  towerSlotPlaceholder: {
    position: "absolute",
    color: "#e2e8f0",
    fontSize: 12,
    zIndex: 1,
  },
  itemCountBadge: {
    position: "absolute",
    top: -2,
    right: -2,
    minWidth: 24,
    height: 18,
    paddingHorizontal: 3,
    borderRadius: 999,
    backgroundColor: "#0f172a",
    borderWidth: 1.5,
    borderColor: "#7dd3fc",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 4,
  },
  itemCountBadgeText: {
    color: "#fff",
    fontSize: 9,
  },
  weaponButtonSelected: {
    backgroundColor: "rgba(5, 5, 5, 0.62)",
  },
  weaponButtonDisabled: {
    opacity: 0.45,
  },
  dashButton: {
    position: "relative",
    width: 56,
    height: 56,
    justifyContent: "center",
  },
  autoFireButton: {
    position: "relative",
    width: 56,
    height: 56,
    justifyContent: "center",
  },
  autoAimActiveIndicator: {
    position: "absolute",
    top: -2,
    right: -2,
    width: 12,
    height: 12,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: "#fff",
    backgroundColor: "#4ade80",
    zIndex: 2,
  },
  dashCooldownText: {
    color: "#fff",
    fontSize: 18,
    textAlign: "center",
    textShadowColor: "#000",
    textShadowOffset: {
      width: 1,
      height: 1,
    },
    textShadowRadius: 1,
    position: "absolute",
    alignSelf: "center",
    zIndex: 1,
  },
});
