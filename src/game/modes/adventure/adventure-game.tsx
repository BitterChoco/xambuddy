import { Text } from "@/components/ui/pixel-font";
import { SoundPressable as Pressable } from "@/components/ui/sound-pressable";
import {
  calculateAdventureStars,
  getAdventureLevelConfig,
} from "@/game/modes/adventure/adventure-campaign";
import { completeAdventureLevel } from "@/game/modes/adventure/adventure-progress";
import {
  SurvivalGame,
  type SurvivalGameProps,
} from "@/game/modes/survival/survival-game";
import type { SurvivalMissionAdapter } from "@/game/modes/survival/survival-types";
import { router, type Href } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

type AdventureResult = {
  stars: number;
  coins: number;
  firstCompletion: boolean;
};

type AdventureGameProps = Omit<
  SurvivalGameProps,
  "mission" | "onMissionComplete"
> & {
  level: number;
};

export function AdventureGame({ level, ...gameProps }: AdventureGameProps) {
  const mission = useMemo(() => getAdventureLevelConfig(level), [level]);
  const missionAdapter = useMemo<SurvivalMissionAdapter>(
    () => ({
      level,
      waveCount: mission.waveCount,
      enemiesPerWave: mission.enemiesPerWave,
      arenaAsset: mission.galaxy.arenaAsset,
      bossName: mission.bossName,
      enemyHealthMultiplier: 1 + (level - 1) * 0.035,
      enemyDamageMultiplier: 1 + (level - 1) * 0.02,
      bossHealthMultiplier: 1 + (level - 1) * 0.08,
    }),
    [level, mission],
  );
  const completionHandled = useRef(false);
  const startedAt = useRef<number | null>(null);
  const elapsedAtCompletion = useRef<number | null>(null);
  const [result, setResult] = useState<AdventureResult | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  const saveCompletion = useCallback(async () => {
    const elapsedSeconds =
      elapsedAtCompletion.current ??
      (Date.now() - (startedAt.current ?? Date.now())) / 1000;
    const stars = calculateAdventureStars(
      elapsedSeconds,
      mission.targetTimeSeconds,
      false,
    );
    setIsSaving(true);
    setSaveError("");
    try {
      const saved = await completeAdventureLevel(level, stars);
      setResult({
        stars,
        coins: saved.coins,
        firstCompletion: saved.firstCompletion,
      });
    } catch (error) {
      console.error("Could not save Adventure level completion.", error);
      setSaveError("Your level reward could not be saved. Try again.");
    } finally {
      setIsSaving(false);
    }
  }, [level, mission.targetTimeSeconds]);

  const onMissionComplete = useCallback(() => {
    if (completionHandled.current) return;
    completionHandled.current = true;
    elapsedAtCompletion.current =
      (Date.now() - (startedAt.current ?? Date.now())) / 1000;
    void saveCompletion();
  }, [saveCompletion]);

  const campaignParams: Record<string, string> = {
    hero: gameProps.selectedHero ?? "",
    skinId: gameProps.selectedSkinId ?? "",
    skinColor: gameProps.selectedSkinColor ?? "",
    playerName: gameProps.playerName ?? "",
    profilePicture: gameProps.profilePicture ?? "",
    profileBorder: gameProps.profileBorder ?? "",
    orbEquipped: String(gameProps.orbEquipped === true),
    orbSkinId: gameProps.orbSkinId ?? "",
    buddyId: gameProps.buddyId ?? "",
  };
  const openCampaignMap = (selectedLevel: number) => {
    router.replace({
      pathname: "/adventure",
      params: { ...campaignParams, level: String(selectedLevel) },
    } as Href);
  };
  const replayLevel = () => {
    router.replace({
      pathname: "/game",
      params: {
        ...campaignParams,
        mode: "adventure",
        adventureLevel: String(level),
      },
    });
  };

  return (
    <View style={styles.container}>
      <SurvivalGame
        {...gameProps}
        mission={missionAdapter}
        onMissionComplete={onMissionComplete}
      />
      {result || isSaving || saveError ? (
        <View style={styles.overlay}>
          <View style={styles.panel}>
            {isSaving ? (
              <>
                <ActivityIndicator color="#bef264" />
                <Text style={styles.subtitle}>SAVING MISSION REWARD…</Text>
              </>
            ) : result ? (
              <>
                <Text style={styles.eyebrow}>MISSION COMPLETE</Text>
                <Text style={styles.title}>
                  LEVEL {level} CLEARED
                </Text>
                <Text style={styles.stars}>
                  {"★".repeat(result.stars)}
                  {"☆".repeat(3 - result.stars)}
                </Text>
                <Text style={styles.coins}>+{result.coins} COINS</Text>
                <Text style={styles.subtitle}>
                  {result.firstCompletion
                    ? "FIRST CLEAR BONUS INCLUDED"
                    : "REPLAY REWARD"}
                </Text>
                {level < 50 ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => openCampaignMap(level + 1)}
                    style={styles.primaryButton}
                  >
                    <Text style={styles.primaryButtonText}>NEXT LEVEL</Text>
                  </Pressable>
                ) : (
                  <Text style={styles.campaignComplete}>
                    CAMPAIGN COMPLETE
                  </Text>
                )}
                <Pressable
                  accessibilityRole="button"
                  onPress={replayLevel}
                  style={styles.secondaryButton}
                >
                  <Text style={styles.secondaryButtonText}>REPLAY LEVEL</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => openCampaignMap(level)}
                  style={styles.secondaryButton}
                >
                  <Text style={styles.secondaryButtonText}>GALAXY MAP</Text>
                </Pressable>
              </>
            ) : (
              <>
                <Text style={styles.eyebrow}>MISSION COMPLETE</Text>
                <Text style={styles.subtitle}>{saveError}</Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void saveCompletion()}
                  style={styles.primaryButton}
                >
                  <Text style={styles.primaryButtonText}>TRY AGAIN</Text>
                </Pressable>
              </>
            )}
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  overlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 10000,
    alignItems: "center",
    justifyContent: "center",
    padding: 18,
    backgroundColor: "rgba(2, 8, 18, 0.88)",
  },
  panel: {
    width: "100%",
    maxWidth: 420,
    alignItems: "center",
    gap: 12,
    padding: 20,
    borderWidth: 2,
    borderColor: "#facc15",
    borderRadius: 16,
    backgroundColor: "#0f172a",
  },
  eyebrow: { color: "#bef264", fontSize: 9 },
  title: { color: "#f8fafc", fontSize: 16, textAlign: "center" },
  stars: { color: "#fde047", fontSize: 22 },
  coins: { color: "#facc15", fontSize: 15 },
  subtitle: { color: "#cbd5e1", fontSize: 9, textAlign: "center" },
  campaignComplete: { color: "#fde047", fontSize: 10 },
  primaryButton: {
    width: "100%",
    minHeight: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
    backgroundColor: "#2563eb",
  },
  primaryButtonText: { color: "#fff", fontSize: 10 },
  secondaryButton: {
    width: "100%",
    minHeight: 36,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#475569",
    borderRadius: 10,
    backgroundColor: "#1e293b",
  },
  secondaryButtonText: { color: "#e2e8f0", fontSize: 9 },
});
