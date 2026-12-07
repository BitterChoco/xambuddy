import EntityShadow from "@/components/ui/entity-shadow";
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
  WAVES_PER_ARENA,
  advanceBossProjectiles,
  advanceEnemyPositions,
  applyEnemyHit,
  getArenaBossById,
  getArenaBossForWave,
  getWaveEnemyCount as getBaseWaveEnemyCount,
  getBossEntryStart,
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
  type Vector,
} from "@/game/character/enemy/enemy-system";
import {
  DEFAULT_ORB_SKIN_ID,
  getOrbSkin,
} from "@/game/character/orb/orb-catalog";
import {
  DEFAULT_WEAPON_ID,
  getWeaponAssets,
  type WeaponId,
} from "@/game/character/weapon/weapon-catalog";
import {
  getNormalLevelForWave,
  getNormalWave,
} from "@/game/modes/survival/levels/normal";
import { SurvivalArenaFrame } from "@/game/modes/survival/survival-arena-frame";
import {
  advanceEnemyStatusEffects,
  advanceGrenadeProjectiles,
  applyWeaponStatusEffects,
  applyPowerUp,
  createPowerUpChoices,
  getActiveBuffs,
  getEffectiveFireCooldown,
  getEffectivePlayerSpeed,
  normalize,
  type ActiveBuff,
} from "@/game/modes/survival/survival-combat";
import { getAfterimageTrail } from "@/game/modes/survival/survival-afterimages";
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
  PLAYER_HURT_SOUND_COOLDOWN_MS,
  PLAYER_BASE_DAMAGE,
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
import { clamp } from "@/game/modes/survival/survival-math";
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
  PlayerInput,
  PlayerState,
  PowerUpChoice,
  PowerUpId,
} from "@/game/modes/survival/survival-types";
import type { SurvivalUiStyles } from "@/game/modes/survival/survival-ui.types";
import { useSurvivalLoop } from "@/game/modes/survival/use-survival-loop";
import { useSurvivalMultiplayer } from "@/game/modes/survival/use-survival-multiplayer";
import { showRewardedAd } from "@/services/ads";
import { getRemoteAssetSource } from "@/services/assets";
import { createAppAudioPlayer } from "@/services/audio";
import {
  createMultiplayerSocket,
  startLocalHostServer,
  stopLocalHostServer,
} from "@/services/network";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  BackHandler,
  Platform,
  StyleSheet,
  Text,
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

function getWaveEnemyCount(wave: number) {
  return getNormalWave(wave)?.enemyCount ?? getBaseWaveEnemyCount(wave);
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
  const direction = player.isAiming
    ? player.facing
    : (player.movement ?? { x: 0, y: 0 });
  const horizontal = Math.abs(direction.x);
  const vertical = Math.abs(direction.y);

  if (Math.max(horizontal, vertical) < 0.1) return 4;
  if (horizontal >= vertical) return direction.x > 0 ? 0 : 1;
  return direction.y > 0 ? 3 : 2;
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

function PlayerWeapon({ player }: { player: PlayerState }) {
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
        source={weapon.weaponImage}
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

function PlayerAfterimages({ player }: { player: PlayerState }) {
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
        <View
          key={`${player.id}-afterimage-${index}`}
          pointerEvents="none"
          style={[
            styles.player,
            {
              left: afterimage.x - player.radius * 1.3,
              top: afterimage.y - player.radius * 1.3,
              width: player.radius * 2.6,
              height: player.radius * 2.6,
              opacity: afterimage.opacity,
            },
          ]}
        >
          <PlayerSprite
            hero={player.hero}
            row={getPlayerSpriteRow(player)}
            displaySize={player.radius * 2.6}
            fallbackScaleX={player.visualFacing > 0 ? -1 : 1}
          />
        </View>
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

  if (activeBuffs.length === 0) {
    return null;
  }

  const badgeWidth = activeBuffs.length * 18 + (activeBuffs.length - 1) * 3;

  return (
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
          damageNumber.target === "enemy";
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
  if (defeated) {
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
    ),
    joinPlayer: null,
    reviveState: null,
    grenadeAimPreview: null,
    enemies: [],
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

function applyPlayerAction(
  state: GameState,
  playerId: PlayerState["id"],
  action: string,
  direction: Vector,
  grenadeRange = DEFAULT_GRENADE_RANGE,
): GameState {
  const player = playerId === "host" ? state.player : state.joinPlayer;
  const isHost = playerId === "host";
  const grenades = isHost ? state.grenades : (player?.grenades ?? 0);
  const heals = isHost ? state.heals : (player?.heals ?? 0);
  if (!player || player.isDead || state.reviveState?.reviverId === playerId) {
    return state;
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

export function SurvivalGame({
  selectedHero = DEFAULT_HERO_ID,
  selectedSkinColor = "#7dd3fc",
  selectedSkinId = "",
  multiplayerMode,
  multiplayerRole,
  hostAddress,
  hostIpAddress,
  hostIpAddresses,
  playerName,
  profilePicture,
  profileBorder,
  orbEquipped = false,
  orbSkinId = DEFAULT_ORB_SKIN_ID,
  buddyId = "",
}: {
  selectedHero?: string;
  selectedSkinColor?: string;
  selectedSkinId?: string;
  multiplayerMode?: string;
  multiplayerRole?: string;
  hostAddress?: string;
  hostIpAddress?: string;
  hostIpAddresses?: string;
  playerName?: string;
  profilePicture?: string;
  profileBorder?: string;
  orbEquipped?: boolean;
  orbSkinId?: string;
  buddyId?: string;
}) {
  const localProfilePicture = isProfilePictureId(profilePicture)
    ? profilePicture
    : DEFAULT_PROFILE_PICTURE;
  const localProfileBorder = getProfileBorder(profileBorder).id;
  const [equippedWeaponId, setEquippedWeaponId] =
    useState(DEFAULT_WEAPON_ID);
  const equippedWeaponIdRef = useRef(equippedWeaponId);
  const [game, setGame] = useState<GameState>(() => {
    const initial = createInitialGame(
      multiplayerRole === "join" ? DEFAULT_HERO_ID : selectedHero,
      multiplayerRole === "join" ? "#7dd3fc" : selectedSkinColor,
      multiplayerRole === "join" ? "" : selectedSkinId,
      multiplayerRole === "join" ? false : orbEquipped,
      multiplayerRole === "join" ? DEFAULT_ORB_SKIN_ID : orbSkinId,
      multiplayerRole === "join" ? "" : buddyId,
      equippedWeaponId,
    );
    if (multiplayerRole !== "join") {
      initial.player.name = playerName ?? initial.player.name;
    }
    initial.player.name = playerName ?? initial.player.name;
    if (multiplayerMode === "local-host" || multiplayerMode === "local-join") {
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
      );
    }
    return initial;
  });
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
  useEffect(() => {
    let isMounted = true;
    const unsubscribe = subscribeToPlayerInventory((inventory) => {
      applyEquippedWeapon(inventory.equippedWeapon);
    });
    void loadPlayerInventory()
      .then((inventory) => {
        if (isMounted) applyEquippedWeapon(inventory.equippedWeapon);
      })
      .catch((error: unknown) => {
        console.error("Could not load equipped weapon.", error);
      });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [applyEquippedWeapon]);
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
  const [autoFireEnabled, setAutoFireEnabled] = useState(true);
  const [ghostAnimationTime, setGhostAnimationTime] = useState(0);
  const [autoAimTargetId, setAutoAimTargetId] = useState<number | null>(null);
  const [selectedWeapon, setSelectedWeapon] = useState<"gun" | "grenade">(
    "gun",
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
    multiplayerMode === "local-host" || multiplayerMode === "local-join",
  );
  const {
    readiness: multiplayerReadiness,
    setReadiness: setMultiplayerReadiness,
    readinessRef: multiplayerReadinessRef,
    isLobby: isMultiplayerLobby,
    setIsLobby: setIsMultiplayerLobby,
    isConnected: isMultiplayerConnected,
    setIsConnected: setIsMultiplayerConnected,
    players: lobbyPlayers,
    setPlayers: setLobbyPlayers,
    socketRef: multiplayerSocketRef,
    gameRef,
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
    controlId:
      | "joystick"
      | "fire"
      | "gun"
      | "grenade"
      | "heal"
      | "dash"
      | "autoFire",
    controlWidth: number,
    controlHeight: number,
  ) => {
    const control = battleControlSettings.controls[controlId];
    const horizontalOffset = controlId === "grenade" ? 2 : 0;
    const centerX = Math.max(
      (controlWidth * control.size) / 2,
      Math.min(
        width - (controlWidth * control.size) / 2,
        width * control.x + horizontalOffset,
      ),
    );
    const centerY = Math.max(
      (controlHeight * control.size) / 2,
      Math.min(height - (controlHeight * control.size) / 2, height * control.y),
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
  const hostAddressesToShare = useMemo(() => {
    const addresses: { address: string; interfaceName: string }[] = [];

    try {
      const parsed = JSON.parse(hostIpAddresses ?? "[]") as unknown;
      if (Array.isArray(parsed)) {
        for (const entry of parsed) {
          if (
            entry &&
            typeof entry === "object" &&
            "address" in entry &&
            typeof entry.address === "string" &&
            entry.address !== "0.0.0.0"
          ) {
            const interfaceName =
              "interfaceName" in entry &&
              typeof entry.interfaceName === "string"
                ? entry.interfaceName
                : "network";
            if (
              !addresses.some(
                (candidate) => candidate.address === entry.address,
              )
            ) {
              addresses.push({ address: entry.address, interfaceName });
            }
          }
        }
      }
    } catch {
      // Older navigation links may not include the serialized address list.
    }

    if (
      addresses.length === 0 &&
      hostIpAddress &&
      hostIpAddress !== "0.0.0.0"
    ) {
      addresses.push({ address: hostIpAddress, interfaceName: "network" });
    }

    return addresses;
  }, [hostIpAddress, hostIpAddresses]);
  const isLocalMultiplayer =
    multiplayerMode === "local-host" || multiplayerMode === "local-join";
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
  const localWeaponAssets = getWeaponAssets(localPlayer.equippedWeaponId);
  const currentBulletImage =
    localPlayer.highDamageTimer > 0
      ? localWeaponAssets.highDamageProjectileImage
      : localWeaponAssets.projectileImage;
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
    if (!hasDownedPlayer && !hasEquippedOrb && !localPlayer.buddyId) {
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
  }, [hasDownedPlayer, hasEquippedOrb, localPlayer.buddyId]);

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

  const localRoleLabel =
    multiplayerRole === "host"
      ? "Host"
      : multiplayerRole === "join"
        ? "Player 2"
        : "Local multiplayer";
  const playerNumber = multiplayerRole === "join" ? 2 : 1;
  const playerBadge = `P${playerNumber}`;
  const localNetworkRole = multiplayerRole === "join" ? "guest" : "host";
  const makeHudPlayer = (
    id: string,
    badge: string,
    role: "host" | "guest",
    player: PlayerState,
  ) => {
    const lobbyProfile = lobbyPlayers.find((entry) => entry.role === role);
    const isLocalProfile = role === localNetworkRole;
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
  }[] = isLocalMultiplayer
    ? [
        makeHudPlayer("host", "P1", "host", game.player),
        ...(game.joinPlayer
          ? [makeHudPlayer("join", "P2", "guest", game.joinPlayer)]
          : []),
      ]
    : [
        makeHudPlayer(
          localPlayerId,
          playerBadge,
          localPlayerId === "host" ? "host" : "guest",
          localPlayer,
        ),
      ];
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
    0.45 + (Math.sin(ghostAnimationTime * 6) + 1) * 0.25;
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
  const movementRef = useRef<Vector>({ x: 0, y: 0 });
  const lastJoystickVisualUpdateRef = useRef(0);
  const aimRef = useRef<Vector>({ x: 1, y: 0 });
  const autoFireTargetRef = useRef<Vector | null>(null);
  const autoAimTargetIdRef = useRef<number | null>(null);
  const autoAimCrosshairTarget =
    autoFireEnabled &&
    selectedWeapon === "gun" &&
    game.isRunning &&
    !game.isPaused &&
    game.powerUpChoices.length === 0 &&
    !localPlayer.isDead &&
    !isLocalPlayerReviving
      ? game.enemies.find((enemy) => enemy.id === autoAimTargetId) ?? null
      : null;
  const selectedWeaponRef = useRef<"gun" | "grenade">("gun");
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
    movement: { x: 0, y: 0 },
    aim: { x: 1, y: 0 },
    firing: false,
    manualAiming: false,
    weapon: "gun",
    grenadeAiming: false,
    grenadeRange: DEFAULT_GRENADE_RANGE,
    grenadeCancelTargeted: false,
    reviveTargetId: null,
  });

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
      action: "dash" | "heal" | "grenade",
      direction: Vector = aimRef.current,
      grenadeRange = DEFAULT_GRENADE_RANGE,
    ) => {
      if (multiplayerRole === "join") {
        const socket = multiplayerSocketRef.current;
        if (socket?.readyState === MULTIPLAYER_SOCKET_OPEN) {
          socket.send(
            JSON.stringify({ type: "action", action, direction, grenadeRange }),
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
          enemiesToSpawn: getWaveEnemyCount(previous.wave + 1),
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
        selectedHero,
        selectedSkinColor,
        selectedSkinId,
        orbEquipped,
        orbSkinId,
        buddyId,
        equippedWeaponId,
      );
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
        );
      }
      return restarted;
    });
    setJoystick({ x: 0, y: 0, active: false });
    setIsFireHeld(false);
    setSelectedWeapon("gun");
    selectedWeaponRef.current = "gun";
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
    setGrenadeAim,
    setAimDirection,
    setReviveTarget,
  ]);

  useEffect(() => {
    if (multiplayerRole !== "host") {
      return;
    }
    void startLocalHostServer().catch(() => undefined);
    return () => stopLocalHostServer();
  }, [multiplayerRole]);

  useEffect(() => {
    if (!isLocalMultiplayer) {
      return;
    }

    const socket = createMultiplayerSocket(hostAddress || "127.0.0.1");
    multiplayerSocketRef.current = socket;

    socket.onopen = () => {
      setIsMultiplayerConnected(true);
      socket.send(
        JSON.stringify({
          type: "register",
          role: multiplayerRole === "host" ? "host" : "join",
          hero: selectedHero,
          skinId: selectedSkinId,
          skinColor: selectedSkinColor,
          profilePicture: localProfilePicture,
          profileBorder: localProfileBorder,
          orbEquipped,
          orbSkinId,
          buddyId,
          weaponId: equippedWeaponIdRef.current,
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
          room?: {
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
            }[];
            gameState?: GameState | null;
          };
          payload?: GameState;
          action?: string;
          powerUpId?: string;
          direction?: Vector;
          grenadeRange?: number;
          sourceRole?: string;
          input?: Partial<PlayerInput>;
        };

        if (message.type === "room-state" && message.room) {
          setLobbyPlayers(message.room.players ?? []);
          const roomGameState = message.room.gameState;
          if (multiplayerRole === "join" && roomGameState?.isRunning) {
            setIsMultiplayerLobby(false);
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
                    ),
                };
              }

              return multiplayerRole === "join" && roomGameState
                ? { ...nextState, ...roomGameState }
                : nextState;
            });
          }

          return;
        }

        if (message.type === "remote-sync" && message.payload) {
          if (multiplayerRole === "join") {
            setGame(message.payload);
            if (message.payload.isRunning) {
              setIsMultiplayerLobby(false);
            }
          }
          return;
        }

        if (message.type === "remote-input" && multiplayerRole === "host") {
          remoteInputRef.current = {
            ...remoteInputRef.current,
            ...(message.input ?? {}),
          };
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

    return () => {
      setIsMultiplayerConnected(false);
      socket.close();
      if (multiplayerSocketRef.current === socket) {
        multiplayerSocketRef.current = null;
      }
    };
  }, [
    hostAddress,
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
    skipWaveCountdown,
    resetGameLocally,
    applyPowerUpAndStartWarp,
    multiplayerReadinessRef,
    multiplayerSocketRef,
    setIsMultiplayerConnected,
    setIsMultiplayerLobby,
    setLobbyPlayers,
    setMultiplayerReadiness,
  ]);

  useEffect(() => {
    if (!isLocalMultiplayer) return;
    const socket = multiplayerSocketRef.current;
    if (socket?.readyState === MULTIPLAYER_SOCKET_OPEN) {
      socket.send(
        JSON.stringify({
          type: "profile-update",
          weaponId: equippedWeaponId,
        }),
      );
    }
  }, [equippedWeaponId, isLocalMultiplayer, multiplayerSocketRef]);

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
    }, 50);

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

      socket.send(
        JSON.stringify({
          type: "input",
          input: {
            movement: movementRef.current,
            aim: aimRef.current,
            firing:
              selectedWeaponRef.current === "gun" &&
              (isFireHeld ||
                (autoFireEnabled && autoFireTargetRef.current !== null)),
            manualAiming:
              selectedWeaponRef.current === "gun" && isFireHeld,
            weapon: selectedWeaponRef.current,
            grenadeAiming: grenadeAimRef.current.active,
            grenadeRange: grenadeAimRef.current.range,
            grenadeCancelTargeted: grenadeAimRef.current.cancelTargeted,
            reviveTargetId: reviveTarget,
          } satisfies PlayerInput,
        }),
      );
    }, 33);

    return () => clearInterval(interval);
  }, [
    isFireHeld,
    autoFireEnabled,
    isLocalMultiplayer,
    multiplayerRole,
    multiplayerSocketRef,
    reviveTarget,
    selectedWeapon,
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
  ]);

  useEffect(() => {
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
  ]);

  useEffect(() => {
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
  ]);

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

  const startMultiplayerGame = () => {
    if (multiplayerRole !== "host") {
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
    selectedWeaponRef.current = weapon;
    setSelectedWeapon(weapon);
    setIsFireHeld(false);
    if (weapon === "gun" && autoFireEnabled && autoFireTargetRef.current) {
      const direction = normalize({
        x: autoFireTargetRef.current.x - localPlayer.x,
        y: autoFireTargetRef.current.y - localPlayer.y,
      });
      aimRef.current = direction;
      setAimDirection(direction);
    }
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
    if (localPlayer.isDead || localPlayer.dashCooldown > 0) {
      return;
    }
    const movement = movementRef.current;
    const direction =
      Math.hypot(movement.x, movement.y) > 0.05
        ? normalize(movement)
        : aimRef.current;
    sendPlayerAction("dash", direction);
  }, [localPlayer.dashCooldown, localPlayer.isDead, sendPlayerAction]);
  const triggerHeal = useCallback(() => {
    if (localPlayer.heals <= 0) {
      return;
    }
    sendPlayerAction("heal");
  }, [localPlayer.heals, sendPlayerAction]);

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
  useSurvivalLoop((timestamp: number) => {
    const lastFrame = lastSimulationFrameRef.current;
    const delta = Math.min((timestamp - lastFrame) / 1000 || 0.016, 0.033);
    lastSimulationFrameRef.current = timestamp;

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
    if (autoAimTarget && selectedWeaponRef.current === "gun") {
      const direction = normalize({
        x: autoAimTarget.x - localPlayer.x,
        y: autoAimTarget.y - localPlayer.y,
      });
      aimRef.current = direction;
      setAimDirection((current) =>
        Math.abs(current.x - direction.x) > 0.01 ||
        Math.abs(current.y - direction.y) > 0.01
          ? direction
          : current,
      );
    }
    const shouldAutoFire =
      autoFireEnabled &&
      selectedWeaponRef.current === "gun" &&
      autoFireTargetRef.current !== null;
    const isAiming =
      selectedWeaponRef.current === "gun"
        ? isFireHeld || shouldAutoFire
        : grenadeAimRef.current.active;
    const isManualAiming =
      selectedWeaponRef.current === "gun" && isFireHeld;

    if (isLocalMultiplayer && multiplayerRole === "join") {
      setGame((previous) => {
        const player = previous.joinPlayer;
        if (
          !previous.isRunning ||
          previous.isPaused ||
          previous.powerUpChoices.length > 0 ||
          !player ||
          player.isDead ||
          previous.reviveState?.reviverId === "join"
        ) {
          return previous;
        }

        const movement = normalize(movementRef.current);
        const facing = normalize(aimRef.current);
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
          movementRef.current.x === 0 &&
          movementRef.current.y === 0 &&
          Math.hypot(facing.x - player.facing.x, facing.y - player.facing.y) <
            0.01 &&
          Math.hypot(
            player.movement?.x ?? 0,
            player.movement?.y ?? 0,
          ) < 0.1 &&
          Math.abs(targetOrbSide - player.orbSide) < 0.01 &&
          playerWithOrbFacing.orbFacing === player.orbFacing &&
          (player.isAiming ?? false) === isAiming &&
          (player.isManualAiming ?? false) === isManualAiming &&
          player.dashTimer <= 0 &&
          Math.hypot(knockbackX, knockbackY) < 1 &&
          (player.hitFlashTimer ?? 0) <= 0
        ) {
          return previous;
        }

        const effectiveSpeed = getEffectivePlayerSpeed(player);
        const knockbackDecay = Math.exp(-8 * delta);
        const movedPlayer =
          player.dashTimer > 0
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
          joinPlayer: {
            ...movedPlayer,
            isAiming,
            isManualAiming,
            facing: isAiming ? facing : movedPlayer.facing,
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
      const moveVector = normalize(movementRef.current);
      player.isAiming = !player.isDead && !hostIsReviving && isAiming;
      player.isManualAiming =
        !player.isDead && !hostIsReviving && isManualAiming;

      if (!player.isDead && !hostIsReviving) {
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
      if (player.isDead || hostIsReviving) {
        player.movement = { x: 0, y: 0 };
      }
      if (player.isAiming) {
        player.facing = normalize(aimRef.current);
      }
      player.knockbackX = (player.knockbackX ?? 0) * knockbackDecay;
      player.knockbackY = (player.knockbackY ?? 0) * knockbackDecay;
      if (joinPlayer && !joinPlayer.isDead && !joinIsReviving) {
        const guestMove = normalize(remoteInputRef.current.movement);
        joinPlayer.isAiming =
          remoteInputRef.current.firing ||
          remoteInputRef.current.grenadeAiming;
        joinPlayer.isManualAiming = remoteInputRef.current.manualAiming;
        if (joinPlayer.dashTimer > 0) {
          joinPlayer = advancePlayerDash(joinPlayer, delta);
        } else {
          const guestEffectiveSpeed = getEffectivePlayerSpeed(joinPlayer);
          joinPlayer.x = clamp(
            joinPlayer.x +
              guestMove.x * guestEffectiveSpeed * delta +
              (joinPlayer.knockbackX ?? 0) * delta,
            ARENA_FENCE_PADDING + joinPlayer.radius,
            ARENA_WIDTH - ARENA_FENCE_PADDING - joinPlayer.radius,
          );
          joinPlayer.y = clamp(
            joinPlayer.y +
              guestMove.y * guestEffectiveSpeed * delta +
              (joinPlayer.knockbackY ?? 0) * delta,
            ARENA_FENCE_PADDING + joinPlayer.radius,
            ARENA_HEIGHT - ARENA_FENCE_PADDING - joinPlayer.radius,
          );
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
          !player.isDead &&
          !hostIsReviving &&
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
          remoteInputRef.current.weapon === "gun" &&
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
      let bossDefeatedThisTick = false;

      if (bossPhase === "warning") {
        bossPhaseTimer = Math.max(0, bossPhaseTimer - delta);
        if (bossPhaseTimer === 0) {
          const config = getArenaBossForWave(previous.wave);
          bossConfigId = config.id;
          bossName = config.name;
          bossHealth =
            config.health +
            (Math.floor(previous.wave / WAVES_PER_ARENA) - 1) * 250;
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
              makeBossAddEnemy(warningSide, previous.wave),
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
      bossDashHasHit = enemyPositionUpdate.dashHasHit;
      bossDamageHost += enemyPositionUpdate.bossDamageHost;
      bossDamageJoin += enemyPositionUpdate.bossDamageJoin;

      enemies.push(...bossAddEnemies);

      if (previous.bossPhase === "warning" && bossPhase === "entrance") {
        const config = getArenaBossById(bossConfigId);
        if (config) {
          enemies.push(
            makeArenaBoss(config, previous.wave, previous.bossEntrySide),
          );
        }
      }

      const projectileUpdate = advanceBossProjectiles({
        projectiles: bossProjectiles,
        livingPlayers,
        delta,
        collisionScale: ENTITY_VISUAL_SCALE,
        getDefenseMultiplier: (buddyId) =>
          1 - getBuddyBonus(buddyId, "defense") / 100,
      });
      bossProjectiles = projectileUpdate.projectiles;
      bossDamageHost += projectileUpdate.damageHost;
      bossDamageJoin += projectileUpdate.damageJoin;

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
        previous.isRunning &&
        !previous.isPaused &&
        !player.isDead &&
        !hostIsReviving &&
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
        remoteInputRef.current.weapon === "gun" &&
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
      let enemiesToSpawn = previous.enemiesToSpawn;
      let bossSpawnedAtWave = previous.bossSpawnedAtWave;
      let damageNumbers = previous.damageNumbers
        .map((damageNumber) => ({
          ...damageNumber,
          life: damageNumber.life - delta,
        }))
        .filter((damageNumber) => damageNumber.life > 0);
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
        itemDrops.push(...makeEnemyDrops(enemy, itemDrops));
        if (enemy.arenaBossId) {
          const config = getArenaBossById(enemy.arenaBossId);
          message = `${config?.name ?? "Boss"} defeated! +${getEnemyScoreReward(enemy)} points`;
          bossDefeatedThisTick = true;
        } else {
          message = enemy.isBoss ? "Boss defeated!" : "Plant down!";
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
                message = enemy.isBoss ? "Boss defeated!" : "Plant down!";
              }
              itemDrops.push(...makeEnemyDrops(enemy, itemDrops));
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
          itemDrops.push(...makeEnemyDrops(enemy, itemDrops));
          if (enemy.arenaBossId) {
            const config = getArenaBossById(enemy.arenaBossId);
            message = `${config?.name ?? "Boss"} defeated! +${getEnemyScoreReward(enemy)} points`;
            bossDefeatedThisTick = true;
          } else {
            message = enemy.isBoss ? "Boss defeated!" : "Plant down!";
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
        itemDrops.push(...makeEnemyDrops(defeatedEnemy, itemDrops));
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

      if (wave > 1 && wave % 3 === 0 && bossSpawnedAtWave !== wave) {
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
            getArenaBossById(currentBoss.arenaBossId)?.name ?? bossName;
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
        const nextEnemy = makeEnemy(wave, Date.now() + Math.random());
        enemies.push(nextEnemy);
        enemiesToSpawn -= 1;
        spawnCooldown = Math.max(0.75, 1.4 - wave * 0.08);
      }

      let bossHit = false;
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
        enemiesToSpawn = getWaveEnemyCount(wave);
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
        !previous.warpPending
      ) {
        const majorBossAlive = enemies.some((enemy) => enemy.arenaBossId);
        const majorBossWasDefeated =
          previous.bossPhase === "active" &&
          (!majorBossAlive || bossDefeatedThisTick);
        if (
          previous.wave % WAVES_PER_ARENA === 0 &&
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
          bossName = config.name;
          bossSpawnedAtWave = previous.wave;
          bossHealth = 0;
          bossHealthMax =
            config.health +
            (Math.floor(previous.wave / WAVES_PER_ARENA) - 1) * 250;
          bossAttackPhase = "cooldown";
          bossAttackTimer = 0;
          bossProjectiles = [];
          bossAreaEffects = [];
          bossAddSpawnTimer = 0;
          bossAddWarningTimer = 0;
          bossAddSpawnSide = null;
          message = `WARNING! ${config.name} is coming!`;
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

      const nextState: GameState = {
        ...previous,
        grenadeAimPreview,
        player,
        joinPlayer,
        reviveState,
        enemies,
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
        isRunning: !player.isDead || (!!joinPlayer && !joinPlayer.isDead),
        message:
          player.isDead && (!joinPlayer || joinPlayer.isDead)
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
      };

      return nextState;
    });
  });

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
    if (now - lastJoystickVisualUpdateRef.current >= 1000 / 60) {
      lastJoystickVisualUpdateRef.current = now;
      setJoystick({ ...nextVector, active: true });
    }
  };

  const updateFireAimRef = useRef<(deltaX: number, deltaY: number) => void>(
    () => undefined,
  );
  const updateFireAim = (deltaX: number, deltaY: number) => {
    if (Math.hypot(deltaX, deltaY) > 2) {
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
    [isOverGrenadeCancel, setIsFireHeld, setGrenadeAim],
  );

  const finishFireAim = useCallback(
    (event: { absoluteX: number; absoluteY: number }) => {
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
      setGrenadeAim,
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
          connected={isMultiplayerConnected}
          name={playerName}
          role={multiplayerRole === "join" ? "join" : "host"}
          localProfilePicture={localProfilePicture}
          localProfileBorder={localProfileBorder}
          hostAddresses={hostAddressesToShare}
          onStart={startMultiplayerGame}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={[]}>
      <View style={styles.container}>
        <SurvivalArenaFrame
          styles={styles as unknown as SurvivalUiStyles}
          scale={arenaScale}
          cameraX={arenaCamera.x}
          cameraY={arenaCamera.y}
          onViewportLayout={updateArenaViewport}
        >
          <Image
            source={getArenaBackground(game.arenaBackgroundWave)}
            style={styles.arenaBackground}
            contentFit="fill"
            pointerEvents="none"
          />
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
                  x={enemy.x}
                  y={
                    enemy.y +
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
              />
            )}
            <EntityShadow
              x={game.player.x}
              y={
                game.player.y +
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
                  />
                )}
                <EntityShadow
                  x={game.joinPlayer.x}
                  y={
                    game.joinPlayer.y +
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
                x={bullet.x}
                y={bullet.y + 20 * ENTITY_VISUAL_SCALE}
                width={15 * ENTITY_VISUAL_SCALE}
                height={4 * ENTITY_VISUAL_SCALE}
                opacity={0.2}
              />
            ))}
            {game.grenadeProjectiles.map((projectile) => (
              <EntityShadow
                key={`grenade-${projectile.id}`}
                x={projectile.x}
                y={projectile.y + 10 * ENTITY_VISUAL_SCALE}
                width={16 * ENTITY_VISUAL_SCALE}
                height={5 * ENTITY_VISUAL_SCALE}
                opacity={0.22}
              />
            ))}
            {game.bossProjectiles.map((projectile) => (
              <EntityShadow
                key={`boss-projectile-${projectile.id}`}
                x={projectile.x}
                y={projectile.y + projectile.radius * 0.8 * ENTITY_VISUAL_SCALE}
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
              <Image
                key={projectile.id}
                pointerEvents="none"
                source={fireballImage}
                style={[
                  styles.bossProjectileImage,
                  {
                    left: projectile.x - projectile.radius,
                    top: projectile.y - projectile.radius,
                    width: projectile.radius * 2,
                    height: projectile.radius * 2,
                    opacity: projectileOpacity,
                    transform: [
                      { rotate: `${projectileAngle}rad` },
                      { scaleY: -1 },
                      { scale: ENTITY_VISUAL_SCALE },
                    ],
                  },
                ]}
                contentFit="contain"
              />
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

          {game.bullets.map((bullet) => (
            <Image
              key={bullet.id}
              pointerEvents="none"
              source={
                bullet.isHighDamage
                  ? getWeaponAssets(bullet.weaponId).highDamageProjectileImage
                  : getWeaponAssets(bullet.weaponId).projectileImage
              }
              contentFit="contain"
              style={[
                styles.bullet,
                {
                  left: bullet.x - 8,
                  top: bullet.y - 6,
                  transform: [
                    { rotate: `${Math.atan2(bullet.vy, bullet.vx)}rad` },
                    { scale: ENTITY_VISUAL_SCALE },
                  ],
                },
              ]}
            />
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
            <Image
              key={projectile.id}
              pointerEvents="none"
              source={bombImage}
              contentFit="contain"
              style={[
                styles.grenadeProjectile,
                {
                  left: projectile.x - 12,
                  top: projectile.y - 12,
                  transform: [
                    { rotate: `${projectile.elapsed * 2}rad` },
                    { scale: ENTITY_VISUAL_SCALE },
                  ],
                },
              ]}
            />
          ))}

          <DamageNumberLayer
            damageNumbers={game.damageNumbers}
            behindEntities
          />

          <SurvivalEnemyLayer
            styles={styles as unknown as SurvivalUiStyles}
            game={game}
            animationTime={ghostAnimationTime}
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
                zIndex: 3,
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
            <Image
              pointerEvents="none"
              source={getOrbSkin(game.player.orbSkinId).orbImage}
              contentFit="contain"
              style={[
                styles.orbCompanion,
                {
                  left: getOrbPosition(game.player, ghostAnimationTime).x - 10,
                  top: getOrbPosition(game.player, ghostAnimationTime).y - 10,
                  transform: [
                    {
                      scaleX: getOrbScaleX(game.player),
                    },
                    { scale: ENTITY_VISUAL_SCALE },
                  ],
                },
              ]}
            />
          )}

          {game.player.buddyId && !game.player.isDead && (
            <Image
              pointerEvents="none"
              source={getBuddy(game.player.buddyId)?.source}
              contentFit="contain"
              style={[
                styles.buddyCompanion,
                {
                  left:
                    getBuddyPosition(game.player, ghostAnimationTime)
                      .x - 12,
                  top:
                    getBuddyPosition(game.player, ghostAnimationTime)
                      .y - 12,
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
            />
          )}

          <PlayerAfterimages player={game.player} />
          <View
            style={[
              styles.player,
              {
                left: game.player.x - game.player.radius * 1.3,
                top: game.player.y - game.player.radius * 1.3,
                width: game.player.radius * 2.6,
                height: game.player.radius * 2.6,
                shadowColor: game.player.skinColor,
                opacity: game.player.isDead ? 0.45 : 1,
              },
            ]}
          >
            {isLocalMultiplayer && (
              <PlayerBuffIndicators player={game.player} />
            )}
            {isPlayerWeaponBehindSprite(game.player) && (
              <PlayerWeapon player={game.player} />
            )}
            <PlayerSprite
              hero={game.player.hero}
              row={getPlayerSpriteRow(game.player)}
              displaySize={game.player.radius * 2.6}
              fallbackScaleX={game.player.visualFacing > 0 ? -1 : 1}
              style={
                game.player.hitFlashTimer > 0 &&
                Math.floor(game.player.hitFlashTimer * 24) % 2 === 0
                  ? styles.playerHitFlash
                  : undefined
              }
            />
            {!isPlayerWeaponBehindSprite(game.player) && (
              <PlayerWeapon player={game.player} />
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
          </View>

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
                },
              ]}
            >
              DOWN
            </Text>
          )}

          {game.joinPlayer && (
            <>
              {game.joinPlayer.orbEquipped && !game.joinPlayer.isDead && (
                <Image
                  pointerEvents="none"
                  source={getOrbSkin(game.joinPlayer.orbSkinId).orbImage}
                  contentFit="contain"
                  style={[
                    styles.orbCompanion,
                    {
                      left:
                        getOrbPosition(game.joinPlayer, ghostAnimationTime).x -
                        10,
                      top:
                        getOrbPosition(game.joinPlayer, ghostAnimationTime).y -
                        10,
                      transform: [
                        {
                          scaleX: getOrbScaleX(game.joinPlayer),
                        },
                        { scale: ENTITY_VISUAL_SCALE },
                      ],
                    },
                  ]}
                />
              )}
              {game.joinPlayer.buddyId && !game.joinPlayer.isDead && (
                <Image
                  pointerEvents="none"
                  source={getBuddy(game.joinPlayer.buddyId)?.source}
                  contentFit="contain"
                  style={[
                    styles.buddyCompanion,
                    {
                      left:
                        getBuddyPosition(game.joinPlayer, ghostAnimationTime)
                          .x - 12,
                      top:
                        getBuddyPosition(game.joinPlayer, ghostAnimationTime)
                          .y - 12,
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
                />
              )}
              <PlayerAfterimages player={game.joinPlayer} />
              <View
                style={[
                  styles.player,
                  {
                    left: game.joinPlayer.x - game.joinPlayer.radius * 1.3,
                    top: game.joinPlayer.y - game.joinPlayer.radius * 1.3,
                    width: game.joinPlayer.radius * 2.6,
                    height: game.joinPlayer.radius * 2.6,
                    shadowColor: game.joinPlayer.skinColor,
                    opacity: game.joinPlayer.isDead ? 0.45 : 1,
                  },
                ]}
              >
                {isLocalMultiplayer && (
                  <PlayerBuffIndicators player={game.joinPlayer} />
                )}
                {isPlayerWeaponBehindSprite(game.joinPlayer) && (
                  <PlayerWeapon player={game.joinPlayer} />
                )}
                <PlayerSprite
                  hero={game.joinPlayer.hero}
                  row={getPlayerSpriteRow(game.joinPlayer)}
                  displaySize={game.joinPlayer.radius * 2.6}
                  fallbackScaleX={
                    game.joinPlayer.visualFacing > 0 ? -1 : 1
                  }
                  style={
                    game.joinPlayer.hitFlashTimer > 0 &&
                    Math.floor(game.joinPlayer.hitFlashTimer * 24) % 2 === 0
                      ? styles.playerHitFlash
                      : undefined
                  }
                />
                {!isPlayerWeaponBehindSprite(game.joinPlayer) && (
                  <PlayerWeapon player={game.joinPlayer} />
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
              </View>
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
                },
              ]}
            >
              {reviveCountdown}s
            </Text>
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
          localRoleLabel={localRoleLabel}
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
                HOST ·{" "}
                {hostAddressesToShare[0]?.address ??
                  hostIpAddress ??
                  "IP unavailable"}
                {hostAddressesToShare[0]?.address || hostIpAddress
                  ? ":8765"
                  : ""}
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
          selectedWeapon={selectedWeapon}
          currentBulletImage={currentBulletImage}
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
          opacity={getWarpFadeOpacity(game.warpTransitionTimer)}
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
    fontWeight: "900",
    letterSpacing: 1.5,
    textTransform: "uppercase",
  },
  lobbySubtitle: {
    color: "#bbf7d0",
    fontSize: 13,
    fontWeight: "600",
    marginTop: 4,
    textAlign: "center",
  },
  lobbyHostAddress: {
    alignItems: "center",
    marginTop: 4,
  },
  lobbyAddressText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "900",
    letterSpacing: 0.5,
    marginTop: 4,
    textAlign: "center",
  },
  lobbyAddressHint: {
    color: "#bbf7d0",
    fontSize: 11,
    fontWeight: "600",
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
    fontWeight: "900",
    letterSpacing: 1.2,
    marginBottom: 2,
  },
  lobbyEmptyText: {
    color: "#cbd5e1",
    fontSize: 14,
    paddingVertical: 10,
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
    fontWeight: "800",
  },
  lobbyPlayerRole: {
    color: "#86efac",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1,
    marginTop: 2,
    textTransform: "uppercase",
  },
  lobbyPlayerStatus: {
    color: "#86efac",
    fontSize: 10,
    fontWeight: "800",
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
    fontWeight: "900",
    letterSpacing: 1.3,
  },
  lobbyWaitingText: {
    color: "#d1d5db",
    fontSize: 13,
    fontWeight: "600",
    marginTop: 18,
    textAlign: "center",
  },
  arenaBackground: {
    position: "absolute",
    left: 0,
    top: 0,
    width: ARENA_WIDTH,
    height: ARENA_HEIGHT,
    zIndex: 0,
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
    height: 4,
  },
  arenaFenceRight: {
    left: ARENA_WIDTH - ARENA_FENCE_PADDING - 4,
    top: ARENA_FENCE_PADDING,
    width: 4,
    height: ARENA_HEIGHT - ARENA_FENCE_PADDING * 2,
  },
  arenaFenceBottom: {
    left: ARENA_FENCE_PADDING,
    top: ARENA_HEIGHT - ARENA_FENCE_PADDING - 4,
    width: ARENA_WIDTH - ARENA_FENCE_PADDING * 2,
    height: 4,
  },
  arenaFenceLeft: {
    left: ARENA_FENCE_PADDING,
    top: ARENA_FENCE_PADDING,
    width: 4,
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
    fontWeight: "900",
    letterSpacing: 0.6,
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
    fontWeight: "900",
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
    fontWeight: "800",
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
    fontWeight: "900",
    letterSpacing: 0.4,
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
    fontWeight: "600",
  },
  playerStatsPopupValue: {
    color: "#fff",
    fontSize: 8,
    fontWeight: "800",
  },
  playerStatsPopupValues: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  playerStatsPopupBonus: {
    color: "#facc15",
    fontSize: 8,
    fontWeight: "900",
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
    fontWeight: "900",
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
    fontWeight: "900",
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
    fontWeight: "900",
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
    fontWeight: "900",
    letterSpacing: 0.3,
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
    fontWeight: "900",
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
    fontWeight: "900",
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
  hudRightStack: {
    position: "absolute",
    top: 56,
    right: "5%",
    alignItems: "flex-end",
  },
  hudText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "900",
    textShadowColor: "rgba(0, 0, 0, 0.8)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  hudEnemyText: {
    marginLeft: 14,
    fontSize: 12,
  },
  localMultiplayerBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: "rgba(22, 39, 36, 0.87)",
    borderWidth: 1,
    borderColor: "rgba(125, 211, 252, 0.9)",
  },
  localMultiplayerBadgeText: {
    color: "#dff7ff",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.6,
    textTransform: "uppercase",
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
    fontWeight: "800",
    letterSpacing: 0.4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: "rgba(7, 15, 13, 0.72)",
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
    fontWeight: "900",
    marginBottom: 4,
    letterSpacing: 1.2,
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
    fontWeight: "900",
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
    fontWeight: "900",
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
    fontWeight: "900",
    lineHeight: 30,
    textShadowColor: "#ef4444",
    textShadowRadius: 8,
    transform: [{ scale: ENTITY_VISUAL_SCALE }],
  },
  bossAddsWarningLabel: {
    color: "#fee2e2",
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 0.8,
    transform: [{ scale: ENTITY_VISUAL_SCALE }],
  },
  bossWarningEyebrow: {
    color: "#fecdd3",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 2,
    transform: [{ scale: ENTITY_VISUAL_SCALE }],
  },
  bossWarningTitle: {
    marginTop: 4,
    color: "#fff",
    fontSize: 30,
    fontWeight: "900",
    letterSpacing: 1.5,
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
    fontWeight: "900",
    letterSpacing: 1,
    textAlign: "center",
    transform: [{ scale: ENTITY_VISUAL_SCALE }],
  },
  bossWarningCountdown: {
    marginTop: 2,
    color: "#fff",
    fontSize: 42,
    fontWeight: "900",
    textShadowColor: "rgba(0, 0, 0, 0.9)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
    transform: [{ scale: ENTITY_VISUAL_SCALE }],
  },
  bossWarningHint: {
    color: "#ffe4e6",
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 2,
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
    fontWeight: "900",
    letterSpacing: 1.2,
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
    fontWeight: "900",
    letterSpacing: 0.2,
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
    fontWeight: "900",
    lineHeight: 10,
    textAlign: "center",
  },
  enemyHealthBarOuter: {
    position: "absolute",
    height: 8,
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
    fontWeight: "500",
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
  criticalDamageNumber: {
    color: "#facc15",
    fontWeight: "900",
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
    fontWeight: "900",
    letterSpacing: 1.8,
    textAlign: "center",
  },
  powerUpTitle: {
    marginTop: 2,
    color: "#fff",
    fontSize: 20,
    fontWeight: "900",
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
    fontWeight: "900",
    textAlign: "center",
  },
  powerUpCardTitle: {
    marginTop: 1,
    color: "#fff",
    fontSize: 12,
    fontWeight: "900",
  },
  powerUpCardBonus: {
    marginTop: 1,
    color: "#86efac",
    fontSize: 9,
    fontWeight: "900",
  },
  powerUpPreviewLabel: {
    position: "absolute",
    top: 6,
    right: 6,
    color: "#bbf7d0",
    fontSize: 6,
    fontWeight: "900",
    letterSpacing: 0.7,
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
    fontWeight: "900",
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
    fontWeight: "800",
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
    fontWeight: "700",
  },
  powerUpCardStatCurrent: {
    width: 91,
    color: "#e2e8f0",
    fontSize: 7,
    fontWeight: "700",
    textAlign: "right",
  },
  powerUpStatBonus: {
    width: 34,
    color: "#84cc16",
    fontSize: 7,
    fontWeight: "900",
    textAlign: "right",
  },
  powerUpStatBonusEmpty: {
    color: "#64746a",
    fontWeight: "500",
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
    fontWeight: "900",
    letterSpacing: 0.8,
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
    fontWeight: "900",
    letterSpacing: 2,
    textAlign: "center",
    textShadowColor: "rgba(0, 0, 0, 0.95)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  warpTransitionCountdown: {
    marginTop: 10,
    color: "#ffffff",
    fontSize: 48,
    fontWeight: "900",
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
    fontWeight: "900",
    letterSpacing: 0.5,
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
    fontWeight: "800",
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
    fontWeight: "900",
    letterSpacing: 0.7,
  },
  reviveHelpText: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: "rgba(127, 29, 29, 0.95)",
    color: "#fff",
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 0.6,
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
    fontWeight: "800",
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
    fontWeight: "800",
  },
  doubleRewardsMessage: {
    marginTop: 8,
    fontSize: 13,
    fontWeight: "700",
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
    fontWeight: "800",
    fontSize: 16,
  },
  menuButtonText: {
    color: "#dbeafe",
    fontWeight: "800",
    fontSize: 16,
  },
  restartText: {
    color: "#052e16",
    fontWeight: "800",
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
  actionTopRow: {
    ...StyleSheet.absoluteFill,
  },
  fireButtonFrame: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
    width: 84,
    height: 84,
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
  fireButton: {
    position: "relative",
    width: 84,
    height: 84,
    justifyContent: "center",
    alignItems: "center",
  },
  fireButtonBackgroundIcon: {
    opacity: 0.55,
    position: "absolute",
    width: "70%",
    height: "70%",
    alignSelf: "center",
    zIndex: 1,
  },
  fireButtonLabel: {
    zIndex: 1,
    textShadowColor: "rgba(0, 0, 0, 0.8)",
    textShadowRadius: 3,
    position: "absolute",
    alignSelf: "center",
  },
  buttonText: {
    color: "#fff",
    fontWeight: "800",
    fontSize: 14,
    letterSpacing: 0.5,
    textAlign: "center",
  },
  grenadeFireButtonText: {
    fontSize: 10,
    lineHeight: 12,
  },
  secondaryRow: {
    ...StyleSheet.absoluteFill,
  },
  secondaryButton: {
    position: "relative",
    borderRadius: 999,
    paddingHorizontal: 3,
    paddingVertical: 3,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryButtonText: {
    color: "#dcfce7",
    fontSize: 11,
    fontWeight: "700",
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
  gunButtonIcon: {
    position: "absolute",
    width: "60%",
    height: "60%",
    alignSelf: "center",
    zIndex: 1,
  },
  actionCircleButton: {
    width: 60,
    height: 60,
  },
  grenadeButtonIcon: {
    position: "absolute",
    width: "65%",
    height: "65%",
    alignSelf: "center",
    zIndex: 1,
  },
  healButtonIcon: {
    position: "absolute",
    width: "65%",
    height: "65%",
    alignSelf: "center",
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
    fontWeight: "900",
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
    overflow: "hidden",
  },
  autoFireButton: {
    position: "relative",
    width: 56,
    height: 56,
    justifyContent: "center",
    overflow: "hidden",
  },
  autoFireButtonEnabled: {
    borderWidth: 2,
    borderColor: "#bef264",
    backgroundColor: "rgba(54, 83, 20, 0.72)",
  },
  autoFireTargetIcon: {
    position: "absolute",
    top: 5,
    color: "#ecfccb",
    fontSize: 24,
    fontWeight: "900",
    lineHeight: 26,
    textAlign: "center",
    zIndex: 2,
  },
  autoFireLabel: {
    position: "absolute",
    bottom: 7,
    color: "#fff",
    fontSize: 7,
    fontWeight: "900",
    letterSpacing: 0.5,
    textAlign: "center",
    zIndex: 2,
  },
  dashButtonDisabled: {
    opacity: 0.2,
  },
  dashCooldownText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "900",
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
  dashReadyIcon: {
    position: "absolute",
    width: "65%",
    height: "65%",
    alignSelf: "center",
    zIndex: 1,
  },
  dashCooldownFillTrack: {
    ...StyleSheet.absoluteFill,
    overflow: "hidden",
  },
  dashCooldownFill: {
    height: "100%",
    backgroundColor: "rgba(148, 163, 184, 0.4)",
  },
});
