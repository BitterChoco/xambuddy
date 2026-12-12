import { BackIcon } from "@/components/ui/back-icon";
import { CurrencyBalanceBadge } from "@/components/ui/currency-balance-badge";
import { Text } from "@/components/ui/pixel-font";
import { SoundPressable as Pressable } from "@/components/ui/sound-pressable";
import {
  getCoinBalance,
  subscribeToCoinBalance,
} from "@/constants/coin-wallet";
import {
  ADVENTURE_GALAXIES,
  getAdventureLevelConfig,
  getAdventureRewardBase,
} from "@/game/modes/adventure/adventure-campaign";
import {
  isAdventureGalaxyUnlocked,
  isAdventureLevelUnlocked,
  loadAdventureProgress,
} from "@/game/modes/adventure/adventure-progress";
import type { AdventureProgress } from "@/game/modes/adventure/adventure-campaign";
import { getRemoteAssetSource } from "@/services/assets";
import { Image } from "expo-image";
import { router, useLocalSearchParams, type Href } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type AdventureRouteParams = {
  hero?: string | string[];
  skinId?: string | string[];
  skinColor?: string | string[];
  playerName?: string | string[];
  profilePicture?: string | string[];
  profileBorder?: string | string[];
  orbEquipped?: string | string[];
  orbSkinId?: string | string[];
  buddyId?: string | string[];
  level?: string | string[];
};

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function getLevelFromParam(value: string | string[] | undefined) {
  const parsed = Number(firstParam(value));
  return Number.isInteger(parsed) && parsed >= 1 && parsed <= 50
    ? parsed
    : null;
}

export default function AdventureScreen() {
  const params = useLocalSearchParams<AdventureRouteParams>();
  const routeLevel = getLevelFromParam(params.level);
  const [progress, setProgress] = useState<AdventureProgress | null>(null);
  const [selectedGalaxyId, setSelectedGalaxyId] = useState(
    routeLevel
      ? Math.ceil(routeLevel / 10)
      : 1,
  );
  const [coinBalance, setCoinBalance] = useState(0);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let active = true;
    void loadAdventureProgress()
      .then((loaded) => {
        if (!active) return;
        setProgress(loaded);
        const requestedGalaxy = routeLevel
          ? Math.ceil(routeLevel / 10)
          : loaded.currentGalaxy;
        setSelectedGalaxyId(
          isAdventureGalaxyUnlocked(loaded, requestedGalaxy)
            ? requestedGalaxy
            : loaded.currentGalaxy,
        );
      })
      .catch((error: unknown) => {
        console.error("Could not load Adventure progress.", error);
        if (active) {
          setLoadError("Adventure progress could not be loaded.");
        }
      });

    return () => {
      active = false;
    };
  }, [routeLevel]);

  useEffect(() => {
    let active = true;
    const unsubscribe = subscribeToCoinBalance(setCoinBalance);
    getCoinBalance()
      .then((balance) => {
        if (active && typeof balance === "number") setCoinBalance(balance);
      })
      .catch((error: unknown) => {
        console.error("Could not load the Adventure coin balance.", error);
      });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const galaxy = ADVENTURE_GALAXIES.find(
    (entry) => entry.id === selectedGalaxyId,
  ) ?? ADVENTURE_GALAXIES[0];
  const levels = useMemo(
    () =>
      Array.from(
        { length: galaxy.lastLevel - galaxy.firstLevel + 1 },
        (_, index) => galaxy.firstLevel + index,
      ),
    [galaxy.firstLevel, galaxy.lastLevel],
  );
  const launchLevel = (level: number) => {
    if (!progress || !isAdventureLevelUnlocked(progress, level)) return;
    const gameParams: Record<string, string> = {
      mode: "adventure",
      adventureLevel: String(level),
    };
    for (const key of [
      "hero",
      "skinId",
      "skinColor",
      "playerName",
      "profilePicture",
      "profileBorder",
      "orbEquipped",
      "orbSkinId",
      "buddyId",
    ] as const) {
      const value = firstParam(params[key]);
      if (value !== undefined) gameParams[key] = value;
    }
    router.push({ pathname: "/game", params: gameParams });
  };
  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/menu" as Href);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <Image
        source={getRemoteAssetSource("game/functions/background_1.png")}
        contentFit="cover"
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.scrim} />
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to game modes"
          onPress={goBack}
          style={styles.backButton}
        >
          <BackIcon />
        </Pressable>
        <View style={styles.titleBlock}>
          <Text style={styles.title}>PLANET WARS</Text>
          <Text style={styles.subtitle}>ADVENTURE CAMPAIGN</Text>
        </View>
        <CurrencyBalanceBadge balance={coinBalance} kind="coin" />
      </View>

      {loadError ? (
        <View style={styles.centerMessage}>
          <Text style={styles.messageText}>{loadError}</Text>
        </View>
      ) : !progress ? (
        <View style={styles.centerMessage}>
          <ActivityIndicator color="#bef264" />
          <Text style={styles.messageText}>Loading campaign…</Text>
        </View>
      ) : (
        <>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.galaxyTabs}
          >
            {ADVENTURE_GALAXIES.map((entry) => {
              const unlocked = isAdventureGalaxyUnlocked(progress, entry.id);
              const selected = entry.id === selectedGalaxyId;
              return (
                <Pressable
                  key={entry.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected, disabled: !unlocked }}
                  accessibilityLabel={`${entry.name}, ${unlocked ? "unlocked" : "locked"}`}
                  disabled={!unlocked}
                  onPress={() => setSelectedGalaxyId(entry.id)}
                  style={[
                    styles.galaxyTab,
                    selected && styles.galaxyTabSelected,
                    !unlocked && styles.galaxyTabLocked,
                  ]}
                >
                  <Text style={styles.galaxyNumber}>
                    {unlocked ? `GALAXY ${entry.id}` : "🔒 LOCKED"}
                  </Text>
                  <Text numberOfLines={1} style={styles.galaxyName}>
                    {entry.name}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={styles.galaxyInfo}>
            <Image
              source={getRemoteAssetSource(galaxy.arenaAsset)}
              contentFit="cover"
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.galaxyInfoScrim} />
            <Text style={styles.galaxyEnvironment}>{galaxy.environment}</Text>
            <Text style={styles.galaxyEnemyTypes}>{galaxy.enemies}</Text>
            <Text style={styles.galaxyProgress}>
              LEVELS {galaxy.firstLevel}–{galaxy.lastLevel}
            </Text>
          </View>

          <ScrollView
            style={styles.levelScroll}
            contentContainerStyle={styles.levelPath}
            showsVerticalScrollIndicator={false}
          >
            <View pointerEvents="none" style={styles.pathRail} />
            {levels.map((level, index) => {
              const unlocked = isAdventureLevelUnlocked(progress, level);
              const stars = progress.highestStars[String(level)] ?? 0;
              const config = getAdventureLevelConfig(level);
              const reward = getAdventureRewardBase(level);
              const boss = config.isBossLevel;
              return (
                <View
                  key={level}
                  style={[
                    styles.levelRow,
                    index % 2 === 0
                      ? styles.levelRowLeft
                      : styles.levelRowRight,
                  ]}
                >
                  <View
                    style={[
                      styles.levelPathNode,
                      unlocked && styles.levelPathNodeUnlocked,
                      stars > 0 && styles.levelPathNodeCompleted,
                    ]}
                  />
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ disabled: !unlocked }}
                    accessibilityLabel={
                      unlocked
                        ? `Level ${level}${boss ? ` boss mission, ${config.bossName}` : ""}, ${stars} stars, reward ${reward} coins`
                        : `Level ${level}, locked`
                    }
                    disabled={!unlocked}
                    onPress={() => launchLevel(level)}
                    style={[
                      styles.levelCard,
                      boss && styles.bossLevelCard,
                      stars > 0 && styles.completedLevelCard,
                      !unlocked && styles.lockedLevelCard,
                    ]}
                  >
                    <View style={styles.levelTopLine}>
                      <Text style={styles.levelNumber}>
                        {unlocked ? `LEVEL ${level}` : "🔒"}
                      </Text>
                      {boss && (
                        <Text style={styles.bossTag}>
                          {stars > 0 ? "★ BOSS" : "BOSS"}
                        </Text>
                      )}
                    </View>
                    <Text style={styles.levelReward}>
                      {reward} COINS · {config.waveCount} WAVES
                    </Text>
                    {stars > 0 && (
                      <Text style={styles.levelStars}>
                        {"★".repeat(stars)}
                        {"☆".repeat(3 - stars)}
                      </Text>
                    )}
                    {boss && config.bossName && (
                      <Text numberOfLines={1} style={styles.bossName}>
                        {config.bossName}
                      </Text>
                    )}
                  </Pressable>
                </View>
              );
            })}
          </ScrollView>
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#071019" },
  scrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(2, 8, 18, 0.78)",
  },
  header: {
    minHeight: 58,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    gap: 10,
  },
  backButton: {
    width: 36,
    height: 36,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 10,
    backgroundColor: "rgba(15, 23, 42, 0.9)",
  },
  titleBlock: { flex: 1 },
  title: { color: "#f8fafc", fontSize: 13 },
  subtitle: { marginTop: 3, color: "#bef264", fontSize: 8 },
  galaxyTabs: { paddingHorizontal: 12, paddingVertical: 8, gap: 8 },
  galaxyTab: {
    width: 126,
    minHeight: 50,
    justifyContent: "center",
    paddingHorizontal: 9,
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.35)",
    borderRadius: 10,
    backgroundColor: "rgba(15, 23, 42, 0.92)",
  },
  galaxyTabSelected: {
    borderColor: "#60a5fa",
    backgroundColor: "rgba(30, 64, 175, 0.8)",
  },
  galaxyTabLocked: { opacity: 0.55 },
  galaxyNumber: { color: "#bef264", fontSize: 7 },
  galaxyName: { marginTop: 4, color: "#f8fafc", fontSize: 9 },
  galaxyInfo: {
    minHeight: 66,
    justifyContent: "center",
    marginHorizontal: 12,
    paddingHorizontal: 12,
    overflow: "hidden",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(96, 165, 250, 0.45)",
  },
  galaxyInfoScrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(2, 8, 18, 0.68)",
  },
  galaxyEnvironment: { color: "#f8fafc", fontSize: 11 },
  galaxyEnemyTypes: { marginTop: 4, color: "#cbd5e1", fontSize: 7 },
  galaxyProgress: {
    position: "absolute",
    right: 10,
    bottom: 8,
    color: "#bef264",
    fontSize: 7,
  },
  levelScroll: { flex: 1, marginTop: 8 },
  levelPath: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 28 },
  pathRail: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: "50%",
    borderLeftWidth: 2,
    borderStyle: "dashed",
    borderColor: "rgba(96, 165, 250, 0.42)",
  },
  levelRow: {
    position: "relative",
    minHeight: 78,
    justifyContent: "center",
  },
  levelRowLeft: { alignItems: "flex-start", paddingRight: "50%" },
  levelRowRight: { alignItems: "flex-end", paddingLeft: "50%" },
  levelPathNode: {
    position: "absolute",
    left: "50%",
    width: 10,
    height: 10,
    marginLeft: -5,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: "#64748b",
    backgroundColor: "#0f172a",
  },
  levelPathNodeUnlocked: { borderColor: "#60a5fa", backgroundColor: "#1d4ed8" },
  levelPathNodeCompleted: { borderColor: "#fde047", backgroundColor: "#ca8a04" },
  levelCard: {
    width: "96%",
    minHeight: 56,
    justifyContent: "center",
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderWidth: 1.5,
    borderColor: "#3b82f6",
    borderRadius: 10,
    backgroundColor: "rgba(30, 64, 175, 0.94)",
  },
  bossLevelCard: {
    minHeight: 66,
    borderWidth: 2,
    borderColor: "#f97316",
    backgroundColor: "rgba(124, 45, 18, 0.96)",
  },
  completedLevelCard: { borderColor: "#facc15" },
  lockedLevelCard: {
    borderColor: "#475569",
    backgroundColor: "rgba(51, 65, 85, 0.88)",
    opacity: 0.72,
  },
  levelTopLine: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 4,
  },
  levelNumber: { color: "#f8fafc", fontSize: 8 },
  bossTag: { color: "#fde68a", fontSize: 7 },
  levelReward: { marginTop: 4, color: "#bfdbfe", fontSize: 7 },
  levelStars: { marginTop: 3, color: "#fde047", fontSize: 8 },
  bossName: { marginTop: 3, color: "#fed7aa", fontSize: 7 },
  centerMessage: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    padding: 24,
  },
  messageText: { color: "#e2e8f0", fontSize: 11, textAlign: "center" },
});
