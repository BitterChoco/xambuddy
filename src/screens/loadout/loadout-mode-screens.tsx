import { BackIcon } from "@/components/ui/back-icon";
import { Text, TextInput } from "@/components/ui/pixel-font";
import { pixelScreenStyles } from "@/components/ui/pixel-screen-styles";
import { PixelScreenTitle } from "@/components/ui/pixel-screen-title";
import { PixelArtImage, PixelTitleBox } from "@/components/ui/pixel-ui";
import { SoundPressable as Pressable } from "@/components/ui/sound-pressable";
import type { NearbyHostRoom } from "@/screens/loadout/loadout-controller";
import { ScrollView, StyleSheet, View } from "react-native";

export type LoadoutModeScreen = "play" | "multiplayer";
export type MultiplayerView = "choice" | "host" | "join";

type LoadoutModeScreensProps = {
  screen: LoadoutModeScreen;
  onBackToMenu: () => void;
  onOpenMultiplayer: () => void;
  multiplayerView: MultiplayerView;
  onMultiplayerViewChange: (view: MultiplayerView) => void;
  onStartBattle: () => void;
  onHostMatch: () => void;
  onJoinMatch: (roomCode: string) => void;
  isStartingHost: boolean;
  isConnecting: boolean;
  statusMessage: string;
  nearbyRooms: NearbyHostRoom[];
  isDiscoveringRooms: boolean;
  roomDiscoveryMessage: string;
  onRefreshNearbyRooms: () => void;
  roomCode: string;
  onRoomCodeChange: (roomCode: string) => void;
  playerName: string;
  onPlayerNameChange: (name: string) => void;
  onPlayerNameCommit: () => void;
};

function ModeOptionCard({
  index,
  title,
  description,
  status,
  disabled = false,
  onPress,
}: {
  index: string;
  title: string;
  description: string;
  status: string;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${description}${disabled ? ", coming soon" : ""}`}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.modeOptionCard,
        index === "01" && styles.modeOptionCardFeatured,
        disabled && styles.modeOptionCardDisabled,
        pressed && !disabled && styles.modeOptionCardPressed,
      ]}
    >
      <PixelArtImage
        asset={index === "01" ? "selectedItemCard" : "itemCard"}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.modeOptionTopRow}>
        <View
          style={[
            styles.modeOptionIndex,
            index === "01" && styles.modeOptionIndexFeatured,
          ]}
        >
          <Text
            style={[
              styles.modeOptionIndexText,
              index === "01" && styles.modeOptionIndexTextFeatured,
            ]}
          >
            {index}
          </Text>
        </View>
        <Text style={styles.modeOptionStatus}>
          {disabled ? "🔒  LOCKED" : status}
        </Text>
      </View>
      <View style={styles.modeOptionCopy}>
        <Text style={styles.modeOptionTitle}>{title}</Text>
        <Text style={styles.modeOptionDescription}>{description}</Text>
      </View>
      <View
        style={[
          styles.modeOptionAction,
          index === "01" && styles.modeOptionActionFeatured,
          disabled && styles.modeOptionActionDisabled,
        ]}
      >
        <PixelArtImage
          asset={index === "01" ? "yellowButton" : "blueButton"}
          style={StyleSheet.absoluteFill}
        />
        <Text
          style={[
            styles.modeOptionActionText,
            index === "01" && styles.modeOptionActionTextFeatured,
          ]}
        >
          {disabled ? "SOON" : "SELECT  ›"}
        </Text>
      </View>
    </Pressable>
  );
}

export function LoadoutModeScreens({
  screen,
  onBackToMenu,
  onOpenMultiplayer,
  multiplayerView,
  onMultiplayerViewChange,
  onStartBattle,
  onHostMatch,
  onJoinMatch,
  isStartingHost,
  isConnecting,
  statusMessage,
  nearbyRooms,
  isDiscoveringRooms,
  roomDiscoveryMessage,
  onRefreshNearbyRooms,
  roomCode,
  onRoomCodeChange,
  playerName,
  onPlayerNameChange,
  onPlayerNameCommit,
}: LoadoutModeScreensProps) {
  const modes = [
    {
      id: "solo",
      label: "Survival",
      description: "Face the garden alone in Survival mode.",
      status: "SINGLE PLAYER",
      available: true,
    },
    {
      id: "local",
      label: "Room Code Multiplayer",
      description: "Play together over Wi-Fi or mobile data.",
      status: "ONLINE PLAY",
      available: true,
    },
  ];

  return (
    <View style={styles.menuPage}>
      <View style={styles.subScreenShell}>
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to menu"
            onPress={onBackToMenu}
            style={styles.backButton}
          >
            <BackIcon />
          </Pressable>
          <PixelTitleBox style={styles.titleGroup}>
            <PixelScreenTitle style={styles.title}>{screen === "play" ? "Select Mode" : "Online Match"}</PixelScreenTitle>
          </PixelTitleBox>
        </View>
        <View style={[styles.playSelectionCard, styles.contentCardExpanded]}>
          <PixelArtImage
            asset="panelBorder"
            style={StyleSheet.absoluteFill}
          />
          {(screen === "play" || multiplayerView === "choice") && (
            <View style={styles.modeSectionHeading}>
              <Text style={styles.modeSectionTitle}>
                {screen === "play" ? "AVAILABLE MODES" : "HOST OR JOIN"}
              </Text>
            </View>
          )}
          {screen === "play" ? (
            <View style={styles.modeGrid}>
              {modes.map((mode, index) => (
                <ModeOptionCard
                  key={mode.id}
                  index={`0${index + 1}`}
                  title={mode.label}
                  description={mode.description}
                  status={mode.status}
                  disabled={!mode.available}
                  onPress={() => {
                    if (mode.id === "solo") onStartBattle();
                    else if (mode.id === "local") onOpenMultiplayer();
                  }}
                />
              ))}
            </View>
          ) : (
            <>
              {multiplayerView === "choice" && (
                <View style={styles.modeGrid}>
                  <ModeOptionCard
                    index="01"
                    title="Host Match"
                    description="Create a room and share its code."
                    status="CREATE ROOM"
                    onPress={() => onMultiplayerViewChange("host")}
                  />
                  <ModeOptionCard
                    index="02"
                    title="Join Match"
                    description="Enter a room code shared by the host."
                    status="ENTER CODE"
                    onPress={() => onMultiplayerViewChange("join")}
                  />
                </View>
              )}

              {multiplayerView === "host" && (
                <View style={styles.multiplayerPanel}>
                  <View style={styles.multiplayerNavRow}>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => onMultiplayerViewChange("choice")}
                      style={styles.multiplayerBackButton}
                    >
                      <PixelArtImage
                        asset="blueButton"
                        style={StyleSheet.absoluteFill}
                      />
                      <Text style={styles.multiplayerBackButtonText}>
                        ‹  HOST / JOIN
                      </Text>
                    </Pressable>
                  </View>
                  <View style={styles.multiplayerFormCard}>
                    <PixelArtImage
                      asset="panelBorder"
                      style={StyleSheet.absoluteFill}
                    />
                    <View style={styles.formBadge}>
                      <Text style={styles.formBadgeText}>HOST A MATCH</Text>
                    </View>
                    <Text style={styles.formTitle}>Create an online room</Text>
                    <Text style={styles.helperText}>
                      Your room code will appear in the lobby. Share it with
                      the player you want to invite.
                    </Text>
                    <View style={styles.formField}>
                      <Text style={styles.inputLabel}>PLAYER NAME</Text>
                      <TextInput
                        value={playerName}
                        onChangeText={onPlayerNameChange}
                        onEndEditing={onPlayerNameCommit}
                        autoCapitalize="words"
                        placeholder="Player 1"
                        placeholderTextColor="#718579"
                        style={styles.input}
                      />
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityState={{
                        disabled: isStartingHost || isConnecting,
                      }}
                      disabled={isStartingHost || isConnecting}
                      onPress={onHostMatch}
                      style={({ pressed }) => [
                        styles.formPrimaryButton,
                        (isStartingHost || isConnecting) &&
                          styles.formPrimaryButtonDisabled,
                        pressed &&
                          !isStartingHost &&
                          !isConnecting &&
                          styles.formButtonPressed,
                      ]}
                    >
                      <PixelArtImage
                        asset="yellowButton"
                        style={StyleSheet.absoluteFill}
                      />
                      <Text style={styles.formPrimaryButtonText}>
                        {isStartingHost
                          ? "STARTING LOBBY…"
                          : isConnecting
                            ? "CONNECTING…"
                            : "CREATE ROOM"}
                      </Text>
                    </Pressable>
                  </View>
                  {!!statusMessage && (
                    <Text style={styles.feedbackText}>{statusMessage}</Text>
                  )}
                </View>
              )}

              {multiplayerView === "join" && (
                <View style={styles.multiplayerPanel}>
                  <View style={styles.multiplayerNavRow}>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => onMultiplayerViewChange("choice")}
                      style={styles.multiplayerBackButton}
                    >
                      <PixelArtImage
                        asset="blueButton"
                        style={StyleSheet.absoluteFill}
                      />
                      <Text style={styles.multiplayerBackButtonText}>
                        ‹  HOST / JOIN
                      </Text>
                    </Pressable>
                  </View>
                  <View style={styles.multiplayerFormCard}>
                    <PixelArtImage
                      asset="panelBorder"
                      style={StyleSheet.absoluteFill}
                    />
                    <View style={styles.formBadge}>
                      <Text style={styles.formBadgeText}>JOIN A MATCH</Text>
                    </View>
                    <Text style={styles.formTitle}>Join with a room code</Text>
                    <Text style={styles.helperText}>
                      Room codes work across Wi-Fi and mobile data.
                    </Text>
                    <View style={styles.formField}>
                      <Text style={styles.inputLabel}>ROOM CODE</Text>
                      <TextInput
                        value={roomCode}
                        onChangeText={onRoomCodeChange}
                        editable={!isConnecting}
                        autoCapitalize="characters"
                        autoCorrect={false}
                        maxLength={6}
                        keyboardType="default"
                        placeholder="ABC234"
                        placeholderTextColor="#718579"
                        style={styles.input}
                      />
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityState={{ disabled: isConnecting }}
                      disabled={isConnecting}
                      onPress={() => onJoinMatch(roomCode)}
                      style={({ pressed }) => [
                        styles.formPrimaryButton,
                        isConnecting && styles.formPrimaryButtonDisabled,
                        pressed && !isConnecting && styles.formButtonPressed,
                      ]}
                    >
                      <PixelArtImage
                        asset="yellowButton"
                        style={StyleSheet.absoluteFill}
                      />
                      <Text style={styles.formPrimaryButtonText}>
                        {isConnecting ? "JOINING ROOM…" : "JOIN ROOM"}
                      </Text>
                    </Pressable>
                    <View style={styles.roomDiscoveryHeader}>
                      <Text style={styles.inputLabel}>HOSTS ON THIS NETWORK</Text>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Refresh nearby hosts"
                        disabled={isDiscoveringRooms || isConnecting}
                        onPress={onRefreshNearbyRooms}
                        style={styles.roomRefreshButton}
                      >
                        <Text style={styles.roomRefreshText}>
                          {isDiscoveringRooms ? "SEARCHING…" : "REFRESH"}
                        </Text>
                      </Pressable>
                    </View>
                    <Text style={styles.helperText}>
                      Hosts connected through your Wi-Fi network appear here.
                    </Text>
                    <ScrollView
                      style={styles.nearbyRoomList}
                      contentContainerStyle={styles.nearbyRoomListContent}
                      keyboardShouldPersistTaps="handled"
                    >
                      {nearbyRooms.length > 0 ? (
                        nearbyRooms.map((room) => (
                          <Pressable
                            key={room.roomCode}
                            accessibilityRole="button"
                            accessibilityLabel={`Join ${room.hostName}'s room`}
                            accessibilityState={{ disabled: isConnecting }}
                            disabled={isConnecting}
                            onPress={() => onJoinMatch(room.roomCode)}
                            style={({ pressed }) => [
                              styles.nearbyRoomButton,
                              isConnecting && styles.nearbyRoomButtonDisabled,
                              pressed &&
                                !isConnecting &&
                                styles.formButtonPressed,
                            ]}
                          >
                            <View style={styles.nearbyRoomDetails}>
                              <Text style={styles.nearbyRoomName}>
                                {room.hostName}
                              </Text>
                              <Text style={styles.nearbyRoomCode}>
                                ROOM {room.roomCode}
                              </Text>
                            </View>
                            <Text style={styles.nearbyRoomStatus}>
                              {room.isRunning ? "IN GAME" : "WAITING"}
                            </Text>
                          </Pressable>
                        ))
                      ) : (
                        <Text style={styles.nearbyRoomEmpty}>
                          {isDiscoveringRooms
                            ? "SEARCHING FOR HOSTS…"
                            : roomDiscoveryMessage ||
                              "No open hosts found. You can still enter a room code."}
                        </Text>
                      )}
                    </ScrollView>
                    {!!statusMessage && (
                      <Text style={styles.feedbackText}>{statusMessage}</Text>
                    )}
                  </View>
                </View>
              )}
            </>
          )}
        </View>
      </View>
    </View>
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
  menuPage: { flex: 1, position: "relative" },
  subScreenShell: {
    flex: 1,
    width: "100%",
    maxWidth: 1000,
    alignSelf: "center",
    paddingHorizontal: 12,
    paddingTop: 4,
    paddingBottom: 4,
    alignItems: "stretch",
    justifyContent: "flex-start",
  },
  pageTitle: {
    color: "#f5f7ff",
    fontSize: 19,
    textShadowColor: "rgba(0,0,0,0.75)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 5,
  },
  playSelectionCard: {
    width: "100%",
    padding: 12,
    borderRadius: 14,
    borderWidth: 0,
    borderColor: "transparent",
    backgroundColor: "rgba(7, 14, 36, 0.96)",
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.4,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
  contentCardExpanded: { flex: 1 },
  modeSectionHeading: {
    alignSelf: "flex-start",
    marginBottom: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: "rgba(250, 204, 21, 0.15)",
  },
  modeSectionTitle: {
    color: "#ffdc62",
    fontSize: 9,
  },
  playSubtitle: {
    marginBottom: 10,
    color: "#cbd5e1",
    fontSize: 11,
    lineHeight: 15,
  },
  modeGrid: {
    flex: 1,
    flexDirection: "row",
    alignItems: "stretch",
    width: "100%",
    gap: 9,
  },
  modeOptionCard: {
    position: "relative",
    overflow: "hidden",
    flex: 1,
    minWidth: 0,
    minHeight: 142,
    justifyContent: "space-between",
    padding: 10,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "transparent",
    backgroundColor: "transparent",
  },
  modeOptionCardFeatured: {
    borderWidth: 0,
    borderColor: "transparent",
    backgroundColor: "transparent",
  },
  modeOptionCardDisabled: { opacity: 0.56 },
  modeOptionCardPressed: { transform: [{ scale: 0.97 }] },
  modeOptionTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 4,
  },
  modeOptionIndex: {
    width: 27,
    height: 27,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(217, 249, 157, 0.2)",
    backgroundColor: "rgba(4, 17, 13, 0.72)",
  },
  modeOptionIndexFeatured: {
    borderColor: "rgba(190, 242, 100, 0.55)",
    backgroundColor: "rgba(163, 230, 53, 0.16)",
  },
  modeOptionIndexText: {
    color: "#9bb7aa",
    fontSize: 9,
  },
  modeOptionIndexTextFeatured: { color: "#d9f99d" },
  modeOptionStatus: {
    flexShrink: 1,
    color: "#bef264",
    fontSize: 7,
    textAlign: "right",
  },
  modeOptionCopy: { flex: 1, justifyContent: "center", paddingVertical: 8 },
  modeOptionTitle: {
    color: "#f5f7ff",
    fontSize: 14,
  },
  modeOptionDescription: {
    marginTop: 4,
    color: "#c0c9e2",
    fontSize: 9,
    lineHeight: 13,
  },
  modeOptionAction: {
    position: "relative",
    overflow: "hidden",
    alignSelf: "flex-start",
    width: 96,
    minHeight: 30,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "transparent",
    backgroundColor: "transparent",
  },
  modeOptionActionFeatured: {
    borderColor: "transparent",
    backgroundColor: "transparent",
  },
  modeOptionActionDisabled: { backgroundColor: "transparent" },
  modeOptionActionText: {
    color: "#eaf0ff",
    fontSize: 8,
  },
  modeOptionActionTextFeatured: { color: "#241b05" },
  multiplayerPanel: {
    flex: 1,
    width: "100%",
    maxWidth: 620,
    alignSelf: "center",
    gap: 10,
  },
  multiplayerNavRow: { flexDirection: "row", justifyContent: "flex-start" },
  multiplayerBackButton: {
    position: "relative",
    overflow: "hidden",
    minHeight: 30,
    justifyContent: "center",
    paddingHorizontal: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "transparent",
    backgroundColor: "transparent",
  },
  multiplayerBackButtonText: {
    color: "#edf2ff",
    fontSize: 9,
    textTransform: "uppercase",
  },
  multiplayerFormCard: {
    position: "relative",
    flex: 1,
    width: "100%",
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "transparent",
    backgroundColor: "rgba(7, 14, 36, 0.96)",
    gap: 9,
  },
  formBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: "rgba(163, 230, 53, 0.15)",
  },
  formBadgeText: {
    color: "#bef264",
    fontSize: 8,
  },
  formTitle: { color: "#f0fdf4", fontSize: 17 },
  inputLabel: {
    color: "#bef264",
    fontSize: 9,
    textTransform: "uppercase",
  },
  formField: { gap: 5, marginTop: 2 },
  input: {
    minHeight: 42,
    borderWidth: 1.5,
    borderColor: "rgba(217, 249, 157, 0.42)",
    borderRadius: 10,
    backgroundColor: "rgba(2, 12, 9, 0.95)",
    color: "#f0fdf4",
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
  },
  helperText: { color: "#cbd5e1", fontSize: 11, lineHeight: 16 },
  feedbackText: { color: "#bef264", fontSize: 10 },
  roomDiscoveryHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 4,
  },
  roomRefreshButton: {
    minHeight: 26,
    justifyContent: "center",
    paddingHorizontal: 8,
    borderRadius: 8,
    backgroundColor: "rgba(190, 242, 100, 0.12)",
  },
  roomRefreshText: { color: "#bef264", fontSize: 8 },
  nearbyRoomList: { maxHeight: 130, flexGrow: 0 },
  nearbyRoomListContent: { gap: 6 },
  nearbyRoomButton: {
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: "rgba(190, 242, 100, 0.28)",
    borderRadius: 9,
    backgroundColor: "rgba(15, 35, 29, 0.92)",
  },
  nearbyRoomButtonDisabled: { opacity: 0.55 },
  nearbyRoomDetails: { flex: 1, gap: 3 },
  nearbyRoomName: { color: "#f0fdf4", fontSize: 10 },
  nearbyRoomCode: { color: "#94a3b8", fontSize: 8 },
  nearbyRoomStatus: {
    color: "#bef264",
    fontSize: 8,
    marginLeft: 8,
  },
  nearbyRoomEmpty: {
    paddingVertical: 12,
    color: "#cbd5e1",
    fontSize: 9,
    textAlign: "center",
  },
  formPrimaryButton: {
    position: "relative",
    overflow: "hidden",
    minHeight: 38,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: "transparent",
  },
  formPrimaryButtonDisabled: { opacity: 0.55 },
  formButtonPressed: { opacity: 0.8, transform: [{ scale: 0.98 }] },
  formPrimaryButtonText: {
    color: "#241b05",
    fontSize: 10,
  },
});
