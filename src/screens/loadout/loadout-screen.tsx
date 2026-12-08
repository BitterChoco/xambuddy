import { NewBadge } from "@/components/ui/new-badge";
import { ProfileBorderOverlay } from "@/components/ui/profile-border-overlay";
import { SoundPressable as Pressable } from "@/components/ui/sound-pressable";
import {
  getProfileBorderStyle,
  PROFILE_PICTURES,
  type HeroRecord,
  type ProfilePictureId,
  type SkinRecord,
} from "@/constants/game-catalog";
import type { ItemKind } from "@/constants/new-items";
import type { PlayerInventory } from "@/constants/player-inventory";
import { getBuddy } from "@/game/character/buddy/buddy-catalog";
import { getOrbSkin } from "@/game/character/orb/orb-catalog";
import type { WeaponId } from "@/game/character/weapon/weapon-catalog";
import type { TowerId } from "@/game/character/tower/tower-catalog";
import {
  HeroSelectionScreen,
  type HeroSelectionTab,
} from "@/screens/loadout/hero-selection-screen";
import type { LocalHost } from "@/screens/loadout/loadout-controller";
import {
  LoadoutModeScreens,
  type LoadoutModeScreen,
  type MultiplayerView,
} from "@/screens/loadout/loadout-mode-screens";
import { MainMenuScreen } from "@/screens/menu/main-menu-screen";
import { getRemoteAssetSource } from "@/services/assets";
import { useHasClaimableLoginReward } from "@/services/weekly-login";
import { Image } from "expo-image";
import { router, type Href } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export type LoadoutScreenName = "main" | "hero" | LoadoutModeScreen;

type LoadoutScreenProps = {
  screen: LoadoutScreenName;
  onScreenChange: (screen: LoadoutScreenName) => void;
  hero: HeroRecord;
  ownedHeroes: HeroRecord[];
  selectedHero: string;
  onSelectHero: (heroId: string) => void;
  heroMessage: string;
  ownedSkins: SkinRecord[];
  selectedSkin: SkinRecord;
  onSelectSkin: (skinId: string) => void;
  selectionTab: HeroSelectionTab;
  onSelectionTabChange: (tab: HeroSelectionTab) => void;
  inventory: PlayerInventory;
  inventoryLoaded: boolean;
  playerLevel: number;
  orbMessage: string;
  buddyMessage: string;
  weaponMessage: string;
  towerMessage: string;
  onToggleOrbEquipment: () => void;
  onEquipOrbSkin: (skinId: string) => void;
  onEquipBuddy: (buddyId: string) => void;
  onEquipWeapon: (weaponId: WeaponId) => void;
  onEquipTower: (towerId: TowerId) => void;
  onUnequipTower: (slot: number) => void;
  isNew: (kind: ItemKind, id: string) => boolean;
  hasNewItems: Record<ItemKind, boolean>;
  onItemSeen: (kind: ItemKind, id: string) => void;
  coinBalance: number;
  diamondBalance: number;
  playerName: string;
  profilePicture: ProfilePictureId;
  profileBorder: string;
  unreadMailCount: number;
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
  onPlayerNameChange: (name: string) => void;
  onPlayerNameCommit: () => void;
};

const menuBackground = require("@/assets/images/background_1.png");
const coinImage = getRemoteAssetSource("game/icons/coins_1.png");
const diamondImage = getRemoteAssetSource("game/icons/diamond_1.png");
const shopImage = getRemoteAssetSource("game/icons/shop_1.png");
const calendarImage = getRemoteAssetSource("game/icons/calendar_1.png");
const taskImage = getRemoteAssetSource("game/icons/task_1.png");
const settingsImage = getRemoteAssetSource("game/icons/settings_1.png");
const emailImage = getRemoteAssetSource("game/icons/email_1.png");
const rankImage = getRemoteAssetSource("game/icons/rank_1.png");
const friendsImage = getRemoteAssetSource("game/icons/friends_1.png");

function CurrencyBadge({
  balance,
  kind,
}: {
  balance: number;
  kind: "coin" | "diamond";
}) {
  const image = kind === "coin" ? coinImage : diamondImage;
  return (
    <View
      style={[styles.currencyBadge, kind === "diamond" && styles.diamondBadge]}
    >
      <Image
        source={image}
        style={styles.currencyIcon}
        contentFit="contain"
        accessibilityLabel={kind === "coin" ? "Coins" : "Diamonds"}
      />
      <Text style={styles.currencyText}>{balance.toLocaleString()}</Text>
    </View>
  );
}

function ProfileRail({
  name,
  picture,
  border,
  level,
  hasNew,
}: {
  name: string;
  picture: ProfilePictureId;
  border: string;
  level: number;
  hasNew: boolean;
}) {
  const hasLoginReward = useHasClaimableLoginReward();
  return (
    <View style={styles.profileRail}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open ${name}'s profile`}
        onPress={() => router.push("/profile" as Href)}
        style={styles.profileBadge}
      >
        <View
          style={[styles.profilePictureFrame, getProfileBorderStyle(border)]}
        >
          <Image
            source={PROFILE_PICTURES[picture]}
            style={styles.profilePicture}
            contentFit="cover"
            accessibilityLabel={`${picture} profile portrait`}
          />
          <ProfileBorderOverlay borderId={border} />
          {hasNew && <NewBadge style={{ top: -5, right: -5, zIndex: 20 }} />}
        </View>
        <View style={styles.profileIdentity}>
          <Text style={styles.profileLevelBadge}>LVL {level}</Text>
          <Text numberOfLines={1} style={styles.profileNameBadge}>
            {name || "Player 1"}
          </Text>
        </View>
      </Pressable>
      <Shortcut icon={shopImage} label="Open store" route="/store" />
      <Shortcut
        icon={calendarImage}
        label="Open events and rewards"
        route="/event"
        badge={hasLoginReward}
      />
      <Shortcut icon={taskImage} label="Open daily tasks" route="/tasks" />
      <Shortcut icon={settingsImage} label="Open settings" route="/settings" />
    </View>
  );
}

function Shortcut({
  icon,
  label,
  route,
  badge = false,
}: {
  icon: number | { uri: string; width?: number; height?: number };
  label: string;
  route: Href;
  badge?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => router.push(route)}
      style={styles.profileMenuIconTile}
    >
      {badge && <NewBadge />}
      <Image
        source={icon}
        style={styles.profileMenuIcon}
        contentFit="contain"
      />
    </Pressable>
  );
}

export function LoadoutScreen({
  screen,
  onScreenChange,
  hero,
  ownedHeroes,
  selectedHero,
  onSelectHero,
  heroMessage,
  ownedSkins,
  selectedSkin,
  onSelectSkin,
  selectionTab,
  onSelectionTabChange,
  inventory,
  inventoryLoaded,
  playerLevel,
  orbMessage,
  buddyMessage,
  weaponMessage,
  towerMessage,
  onToggleOrbEquipment,
  onEquipOrbSkin,
  onEquipBuddy,
  onEquipWeapon,
  onEquipTower,
  onUnequipTower,
  isNew,
  hasNewItems,
  onItemSeen,
  coinBalance,
  diamondBalance,
  playerName,
  profilePicture,
  profileBorder,
  unreadMailCount,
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
  onPlayerNameChange,
  onPlayerNameCommit,
}: LoadoutScreenProps) {
  const hasNewPlayableItems =
    hasNewItems.hero ||
    hasNewItems.skin ||
    hasNewItems.orb ||
    hasNewItems.buddy;

  return (
    <SafeAreaView style={styles.safeArea}>
      <Image
        source={menuBackground}
        style={styles.menuBackground}
        contentFit="cover"
        pointerEvents="none"
      />
      {(screen === "play" || screen === "multiplayer") && (
        <View pointerEvents="none" style={styles.modeScreenScrim} />
      )}
      {screen === "main" ? (
        <MainMenuScreen
          hasNewItems={hasNewPlayableItems}
          heroId={hero.id}
          equippedWeaponId={inventory.equippedWeapon}
          orbImage={
            inventory.equippedOrb && playerLevel >= 5
              ? getOrbSkin(inventory.equippedOrbSkin).orbImage
              : undefined
          }
          buddyImage={
            playerLevel >= 10 &&
            inventory.buddies.includes(inventory.equippedBuddy)
              ? getBuddy(inventory.equippedBuddy)?.source
              : undefined
          }
          onHeroPress={() => onScreenChange("hero")}
          onPlayPress={() => onScreenChange("play")}
        />
      ) : screen === "hero" ? (
        <HeroSelectionScreen
          coinBalance={coinBalance}
          diamondBalance={diamondBalance}
          hero={hero}
          ownedHeroes={ownedHeroes}
          selectedHero={selectedHero}
          onSelectHero={onSelectHero}
          heroMessage={heroMessage}
          ownedSkins={ownedSkins}
          selectedSkin={selectedSkin}
          onSelectSkin={onSelectSkin}
          selectionTab={selectionTab}
          onSelectionTabChange={onSelectionTabChange}
          inventory={inventory}
          inventoryLoaded={inventoryLoaded}
          playerLevel={playerLevel}
          orbMessage={orbMessage}
          buddyMessage={buddyMessage}
          weaponMessage={weaponMessage}
          towerMessage={towerMessage}
          onToggleOrbEquipment={onToggleOrbEquipment}
          onEquipOrbSkin={onEquipOrbSkin}
          onEquipBuddy={onEquipBuddy}
          onEquipWeapon={onEquipWeapon}
          onEquipTower={onEquipTower}
          onUnequipTower={onUnequipTower}
          onOpenStore={(tab) =>
            router.push({ pathname: "/store", params: { tab } } as Href)
          }
          isNew={isNew}
          hasNew={hasNewItems}
          onItemSeen={onItemSeen}
          onBack={() => onScreenChange("main")}
        />
      ) : (
        <LoadoutModeScreens
          screen={screen}
          onBackToMenu={() => onScreenChange("main")}
          onOpenMultiplayer={() => onScreenChange("multiplayer")}
          multiplayerView={multiplayerView}
          onMultiplayerViewChange={onMultiplayerViewChange}
          onStartBattle={onStartBattle}
          onRefreshHosts={onRefreshHosts}
          onHostMatch={onHostMatch}
          onJoinMatch={onJoinMatch}
          isStartingHost={isStartingHost}
          isConnecting={isConnecting}
          isScanningHosts={isScanningHosts}
          localHosts={localHosts}
          hostScanMessage={hostScanMessage}
          manualHostAddress={manualHostAddress}
          onManualHostAddressChange={onManualHostAddressChange}
          playerName={playerName}
          onPlayerNameChange={onPlayerNameChange}
          onPlayerNameCommit={onPlayerNameCommit}
        />
      )}
      {screen === "main" && (
        <View pointerEvents="box-none" style={styles.currencyPosition}>
          <View style={styles.currencyGroup}>
            <CurrencyBadge balance={diamondBalance} kind="diamond" />
            <CurrencyBadge balance={coinBalance} kind="coin" />
          </View>
          <View style={styles.menuShortcutStack}>
            <View style={styles.menuShortcutGroup}>
              <Shortcut
                icon={emailImage}
                label="Open mailbox"
                route="/mail"
                badge={unreadMailCount > 0}
              />
              <Shortcut
                icon={rankImage}
                label="Open player rankings"
                route="/rank"
              />
            </View>
            <Shortcut
              icon={friendsImage}
              label="Open friends"
              route="/friends"
            />
          </View>
        </View>
      )}
      {screen === "main" && (
        <View style={styles.profilePosition}>
          <ProfileRail
            name={playerName}
            picture={profilePicture}
            border={profileBorder}
            level={playerLevel}
            hasNew={hasNewItems.picture || hasNewItems.border}
          />
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "transparent" },
  menuBackground: { ...StyleSheet.absoluteFill },
  modeScreenScrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(2, 12, 9, 0.76)",
  },
  currencyPosition: {
    position: "absolute",
    top: 10,
    right: 12,
    zIndex: 40,
    alignItems: "flex-end",
  },
  currencyGroup: { flexDirection: "row", alignItems: "center", gap: 6 },
  currencyBadge: {
    minHeight: 34,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingHorizontal: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(217, 249, 157, 0.4)",
    backgroundColor: "rgba(5, 18, 14, 0.9)",
    zIndex: 30,
  },
  diamondBadge: { borderColor: "rgba(103, 232, 249, 0.55)" },
  currencyIcon: { width: 22, height: 22 },
  currencyText: { color: "#f0fdf4", fontSize: 13, fontWeight: "900" },
  menuShortcutStack: { alignItems: "flex-end", gap: 8, marginTop: 10 },
  menuShortcutGroup: { alignItems: "flex-end", gap: 8 },
  profilePosition: { position: "absolute", top: 10, left: 12, zIndex: 40 },
  profileRail: { alignItems: "flex-start", gap: 12 },
  profileBadge: { flexDirection: "row", alignItems: "flex-end", gap: 7 },
  profileIdentity: {
    maxWidth: 96,
    alignItems: "flex-start",
    justifyContent: "flex-end",
    gap: 2,
    paddingBottom: 2,
  },
  profileLevelBadge: {
    overflow: "hidden",
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(255, 224, 160, 0.8)",
    backgroundColor: "rgba(120, 83, 10, 0.72)",
    color: "#fff3c4",
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 0.6,
    textAlign: "center",
  },
  profilePictureFrame: {
    width: 58,
    height: 58,
    padding: 3,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: "rgba(255, 224, 160, 0.9)",
    backgroundColor: "rgba(5, 18, 14, 0.9)",
    shadowColor: "#000",
    shadowOpacity: 0.45,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 8,
  },
  profilePicture: {
    width: "100%",
    height: "100%",
    borderRadius: 5,
    shadowColor: "#000",
    shadowOpacity: 0.75,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
  profileNameBadge: {
    overflow: "hidden",
    maxWidth: 96,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(217, 249, 157, 0.55)",
    backgroundColor: "rgba(5, 18, 14, 0.9)",
    color: "#fff3c4",
    fontSize: 11,
    fontWeight: "900",
    textAlign: "left",
  },
  profileMenuIcon: { width: 30, height: 30 },
  profileMenuIconTile: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: "rgba(255, 224, 160, 0.75)",
    backgroundColor: "rgba(5, 18, 14, 0.9)",
    shadowColor: "#000",
    shadowOpacity: 0.55,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 8,
  },
});
