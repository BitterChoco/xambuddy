import EntityShadow from "@/components/ui/entity-shadow";
import { NewBadge } from "@/components/ui/new-badge";
import { PixelArtImage } from "@/components/ui/pixel-ui";
import { Text } from "@/components/ui/pixel-font";
import PlayerSprite from "@/components/ui/player-sprite";
import { SoundPressable as Pressable } from "@/components/ui/sound-pressable";
import { getWeaponAssets, type WeaponId } from "@/game/character/weapon/weapon-catalog";
import { Image } from "expo-image";
import { useEffect, useState } from "react";
import {
  Animated,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";

import type { BundledImage } from "@/constants/game-catalog";

type MainMenuScreenProps = {
  hasNewItems?: boolean;
  heroId: string;
  equippedWeaponId: WeaponId;
  orbImage?: BundledImage;
  buddyImage?: BundledImage;
  onHeroPress: () => void;
  onPlayPress: () => void;
};

/**
 * Presentational main-menu component for primary app navigation and progression summaries.
 */
export function MainMenuScreen({
  hasNewItems,
  heroId,
  equippedWeaponId,
  orbImage,
  buddyImage,
  onHeroPress,
  onPlayPress,
}: MainMenuScreenProps) {
  const { width, height } = useWindowDimensions();
  const [isModePickerOpen, setIsModePickerOpen] = useState(false);
  const [selectedMode, setSelectedMode] = useState("Survival");
  const [orbX] = useState(() => new Animated.Value(0));
  const [orbY] = useState(() => new Animated.Value(0));
  const [buddyX] = useState(() => new Animated.Value(0));
  const [buddyTilt] = useState(() => new Animated.Value(0));
  const spriteHeight = Math.min(height * 0.7, width * 0.42, 390) * 0.8;
  const spriteWidth = spriteHeight * 0.70;
  const buddyWidth = spriteHeight * 0.28;
  const buddyHeight = spriteHeight * 0.25;
  const equippedWeapon = getWeaponAssets(equippedWeaponId);

  useEffect(() => {
    const orbDrift = Animated.loop(
      Animated.sequence([
        Animated.timing(orbX, {
          toValue: 24,
          duration: 4200,
          useNativeDriver: true,
        }),
        Animated.timing(orbX, {
          toValue: -20,
          duration: 6100,
          useNativeDriver: true,
        }),
        Animated.timing(orbX, {
          toValue: 0,
          duration: 3100,
          useNativeDriver: true,
        }),
      ]),
    );
    const orbFloat = Animated.loop(
      Animated.sequence([
        Animated.timing(orbY, {
          toValue: -12,
          duration: 1500,
          useNativeDriver: true,
        }),
        Animated.timing(orbY, {
          toValue: 10,
          duration: 2200,
          useNativeDriver: true,
        }),
      ]),
    );
    const buddyWalk = Animated.loop(
      Animated.sequence([
        Animated.timing(buddyX, {
          toValue: -12,
          duration: 1700 + Math.random() * 700,
          useNativeDriver: true,
        }),
        Animated.timing(buddyX, {
          toValue: 14,
          duration: 1800 + Math.random() * 700,
          useNativeDriver: true,
        }),
        Animated.timing(buddyX, {
          toValue: 0,
          duration: 1200 + Math.random() * 500,
          useNativeDriver: true,
        }),
      ]),
    );
    const buddyWiggle = Animated.loop(
      Animated.sequence([
        Animated.timing(buddyTilt, {
          toValue: -1,
          duration: 380,
          useNativeDriver: true,
        }),
        Animated.timing(buddyTilt, {
          toValue: 1,
          duration: 420,
          useNativeDriver: true,
        }),
        Animated.timing(buddyTilt, {
          toValue: 0,
          duration: 360,
          useNativeDriver: true,
        }),
      ]),
    );
    orbDrift.start();
    orbFloat.start();
    buddyWalk.start();
    buddyWiggle.start();
    return () => {
      orbDrift.stop();
      orbFloat.stop();
      buddyWalk.stop();
      buddyWiggle.stop();
    };
  }, [buddyTilt, buddyX, orbX, orbY]);

  const buddyRotation = buddyTilt.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ["-5deg", "0deg", "5deg"],
  });
  return (
    <View style={[styles.page, isModePickerOpen && styles.pageModePickerOpen]}>
      {isModePickerOpen && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close game mode menu"
          onPress={() => setIsModePickerOpen(false)}
          style={styles.dismissOverlay}
        />
      )}
      <View style={[styles.heroScene, { left: 84, right: 84, bottom: 86 }]}>
        {orbImage && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.orbSprite,
              {
                left: "50%",
                marginLeft: -spriteWidth / 2 - spriteHeight * 0.13,
                top: "12%",
                transform: [{ translateX: orbX }, { translateY: orbY }],
              },
            ]}
          >
            <Image
              source={orbImage}
              contentFit="contain"
              style={{ width: spriteHeight * 0.2, height: spriteHeight * 0.2 }}
              accessibilityLabel="Equipped orb companion"
            />
          </Animated.View>
        )}
        {heroId && (
          <View
            style={[
              styles.heroSprite,
              {
                width: spriteWidth,
                height: spriteWidth,
                left: "50%",
                marginLeft: -spriteWidth / 2,
              },
            ]}
          >
            <EntityShadow
              x={spriteWidth / 2}
              y={spriteWidth + -8}
              width={spriteWidth * 0.72}
              height={spriteWidth * 0.16}
            />
            <PlayerSprite
              hero={heroId}
              row={4}
              displaySize={spriteWidth}
              fallbackScaleX={1}
              accessibilityLabel="Selected hero"
            />
          </View>
        )}
        {equippedWeaponId && (
          <View
            pointerEvents="none"
            style={[
              styles.weaponSprite,
              {
                left: "50%",
                marginLeft: -spriteWidth * 0.96,
                bottom: 0,
                width: spriteWidth * 0.3,
                height: spriteWidth * 0.18,
                transform: [{ scaleX: -1 }, { rotate: "-8deg" }],
              },
            ]}
          >
            <Image
              source={equippedWeapon.weaponImage}
              contentFit="contain"
              style={{ width: "100%", height: "100%" }}
              accessibilityLabel={`Equipped weapon: ${equippedWeapon.name}`}
            />
          </View>
        )}
        {buddyImage && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.buddySprite,
              {
                left: "50%",
                marginLeft: spriteWidth * 0.08,
                bottom: -5,
                transform: [{ translateX: buddyX }, { rotate: buddyRotation }],
              },
            ]}
          >
            <EntityShadow
              x={buddyWidth / 2}
              y={buddyHeight + 2}
              width={buddyWidth * 0.8}
              height={buddyHeight * 0.18}
            />
            <Image
              source={buddyImage}
              contentFit="contain"
              style={{
                width: buddyWidth,
                height: buddyHeight,
              }}
              accessibilityLabel="Equipped buddy companion"
            />
          </Animated.View>
        )}
      </View>

      <View
        style={[
          styles.heroAction,
          {
            left: "50%",
            marginLeft: -74,
          },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Choose hero, skin, and companions"
          onPress={onHeroPress}
          style={({ pressed }) => [
            styles.heroButton,
            pressed && styles.buttonPressed,
          ]}
        >
          <PixelArtImage
            asset="blueButton"
            style={StyleSheet.absoluteFill}
          />
          <Text style={styles.heroButtonText}>LOADOUT</Text>
          {hasNewItems && <NewBadge />}
        </Pressable>
      </View>

      <View style={styles.playControls}>
        {isModePickerOpen && (
          <View style={styles.modeOptions}>
            <PixelArtImage
              asset="panelBorder"
              style={StyleSheet.absoluteFill}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: true }}
              disabled
              style={[styles.modeOption, styles.modeOptionDisabled]}
            >
              <PixelArtImage
                asset="blueButton"
                style={StyleSheet.absoluteFill}
              />
              <Text style={styles.modeOptionText}>Explore</Text>
              <Text style={styles.lockIcon}>🔒</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: selectedMode === "Survival" }}
              onPress={() => {
                setSelectedMode("Survival");
                setIsModePickerOpen(false);
              }}
              style={[
                styles.modeOption,
                selectedMode === "Survival" && styles.modeOptionSelected,
              ]}
            >
              <PixelArtImage
                asset={selectedMode === "Survival" ? "yellowButton" : "blueButton"}
                style={StyleSheet.absoluteFill}
              />
              <Text
                style={[
                  styles.modeOptionText,
                  selectedMode === "Survival" &&
                    styles.modeOptionSelectedText,
                ]}
              >
                Survival
              </Text>
              {selectedMode === "Survival" && (
                <Text style={styles.selectedCheck}>✓</Text>
              )}
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: selectedMode === "Adventure" }}
              onPress={() => {
                setSelectedMode("Adventure");
                setIsModePickerOpen(false);
              }}
              style={[
                styles.modeOption,
                selectedMode === "Adventure" && styles.modeOptionSelected,
              ]}
            >
              <PixelArtImage
                asset={selectedMode === "Adventure" ? "yellowButton" : "blueButton"}
                style={StyleSheet.absoluteFill}
              />
              <Text
                style={[
                  styles.modeOptionText,
                  selectedMode === "Adventure" &&
                    styles.modeOptionSelectedText,
                ]}
              >
                Adventure
              </Text>
              {selectedMode === "Adventure" && (
                <Text style={styles.selectedCheck}>✓</Text>
              )}
            </Pressable>
          </View>
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${isModePickerOpen ? "Close" : "Choose"} game mode, ${selectedMode} selected`}
          accessibilityState={{ expanded: isModePickerOpen }}
          onPress={() => setIsModePickerOpen((open) => !open)}
          style={({ pressed }) => [
            styles.modeButton,
            pressed && styles.buttonPressed,
          ]}
        >
          <PixelArtImage
            asset="blueButton"
            style={StyleSheet.absoluteFill}
          />
          <Text style={styles.modeButtonText}>
            {selectedMode.toUpperCase()} {isModePickerOpen ? "⌄" : "⌃"}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Play ${selectedMode}`}
          onPress={onPlayPress}
          style={({ pressed }) => [
            styles.playButton,
            pressed && styles.buttonPressed,
          ]}
        >
          <PixelArtImage
            asset="yellowButton"
            style={StyleSheet.absoluteFill}
          />
          <Text style={styles.playButtonText}>PLAY</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: "transparent",
  },
  pageModePickerOpen: {
    zIndex: 60,
    elevation: 60,
  },
  heroScene: {
    position: "absolute",
    top: 4,
    alignItems: "center",
    justifyContent: "center",
  },
  dismissOverlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 1,
  },
  heroSprite: {
    position: "absolute",
    left: "50%",
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 2,
  },
  orbSprite: {
    position: "absolute",
    width: 72,
    height: 72,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
  },
  buddySprite: {
    position: "absolute",
    zIndex: 3,
  },
  weaponSprite: {
    position: "absolute",
    zIndex: 3,
  },
  heroAction: {
    position: "absolute",
    bottom: 12,
    zIndex: 4,
  },
  heroButton: {
    position: "relative",
    overflow: "hidden",
    minWidth: 148,
    minHeight: 42,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
    borderRadius: 0,
    borderWidth: 0,
    borderColor: "transparent",
    backgroundColor: "transparent",
  },
  heroButtonText: {
    color: "#edf2ff",
    fontSize: 11,
  },
  playControls: {
    position: "absolute",
    right: 16,
    alignItems: "center",
    bottom: 12,
    gap: 7,
    zIndex: 5,
  },
  modeOptions: {
    position: "relative",
    zIndex: 61,
    elevation: 61,
    width: 170,
    gap: 4,
    padding: 5,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(217, 249, 157, 0.4)",
    backgroundColor: "rgba(4, 17, 13, 0.96)",
    shadowColor: "#000",
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
  },
  modeOption: {
    position: "relative",
    overflow: "hidden",
    minHeight: 34,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "transparent",
    backgroundColor: "transparent",
  },
  modeOptionDisabled: { opacity: 0.58 },
  modeOptionSelected: {
    borderColor: "transparent",
    backgroundColor: "transparent",
  },
  modeOptionText: {
    color: "#cbd5e1",
    fontSize: 11,
  },
  modeOptionSelectedText: { color: "#241b05" },
  lockIcon: { fontSize: 11 },
  selectedCheck: { color: "#bef264", fontSize: 13 },
  modeButton: {
    position: "relative",
    overflow: "hidden",
    minWidth: 170,
    minHeight: 34,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 9,
    borderWidth: 1,
    borderColor: "transparent",
    backgroundColor: "transparent",
  },
  modeButtonText: {
    color: "#edf2ff",
    fontSize: 9,
  },
  playButton: {
    position: "relative",
    overflow: "hidden",
    width: 170,
    minHeight: 50,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 0,
    backgroundColor: "transparent",
  },
  playButtonText: {
    color: "#241b05",
    fontSize: 16,
  },
  buttonPressed: { transform: [{ scale: 0.96 }] },
});
