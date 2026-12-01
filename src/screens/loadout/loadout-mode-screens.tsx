import { SoundPressable as Pressable } from "@/components/ui/sound-pressable";
import type { LocalHost } from "@/screens/loadout/loadout-controller";
import { getRemoteAssetSource } from "@/services/remote-assets";
import { Image } from "expo-image";
import { StyleSheet, Text, TextInput, View } from "react-native";

export type LoadoutModeScreen = "play" | "multiplayer";
export type MultiplayerView = "choice" | "host" | "join";
const buttonImage = getRemoteAssetSource("game/functions/button_1.png");

type LoadoutModeScreensProps = {
  screen: LoadoutModeScreen;
  onOpenMultiplayer: () => void;
  multiplayerView: MultiplayerView;
  onMultiplayerViewChange: (view: MultiplayerView) => void;
  onStartBattle: () => void;
  onRefreshHosts: () => void;
  onHostMatch: () => void;
  onJoinMatch: (address: string) => void;
  isStartingHost: boolean;
  isScanningHosts: boolean;
  localHosts: LocalHost[];
  hostScanMessage: string;
  manualHostAddress: string;
  onManualHostAddressChange: (address: string) => void;
  playerName: string;
  onPlayerNameChange: (name: string) => void;
  onPlayerNameCommit: () => void;
};

function SpriteButton({
  title,
  subtitle,
  onPress,
  disabled = false,
  small = false,
  locked = false,
  emphasized = false,
}: {
  title: string;
  subtitle?: string;
  onPress: () => void;
  disabled?: boolean;
  small?: boolean;
  locked?: boolean;
  emphasized?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={locked ? `${title}, locked` : title}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.primaryButton,
        small && styles.primaryButtonSmall,
        disabled && styles.primaryButtonDisabled,
        pressed && !disabled && styles.primaryButtonPressed,
      ]}
    >
      {({ pressed }) => (
        <>
          <Image
            source={buttonImage}
            contentFit="contain"
            style={styles.buttonImage}
            pointerEvents="none"
          />
          {(pressed || emphasized) && !disabled && (
            <View
              pointerEvents="none"
              style={styles.primaryButtonPressedOverlay}
            />
          )}
          {locked && (
            <View pointerEvents="none" style={styles.lockBadge}>
              <Text style={styles.lockBadgeIcon}>🔒</Text>
            </View>
          )}
          <View pointerEvents="none" style={styles.primaryButtonLabels}>
            <Text
              style={[
                styles.primaryButtonText,
                small && styles.primaryButtonSmallText,
                emphasized && styles.primaryButtonEmphasizedText,
                subtitle && styles.primaryButtonWithSubtitleText,
              ]}
            >
              {title}
            </Text>
            {subtitle && (
              <Text style={styles.primaryButtonSubtitle}>{subtitle}</Text>
            )}
          </View>
        </>
      )}
    </Pressable>
  );
}

export function LoadoutModeScreens({
  screen,
  onOpenMultiplayer,
  multiplayerView,
  onMultiplayerViewChange,
  onStartBattle,
  onRefreshHosts,
  onHostMatch,
  onJoinMatch,
  isStartingHost,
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
    { id: "solo", label: "Solo", available: true },
    {
      id: "local",
      label: "Local Multiplayer",
      meta: "Wi-Fi / hotspot",
      available: true,
    },
    {
      id: "online",
      label: "Online Multiplayer",
      meta: "Coming soon",
      available: false,
    },
  ];

  return (
    <View style={styles.menuPage}>
      <View style={styles.subScreenShell}>
        <View style={styles.playSelectionCard}>
          <View style={styles.playSelectionHeader}>
            <View style={styles.playHeaderSpacer} />
            <Text style={styles.sectionTitle}>
              {screen === "play" ? "Select Mode" : "Local Match"}
            </Text>
            <View style={styles.playHeaderSpacer} />
          </View>

          {screen === "play" ? (
            <View style={styles.modeList}>
              {modes.map((mode) => (
                <SpriteButton
                  key={mode.id}
                  title={mode.label}
                  subtitle={!mode.available ? mode.meta : undefined}
                  small
                  emphasized={mode.id === "solo"}
                  disabled={!mode.available}
                  locked={!mode.available}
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
                <View style={styles.modeList}>
                  <SpriteButton
                    title="Host Match"
                    subtitle="Open a lobby"
                    small
                    onPress={() => onMultiplayerViewChange("host")}
                  />
                  <SpriteButton
                    title="Join Match"
                    subtitle="Pick a nearby host"
                    small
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
                      onPress={() => onMultiplayerViewChange("choice")}
                      style={styles.multiplayerBackButton}
                    >
                      <Text style={styles.multiplayerBackButtonText}>Back</Text>
                    </Pressable>
                  </View>
                  <Text style={styles.inputLabel}>Player name</Text>
                  <TextInput
                    value={playerName}
                    onChangeText={onPlayerNameChange}
                    onEndEditing={onPlayerNameCommit}
                    autoCapitalize="words"
                    placeholder="Player 1"
                    style={styles.input}
                  />
                  <Text style={styles.helperText}>
                    This phone will run the local lobby. Keep it open and
                    connected to Wi-Fi while other players join.
                  </Text>
                  <SpriteButton
                    title={isStartingHost ? "Starting..." : "Start hosting"}
                    small
                    disabled={isStartingHost}
                    onPress={onHostMatch}
                  />
                  {!!hostScanMessage && (
                    <Text style={styles.helperText}>{hostScanMessage}</Text>
                  )}
                </View>
              )}

              {multiplayerView === "join" && (
                <View style={styles.multiplayerPanel}>
                  <View style={styles.multiplayerNavRow}>
                    <Pressable
                      onPress={() => onMultiplayerViewChange("choice")}
                      style={styles.multiplayerBackButton}
                    >
                      <Text style={styles.multiplayerBackButtonText}>Back</Text>
                    </Pressable>
                  </View>
                  <Text style={styles.inputLabel}>Host IP address</Text>
                  <TextInput
                    value={manualHostAddress}
                    onChangeText={onManualHostAddressChange}
                    keyboardType="numbers-and-punctuation"
                    placeholder="192.168.1.25"
                    style={styles.input}
                  />
                  <View style={styles.inlineActions}>
                    <Pressable
                      onPress={onRefreshHosts}
                      disabled={isScanningHosts}
                      style={styles.inlineButton}
                    >
                      <Text style={styles.inlineButtonText}>
                        {isScanningHosts ? "Scanning..." : "Refresh"}
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => onJoinMatch(manualHostAddress)}
                      style={styles.inlineButtonPrimary}
                    >
                      <Text style={styles.inlineButtonText}>Connect</Text>
                    </Pressable>
                  </View>
                  <Text style={styles.helperText}>{hostScanMessage}</Text>
                  {localHosts.length === 0 && !isScanningHosts && (
                    <Text style={styles.emptyHostState}>
                      No hosts responded yet. Try the same Wi-Fi network or
                      hotspot, then refresh again.
                    </Text>
                  )}
                  {localHosts.map((host) => (
                    <Pressable
                      key={host.id}
                      onPress={() => onJoinMatch(host.address)}
                      style={styles.hostCard}
                    >
                      <Text style={styles.hostName}>{host.name}</Text>
                      <Text style={styles.hostAddress}>{host.address}</Text>
                      <Text style={styles.hostStatus}>
                        Status: {host.status}
                      </Text>
                    </Pressable>
                  ))}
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
  menuPage: { flex: 1 },
  subScreenShell: {
    flex: 1,
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  playSelectionCard: {
    width: "100%",
    maxWidth: 480,
    padding: 20,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: "rgba(255, 224, 160, 0.72)",
    backgroundColor: "rgba(5, 18, 14, 0.86)",
    shadowColor: "#000",
    shadowOpacity: 0.86,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 12,
  },
  playSelectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  playHeaderSpacer: { width: 68 },
  sectionTitle: {
    flex: 1,
    color: "#ebfff4",
    fontSize: 16,
    fontWeight: "800",
    textAlign: "center",
  },
  modeList: { width: "100%", alignItems: "center", gap: 4 },
  multiplayerPanel: { width: "100%", gap: 12 },
  multiplayerNavRow: { flexDirection: "row", justifyContent: "flex-start" },
  multiplayerBackButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(255, 224, 160, 0.8)",
    backgroundColor: "rgba(16, 27, 22, 0.85)",
  },
  multiplayerBackButtonText: {
    color: "#fff3c4",
    fontSize: 12,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  inputLabel: {
    color: "#fff3c4",
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
  input: {
    borderWidth: 1,
    borderColor: "rgba(255, 224, 160, 0.8)",
    borderRadius: 12,
    backgroundColor: "rgba(12, 23, 18, 0.9)",
    color: "#f8f3d0",
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    fontWeight: "700",
  },
  helperText: { color: "#d9f5dc", fontSize: 13, lineHeight: 19 },
  inlineActions: { flexDirection: "row", gap: 10 },
  inlineButton: {
    flex: 1,
    minHeight: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 224, 160, 0.8)",
    backgroundColor: "rgba(16, 27, 22, 0.85)",
  },
  inlineButtonPrimary: {
    flex: 1,
    minHeight: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(125, 211, 252, 0.9)",
    backgroundColor: "rgba(19, 40, 34, 0.9)",
  },
  inlineButtonText: { color: "#fff3c4", fontWeight: "800" },
  emptyHostState: { color: "#d9f5dc", fontSize: 13, lineHeight: 18 },
  hostCard: {
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(255, 224, 160, 0.7)",
    backgroundColor: "rgba(12, 23, 18, 0.82)",
    gap: 4,
  },
  hostName: { color: "#fff3c4", fontSize: 15, fontWeight: "800" },
  hostAddress: { color: "#d9f5dc", fontSize: 13, fontWeight: "600" },
  hostStatus: { color: "#7dd3fc", fontSize: 12, fontWeight: "700" },
  primaryButton: {
    width: "100%",
    aspectRatio: 3.1,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryButtonSmall: { width: "88%", maxWidth: 240, aspectRatio: 4.5 },
  buttonImage: { position: "absolute", width: "100%", height: "100%" },
  lockBadge: {
    position: "absolute",
    top: "12%",
    right: "14%",
    width: 30,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(255, 243, 196, 0.9)",
    backgroundColor: "rgba(41, 25, 12, 0.92)",
    zIndex: 2,
  },
  lockBadgeIcon: { fontSize: 11, lineHeight: 14 },
  primaryButtonPressed: { transform: [{ scale: 1.06 }] },
  primaryButtonPressedOverlay: {
    position: "absolute",
    width: "72%",
    height: "72%",
    borderRadius: 16,
    backgroundColor: "rgba(255, 232, 150, 0.2)",
  },
  primaryButtonLabels: {
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
  },
  primaryButtonDisabled: { opacity: 0.8 },
  primaryButtonText: {
    color: "#fff3c4",
    fontWeight: "900",
    fontSize: 20,
    textShadowColor: "#281507",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 3,
  },
  primaryButtonSmallText: { fontSize: 15 },
  primaryButtonWithSubtitleText: { fontSize: 17 },
  primaryButtonEmphasizedText: { fontSize: 21 },
  primaryButtonSubtitle: {
    color: "#fff3c4",
    fontSize: 10,
    fontWeight: "800",
    marginTop: 1,
    textShadowColor: "#281507",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
});
