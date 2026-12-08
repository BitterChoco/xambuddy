import {
    getCoinBalance,
    subscribeToCoinBalance,
} from "@/constants/coin-wallet";
import {
    getDiamondBalance,
    subscribeToDiamondBalance,
} from "@/constants/diamond-wallet";
import {
    DEFAULT_HERO_ID,
    HEROES,
    type HeroRecord,
} from "@/constants/game-catalog";
import { useNewItems } from "@/constants/new-items";
import {
    getPlayerLevelProgress,
    getPlayerXp,
    subscribeToPlayerXp,
} from "@/constants/player-experience";
import type { HeroSelectionTab } from "@/screens/loadout/hero-selection-screen";
import type { LocalLobbyParams } from "@/screens/loadout/loadout-controller";
import {
    LoadoutScreen,
    type LoadoutScreenName,
} from "@/screens/loadout/loadout-screen";
import { useLoadoutEquipment } from "@/screens/loadout/use-loadout-equipment";
import { useLocalMultiplayerLobby } from "@/screens/loadout/use-local-multiplayer-lobby";
import { usePlayerProfile } from "@/screens/loadout/use-player-profile";
import { useMailbox } from "@/services/mailbox";
import { router } from "expo-router";
import type { ComponentProps } from "react";
import { useCallback, useEffect, useMemo, useState } from "react";

type LoadoutScreenProps = ComponentProps<typeof LoadoutScreen>;
const heroes = HEROES;

/** Owns loadout screen state and composes equipment, profile, and lobby hooks. */
export function useLoadoutState(): LoadoutScreenProps {
  const [screen, setScreen] = useState<LoadoutScreenName>("main");
  const [selectionTab, setSelectionTab] = useState<HeroSelectionTab>("hero");
  const [coinBalance, setCoinBalance] = useState(0);
  const [diamondBalance, setDiamondBalance] = useState(0);
  const [playerXp, setPlayerXp] = useState(0);
  const equipment = useLoadoutEquipment();
  const profile = usePlayerProfile();
  const { unreadCount: unreadMailCount } = useMailbox();
  const newItems = useNewItems(equipment.inventory, equipment.inventoryLoaded);
  const playerLevel = getPlayerLevelProgress(playerXp);

  useEffect(() => {
    let mounted = true;
    const unsubscribe = subscribeToCoinBalance(setCoinBalance);
    void getCoinBalance()
      .then((balance) => {
        if (mounted) setCoinBalance(balance);
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    const unsubscribe = subscribeToDiamondBalance(setDiamondBalance);
    void getDiamondBalance()
      .then((balance) => {
        if (mounted) setDiamondBalance(balance);
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    const unsubscribe = subscribeToPlayerXp(setPlayerXp);
    void getPlayerXp()
      .then((totalXp) => {
        if (mounted) setPlayerXp(totalXp);
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  const hero = useMemo(
    () =>
      heroes.find((entry) => entry.id === equipment.selectedHero) ??
      heroes.find((entry) => entry.id === DEFAULT_HERO_ID) ??
      (heroes[0] as HeroRecord),
    [equipment.selectedHero],
  );
  const ownedHeroes = useMemo(
    () =>
      heroes.filter((entry) => equipment.inventory.heroes.includes(entry.id)),
    [equipment.inventory.heroes],
  );
  const ownedSkins = useMemo(
    () =>
      hero.skins.filter((skin) =>
        equipment.inventory.skins.includes(`${hero.id}:${skin.id}`),
      ),
    [equipment.inventory.skins, hero],
  );
  const selectedSkin = useMemo(
    () =>
      ownedSkins.find(
        (skin) => skin.id === equipment.selectedSkins[hero.id],
      ) ?? {
        id: "",
        name: "No skin equipped",
        color: hero.accent,
      },
    [equipment.selectedSkins, hero, ownedSkins],
  );

  const startBattle = useCallback(() => {
    router.push({
      pathname: "/game",
      params: {
        hero: hero.id,
        skinId: selectedSkin.id,
        skinColor: selectedSkin.color,
        mode: "solo",
        playerName: profile.profileName.trim() || "Player 1",
        profilePicture: profile.profilePicture,
        profileBorder: profile.profileBorder,
        orbEquipped: String(
          equipment.inventory.equippedOrb && playerLevel.level >= 5,
        ),
        orbSkinId: equipment.inventory.equippedOrbSkin,
        buddyId:
          playerLevel.level >= 10 &&
          equipment.inventory.buddies.includes(
            equipment.inventory.equippedBuddy,
          )
            ? equipment.inventory.equippedBuddy
            : "",
      },
    });
  }, [
    equipment.inventory,
    hero.id,
    playerLevel.level,
    profile.profileBorder,
    profile.profileName,
    profile.profilePicture,
    selectedSkin,
  ]);

  const getLobbyParams = useCallback(
    (): LocalLobbyParams => ({
      heroId: hero.id,
      skinId: selectedSkin.id,
      skinColor: selectedSkin.color,
      playerName: profile.profileName.trim() || "Player 1",
      profilePicture: profile.profilePicture,
      profileBorder: profile.profileBorder,
      inventory: equipment.inventory,
      playerLevel: playerLevel.level,
    }),
    [
      equipment.inventory,
      hero.id,
      playerLevel.level,
      profile.profileBorder,
      profile.profileName,
      profile.profilePicture,
      selectedSkin,
    ],
  );
  const lobby = useLocalMultiplayerLobby(getLobbyParams);

  return {
    screen,
    onScreenChange: setScreen,
    hero,
    ownedHeroes,
    selectedHero: equipment.selectedHero,
    onSelectHero: equipment.selectHero,
    heroMessage: equipment.heroMessage,
    ownedSkins,
    selectedSkin,
    onSelectSkin: (skinId) => equipment.selectSkin(hero.id, skinId),
    selectionTab,
    onSelectionTabChange: setSelectionTab,
    inventory: equipment.inventory,
    inventoryLoaded: equipment.inventoryLoaded,
    playerLevel: playerLevel.level,
    orbMessage: equipment.orbMessage,
    buddyMessage: equipment.buddyMessage,
    weaponMessage: equipment.weaponMessage,
    towerMessage: equipment.towerMessage,
    onToggleOrbEquipment: () =>
      void equipment.toggleOrbEquipment(playerLevel.level),
    onEquipOrbSkin: (skinId) =>
      void equipment.equipOrbSkin(skinId, playerLevel.level),
    onEquipBuddy: (buddyId) =>
      void equipment.equipBuddy(buddyId, playerLevel.level),
    onEquipWeapon: (weaponId) => void equipment.equipWeapon(weaponId),
    onEquipTower: (towerId) => void equipment.equipTower(towerId),
    onUnequipTower: (slot) => void equipment.unequipTower(slot),
    isNew: newItems.isNew,
    hasNewItems: newItems.hasNew,
    onItemSeen: newItems.markSeen,
    coinBalance,
    diamondBalance,
    playerName: profile.profileName,
    profilePicture: profile.profilePicture,
    profileBorder: profile.profileBorder,
    unreadMailCount,
    multiplayerView: lobby.multiplayerView,
    onMultiplayerViewChange: lobby.setMultiplayerView,
    onStartBattle: startBattle,
    onRefreshHosts: () => void lobby.refreshLocalHosts(),
    onHostMatch: lobby.hostLocalMatch,
    onJoinMatch: lobby.joinLocalMatch,
    isStartingHost: lobby.isStartingHost,
    isConnecting: lobby.isConnecting,
    isScanningHosts: lobby.isScanningHosts,
    localHosts: lobby.localHosts,
    hostScanMessage: lobby.hostScanMessage,
    manualHostAddress: lobby.manualHostAddress,
    onManualHostAddressChange: lobby.setManualHostAddress,
    onPlayerNameChange: profile.setProfileName,
    onPlayerNameCommit: profile.commitProfileName,
  };
}
