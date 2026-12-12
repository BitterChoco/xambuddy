import { Text } from "@/components/ui/pixel-font";
import { SoundPressable as Pressable } from "@/components/ui/sound-pressable";
import {
    getPowerUpBonusText,
    getPowerUpStatBonus,
    getPreviewStats,
} from "@/game/modes/survival/survival-combat";
import type {
    GameState,
    PlayerState,
    PowerUpChoice,
    PowerUpId,
} from "@/game/modes/survival/survival-types";
import type { SurvivalUiStyles } from "@/game/modes/survival/survival-ui.types";
import { Animated, View } from "react-native";

export function SurvivalPowerUpOverlay({
  styles,
  height,
  game,
  localPlayer,
  multiplayerRole,
  selectedPowerUpId,
  choiceKey,
  onSelect,
  onConfirm,
}: {
  styles: SurvivalUiStyles;
  height: number;
  game: GameState;
  localPlayer: PlayerState;
  multiplayerRole?: string;
  selectedPowerUpId: PowerUpId | null;
  choiceKey: string;
  onSelect: (selection: { choiceKey: string; id: PowerUpId }) => void;
  onConfirm: (choice: PowerUpChoice) => void;
}) {
  const selectedPowerUp = game.powerUpChoices.find(
    (choice) => choice.id === selectedPowerUpId,
  );
  return (
    <View style={styles.powerUpOverlay}>
      <View style={styles.powerUpBackdrop}>
        <View
          style={[
            styles.powerUpPanel,
            height < 440 && styles.powerUpPanelCompact,
          ]}
        >
          <Text style={styles.powerUpEyebrow}>
            CHEST REWARD · TEAM POWER-UP
          </Text>
          <Text style={styles.powerUpTitle}>Choose your upgrade</Text>
          <View style={styles.powerUpCards}>
            {game.powerUpChoices.map((choice, index) => {
              const isSelected = selectedPowerUp?.id === choice.id;
              const currentStats = getPreviewStats(localPlayer, null);
              const projectedStats = getPreviewStats(localPlayer, choice);
              return (
                <Pressable
                  key={choice.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  accessibilityLabel={`${choice.name}, ${choice.description}, ${getPowerUpBonusText(choice)}`}
                  onPress={() => onSelect({ choiceKey, id: choice.id })}
                  style={[
                    styles.powerUpCard,
                    height < 440 && styles.powerUpCardCompact,
                    isSelected && styles.powerUpCardSelected,
                  ]}
                >
                  <Text style={styles.powerUpCardIndex}>
                    POWER-UP {index + 1}
                  </Text>
                  <Text numberOfLines={1} style={styles.powerUpCardTitle}>
                    {choice.name}
                  </Text>
                  <Text style={styles.powerUpCardBonus}>
                    {getPowerUpBonusText(choice)}
                  </Text>
                  {isSelected && (
                    <Text style={styles.powerUpPreviewLabel}>SELECTED</Text>
                  )}
                  <View style={styles.powerUpCardStats}>
                    <View style={styles.powerUpCardStatsHeader}>
                      <Text
                        style={[
                          styles.powerUpCardStatHeading,
                          styles.powerUpCardStatName,
                        ]}
                      >
                        STAT
                      </Text>
                      <Text style={styles.powerUpCardStatHeading}>
                        CURRENT → NEW
                      </Text>
                      <Text
                        style={[
                          styles.powerUpCardStatHeading,
                          styles.powerUpCardStatBonus,
                        ]}
                      >
                        BONUS
                      </Text>
                    </View>
                    {[
                      {
                        title: "BASE STATS",
                        labels: ["MAX HEALTH", "DAMAGE", "DEFENSE"],
                      },
                      {
                        title: "ADVANCED STATS",
                        labels: ["FIRE RATE", "SPEED", "CRIT"],
                      },
                    ].map((section) => (
                      <View key={section.title}>
                        <Text style={styles.powerUpCardSectionTitle}>
                          {section.title}
                        </Text>
                        {section.labels.map((label, rowIndex) => {
                          const current = currentStats.find(
                            (stat) => stat.label === label,
                          );
                          const projected = projectedStats.find(
                            (stat) => stat.label === label,
                          );
                          if (!current || !projected) return null;
                          const bonus = getPowerUpStatBonus(
                            localPlayer,
                            choice,
                            label,
                          );
                          return (
                            <View
                              key={label}
                              style={[
                                styles.powerUpCardStatRow,
                                rowIndex % 2 === 0 &&
                                  styles.powerUpStatRowAlternate,
                              ]}
                            >
                              <Text
                                numberOfLines={1}
                                style={[
                                  styles.powerUpCardStatName,
                                  styles.powerUpStatLabel,
                                ]}
                              >
                                {label}
                              </Text>
                              <Text
                                numberOfLines={1}
                                style={styles.powerUpCardStatCurrent}
                              >
                                {current.value} → {projected.value}
                              </Text>
                              <Text
                                style={[
                                  styles.powerUpStatBonus,
                                  styles.powerUpCardStatBonus,
                                  bonus === "—" && styles.powerUpStatBonusEmpty,
                                ]}
                              >
                                {bonus}
                              </Text>
                            </View>
                          );
                        })}
                      </View>
                    ))}
                  </View>
                </Pressable>
              );
            })}
          </View>
          <Text style={styles.powerUpTeamNote}>
            The selected upgrade applies to both players in co-op.
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !selectedPowerUp }}
            disabled={!selectedPowerUp}
            onPress={() => selectedPowerUp && onConfirm(selectedPowerUp)}
            style={[
              styles.powerUpConfirmButton,
              !selectedPowerUp && styles.powerUpConfirmButtonDisabled,
            ]}
          >
            <Text style={styles.powerUpConfirmText}>
              {multiplayerRole === "join"
                ? "CHOOSE FOR TEAM"
                : "CHOOSE POWER-UP"}
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

export function SurvivalWarpOverlay({
  styles,
  game,
  opacity,
}: {
  styles: SurvivalUiStyles;
  game: GameState;
  opacity: Animated.Value;
}) {
  if (!(game.warpTransitionTimer > 0 && game.isRunning && !game.isPaused))
    return null;
  return (
    <>
      <Animated.View
        pointerEvents="none"
        style={[styles.warpTransitionOverlay, { opacity }]}
      />
      <View
        pointerEvents="none"
        accessibilityLiveRegion="polite"
        accessibilityLabel={`Warping to another location, ${Math.ceil(game.warpTransitionTimer)} seconds`}
        style={styles.warpTransitionMessage}
      >
        <Text style={styles.warpTransitionTitle}>
          WARPING TO ANOTHER LOCATION
        </Text>
        <Text style={styles.warpTransitionCountdown}>
          {Math.ceil(game.warpTransitionTimer)}
        </Text>
      </View>
    </>
  );
}
