import { BackIcon } from "@/components/ui/back-icon";
import { SoundPressable as Pressable } from "@/components/ui/sound-pressable";
import type { LocalHost } from "@/screens/loadout/loadout-controller";
import { getRemoteAssetSource } from "@/services/assets";
import { Image } from "expo-image";
import { StyleSheet, Text, TextInput, View } from "react-native";

export type LoadoutModeScreen = "play" | "multiplayer";
export type MultiplayerView = "choice" | "host" | "join";
const playIcon = getRemoteAssetSource("game/icons/play_1.png");
const localMatchIcon = getRemoteAssetSource("game/icons/friends_1.png");

type LoadoutModeScreensProps = {
  screen: LoadoutModeScreen;
  onBackToMenu: () => void;
  onOpenMultiplayer: () => void;
  multiplayerView: MultiplayerView;
  onMultiplayerViewChange: (view: MultiplayerView) => void;
  onStartBattle: () => void;
  onRefreshHosts: () => void;
  onHostMatch: () => void;
  onJoinMatch: (address: string) => void;
  isStartingHost: boolean;
  isConnecting: boolean;
  isScanningHosts: boolean;
  localHosts: LocalHost[];
  hostScanMessage: string;
  manualHostAddress: string;
  onManualHostAddressChange: (address: string) => void;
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
  onRefreshHosts,
  onHostMatch,
  onJoinMatch,
  isStartingHost,
  isConnecting,
  isScanningHosts,
  localHosts,
  hostScanMessage,
  manualHostAddress,
  onManualHostAddressChange,
  playerName,
  onPlayerNameChange,
  onPlayerNameCommit,
}: LoadoutModeScreensProps) {
  const modes = [
    {
      id: "solo",
      label: "Solo",
      description: "Face the garden alone in Survival mode.",
      status: "SINGLE PLAYER",
      available: true,
    },
    {
      id: "local",
      label: "Local Multiplayer",
      description: "Team up over the same Wi-Fi or hotspot.",
      status: "WI-FI / HOTSPOT",
      available: true,
    },
    {
      id: "online",
      label: "Online Multiplayer",
      description: "Online matchmaking is on the way.",
      status: "COMING SOON",
      available: false,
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
          <View style={styles.titleGroup}>
            <Text style={styles.playEyebrow}>WILD PAW · PLAY</Text>
            <Text style={styles.pageTitle}>
              {screen === "play" ? "Select Mode" : "Local Match"}
            </Text>
          </View>
          {(screen === "play" || screen === "multiplayer") && (
            <Image
              source={screen === "play" ? playIcon : localMatchIcon}
              style={styles.headerIcon}
              contentFit="contain"
              accessibilityLabel={screen === "play" ? "Play" : "Local multiplayer"}
            />
          )}
        </View>
        <View style={[styles.playSelectionCard, styles.contentCardExpanded]}>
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
                    description="Open a lobby and invite someone nearby."
                    status="CREATE LOBBY"
                    onPress={() => onMultiplayerViewChange("host")}
                  />
                  <ModeOptionCard
                    index="02"
                    title="Join Match"
                    description="Find a nearby host or enter their address."
                    status="JOIN LOBBY"
                    onPress={() => {
                      onRefreshHosts();
                      onMultiplayerViewChange("join");
                    }}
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
                      <Text style={styles.multiplayerBackButtonText}>
                        ‹  HOST / JOIN
                      </Text>
                    </Pressable>
                  </View>
                  <View style={styles.multiplayerFormCard}>
                    <View style={styles.formBadge}>
                      <Text style={styles.formBadgeText}>HOST A MATCH</Text>
                    </View>
                    <Text style={styles.formTitle}>Create a local lobby</Text>
                    <Text style={styles.helperText}>
                      Your device will host the match. Keep it open and on Wi-Fi
                      or hotspot while others join.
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
                      <Text style={styles.formPrimaryButtonText}>
                        {isStartingHost
                          ? "STARTING LOBBY…"
                          : isConnecting
                            ? "CONNECTING…"
                            : "START HOSTING"}
                      </Text>
                    </Pressable>
                  </View>
                  {!!hostScanMessage && (
                    <Text style={styles.feedbackText}>{hostScanMessage}</Text>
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
                      <Text style={styles.multiplayerBackButtonText}>
                        ‹  HOST / JOIN
                      </Text>
                    </Pressable>
                  </View>
                  <View style={styles.multiplayerFormCard}>
                    <View style={styles.formBadge}>
                      <Text style={styles.formBadgeText}>JOIN A MATCH</Text>
                    </View>
                    <Text style={styles.formTitle}>Find your team</Text>
                    <Text style={styles.helperText}>
                      Connect to a host on the same Wi-Fi network or hotspot.
                    </Text>
                    <View style={styles.formField}>
                      <Text style={styles.inputLabel}>HOST IP ADDRESS</Text>
                      <TextInput
                        value={manualHostAddress}
                        onChangeText={onManualHostAddressChange}
                        editable={!isConnecting}
                        keyboardType="numbers-and-punctuation"
                        placeholder="192.168.1.25"
                        placeholderTextColor="#718579"
                        style={styles.input}
                      />
                    </View>
                    <View style={styles.inlineActions}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityState={{
                          disabled: isScanningHosts || isConnecting,
                        }}
                        onPress={onRefreshHosts}
                        disabled={isScanningHosts || isConnecting}
                        style={({ pressed }) => [
                          styles.inlineButton,
                          (isScanningHosts || isConnecting) &&
                            styles.formPrimaryButtonDisabled,
                          pressed &&
                            !isScanningHosts &&
                            !isConnecting &&
                            styles.formButtonPressed,
                        ]}
                      >
                        <Text style={styles.inlineButtonText}>
                          {isScanningHosts ? "SCANNING…" : "REFRESH HOSTS"}
                        </Text>
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityState={{ disabled: isConnecting }}
                        disabled={isConnecting}
                        onPress={() => onJoinMatch(manualHostAddress)}
                        style={({ pressed }) => [
                          styles.inlineButtonPrimary,
                          isConnecting && styles.formPrimaryButtonDisabled,
                          pressed && !isConnecting && styles.formButtonPressed,
                        ]}
                      >
                        <Text style={styles.formPrimaryButtonText}>
                          {isConnecting ? "CONNECTING…" : "CONNECT"}
                        </Text>
                      </Pressable>
                    </View>
                    {!!hostScanMessage && (
                      <Text style={styles.feedbackText}>{hostScanMessage}</Text>
                    )}
                    {localHosts.length === 0 && !isScanningHosts && (
                      <Text style={styles.emptyHostState}>
                        No nearby hosts yet. Check your Wi-Fi or hotspot, then
                        refresh.
                      </Text>
                    )}
                    {localHosts.length > 0 && (
                      <View style={styles.hostList}>
                        <Text style={styles.inputLabel}>AVAILABLE HOSTS</Text>
                        {localHosts.map((host) => (
                          <Pressable
                            key={host.id}
                            accessibilityRole="button"
                            accessibilityState={{ disabled: isConnecting }}
                            accessibilityLabel={`Join ${host.name} at ${host.address}`}
                            disabled={isConnecting}
                            onPress={() => onJoinMatch(host.address)}
                            style={({ pressed }) => [
                              styles.hostCard,
                              isConnecting && styles.formPrimaryButtonDisabled,
                              pressed && !isConnecting && styles.formButtonPressed,
                            ]}
                          >
                            <View style={styles.hostCardCopy}>
                              <Text style={styles.hostName}>{host.name}</Text>
                              <Text style={styles.hostAddress}>
                                {host.address}
                              </Text>
                            </View>
                            <Text style={styles.hostStatus}>
                              {host.status.toUpperCase()}  ›
                            </Text>
                          </Pressable>
                        ))}
                      </View>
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
  header: {
    width: "100%",
    maxWidth: 1000,
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 5,
  },
  backButton: {
    minWidth: 42,
    minHeight: 40,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(217, 249, 157, 0.28)",
    backgroundColor: "rgba(5, 18, 14, 0.82)",
  },
  titleGroup: { flex: 1 },
  pageTitle: {
    color: "#f0fdf4",
    fontSize: 19,
    fontWeight: "900",
    textShadowColor: "rgba(0,0,0,0.75)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 5,
  },
  headerIcon: { width: 34, height: 34 },
  playSelectionCard: {
    width: "100%",
    padding: 12,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: "rgba(217, 249, 157, 0.4)",
    backgroundColor: "rgba(4, 17, 13, 0.94)",
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.4,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
  contentCardExpanded: { flex: 1 },
  playEyebrow: {
    color: "#a3e635",
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 2,
  },
  modeSectionHeading: {
    alignSelf: "flex-start",
    marginBottom: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: "rgba(163, 230, 53, 0.15)",
  },
  modeSectionTitle: {
    color: "#bef264",
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1.2,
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
    flex: 1,
    minWidth: 0,
    minHeight: 142,
    justifyContent: "space-between",
    padding: 10,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "rgba(217, 249, 157, 0.2)",
    backgroundColor: "rgba(15, 35, 25, 0.94)",
  },
  modeOptionCardFeatured: {
    borderWidth: 1.5,
    borderColor: "rgba(163, 230, 53, 0.72)",
    backgroundColor: "rgba(48, 75, 35, 0.75)",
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
    fontWeight: "900",
  },
  modeOptionIndexTextFeatured: { color: "#d9f99d" },
  modeOptionStatus: {
    flexShrink: 1,
    color: "#bef264",
    fontSize: 7,
    fontWeight: "900",
    letterSpacing: 0.45,
    textAlign: "right",
  },
  modeOptionCopy: { flex: 1, justifyContent: "center", paddingVertical: 8 },
  modeOptionTitle: {
    color: "#f0fdf4",
    fontSize: 14,
    fontWeight: "900",
  },
  modeOptionDescription: {
    marginTop: 4,
    color: "#b5c8bc",
    fontSize: 9,
    lineHeight: 13,
  },
  modeOptionAction: {
    minHeight: 30,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(217, 249, 157, 0.24)",
    backgroundColor: "rgba(4, 17, 13, 0.65)",
  },
  modeOptionActionFeatured: {
    borderColor: "#a3e635",
    backgroundColor: "#a3e635",
  },
  modeOptionActionDisabled: { backgroundColor: "rgba(4, 17, 13, 0.35)" },
  modeOptionActionText: {
    color: "#d9f99d",
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 0.8,
  },
  modeOptionActionTextFeatured: { color: "#14220b" },
  multiplayerPanel: {
    flex: 1,
    width: "100%",
    maxWidth: 620,
    alignSelf: "center",
    gap: 10,
  },
  multiplayerNavRow: { flexDirection: "row", justifyContent: "flex-start" },
  multiplayerBackButton: {
    minHeight: 30,
    justifyContent: "center",
    paddingHorizontal: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(217, 249, 157, 0.28)",
    backgroundColor: "rgba(5, 18, 14, 0.82)",
  },
  multiplayerBackButtonText: {
    color: "#d9f99d",
    fontSize: 9,
    fontWeight: "900",
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  multiplayerFormCard: {
    flex: 1,
    width: "100%",
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(163, 230, 53, 0.35)",
    backgroundColor: "rgba(15, 35, 25, 0.94)",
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
    fontWeight: "900",
    letterSpacing: 1.1,
  },
  formTitle: { color: "#f0fdf4", fontSize: 17, fontWeight: "900" },
  inputLabel: {
    color: "#bef264",
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1.1,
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
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  helperText: { color: "#cbd5e1", fontSize: 11, lineHeight: 16 },
  feedbackText: { color: "#bef264", fontSize: 10, fontWeight: "700" },
  formPrimaryButton: {
    minHeight: 38,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: "#a3e635",
  },
  formPrimaryButtonDisabled: { opacity: 0.55 },
  formButtonPressed: { opacity: 0.8, transform: [{ scale: 0.98 }] },
  formPrimaryButtonText: {
    color: "#14220b",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.7,
  },
  inlineActions: { flexDirection: "row", gap: 10 },
  inlineButton: {
    flex: 1,
    minHeight: 38,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(217, 249, 157, 0.38)",
    backgroundColor: "rgba(4, 17, 13, 0.72)",
  },
  inlineButtonPrimary: {
    flex: 1,
    minHeight: 38,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
    borderRadius: 10,
    backgroundColor: "#a3e635",
  },
  inlineButtonText: {
    color: "#d9f99d",
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 0.4,
  },
  emptyHostState: { color: "#94a3b8", fontSize: 10, lineHeight: 15 },
  hostList: { gap: 7, marginTop: 3 },
  hostCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    padding: 10,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: "rgba(163, 230, 53, 0.28)",
    backgroundColor: "rgba(2, 12, 9, 0.7)",
  },
  hostCardCopy: { flex: 1, gap: 2 },
  hostName: { color: "#f0fdf4", fontSize: 12, fontWeight: "900" },
  hostAddress: { color: "#cbd5e1", fontSize: 10, fontWeight: "600" },
  hostStatus: {
    color: "#bef264",
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 0.3,
  },
});
