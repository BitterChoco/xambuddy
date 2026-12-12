import { BackIcon } from "@/components/ui/back-icon";
import { ItemCard } from "@/components/ui/item-card";
import { NewBadge } from "@/components/ui/new-badge";
import { Text, TextInput } from "@/components/ui/pixel-font";
import { pixelScreenStyles } from "@/components/ui/pixel-screen-styles";
import { PixelScreenTitle } from "@/components/ui/pixel-screen-title";
import { PixelArtImage, PixelTitleBox } from "@/components/ui/pixel-ui";
import { ProfileBorderOverlay } from "@/components/ui/profile-border-overlay";
import { SoundPressable as Pressable } from "@/components/ui/sound-pressable";
import {
  DEFAULT_PROFILE_BORDER,
  DEFAULT_PROFILE_PICTURE,
  getProfileBorderStyle,
  isProfilePictureId,
  PROFILE_BORDERS,
  PROFILE_PICTURE_CHOICES,
  PROFILE_PICTURES,
  type ProfilePictureId,
} from "@/constants/game-catalog";
import { useNewItems } from "@/constants/new-items";
import {
  getPlayerLevelProgress,
  getPlayerXp,
  subscribeToPlayerXp,
} from "@/constants/player-experience";
import {
  DEFAULT_PLAYER_INVENTORY,
  loadPlayerInventory,
  type PlayerInventory,
} from "@/constants/player-inventory";
import { getRemoteAssetSource } from "@/services/assets";
import { storage } from "@/services/storage";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const PROFILE_STORAGE_KEY = "wild-paw.player-profile";
const profileBackdrop = getRemoteAssetSource("game/functions/background_1.png");

type ProfileTab = "profile" | "picture" | "border";
type SavedProfile = {
  name: string;
  picture: ProfilePictureId;
  border: string;
};

export default function ProfileScreen() {
  const [profileName, setProfileName] = useState("Player 1");
  const [profilePicture, setProfilePicture] = useState<ProfilePictureId>(
    DEFAULT_PROFILE_PICTURE,
  );
  const [profileBorder, setProfileBorder] = useState(DEFAULT_PROFILE_BORDER);
  const [profileTab, setProfileTab] = useState<ProfileTab>("profile");
  const [inventory, setInventory] = useState<PlayerInventory>(
    DEFAULT_PLAYER_INVENTORY,
  );
  const [playerXp, setPlayerXp] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const playerLevel = getPlayerLevelProgress(playerXp);
  const { isNew, markSeen, hasNew } = useNewItems(inventory, isLoaded);
  const selectedPicture = PROFILE_PICTURES[profilePicture];

  useEffect(() => {
    let isMounted = true;
    void Promise.all([
      storage.getItem(PROFILE_STORAGE_KEY),
      loadPlayerInventory(),
      getPlayerXp(),
    ])
      .then(([storedProfile, loadedInventory, xp]) => {
        if (!isMounted) return;
        setInventory(loadedInventory);
        setPlayerXp(xp);
        if (storedProfile) {
          const parsed = JSON.parse(storedProfile) as {
            name?: unknown;
            avatar?: unknown;
            picture?: unknown;
            border?: unknown;
          };
          if (typeof parsed.name === "string" && parsed.name.trim()) {
            setProfileName(parsed.name.trim().slice(0, 20));
          }
          const picture = parsed.picture ?? parsed.avatar;
          if (
            isProfilePictureId(picture) &&
            loadedInventory.profilePictures.includes(picture)
          ) {
            setProfilePicture(picture);
          }
          if (
            parsed.border === "none" ||
            (typeof parsed.border === "string" &&
              loadedInventory.borders.includes(parsed.border))
          ) {
            setProfileBorder(parsed.border);
          }
        }
      })
      .catch(() => {
        if (isMounted) setSaveMessage("Could not load your profile settings.");
      })
      .finally(() => {
        if (isMounted) setIsLoaded(true);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    void getPlayerXp().then((xp) => {
      if (isMounted) setPlayerXp(xp);
    });
    const unsubscribe = subscribeToPlayerXp(setPlayerXp);
    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    const timeout = setTimeout(() => {
      const profile: SavedProfile = {
        name: profileName.trim().slice(0, 20) || "Player 1",
        picture: profilePicture,
        border: profileBorder,
      };
      void storage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile))
        .catch(() => setSaveMessage("Could not save your profile. Try again."));
    }, 250);
    return () => clearTimeout(timeout);
  }, [isLoaded, profileBorder, profileName, profilePicture]);

  const availableBorders = useMemo(
    () =>
      PROFILE_BORDERS.filter(
        (border) =>
          border.id === "none" || inventory.borders.includes(border.id),
      ),
    [inventory.borders],
  );
  const availableProfilePictures = useMemo(
    () =>
      PROFILE_PICTURE_CHOICES.filter((picture) =>
        inventory.profilePictures.includes(picture.id),
      ),
    [inventory.profilePictures],
  );

  const selectBorder = (borderId: string) => {
    if (borderId !== "none" && !inventory.borders.includes(borderId)) {
      return;
    }
    setProfileBorder(borderId);
    setSaveMessage("");
  };

  const commitProfileName = () => {
    setProfileName((current) => current.trim().slice(0, 20) || "Player 1");
    setSaveMessage("");
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <Image
        source={profileBackdrop}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        pointerEvents="none"
      />
      <View style={styles.scrim} />
      <View style={[styles.page, StyleSheet.absoluteFill]}>
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to menu"
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <BackIcon />
          </Pressable>
          <PixelTitleBox style={styles.titleGroup}>
            <PixelScreenTitle style={styles.title}>PROFILE</PixelScreenTitle>
          </PixelTitleBox>
        </View>

        <View style={styles.tabs}>
          {(
            [
              { id: "profile", label: "PROFILE" },
              { id: "picture", label: "PICTURE" },
              { id: "border", label: "BORDER" },
            ] as const
          ).map((tab) => (
            <Pressable
              key={tab.id}
              accessibilityRole="tab"
              accessibilityState={{ selected: profileTab === tab.id }}
              onPress={() => setProfileTab(tab.id)}
              style={styles.tab}
            >
              <PixelArtImage
                asset={profileTab === tab.id ? "selectedTab" : "tab"}
                style={StyleSheet.absoluteFill}
              />
              <Text
                style={[
                  styles.tabText,
                  profileTab === tab.id && styles.activeTabText,
                ]}
              >
                {tab.label}
              </Text>
              {tab.id !== "profile" && hasNew[tab.id] && (
                <NewBadge style={{ top: 2, right: 2 }} />
              )}
            </Pressable>
          ))}
        </View>

        <View style={styles.card}>
          <PixelArtImage
            asset="panelBorder"
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.cardHeader}>
            <View>
              <Text style={styles.cardKicker}>PLAYER PROFILE</Text>
              <Text style={styles.cardTitle}>
                {profileTab === "profile"
                  ? "Profile summary"
                  : profileTab === "picture"
                    ? "Choose a picture"
                    : "Choose a border"}
              </Text>
            </View>
            <View style={styles.savedBadge}>
              <View style={styles.savedDot} />
              <Text style={styles.savedText}>SAVED ON THIS DEVICE</Text>
            </View>
          </View>

          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {profileTab === "profile" ? (
              <>
                <View style={styles.identityPanel}>
                  <View
                style={[
                  styles.avatarLargeFrame,
                  getProfileBorderStyle(profileBorder),
                ]}
              >
                {selectedPicture ? (
                  <Image
                    source={selectedPicture}
                    style={styles.avatarLarge}
                    contentFit="cover"
                    accessibilityLabel={`${profilePicture} profile picture`}
                  />
                ) : null}
                <ProfileBorderOverlay borderId={profileBorder} />
              </View>
              <View style={styles.nameEditor}>
                <Text style={styles.fieldLabel}>PLAYER NAME</Text>
                <TextInput
                  accessibilityLabel="Player name"
                  value={profileName}
                  onChangeText={(value) => {
                    setProfileName(value.slice(0, 20));
                    setSaveMessage("");
                  }}
                  onEndEditing={commitProfileName}
                  autoCapitalize="words"
                  autoCorrect={false}
                  maxLength={20}
                  placeholder="Player 1"
                  placeholderTextColor="#8ba89c"
                  returnKeyType="done"
                  selectTextOnFocus
                  style={styles.nameInput}
                />
                <Text style={styles.profileHint}>
                  Used in solo and multiplayer games.
                </Text>
              </View>
            </View>

            <View
              accessible
              accessibilityLabel={`Level ${playerLevel.level}, ${playerLevel.xpIntoLevel} of ${playerLevel.xpForNextLevel} XP to next level`}
              style={styles.levelPanel}
            >
              <View style={styles.levelHeading}>
                <Text style={styles.levelTitle}>PLAYER LEVEL</Text>
                <Text style={styles.levelValue}>LVL {playerLevel.level}</Text>
              </View>
              <View style={styles.levelProgressTrack}>
                <View
                  style={[
                    styles.levelProgressFill,
                    { width: `${playerLevel.progress * 100}%` },
                  ]}
                />
              </View>
              <Text style={styles.levelXpText}>
                {playerLevel.xpIntoLevel} / {playerLevel.xpForNextLevel} XP to
                next level
                <Text
                  style={styles.levelTotalXp}
                >{`  ·  ${playerLevel.totalXp} XP total`}</Text>
              </Text>
                </View>
              </>
            ) : (
              <View style={styles.optionsPanel}>
              {profileTab === "picture" ? (
                <View style={styles.optionGrid}>
                  {availableProfilePictures.map((picture) => {
                    const selected = profilePicture === picture.id;
                    return (
                      <ItemCard
                        key={picture.id}
                        item={{
                          id: picture.id,
                          name: picture.name,
                          kind: "picture",
                          rarity: picture.rarity ?? "common",
                          image: PROFILE_PICTURES[picture.id],
                          owned: true,
                        }}
                        selected={selected}
                        onPress={() => {
                          markSeen("picture", picture.id);
                          setProfilePicture(picture.id);
                          setSaveMessage("");
                        }}
                        accessibilityLabel={`${picture.name} profile picture`}
                        cardStyle={[
                          styles.optionCard,
                          selected && styles.optionCardSelected,
                        ]}
                        badge={
                          isNew("picture", picture.id) ? <NewBadge /> : undefined
                        }
                        showOwnedLabel={false}
                        cardBackgroundOpacity={1}
                      />
                    );
                  })}
                </View>
              ) : (
                <View>
                  <Text style={styles.borderHint}>
                    Unlock frames in the store to equip them.
                  </Text>
                  <View style={styles.optionGrid}>
                    {availableBorders.map((border) => {
                      const selected = profileBorder === border.id;
                      return (
                        <ItemCard
                          key={border.id}
                          item={{
                            id: border.id,
                            name: border.name,
                            kind: "border",
                            rarity: "common",
                            owned: true,
                          }}
                          selected={selected}
                          onPress={() => {
                            markSeen("border", border.id);
                            selectBorder(border.id);
                          }}
                          accessibilityLabel={`${border.name} profile border`}
                          cardStyle={[
                            styles.optionCard,
                            selected && styles.optionCardSelected,
                          ]}
                          badge={
                            isNew("border", border.id) ? (
                              <NewBadge />
                            ) : undefined
                          }
                          showOwnedLabel={false}
                          accessory={
                            <View
                              pointerEvents="none"
                              style={styles.profileBorderArtwork}
                            >
                              <View
                                style={[
                                  styles.optionImageFrame,
                                  getProfileBorderStyle(border.id),
                                ]}
                              >
                                <ProfileBorderOverlay borderId={border.id} />
                              </View>
                            </View>
                          }
                        />
                      );
                    })}
                  </View>
                </View>
              )}
            </View>
            )}
            {!!saveMessage && (
              <Text accessibilityRole="alert" style={styles.saveMessage}>
                {saveMessage}
              </Text>
            )}
          </ScrollView>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: pixelScreenStyles.safeArea,
  scrim: pixelScreenStyles.scrim,
  page: pixelScreenStyles.page,
  header: pixelScreenStyles.header,
  backButton: pixelScreenStyles.backButton,
  titleGroup: pixelScreenStyles.titleGroup,
  title: pixelScreenStyles.title,
  card: pixelScreenStyles.card,
  tabs: pixelScreenStyles.tabs,
  tab: pixelScreenStyles.tab,
  activeTab: pixelScreenStyles.activeTab,
  tabText: pixelScreenStyles.tabText,
  activeTabText: pixelScreenStyles.selectedTabText,
  content: pixelScreenStyles.content,
  eyebrow: {
    color: "#c5b5ff",
    fontSize: 9,
  },
  headerAvatar: { width: "100%", height: "100%", borderRadius: 10 },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(217, 249, 157, 0.15)",
  },
  cardKicker: {
    color: "#a3e635",
    fontSize: 8,
  },
  cardTitle: {
    marginTop: 2,
    color: "#f0fdf4",
    fontSize: 16,
  },
  savedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: "rgba(21, 128, 61, 0.28)",
    borderWidth: 1,
    borderColor: "rgba(134, 239, 172, 0.42)",
  },
  savedDot: {
    width: 6,
    height: 6,
    borderRadius: 999,
    backgroundColor: "#4ade80",
  },
  savedText: {
    color: "#bbf7d0",
    fontSize: 7,
  },
  identityPanel: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(163, 230, 53, 0.28)",
    backgroundColor: "rgba(15, 35, 25, 0.94)",
  },
  avatarLargeFrame: {
    width: 74,
    height: 74,
    padding: 4,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 22,
    borderWidth: 1,
    backgroundColor: "rgba(5, 18, 14, 0.9)",
  },
  avatarLarge: { width: "100%", height: "100%", borderRadius: 17 },
  nameEditor: { flex: 1, minWidth: 0, gap: 5 },
  fieldLabel: {
    color: "#9ae6b4",
    fontSize: 9,
  },
  nameInput: {
    minHeight: 38,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: "rgba(217, 249, 157, 0.32)",
    backgroundColor: "rgba(2, 12, 9, 0.8)",
    color: "#f0fdf4",
    fontSize: 14,
  },
  profileHint: { color: "#9bb7aa", fontSize: 9 },
  levelPanel: {
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "rgba(250, 204, 21, 0.28)",
    backgroundColor: "rgba(40, 31, 11, 0.55)",
  },
  levelHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  levelTitle: {
    color: "#fde68a",
    fontSize: 8,
  },
  levelValue: { color: "#fff3c4", fontSize: 11 },
  levelProgressTrack: {
    height: 6,
    overflow: "hidden",
    borderRadius: 999,
    backgroundColor: "rgba(15, 23, 42, 0.9)",
  },
  levelProgressFill: {
    height: "100%",
    borderRadius: 999,
    backgroundColor: "#facc15",
  },
  levelXpText: { color: "#fef3c7", fontSize: 8 },
  levelTotalXp: { color: "#cbd5e1" },
  tabIcon: { color: "#a7f3d0", fontSize: 15 },
  optionsPanel: {
    minHeight: 132,
    padding: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(217, 249, 157, 0.2)",
    backgroundColor: "rgba(4, 17, 13, 0.7)",
  },
  optionGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "stretch",
    justifyContent: "center",
    gap: 8,
  },
  borderHint: {
    marginBottom: 8,
    color: "#cbd5e1",
    fontSize: 10,
    textAlign: "center",
  },
  optionCard: {
    width: 104,
    height: 106,
    maxWidth: 104,
    maxHeight: 106,
    minHeight: 106,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    padding: 7,
    borderRadius: 13,
    backgroundColor: "rgba(10, 31, 25, 0.85)",
  },
  optionCardSelected: {
    backgroundColor: "rgba(120, 83, 10, 0.24)",
  },
  optionImageFrame: {
    width: 58,
    height: 58,
    padding: 3,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 17,
    borderWidth: 1,
    backgroundColor: "rgba(5, 18, 14, 0.9)",
    shadowRadius: 7,
  },
  profileBorderArtwork: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 26,
    left: 0,
    zIndex: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  saveMessage: {
    color: "#bbf7d0",
    fontSize: 9,
    textAlign: "right",
  },
});
