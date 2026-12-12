import { Text } from "@/components/ui/pixel-font";
import { ProfileBorderOverlay } from "@/components/ui/profile-border-overlay";
import {
  GestureSoundPressable,
  SoundPressable as Pressable,
} from "@/components/ui/sound-pressable";
import AnimatedSprite from "@/components/ui/sprite";
import {
  DEFAULT_PROFILE_BORDER,
  DEFAULT_PROFILE_PICTURE,
  PROFILE_PICTURES,
  getProfileBorder,
  getProfileBorderStyle,
  isProfilePictureId,
  type ProfilePictureId,
} from "@/constants/player-profile";
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  BOSS_ENTRANCE_DURATION,
  ENEMY_DEATH_FADE_DURATION,
  getArenaBossById,
  getEnemyFacing,
  isInsideArenaFence,
} from "@/game/character/enemy/enemy-system";
import {
  getTowerById,
  type TowerRecord,
} from "@/game/character/tower/tower-catalog";
import { getWeaponAssets } from "@/game/character/weapon/weapon-catalog";
import { getAfterimageTrail } from "@/game/modes/survival/survival-afterimages";
import {
  getActiveBuffs,
  type ActiveBuff,
} from "@/game/modes/survival/survival-combat";
import {
  ENTITY_VISUAL_SCALE,
  HIGH_DAMAGE_DURATION,
  RAPID_FIRE_DURATION,
  SPEED_BOOST_DURATION,
  getHeroExperienceRequired,
} from "@/game/modes/survival/survival-config";
import { getEntityDepthIndex } from "@/game/modes/survival/survival-math";
import type {
  GameState,
  PlayerState,
} from "@/game/modes/survival/survival-types";
import type { SurvivalUiStyles } from "@/game/modes/survival/survival-ui.types";
import type {
  LobbyPlayer,
  MultiplayerConnectionStatus,
} from "@/game/modes/survival/use-survival-multiplayer";
import {
  getEnemySpriteAssetSource,
  getRemoteAssetSource,
} from "@/services/assets";
import { Image } from "expo-image";
import { memo } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import {
  GestureDetector,
  usePanGesture,
  useTapGesture,
} from "react-native-gesture-handler";

type StatRow = { label: string; value: string; bonus: string };
type HudPlayer = {
  id: string;
  badge: string;
  role: "host" | "guest";
  player: PlayerState;
  profilePicture: ProfilePictureId;
  profileBorder: string;
};

const bossBackground = getRemoteAssetSource("game/arena/arena_1.png");
const playerHudBoxImage = getRemoteAssetSource("game/functions/box_3.png");
const scoreBoxImage = getRemoteAssetSource("game/functions/box_1.png");
const enemiesBoxImage = getRemoteAssetSource("game/functions/box_2.png");
const coinImage = getRemoteAssetSource("game/icons/coin_1.png");
const trophyImage = getRemoteAssetSource("game/icons/trophy_1.png");
const xpImage = getRemoteAssetSource("game/icons/xp_1.png");
const playIcon = getRemoteAssetSource("game/icons/play_1.png");
const homeIcon = getRemoteAssetSource("game/icons/home_1.png");
const watchAdsImage = getRemoteAssetSource("game/icons/watch_ads_1.png");
const burnStatusImage = getRemoteAssetSource("game/effects/burn_1.png");
const poisonStatusImage = getRemoteAssetSource("game/effects/poison_1.png");
const freezeStatusImage = getRemoteAssetSource("game/effects/freeze_1.png");
const slowStatusImage = getRemoteAssetSource("game/effects/lightning_1.png");

export function SurvivalLobbyScreen({
  styles,
  isHost,
  players,
  isLobbyClosed,
  connected,
  connectionStatus,
  name,
  role,
  localProfilePicture,
  localProfileBorder,
  roomCode,
  roomMessage,
  isReady,
  onStart,
  onToggleReady,
  onLeave,
}: {
  styles: SurvivalUiStyles;
  isHost: boolean;
  players: LobbyPlayer[];
  isLobbyClosed: boolean;
  connected: boolean;
  connectionStatus: MultiplayerConnectionStatus;
  name?: string;
  role: "host" | "join" | undefined;
  localProfilePicture: ProfilePictureId;
  localProfileBorder: string;
  roomCode: string;
  roomMessage: string;
  isReady: boolean;
  onStart: () => void;
  onToggleReady: () => void;
  onLeave: () => void;
}) {
  const displayedPlayers = players.length
    ? players
    : isHost
      ? [{ id: "host-placeholder", name: name ?? "Host", role: "host" }]
      : [];
  const hasGuest = players.some((player) => player.role !== "host");
  const hasHost = players.some((player) => player.role === "host");
  const guestIsReady = players.some(
    (player) => player.role !== "host" && player.ready,
  );
  const canStart =
    connected && !isLobbyClosed && hasGuest && guestIsReady;
  let lobbyStatus: string;
  if (isLobbyClosed) {
    lobbyStatus = "Lobby was closed by the host. Press Exit Lobby to confirm.";
  } else if (roomMessage) {
    lobbyStatus = roomMessage;
  } else if (connectionStatus === "connecting") {
    lobbyStatus = isHost ? "Creating online room..." : "Joining online room...";
  } else if (connectionStatus === "disconnected") {
    lobbyStatus = "Connection lost. Leave the match and reconnect.";
  } else if (isHost) {
    lobbyStatus = hasGuest
      ? guestIsReady
        ? "Player 2 is ready. You can start the game."
        : "Player 2 connected. Waiting for them to get ready."
      : "Lobby open. Waiting for Player 2.";
  } else {
    lobbyStatus = hasHost
      ? isReady
        ? "Ready. Waiting for the host to start."
        : "Connected to host. Mark ready when you are ready."
      : "Connected. Waiting for lobby details.";
  }

  return (
    <View style={styles.container}>
      <Image
        source={bossBackground}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        pointerEvents="none"
      />
      <View style={styles.lobbyScreen}>
        <Text style={styles.lobbyTitle}>Match Lobby</Text>
        <View style={styles.lobbyHostAddress}>
          <Text style={styles.lobbySubtitle}>
            {isHost
              ? "Share this room key with Player 2:"
              : "Room key for this lobby:"}
          </Text>
          <Text selectable style={styles.lobbyAddressText}>
            {roomCode || "Generating…"}
          </Text>
          {isHost && (
            <Text style={styles.lobbyAddressHint}>
              Enter this key to join from any network.
            </Text>
          )}
        </View>

        <View style={styles.lobbyPlayerList}>
          <Text style={styles.lobbySectionTitle}>
            PLAYERS · {displayedPlayers.length}/2
          </Text>
          <Text
            style={[
              styles.lobbyConnectionStatus,
              (connectionStatus === "disconnected" || isLobbyClosed) &&
                styles.lobbyConnectionLostText,
            ]}
          >
            {lobbyStatus}
          </Text>
          {displayedPlayers.map((player) => {
            const playerRole = player.role === "host" ? "host" : "guest";
            const isLocalProfile =
              (role === "host" && playerRole === "host") ||
              (role === "join" && playerRole === "guest");
            const picture = isProfilePictureId(player.profilePicture)
              ? player.profilePicture
              : isLocalProfile
                ? localProfilePicture
                : DEFAULT_PROFILE_PICTURE;
            const border = player.profileBorder
              ? getProfileBorder(player.profileBorder).id
              : isLocalProfile
                ? localProfileBorder
                : DEFAULT_PROFILE_BORDER;

            return (
              <View key={player.id} style={styles.lobbyPlayerRow}>
                <View
                  style={[
                    styles.lobbyPlayerAvatar,
                    getProfileBorderStyle(border),
                  ]}
                >
                  <Image
                    source={PROFILE_PICTURES[picture]}
                    style={styles.lobbyPlayerAvatarImage}
                    contentFit="cover"
                  />
                  <ProfileBorderOverlay borderId={border} />
                </View>
                <View style={styles.lobbyPlayerDetails}>
                  <Text style={styles.lobbyPlayerName}>
                    {player.name ?? "Player"}
                  </Text>
                  <Text style={styles.lobbyPlayerRole}>
                    {playerRole === "host" ? "HOST" : "PLAYER"}
                  </Text>
                </View>
                <Text style={styles.lobbyPlayerStatus}>
                  {player.ready || playerRole === "host" ? "READY" : "NOT READY"}
                </Text>
              </View>
            );
          })}
        </View>

        {isHost ? (
          <>
            <Pressable
              accessibilityRole="button"
              disabled={!canStart}
              onPress={onStart}
              style={({ pressed }) => [
                styles.lobbyStartButton,
                !canStart && styles.lobbyStartButtonDisabled,
                pressed && canStart && styles.lobbyStartButtonPressed,
              ]}
            >
              <Text style={styles.lobbyStartButtonText}>
                {canStart
                  ? "START GAME"
                  : connectionStatus === "disconnected"
                    ? "CONNECTION LOST"
                    : !connected
                      ? "CONNECTING..."
                      : hasGuest
                        ? "WAITING FOR READY"
                        : "WAITING FOR PLAYER"}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={onLeave}
              style={({ pressed }) => [
                styles.lobbyLeaveButton,
                pressed && styles.lobbyLeaveButtonPressed,
              ]}
            >
              <Text style={styles.lobbyLeaveButtonText}>EXIT LOBBY</Text>
            </Pressable>
          </>
        ) : (
          <>
            {!isLobbyClosed && (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{
                  disabled: !connected,
                  selected: isReady,
                }}
                disabled={!connected}
                onPress={onToggleReady}
                style={({ pressed }) => [
                  styles.lobbyStartButton,
                  !connected && styles.lobbyStartButtonDisabled,
                  pressed && connected && styles.lobbyStartButtonPressed,
                ]}
              >
                <Text style={styles.lobbyStartButtonText}>
                  {isReady ? "CANCEL READY" : "READY"}
                </Text>
              </Pressable>
            )}
            <Pressable
              accessibilityRole="button"
              onPress={onLeave}
              style={({ pressed }) => [
                styles.lobbyLeaveButton,
                pressed && styles.lobbyLeaveButtonPressed,
              ]}
            >
              <Text style={styles.lobbyLeaveButtonText}>
                {isLobbyClosed ? "EXIT LOBBY" : "LEAVE LOBBY"}
              </Text>
            </Pressable>
          </>
        )}
      </View>
    </View>
  );
}

export function ActiveBuffBadge({
  buff,
  styles,
  bootsImage,
  rapidFireImage,
  highDamageImage,
}: {
  buff: ActiveBuff;
  styles: SurvivalUiStyles;
  bootsImage: number | { uri: string };
  rapidFireImage: number | { uri: string };
  highDamageImage: number | { uri: string };
}) {
  const badgeStyle =
    buff.kind === "speed"
      ? styles.hudSpeedBoostBadge
      : buff.kind === "rapidFire"
        ? styles.hudRapidFireBuffBadge
        : styles.hudHighDamageBuffBadge;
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
  const remainingPercent = Math.min(
    100,
    Math.max(0, (buff.remaining / duration) * 100),
  );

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
            ? bootsImage
            : buff.kind === "rapidFire"
              ? rapidFireImage
              : highDamageImage
        }
        style={styles.hudActiveBuffIcon}
        contentFit="contain"
      />
    </View>
  );
}

function HudStatPanel({
  styles,
  label,
  boxImage,
  labelStyle,
}: {
  styles: SurvivalUiStyles;
  label: string;
  boxImage: number | { uri: string };
  labelStyle?: SurvivalUiStyles[string];
}) {
  return (
    <View style={styles.hudStatPanel}>
      <Image
        pointerEvents="none"
        source={boxImage}
        contentFit="fill"
        style={styles.hudStatPanelImage}
      />
      <Text style={[styles.hudText, labelStyle]}>{label}</Text>
    </View>
  );
}

export function SurvivalHud({
  styles,
  players,
  wave,
  score,
  enemiesRemaining,
  localMultiplayer,
  showConnectionLost,
  simultaneousGestures,
  statsPopupPlayerId,
  onToggleStats,
  onCloseStats,
  getStats,
  bootsImage,
  rapidFireImage,
  highDamageImage,
}: {
  styles: SurvivalUiStyles;
  players: HudPlayer[];
  wave: number;
  score: number;
  enemiesRemaining: number;
  localMultiplayer: boolean;
  showConnectionLost: boolean;
  simultaneousGestures: ReturnType<typeof usePanGesture>[];
  statsPopupPlayerId: PlayerState["id"] | null;
  onToggleStats: (playerId: PlayerState["id"]) => void;
  onCloseStats: () => void;
  getStats: (player: PlayerState) => StatRow[];
  bootsImage: number | { uri: string };
  rapidFireImage: number | { uri: string };
  highDamageImage: number | { uri: string };
}) {
  return (
    <View pointerEvents="box-none" style={styles.hud}>
      <View pointerEvents="box-none" style={styles.playerHudGroup}>
        {players.map(
          ({ id, badge, role, player, profilePicture, profileBorder }) => (
            <View
              key={id}
              pointerEvents="box-none"
              style={styles.playerHudPlayer}
            >
              <GestureSoundPressable
                accessibilityRole="button"
                accessibilityLabel={`View ${player.name}'s stats, level ${player.level}`}
                accessibilityState={{
                  expanded: statsPopupPlayerId === player.id,
                }}
                simultaneousWith={simultaneousGestures}
                onPress={() => onToggleStats(player.id)}
                hitSlop={4}
                style={styles.playerHudTouchable}
              >
                <View
                  pointerEvents="none"
                  style={[styles.playerHudCard, styles.playerHudCardCompact]}
                >
                  <Image
                    source={playerHudBoxImage}
                    contentFit="fill"
                    style={styles.playerHudCardImage}
                  />
                  <View style={styles.playerAvatarColumn}>
                    <View
                      style={[
                        styles.playerAvatarWrap,
                        styles.playerAvatarWrapCompact,
                        getProfileBorderStyle(profileBorder),
                      ]}
                    >
                      <View style={styles.playerAvatarBadge}>
                        <Text style={styles.playerAvatarBadgeText}>
                          {badge}
                        </Text>
                      </View>
                      <Image
                        source={PROFILE_PICTURES[profilePicture]}
                        style={[
                          styles.playerAvatarImage,
                          styles.playerAvatarImageCompact,
                        ]}
                        contentFit="cover"
                      />
                      <ProfileBorderOverlay borderId={profileBorder} />
                    </View>
                  </View>
                  <View
                    style={[
                      styles.playerHealthColumn,
                      styles.playerHealthColumnCompact,
                    ]}
                  >
                    <Text numberOfLines={1} style={styles.playerHudPlayerName}>
                      {player.name}
                    </Text>
                    <View style={styles.playerHealthBarRow}>
                      <View style={styles.playerHealthTrack}>
                        <View
                          style={[
                            styles.playerHealthFill,
                            {
                              width: `${Math.max(0, (player.health / player.maxHealth) * 100)}%`,
                              backgroundColor: "#ef4444",
                            },
                          ]}
                        />
                        <View style={styles.shine} />
                        <Text
                          pointerEvents="none"
                          style={styles.playerHealthValue}
                        >
                          {Math.max(0, Math.round(player.health))}/
                          {Math.round(player.maxHealth)}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.playerExperienceRow}>
                      <Text style={styles.playerLevelText}>
                        LV {player.level}
                      </Text>
                      <View style={styles.playerExperienceTrack}>
                        <View
                          style={[
                            styles.playerExperienceFill,
                            {
                              width: `${Math.min(
                                100,
                                Math.max(
                                  0,
                                  (player.experience /
                                    getHeroExperienceRequired(player.level)) *
                                    100,
                                ),
                              )}%`,
                            },
                          ]}
                        />
                      </View>
                    </View>
                  </View>
                  {localMultiplayer && role === "host" && (
                    <View
                      pointerEvents="none"
                      style={[
                        styles.playerHostBadge,
                        styles.playerHostBadgeFrame,
                      ]}
                    >
                      <Text
                        style={[
                          styles.playerHostBadgeText,
                          styles.playerHostCrown,
                        ]}
                      >
                        {"👑"}
                      </Text>
                    </View>
                  )}
                </View>
              </GestureSoundPressable>
              {statsPopupPlayerId === player.id && (
                <GestureSoundPressable
                  accessibilityRole="button"
                  accessibilityLabel={`Close ${player.name}'s stat details`}
                  simultaneousWith={simultaneousGestures}
                  onPress={onCloseStats}
                  style={styles.playerStatsPopup}
                >
                  <Text style={styles.playerStatsPopupTitle}>
                    {player.name.toUpperCase()} · STATS
                  </Text>
                  {getStats(player).map((stat) => (
                    <View key={stat.label} style={styles.playerStatsPopupRow}>
                      <Text style={styles.playerStatsPopupLabel}>
                        {stat.label}
                      </Text>
                      <View style={styles.playerStatsPopupValues}>
                        <Text style={styles.playerStatsPopupValue}>
                          {stat.value}
                        </Text>
                        {!!stat.bonus && (
                          <Text style={styles.playerStatsPopupBonus}>
                            {stat.bonus}
                          </Text>
                        )}
                      </View>
                    </View>
                  ))}
                </GestureSoundPressable>
              )}
            </View>
          ),
        )}
      </View>
      <View pointerEvents="box-none" style={styles.hudWaveStack}>
        <View pointerEvents="box-none" style={styles.hudWaveBanner}>
          <Text style={styles.hudWaveText}>{wave}</Text>
        </View>
      </View>
      <View pointerEvents="none" style={styles.hudActiveBuffs}>
        {players.map(({ id, badge, player }) => {
          const activeBuffs = getActiveBuffs(player);
          if (activeBuffs.length === 0) return null;

          return (
            <View key={id} style={styles.hudActiveBuffPlayerGroup}>
              {localMultiplayer && (
                <Text style={styles.hudActiveBuffPlayerLabel}>{badge}</Text>
              )}
              <View style={styles.hudActiveBuffsRow}>
                {activeBuffs.map((buff) => (
                  <ActiveBuffBadge
                    key={buff.kind}
                    buff={buff}
                    styles={styles}
                    bootsImage={bootsImage}
                    rapidFireImage={rapidFireImage}
                    highDamageImage={highDamageImage}
                  />
                ))}
              </View>
            </View>
          );
        })}
      </View>
      <View pointerEvents="box-none" style={styles.hudStatsStack}>
        <HudStatPanel
          styles={styles}
          label={`⭐ Score: ${score}`}
          boxImage={scoreBoxImage}
        />
        <HudStatPanel
          styles={styles}
          label={`💀 Enemies remaining: ${enemiesRemaining}`}
          boxImage={enemiesBoxImage}
          labelStyle={styles.hudEnemyText}
        />
      </View>
      {localMultiplayer && showConnectionLost && (
        <View
          pointerEvents="none"
          style={styles.multiplayerDisconnectedBanner}
        >
          <Text style={styles.multiplayerDisconnectedBannerText}>
            MULTIPLAYER CONNECTION LOST
          </Text>
        </View>
      )}
    </View>
  );
}

export function SurvivalGameOverOverlay({
  styles,
  paused,
  score,
  earnedCoins,
  earnedXp,
  doubled,
  doubling,
  rewardMessage,
  rewardStatus,
  onResume,
  onMenu,
  onGiveUp,
  onRetry,
  onDoubleRewards,
}: {
  styles: SurvivalUiStyles;
  paused: boolean;
  score: number;
  earnedCoins: number;
  earnedXp: number;
  doubled: boolean;
  doubling: boolean;
  rewardMessage: string;
  rewardStatus: "loading" | "success" | "error" | null;
  onResume: () => void;
  onMenu: () => void;
  onGiveUp: () => void;
  onRetry: () => void;
  onDoubleRewards: () => void;
}) {
  return (
    <View style={styles.overlay}>
      <Text style={styles.overlayTitle}>
        {paused ? "Paused" : "Garden Overrun"}
      </Text>
      {!paused && (
        <GameOverStat
          styles={styles}
          icon={trophyImage}
          label="Final score"
          value={score}
        />
      )}
      {!paused && earnedCoins > 0 && (
        <GameOverStat
          styles={styles}
          icon={coinImage}
          label="Coins earned"
          value={earnedCoins}
        />
      )}
      {!paused && earnedXp > 0 && (
        <GameOverStat
          styles={styles}
          icon={xpImage}
          label="XP earned"
          value={earnedXp}
        />
      )}
      {paused ? (
        <View style={styles.overlayActions}>
          <Pressable
            style={styles.restartButton}
            onPress={onResume}
            accessibilityRole="button"
            accessibilityLabel="Resume"
          >
            <Image
              source={playIcon}
              style={styles.topActionIcon}
              contentFit="contain"
            />
          </Pressable>
          <Pressable
            style={styles.menuButton}
            onPress={onMenu}
            accessibilityRole="button"
            accessibilityLabel="Menu"
          >
            <Image
              source={homeIcon}
              style={styles.topActionIcon}
              contentFit="contain"
            />
          </Pressable>
          <Pressable
            style={styles.giveUpButton}
            onPress={onGiveUp}
            accessibilityRole="button"
            accessibilityLabel="Give up and end the game"
          >
            <Text style={styles.giveUpButtonText}>Give Up</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.overlayActions}>
          {(earnedCoins > 0 || earnedXp > 0) && !doubled && (
            <Pressable
              style={styles.doubleRewardsButton}
              onPress={onDoubleRewards}
              disabled={doubling}
              accessibilityRole="button"
              accessibilityLabel="Watch an ad to double Garden Overrun rewards"
              accessibilityState={{ disabled: doubling }}
            >
              {doubling ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Image
                  source={watchAdsImage}
                  style={styles.doubleRewardsIcon}
                  contentFit="contain"
                />
              )}
              <Text style={styles.doubleRewardsButtonText}>
                {doubling ? "Loading ad…" : "Double rewards"}
              </Text>
            </Pressable>
          )}
          <Pressable style={styles.restartButton} onPress={onRetry}>
            <Text style={styles.restartText}>Retry</Text>
          </Pressable>
          <Pressable
            style={styles.menuButton}
            onPress={onMenu}
            accessibilityRole="button"
            accessibilityLabel="Menu"
          >
            <Image
              source={homeIcon}
              style={styles.topActionIcon}
              contentFit="contain"
            />
          </Pressable>
        </View>
      )}
      {!paused && !!rewardMessage && (
        <Text
          style={[
            styles.doubleRewardsMessage,
            rewardStatus === "success"
              ? styles.doubleRewardsMessageSuccess
              : rewardStatus === "loading"
                ? styles.doubleRewardsMessageLoading
                : styles.doubleRewardsMessageError,
          ]}
        >
          {rewardMessage}
        </Text>
      )}
    </View>
  );
}

function GameOverStat({
  styles,
  icon,
  label,
  value,
}: {
  styles: SurvivalUiStyles;
  icon: number | { uri: string };
  label: string;
  value: number;
}) {
  return (
    <View
      accessible
      accessibilityLabel={`${value} ${label.toLowerCase()}`}
      style={styles.gameOverStat}
    >
      <Image
        source={icon}
        contentFit="contain"
        style={styles.gameOverStatIcon}
        accessibilityLabel={label}
      />
      <Text style={styles.overlayText}>{value}</Text>
    </View>
  );
}

export const SurvivalEnemyLayer = memo(function SurvivalEnemyLayer({
  styles,
  game,
  animationTime,
}: {
  styles: SurvivalUiStyles;
  game: GameState;
  animationTime: number;
}) {
  return (
    <>
      {game.enemies.map((enemy) => {
        const bossConfig = getArenaBossById(enemy.arenaBossId);
        const isArenaBoss = !!bossConfig;
        const entranceElapsed = BOSS_ENTRANCE_DURATION - game.bossPhaseTimer;
        const entranceRotation =
          game.bossPhase === "entrance" && isArenaBoss
            ? Math.sin(entranceElapsed * 22) * 0.1
            : 0;
        const targets = [game.player, game.joinPlayer].filter(
          (candidate): candidate is PlayerState => !!candidate,
        );
        const target = enemy.isTowerHunter && game.towers.length > 0
          ? game.towers.reduce((closest, candidate) =>
              Math.hypot(candidate.x - enemy.x, candidate.y - enemy.y) <
              Math.hypot(closest.x - enemy.x, closest.y - enemy.y)
                ? candidate
                : closest,
            )
          : targets.reduce<PlayerState | null>(
              (closest, candidate) => {
                if (!closest) return candidate;
                return Math.hypot(
                  candidate.x - enemy.x,
                  candidate.y - enemy.y,
                ) <
                  Math.hypot(closest.x - enemy.x, closest.y - enemy.y)
                  ? candidate
                  : closest;
              },
              null,
            );
        const enemyFacing = getEnemyFacing(enemy, target);
        const isFenceInvulnerable =
          !isInsideArenaFence(enemy, enemy.radius);
        const isFenceFlickering =
          isFenceInvulnerable && Math.floor(animationTime * 24) % 2 === 0;
        const isTowerHunter = !!enemy.isTowerHunter;
        const isElite = (enemy.isBoss || isTowerHunter) && !isArenaBoss;
        const healthBarWidth = isArenaBoss ? 116 : 44;
        const healthBarHeight = isArenaBoss ? 0 : 10;
        const healthBarLowerOffset = isArenaBoss ? 14 : isElite ? 8 : 0;
        const enemyVerticalOffset = isArenaBoss ? 21 : isElite ? 15 : 0;
        const healthBarLeft = Math.min(
          ARENA_WIDTH - healthBarWidth - 2,
          Math.max(2, enemy.x - healthBarWidth / 2),
        );
        const healthBarTop = Math.min(
          ARENA_HEIGHT - healthBarHeight - 2,
          Math.max(
            2,
            enemy.y -
              (enemy.radius + healthBarHeight + 8) * ENTITY_VISUAL_SCALE +
              healthBarLowerOffset * ENTITY_VISUAL_SCALE,
          ),
        );
        const healthBarVisualLeft =
          healthBarLeft +
          (healthBarWidth * (1 - ENTITY_VISUAL_SCALE)) / 2;
        const healthBarVisualTop =
          healthBarTop + (8 * (1 - ENTITY_VISUAL_SCALE)) / 2;
        const isHitFlashOn =
          (enemy.hitFlashTimer ?? 0) > 0 &&
          Math.floor((enemy.hitFlashTimer ?? 0) * 24) % 2 === 0;
        const isBurning = (enemy.statusEffects?.burn?.remaining ?? 0) > 0;
        const isPoisoned = (enemy.statusEffects?.poison?.remaining ?? 0) > 0;
        const isFrozen = (enemy.statusEffects?.freeze?.remaining ?? 0) > 0;
        const isSlowed = (enemy.statusEffects?.slow?.remaining ?? 0) > 0;
        const statusFlickerOn =
          Math.floor(animationTime * 12 + enemy.id) % 2 === 0;
        const showStatusMask =
          isFrozen ||
          (statusFlickerOn && (isBurning || isPoisoned || isSlowed));
        const statusMaskStyle = showStatusMask
          ? [
              styles.enemyStatusLowOpacity,
              isFrozen && styles.enemyFreezeStatus,
              !isFrozen &&
                isBurning &&
                statusFlickerOn &&
                styles.enemyBurnStatus,
              !isFrozen &&
                isPoisoned &&
                statusFlickerOn &&
                styles.enemyPoisonStatus,
              !isFrozen &&
                isSlowed &&
                statusFlickerOn &&
                styles.enemySlowStatus,
            ]
          : undefined;
        const statusBadges = [
          { id: "burn", active: isBurning, source: burnStatusImage },
          { id: "poison", active: isPoisoned, source: poisonStatusImage },
          { id: "freeze", active: isFrozen, source: freezeStatusImage },
          { id: "slow", active: isSlowed, source: slowStatusImage },
        ].filter((badge) => badge.active);
        const dashDirection =
          isArenaBoss &&
          game.bossAttackPhase === "dash" &&
          game.bossDashDirection
            ? game.bossDashDirection
            : null;
        const afterimages = dashDirection
          ? getAfterimageTrail(enemy, dashDirection, enemy.radius, "dash")
          : [];
        return (
          <View
            key={enemy.id}
            style={{
              zIndex: getEntityDepthIndex(enemy.y, enemy.radius),
            }}
          >
            {afterimages.map((afterimage, index) => (
              <View
                key={`${enemy.id}-afterimage-${index}`}
                pointerEvents="none"
                style={[
                  styles.enemy,
                  {
                    left: afterimage.x - enemy.radius,
                    top:
                      afterimage.y -
                      enemy.radius -
                      enemyVerticalOffset * ENTITY_VISUAL_SCALE,
                    width: enemy.radius * 2,
                    height: enemy.radius * 2,
                    opacity: afterimage.opacity,
                    transform: [
                      { rotate: `${entranceRotation}rad` },
                      { scale: ENTITY_VISUAL_SCALE },
                    ],
                  },
                ]}
              >
                <AnimatedSprite
                  source={getEnemySpriteAssetSource(enemy.imageAsset)}
                  totalFrames={8}
                  totalRows={3}
                  frameSize={64}
                  facing={enemyFacing}
                  animationSpeed={120}
                  displaySize={enemy.radius * 2}
                  overlayStyles={
                    isTowerHunter ? [styles.towerHunterPurpleMask] : undefined
                  }
                />
              </View>
            ))}
            <View
              style={[
                styles.enemyHealthBarOuter,
                {
                  left: healthBarLeft,
                  top: healthBarTop,
                  width: healthBarWidth,
                  transform: [{ scale: ENTITY_VISUAL_SCALE }],
                },
              ]}
            >
              <View
                style={[
                  styles.enemyHealthBarInner,
                  isArenaBoss && styles.arenaBossHealthFill,
                  isElite && !isTowerHunter && styles.eliteEnemyHealthFill,
                  isTowerHunter && styles.towerHunterHealthFill,
                  {
                    width: `${Math.max(0, (enemy.health / enemy.maxHealth) * 100)}%`,
                  },
                ]}
              />
              <View style={styles.shine} />
              <Text style={styles.enemyHealthText}>
                {isArenaBoss ? bossConfig.name : ""}
              </Text>
            </View>
            {statusBadges.map((badge, index) => (
              <Image
                key={`${enemy.id}-${badge.id}-badge`}
                pointerEvents="none"
                source={badge.source}
                contentFit="contain"
                style={{
                  position: "absolute",
                  left: healthBarVisualLeft + index * 7,
                  top: Math.max(0, healthBarVisualTop - 6),
                  width: 6,
                  height: 6,
                  zIndex: 8,
                }}
              />
            ))}
            <View
              style={[
                styles.enemy,
                isArenaBoss && styles.arenaBossEnemy,
                {
                  left: enemy.x - enemy.radius,
                  top:
                    enemy.y -
                    enemy.radius -
                    enemyVerticalOffset * ENTITY_VISUAL_SCALE,
                  width: enemy.radius * 2,
                  height: enemy.radius * 2,
                  transform: [
                    { rotate: `${entranceRotation}rad` },
                    { scale: ENTITY_VISUAL_SCALE },
                  ],
                },
              ]}
            >
              <AnimatedSprite
                source={getEnemySpriteAssetSource(enemy.imageAsset)}
                totalFrames={8}
                totalRows={3}
                frameSize={64}
                facing={enemyFacing}
                animationSpeed={120}
                displaySize={enemy.radius * 2}
                style={[
                  isHitFlashOn &&
                    !isFenceInvulnerable &&
                    styles.enemyHitFlash,
                  isFenceFlickering && styles.enemyFenceFlicker,
                ]}
                overlayStyles={[
                  isTowerHunter ? styles.towerHunterPurpleMask : undefined,
                  statusMaskStyle,
                ]}
              />
              {(enemy.bulletImpactTimer ?? 0) > 0 && (
                <Image
                  pointerEvents="none"
                  source={getWeaponAssets(enemy.bulletImpactWeaponId).impactImage}
                  contentFit="contain"
                  style={[
                    styles.enemyImpact,
                    {
                      opacity: Math.min(
                        1,
                        Math.max(0, (enemy.bulletImpactTimer ?? 0) / 0.2),
                      ),
                    },
                  ]}
                />
              )}
            </View>
          </View>
        );
      })}
      {game.enemyDeathEffects.map((effect) => (
        <View
          key={effect.id}
          style={[
            styles.enemyDeathSprite,
            {
              left: effect.x - effect.radius,
              top: effect.y - effect.radius,
              width: effect.radius * 2,
              height: effect.radius * 2,
              opacity: effect.life / ENEMY_DEATH_FADE_DURATION,
              zIndex: getEntityDepthIndex(effect.y, effect.radius),
              transform: [{ scale: ENTITY_VISUAL_SCALE }],
            },
          ]}
        >
          <AnimatedSprite
            source={getEnemySpriteAssetSource(effect.imageAsset)}
            totalFrames={8}
            totalRows={3}
            frameSize={64}
            facing={2}
            animationSpeed={120 }
            displaySize={effect.radius * 2}
          />
        </View>
      ))}
    </>
  );
}, (previous, next) => {
  const previousGame = previous.game;
  const nextGame = next.game;
  // Player coordinates are predicted locally more frequently than enemy snapshots.
  return (
    previous.styles === next.styles &&
    previousGame.enemies === nextGame.enemies &&
    previousGame.enemyDeathEffects === nextGame.enemyDeathEffects &&
    previousGame.towers === nextGame.towers &&
    previousGame.bossPhase === nextGame.bossPhase &&
    previousGame.bossPhaseTimer === nextGame.bossPhaseTimer &&
    previousGame.bossAttackPhase === nextGame.bossAttackPhase &&
    previousGame.bossDashDirection === nextGame.bossDashDirection &&
    Math.floor(previous.animationTime * 8) ===
      Math.floor(next.animationTime * 8)
  );
});

type ControlId =
  | "joystick"
  | "fire"
  | "gun"
  | "grenade"
  | "tower1"
  | "tower2"
  | "heal"
  | "dash"
  | "autoFire"
  | "towerActionCancel";

export function SurvivalControlPanel({
  styles,
  active,
  revivePanel,
  player,
  joystick,
  fireAimJoystick,
  selectedWeapon,
  equippedTowerIds,
  placedTowerSlots,
  retrievableTowerSlots,
  towerCooldowns,
  towerSlotDetails,
  towerActionActive,
  selectedTowerSlot,
  carriedTower,
  currentBulletImage,
  gestures,
  controlPositionStyle,
  onSelectWeapon,
  onTowerSlotPress,
  onToggleRevive,
  isReviving,
  reviveCountdown,
  nearbyPlayerName,
  autoFireEnabled,
}: {
  styles: SurvivalUiStyles;
  active: boolean;
  revivePanel: boolean;
  player: PlayerState;
  joystick: { x: number; y: number };
  fireAimJoystick: { x: number; y: number; active: boolean };
  selectedWeapon: "gun" | "grenade";
  equippedTowerIds: string[];
  placedTowerSlots: number[];
  retrievableTowerSlots: number[];
  towerCooldowns: number[];
  towerSlotDetails: {
    status: string;
    healthRatio: number;
    shieldRatio: number | null;
  }[];
  towerActionActive: boolean;
  selectedTowerSlot: number | null;
  carriedTower?: TowerRecord;
  currentBulletImage: number | { uri: string };
  gestures: {
    joystick: ReturnType<typeof usePanGesture>;
    fire: ReturnType<typeof usePanGesture>;
    gun: ReturnType<typeof useTapGesture>;
    grenade: ReturnType<typeof useTapGesture>;
    heal: ReturnType<typeof useTapGesture>;
    dash: ReturnType<typeof useTapGesture>;
    autoFire: ReturnType<typeof useTapGesture>;
  };
  controlPositionStyle: (
    controlId: ControlId,
    width: number,
    height: number,
  ) => object;
  onSelectWeapon: (weapon: "gun" | "grenade") => void;
  onTowerSlotPress: (slot: number) => void;
  onToggleRevive: () => void;
  isReviving: boolean;
  reviveCountdown: number;
  nearbyPlayerName?: string;
  autoFireEnabled: boolean;
}) {
  return (
    <>
      {active && (
        <View pointerEvents="box-none" style={styles.controls}>
          <View
            style={[
              styles.joystickControl,
              controlPositionStyle("joystick", 90, 90),
            ]}
          >
            <GestureDetector gesture={gestures.joystick}>
              <View style={styles.joystickPad}>
                <Image
                  source={getRemoteAssetSource("game/icons/joystick_1.png")}
                  contentFit="fill"
                  style={[
                    styles.joystickStick,
                    {
                      transform: [
                        { translateX: joystick.x * 20 },
                        { translateY: joystick.y * 20 },
                      ],
                    },
                  ]}
                />
              </View>
            </GestureDetector>
          </View>
          <View pointerEvents="box-none" style={styles.actionStack}>
            <View pointerEvents="box-none" style={styles.actionTopRow}>
              <GestureDetector gesture={gestures.fire}>
                <View
                  style={[
                    styles.fireAimJoystickFrame,
                    controlPositionStyle("fire", 84, 84),
                  ]}
                >
                  <View
                    accessible
                    accessibilityRole="button"
                    accessibilityLabel={
                      carriedTower
                        ? "Aim and place tower"
                        : selectedWeapon === "gun"
                          ? "Aim and fire"
                          : "Aim and throw grenade"
                    }
                    style={[
                      styles.fireAimJoystickPad,
                      fireAimJoystick.active && styles.fireAimJoystickActive,
                    ]}
                  >
                    <Image
                      source={getRemoteAssetSource("game/icons/joystick_1.png")}
                      contentFit="fill"
                      style={[
                        styles.fireAimJoystickStick,
                        {
                          transform: [
                            { translateX: fireAimJoystick.x },
                            { translateY: fireAimJoystick.y },
                          ],
                        },
                      ]}
                    />
                    <Image
                      pointerEvents="none"
                      source={
                        carriedTower
                          ? carriedTower.towerImage
                          : selectedWeapon === "gun"
                            ? currentBulletImage
                            : getRemoteAssetSource("game/icons/bomb_1.png")
                      }
                      contentFit="contain"
                      style={styles.fireAimJoystickIcon}
                    />
                    <Text
                      pointerEvents="none"
                      style={[
                        styles.buttonText,
                        styles.fireAimJoystickLabel,
                        !carriedTower &&
                          selectedWeapon === "grenade" &&
                          styles.grenadeFireButtonText,
                        carriedTower && styles.towerFireButtonText,
                      ]}
                    >
                      {carriedTower
                        ? "PLACE"
                        : selectedWeapon === "gun"
                          ? "FIRE"
                          : "HOLD\nTHROW"}
                    </Text>
                  </View>
                </View>
              </GestureDetector>
            </View>
            <View pointerEvents="box-none" style={styles.secondaryRow}>
              <GestureDetector gesture={gestures.gun}>
                <View
                  style={[
                    styles.actionButtonFrame,
                    controlPositionStyle("gun", 54, 54),
                  ]}
                >
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Select gun"
                    accessibilityState={{ selected: selectedWeapon === "gun" }}
                    onPress={() => onSelectWeapon("gun")}
                    style={[
                      styles.secondaryButton,
                      styles.actionCircleButton,
                      selectedWeapon === "gun" && styles.weaponButtonSelected,
                    ]}
                  >
                    <View style={styles.imageBorder}>
                      <Image
                        source={getRemoteAssetSource(
                          "game/icons/action_button_1.png",
                        )}
                        contentFit="fill"
                        style={styles.weaponBackground}
                      />
                    </View>
                    <Image
                      source={currentBulletImage}
                      contentFit="contain"
                      style={styles.gunButtonIcon}
                    />
                  </Pressable>
                </View>
              </GestureDetector>
              <GestureDetector gesture={gestures.grenade}>
                <View
                  style={[
                    styles.actionButtonFrame,
                    controlPositionStyle("grenade", 54, 54),
                  ]}
                >
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Select grenade, ${player.grenades} remaining`}
                    accessibilityState={{
                      selected: selectedWeapon === "grenade",
                      disabled: player.grenades <= 0,
                    }}
                    disabled={player.grenades <= 0}
                    onPress={() => onSelectWeapon("grenade")}
                    style={[
                      styles.secondaryButton,
                      styles.actionCircleButton,
                      selectedWeapon === "grenade" &&
                        styles.weaponButtonSelected,
                      player.grenades <= 0 && styles.weaponButtonDisabled,
                    ]}
                  >
                    <View style={styles.imageBorder}>
                      <Image
                        source={getRemoteAssetSource(
                          "game/icons/action_button_1.png",
                        )}
                        contentFit="fill"
                        style={styles.weaponBackground}
                      />
                    </View>
                    <Image
                      source={getRemoteAssetSource("game/icons/bomb_1.png")}
                      contentFit="contain"
                      style={styles.grenadeButtonIcon}
                    />
                    <View pointerEvents="none" style={styles.itemCountBadge}>
                      <Text style={styles.itemCountBadgeText}>
                        x{player.grenades}
                      </Text>
                    </View>
                  </Pressable>
                </View>
              </GestureDetector>
              {([0, 1] as const).map((slot) => {
                const tower = getTowerById(equippedTowerIds[slot]);
                const isPlaced = placedTowerSlots.includes(slot);
                const isRetrievable = retrievableTowerSlots.includes(slot);
                const cooldown = towerCooldowns[slot] ?? 0;
                const details = towerSlotDetails[slot] ?? {
                  status: "EMPTY",
                  healthRatio: 0,
                  shieldRatio: null,
                };
                const isSelected = selectedTowerSlot === slot;
                const controlId = slot === 0 ? "tower1" : "tower2";
                const statusLabel =
                  details.status === "PICKUP"
                    ? "PICK UP"
                    : details.status === "PLACED"
                      ? "DEPLOYED"
                      : details.status === "SETTING"
                        ? "PLACING"
                        : details.status.startsWith("CD ")
                          ? `WAIT ${details.status.slice(3)}`
                          : details.status;
                let statusToneStyle = styles.towerStatusBusy;
                if (details.status === "PICKUP") {
                  statusToneStyle = styles.towerStatusAction;
                } else if (details.status === "CHARGING") {
                  statusToneStyle = styles.towerStatusCharging;
                } else if (details.status === "READY") {
                  statusToneStyle = styles.towerStatusReady;
                } else if (details.status === "PLACED") {
                  statusToneStyle = styles.towerStatusPlaced;
                } else if (details.status === "EMPTY") {
                  statusToneStyle = styles.towerStatusUnavailable;
                }
                const accessibilityLabel = tower
                  ? `${
                      isPlaced
                        ? isRetrievable
                          ? `Tower ${slot + 1}, ${tower.name}, ready to retrieve`
                          : `Tower ${slot + 1}, ${tower.name}, placed, move close to retrieve`
                        : cooldown > 0
                          ? `Tower ${slot + 1}, ${tower.name}, ready in ${Math.ceil(cooldown)} seconds`
                          : `Select tower ${slot + 1}, ${tower.name}`
                    }; ${statusLabel}; health ${Math.round(details.healthRatio * 100)} percent${
                      details.shieldRatio !== null
                        ? `; shield ${Math.round(details.shieldRatio * 100)} percent`
                        : ""
                    }`
                  : `Tower slot ${slot + 1} empty`;
                return (
                  <GestureSoundPressable
                    accessibilityRole="button"
                    accessibilityLabel={accessibilityLabel}
                    accessibilityState={{
                      selected: isSelected,
                      disabled:
                        !tower || towerActionActive || (!isPlaced && cooldown > 0),
                    }}
                    simultaneousWith={gestures.joystick}
                    onPress={() => {
                      if (tower && !towerActionActive && cooldown <= 0) {
                        onTowerSlotPress(slot);
                      }
                    }}
                    key={`tower-${slot}`}
                    style={[
                      styles.actionButtonFrame,
                      controlPositionStyle(controlId, 60, 60),
                    ]}
                  >
                    <View
                      pointerEvents="none"
                      style={[
                        styles.secondaryButton,
                        styles.actionCircleButton,
                        isSelected && styles.weaponButtonSelected,
                        (!tower ||
                          towerActionActive ||
                          (!isPlaced && cooldown > 0)) &&
                          styles.weaponButtonDisabled,
                      ]}
                    >
                      <View style={styles.imageBorder}>
                        <Image
                          source={getRemoteAssetSource(
                            "game/icons/action_button_1.png",
                          )}
                          contentFit="fill"
                          style={styles.weaponBackground}
                        />
                      </View>
                      {tower && (
                        <View
                          pointerEvents="none"
                          style={styles.towerSlotNumberBadge}
                        >
                          <Text style={styles.towerSlotNumberText}>
                            T{slot + 1}
                          </Text>
                        </View>
                      )}
                      {tower ? (
                        <Image
                          source={tower.towerImage}
                          contentFit="contain"
                          style={styles.towerButtonIcon}
                        />
                      ) : (
                        <Text style={styles.towerSlotPlaceholder}>
                          T{slot + 1}
                        </Text>
                      )}
                    </View>
                    <View
                      pointerEvents="none"
                      style={styles.towerSlotStatus}
                    >
                      <View
                        style={[
                          styles.towerSlotStatusLabel,
                          statusToneStyle,
                        ]}
                      >
                        <Text
                          numberOfLines={1}
                          style={styles.towerSlotStatusText}
                        >
                          {statusLabel}
                        </Text>
                      </View>
                      <View style={styles.towerSlotMetricRow}>
                        <View
                          style={[
                            styles.towerSlotMetricLabel,
                            styles.towerSlotMetricHealthLabel,
                          ]}
                        >
                          <Text style={styles.towerSlotMetricLabelText}>
                            HP
                          </Text>
                        </View>
                        <View style={styles.towerSlotHealthTrack}>
                          <View
                            style={[
                              styles.towerSlotHealthFill,
                              {
                                width: `${details.healthRatio * 100}%`,
                                backgroundColor:
                                  details.healthRatio <= 0.3
                                    ? "#ef4444"
                                    : details.healthRatio <= 0.65
                                      ? "#facc15"
                                      : "#4ade80",
                              },
                            ]}
                          />
                        </View>
                      </View>
                      {details.shieldRatio !== null && (
                        <View style={styles.towerSlotMetricRow}>
                          <View
                            style={[
                              styles.towerSlotMetricLabel,
                              styles.towerSlotMetricShieldLabel,
                            ]}
                          >
                            <Text style={styles.towerSlotMetricLabelText}>
                              SH
                            </Text>
                          </View>
                          <View style={styles.towerSlotHealthTrack}>
                            <View
                              style={[
                                styles.towerSlotShieldFill,
                                { width: `${details.shieldRatio * 100}%` },
                              ]}
                            />
                          </View>
                        </View>
                      )}
                    </View>
                  </GestureSoundPressable>
                );
              })}
              <GestureDetector gesture={gestures.heal}>
                <View
                  style={[
                    styles.actionButtonFrame,
                    controlPositionStyle("heal", 54, 54),
                  ]}
                >
                  <View
                    accessible
                    accessibilityRole="button"
                    accessibilityLabel={`Use medkit, ${player.heals} remaining`}
                    accessibilityState={{ disabled: player.heals <= 0 }}
                    style={[
                      styles.secondaryButton,
                      styles.actionCircleButton,
                      player.heals <= 0 && styles.weaponButtonDisabled,
                    ]}
                  >
                    <View style={styles.imageBorder}>
                      <Image
                        source={getRemoteAssetSource(
                          "game/icons/action_button_1.png",
                        )}
                        contentFit="fill"
                        style={styles.weaponBackground}
                      />
                    </View>
                    <Image
                      source={getRemoteAssetSource("game/icons/medkit_1.png")}
                      contentFit="contain"
                      style={styles.healButtonIcon}
                    />
                    <View pointerEvents="none" style={styles.itemCountBadge}>
                      <Text style={styles.itemCountBadgeText}>
                        x{player.heals}
                      </Text>
                    </View>
                  </View>
                </View>
              </GestureDetector>
              <GestureDetector gesture={gestures.dash}>
                <View
                  style={[
                    styles.actionButtonFrame,
                    controlPositionStyle("dash", 54, 54),
                  ]}
                >
                  <View
                    accessible
                    accessibilityRole="button"
                    accessibilityLabel={
                      player.dashCooldown > 0
                        ? `Dash cooling down: ${player.dashCooldown.toFixed(1)} seconds remaining`
                        : "Dash ready"
                    }
                    accessibilityState={{ disabled: player.dashCooldown > 0 }}
                    style={[
                      styles.secondaryButton,
                      styles.actionCircleButton,
                      styles.dashButton,
                    ]}
                  >
                    <View
                      pointerEvents="none"
                      style={styles.dashCooldownFillTrack}
                    >
                      <View
                        style={[
                          styles.dashCooldownFill,
                          {
                            width: `${Math.min(100, Math.max(0, (player.dashCooldown / 2.2) * 100))}%`,
                          },
                        ]}
                      />
                    </View>
                    <Image
                      pointerEvents="none"
                      source={getRemoteAssetSource("game/icons/dash_1.png")}
                      contentFit="contain"
                      style={[
                        styles.dashReadyIcon,
                        player.dashCooldown > 0 && styles.dashButtonDisabled,
                      ]}
                    />
                    {player.dashCooldown > 0 && (
                      <Text
                        pointerEvents="none"
                        style={styles.dashCooldownText}
                      >{`${player.dashCooldown.toFixed(1)}s`}</Text>
                    )}
                    <View style={styles.imageBorder}>
                      <Image
                        source={getRemoteAssetSource(
                          "game/icons/action_button_1.png",
                        )}
                        contentFit="fill"
                        style={styles.weaponBackground}
                      />
                    </View>
                  </View>
                </View>
              </GestureDetector>
              <GestureDetector gesture={gestures.autoFire}>
                <View
                  style={[
                    styles.actionButtonFrame,
                    controlPositionStyle("autoFire", 54, 54),
                  ]}
                >
                  <View
                    accessible
                    accessibilityRole="button"
                    accessibilityLabel={`Auto aim and fire ${autoFireEnabled ? "on" : "off"}`}
                    accessibilityState={{ selected: autoFireEnabled }}
                    style={[
                      styles.secondaryButton,
                      styles.actionCircleButton,
                      styles.autoFireButton,
                      autoFireEnabled && styles.autoFireButtonEnabled,
                    ]}
                  >
                    <View style={styles.imageBorder}>
                      <Image
                        source={getRemoteAssetSource(
                          "game/icons/action_button_1.png",
                        )}
                        contentFit="fill"
                        style={styles.weaponBackground}
                      />
                    </View>
                    <Text
                      pointerEvents="none"
                      style={styles.autoFireTargetIcon}
                    >
                      ◎
                    </Text>
                    <Text pointerEvents="none" style={styles.autoFireLabel}>
                      AUTO
                    </Text>
                  </View>
                </View>
              </GestureDetector>
            </View>
          </View>
        </View>
      )}
      {revivePanel && (
        <View style={styles.reviveActionPanel}>
          {player.isDead ? (
            <Text style={styles.reviveHelpText}>
              DOWNED — WAIT FOR YOUR TEAMMATE
            </Text>
          ) : (
            <Pressable
              accessibilityRole="button"
              onPress={onToggleRevive}
              style={[
                styles.reviveButton,
                isReviving && styles.stopReviveButton,
              ]}
            >
              <Text style={styles.reviveButtonText}>
                {isReviving
                  ? `STOP REVIVE · ${reviveCountdown}s`
                  : `REVIVE ${nearbyPlayerName ?? "PLAYER"} · 5s`}
              </Text>
            </Pressable>
          )}
        </View>
      )}
    </>
  );
}
