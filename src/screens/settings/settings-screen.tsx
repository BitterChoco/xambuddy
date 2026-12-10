import { ControlLayoutEditor } from "@/components/control-layout-editor";
import { BackIcon } from "@/components/ui/back-icon";
import { PixelArtImage } from "@/components/ui/pixel-ui";
import { SoundPressable as Pressable } from "@/components/ui/sound-pressable";
import Slider from "@react-native-community/slider";
import * as Application from "expo-application";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  createBattleControlPreset,
  getBattleControlSettings,
  getMusicVolume,
  getSoundEffectsVolume,
  getVibrationEnabled,
  saveBattleControlSettings,
  saveMusicVolume,
  saveSoundEffectsVolume,
  saveVibrationEnabled,
  updateMusicVolume,
  updateSoundEffectsVolume,
  type BattleControlSettings,
} from "@/constants/player-settings";
import { getRemoteAssetSource } from "@/services/assets";

const settingsBackdrop = getRemoteAssetSource("game/functions/background_1.png");
const settingsIcon = getRemoteAssetSource("game/icons/settings_1.png");
const vibrationIcon = getRemoteAssetSource("game/icons/vibrate_1.png");
const generalTabIcon = getRemoteAssetSource(
  "game/icons/general_settings_1.png",
);
const audioTabIcon = getRemoteAssetSource("game/icons/audio_1.png");
const controlsTabIcon = getRemoteAssetSource("game/icons/controller_1.png");

/**
 * Application settings screen composed of persisted audio, control, and general preferences.
 */
export default function SettingsScreen() {
  const [activeTab, setActiveTab] = useState<"general" | "audio" | "controls">(
    "general",
  );
  const [vibrationEnabled, setVibrationEnabled] = useState(true);
  const [soundEffectsVolume, setSoundEffectsVolume] = useState(0.75);
  const [musicVolume, setMusicVolume] = useState(0.5);
  const [battleControls, setBattleControls] = useState<BattleControlSettings>(
    createBattleControlPreset("righty"),
  );
  const [isCustomizingControls, setIsCustomizingControls] = useState(false);

  useEffect(() => {
    let isMounted = true;
    void Promise.all([
      getVibrationEnabled(),
      getSoundEffectsVolume(),
      getMusicVolume(),
    ]).then(([vibration, soundEffects, music]) => {
      if (!isMounted) return;
      setVibrationEnabled(vibration);
      setSoundEffectsVolume(soundEffects);
      setMusicVolume(music);
    });
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    void getBattleControlSettings().then((settings) => {
      if (!isMounted) return;
      setBattleControls(settings);
    });
    return () => {
      isMounted = false;
    };
  }, []);

  const toggleVibration = (enabled: boolean) => {
    setVibrationEnabled(enabled);
    void saveVibrationEnabled(enabled).catch(() => {
      setVibrationEnabled(!enabled);
    });
  };

  const changeSoundEffectsVolume = (volume: number) => {
    setSoundEffectsVolume(volume);
    updateSoundEffectsVolume(volume);
  };

  const changeMusicVolume = (volume: number) => {
    setMusicVolume(volume);
    updateMusicVolume(volume);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <Image
        source={settingsBackdrop}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        pointerEvents="none"
      />
      <View style={styles.scrim} />
      <View style={styles.page}>
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to menu"
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <BackIcon />
          </Pressable>
          <View style={styles.titleGroup}>
            <PixelArtImage
              asset="titleBox"
              style={StyleSheet.absoluteFill}
            />
            <Text style={styles.eyebrow}>WILD PAW · PREFERENCES</Text>
            <Text style={styles.title}>Settings</Text>
          </View>
          <Image
            source={settingsIcon}
            style={styles.headerIcon}
            contentFit="contain"
            accessibilityLabel="Settings"
          />
        </View>

        <View style={styles.card}>
          <PixelArtImage
            asset="panelBorder"
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.tabs}>
            <Pressable
              accessibilityRole="tab"
              accessibilityLabel="General"
              accessibilityState={{ selected: activeTab === "general" }}
              onPress={() => setActiveTab("general")}
              style={[
                styles.tabButton,
                activeTab === "general" && styles.tabButtonSelected,
              ]}
            >
              <PixelArtImage
                asset={activeTab === "general" ? "selectedTab" : "tab"}
                style={StyleSheet.absoluteFill}
              />
              <Image
                source={generalTabIcon}
                style={styles.tabIcon}
                contentFit="contain"
                pointerEvents="none"
              />
            </Pressable>
            <Pressable
              accessibilityRole="tab"
              accessibilityLabel="Audio"
              accessibilityState={{ selected: activeTab === "audio" }}
              onPress={() => setActiveTab("audio")}
              style={[
                styles.tabButton,
                activeTab === "audio" && styles.tabButtonSelected,
              ]}
            >
              <PixelArtImage
                asset={activeTab === "audio" ? "selectedTab" : "tab"}
                style={StyleSheet.absoluteFill}
              />
              <Image
                source={audioTabIcon}
                style={styles.tabIcon}
                contentFit="contain"
                pointerEvents="none"
              />
            </Pressable>
            <Pressable
              accessibilityRole="tab"
              accessibilityLabel="Control"
              accessibilityState={{ selected: activeTab === "controls" }}
              onPress={() => setActiveTab("controls")}
              style={[
                styles.tabButton,
                activeTab === "controls" && styles.tabButtonSelected,
              ]}
            >
              <PixelArtImage
                asset={activeTab === "controls" ? "selectedTab" : "tab"}
                style={StyleSheet.absoluteFill}
              />
              <Image
                source={controlsTabIcon}
                style={styles.tabIcon}
                contentFit="contain"
                pointerEvents="none"
              />
            </Pressable>
          </View>
          <ScrollView
            style={styles.settingsScroll}
            contentContainerStyle={styles.settingsScrollContent}
            showsVerticalScrollIndicator={false}
          >
            {activeTab === "general" ? (
              <View style={styles.settingsPanel}>
                <View style={styles.vibrationRow}>
                  <Image
                    source={vibrationIcon}
                    style={styles.vibrationIcon}
                    contentFit="contain"
                    pointerEvents="none"
                  />
                  <View style={styles.optionCopy}>
                    <Text style={styles.optionTitle}>Vibration</Text>
                    <Text style={styles.optionDescription}>
                      Damage feedback during matches
                    </Text>
                  </View>
                  <Switch
                    accessibilityLabel="Vibration on damage"
                    accessibilityHint="Turns damage vibration on or off"
                    value={vibrationEnabled}
                    onValueChange={toggleVibration}
                    trackColor={{ false: "#475569", true: "#16a34a" }}
                    thumbColor={vibrationEnabled ? "#dcfce7" : "#e2e8f0"}
                  />
                </View>
                <View style={styles.versionRow}>
                  <View style={styles.optionCopy}>
                    <Text style={styles.optionTitle}>App version</Text>
                    <Text style={styles.optionDescription}>
                      Installed version
                    </Text>
                  </View>
                  <Text style={styles.versionValue}>
                    {Application.nativeApplicationVersion ?? "Unavailable"}
                  </Text>
                </View>
              </View>
            ) : activeTab === "audio" ? (
              <View style={styles.settingsPanel}>
                <View style={styles.volumeHeading}>
                  <Text style={styles.optionTitle}>Sound effects</Text>
                  <Text style={styles.volumeValue}>
                    {Math.round(soundEffectsVolume * 100)}%
                  </Text>
                </View>
                <Slider
                  accessibilityLabel="Sound effects volume"
                  accessibilityValue={{
                    min: 0,
                    max: 100,
                    now: Math.round(soundEffectsVolume * 100),
                  }}
                  minimumValue={0}
                  maximumValue={1}
                  step={0.01}
                  value={soundEffectsVolume}
                  onValueChange={changeSoundEffectsVolume}
                  onSlidingComplete={(volume) =>
                    void saveSoundEffectsVolume(volume).catch(() => undefined)
                  }
                  minimumTrackTintColor="#4ade80"
                  maximumTrackTintColor="#334155"
                  thumbTintColor="#dcfce7"
                  style={styles.slider}
                />

                <View style={styles.divider} />

                <View style={styles.volumeHeading}>
                  <Text style={styles.optionTitle}>Music volume</Text>
                  <Text style={styles.volumeValue}>
                    {Math.round(musicVolume * 100)}%
                  </Text>
                </View>
                <Slider
                  accessibilityLabel="Music volume"
                  accessibilityValue={{
                    min: 0,
                    max: 100,
                    now: Math.round(musicVolume * 100),
                  }}
                  minimumValue={0}
                  maximumValue={1}
                  step={0.01}
                  value={musicVolume}
                  onValueChange={changeMusicVolume}
                  onSlidingComplete={(volume) =>
                    void saveMusicVolume(volume).catch(() => undefined)
                  }
                  minimumTrackTintColor="#4ade80"
                  maximumTrackTintColor="#334155"
                  thumbTintColor="#dcfce7"
                  style={styles.slider}
                />
              </View>
            ) : (
              <View style={styles.settingsPanel}>
                <Text style={styles.optionTitle}>Battle controls</Text>
                <Text style={styles.optionDescription}>
                  Choose a hand layout or open the full-screen battle layout
                  editor.
                </Text>
                <View style={styles.layoutOptions}>
                  {(
                    [
                      {
                        mode: "lefty",
                        title: "Lefty",
                        detail:
                          "Joystick on the right · Action buttons on the left",
                      },
                      {
                        mode: "righty",
                        title: "Righty",
                        detail:
                          "Joystick on the left · Action buttons on the right",
                      },
                      { mode: "custom", title: "Custom", detail: "Customize" },
                    ] as const
                  ).map(({ mode, title, detail }) => {
                    const selected = battleControls.mode === mode;
                    return (
                      <Pressable
                        key={mode}
                        accessibilityRole="radio"
                        accessibilityState={{ selected }}
                        onPress={() => {
                          if (mode === "custom") {
                            setIsCustomizingControls(true);
                          } else {
                            const preset = createBattleControlPreset(mode);
                            setBattleControls(preset);
                            void saveBattleControlSettings(preset).catch(
                              () => undefined,
                            );
                            setIsCustomizingControls(false);
                          }
                        }}
                        style={[
                          styles.layoutOption,
                          selected && styles.layoutOptionSelected,
                        ]}
                      >
                        <Text
                          style={[
                            styles.layoutOptionTitle,
                            selected && styles.layoutOptionTitleSelected,
                          ]}
                        >
                          {title}
                        </Text>
                        <Text style={styles.layoutOptionDetail}>{detail}</Text>
                      </Pressable>
                    );
                  })}
                </View>
                {battleControls.mode === "custom" ? (
                  <Text style={styles.layoutHint}>
                    Tap Custom to reopen the full-screen layout editor.
                  </Text>
                ) : (
                  <Text style={styles.layoutHint}>
                    Choose Custom to drag controls and adjust their size and
                    opacity.
                  </Text>
                )}
              </View>
            )}
          </ScrollView>
        </View>
      </View>
      {isCustomizingControls && (
        <ControlLayoutEditor
          settings={battleControls}
          onCancel={() => setIsCustomizingControls(false)}
          onSave={(savedSettings) => {
            setBattleControls(savedSettings);
            void saveBattleControlSettings(savedSettings).catch(
              () => undefined,
            );
            setIsCustomizingControls(false);
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#070e24",
  },
  scrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(2, 7, 24, 0.68)",
  },
  page: {
    flex: 1,
    width: "100%",
    maxWidth: 1000,
    alignSelf: "center",
    paddingHorizontal: 12,
    paddingTop: 4,
    paddingBottom: 4,
  },
  header: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 5,
  },
  backButton: {
    width: 58,
    height: 54,
    alignItems: "center",
    justifyContent: "center",
  },
  backButtonText: {
    color: "#d9f99d",
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 0.8,
  },
  titleGroup: {
    flex: 1,
    position: "relative",
    minHeight: 46,
    justifyContent: "center",
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  eyebrow: {
    color: "#c5b5ff",
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1.6,
  },
  title: {
    color: "#f5f7ff",
    fontSize: 19,
    fontWeight: "900",
    textShadowColor: "rgba(0,0,0,0.75)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 5,
  },
  headerIcon: {
    width: 34,
    height: 34,
  },
  card: {
    flex: 1,
    overflow: "hidden",
    paddingHorizontal: 12,
    paddingBottom: 12,
    borderRadius: 14,
    borderWidth: 0,
    borderColor: "transparent",
    backgroundColor: "rgba(7, 14, 36, 0.96)",
    shadowColor: "#000",
    shadowOpacity: 0.4,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
  settingsPanel: {
    width: "100%",
    maxWidth: 620,
    alignSelf: "center",
    padding: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(163, 230, 53, 0.3)",
    backgroundColor: "rgba(15, 35, 25, 0.94)",
    gap: 5,
  },
  tabs: {
    width: "100%",
    maxWidth: 620,
    alignSelf: "center",
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
    marginBottom: 8,
  },
  tabButton: {
    flex: 1,
    maxWidth: 190,
    minHeight: 34,
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
    borderRadius: 0,
    borderWidth: 0,
    borderColor: "transparent",
    backgroundColor: "transparent",
  },
  tabButtonSelected: {
    borderColor: "transparent",
    backgroundColor: "rgba(54, 83, 20, 0.72)",
  },
  tabIcon: { width: 26, height: 26 },
  settingsScroll: { flex: 1 },
  settingsScrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingBottom: 2,
  },
  layoutOptions: {
    flexDirection: "row",
    gap: 7,
    marginTop: 6,
    marginBottom: 5,
  },
  layoutOption: {
    flex: 1,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(217, 249, 157, 0.22)",
    backgroundColor: "rgba(4, 17, 13, 0.82)",
  },
  layoutOptionSelected: {
    borderColor: "#84cc16",
    backgroundColor: "rgba(54, 83, 20, 0.72)",
  },
  layoutOptionTitle: { color: "#cbd5e1", fontSize: 11, fontWeight: "900" },
  layoutOptionTitleSelected: { color: "#f0fdf4" },
  layoutOptionDetail: { color: "#9bb7aa", fontSize: 8, fontWeight: "700" },
  layoutHint: { color: "#9bb7aa", fontSize: 10, lineHeight: 15, marginTop: 4 },
  vibrationRow: {
    minHeight: 40,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  versionRow: {
    minHeight: 40,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: "rgba(217, 249, 157, 0.14)",
  },
  versionValue: {
    color: "#bef264",
    fontSize: 12,
    fontWeight: "900",
  },
  vibrationIcon: { width: 32, height: 32 },
  optionCopy: {
    flex: 1,
    gap: 2,
  },
  optionDescription: {
    color: "#9bb7aa",
    fontSize: 10,
    fontWeight: "600",
  },
  optionTitle: {
    color: "#f0fdf4",
    fontSize: 13,
    fontWeight: "900",
  },
  divider: {
    height: 1,
    marginVertical: 5,
    backgroundColor: "rgba(217, 249, 157, 0.14)",
  },
  volumeHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  volumeValue: {
    minWidth: 42,
    color: "#bef264",
    fontSize: 12,
    fontWeight: "900",
    textAlign: "right",
  },
  slider: {
    width: "100%",
    height: 32,
    marginTop: 1,
  },
});
