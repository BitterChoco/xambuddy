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
import type { MultiplayerLobbyParams } from "@/screens/loadout/loadout-controller";
import {
    LoadoutScreen,
    type LoadoutScreenName,
} from "@/screens/loadout/loadout-screen";
import type { MainMenuMode } from "@/screens/menu/main-menu-screen";
import { useLoadoutEquipment } from "@/screens/loadout/use-loadout-equipment";
import { useMultiplayerLobby } from "@/screens/loadout/use-multiplayer-lobby";
import { usePlayerProfile } from "@/screens/loadout/use-player-profile";
import { useMailbox } from "@/services/mailbox";
import { storage } from "@/services/storage";
import { router, type Href } from "expo-router";
import type { ComponentProps } from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type LoadoutScreenProps = ComponentProps<typeof LoadoutScreen>;
const MAIN_MENU_MODE_KEY = "wild-paw.main-menu-mode";
const heroes = HEROES;

/** Owns loadout screen state and composes equipment, profile, and lobby hooks. */
export function useLoadoutState(): LoadoutScreenProps {
  const [screen, setScreen] = useState<LoadoutScreenName>("main");
  const [selectionTab, setSelectionTab] = useState<HeroSelectionTab>("hero");
  const [coinBalance, setCoinBalance] = useState(0);
  const [diamondBalance, setDiamondBalance] = useState(0);
  const [playerXp, setPlayerXp] = useState(0);
  const [selectedMainMenuMode, setSelectedMainMenuMode] =
    useState<MainMenuMode>("Adventure");
  const menuModeWriteVersion = useRef(0);
  const menuModeWriteQueue = useRef<Promise<void>>(Promise.resolve());
  const equipment = useLoadoutEquipment();
  const profile = usePlayerProfile();
  const { unreadCount: unreadMailCount } = useMailbox();
  const newItems = useNewItems(equipment.inventory, equipment.inventoryLoaded);
  const playerLevel = getPlayerLevelProgress(playerXp);

  useEffect(() => {
    let mounted = true;
    const readVersion = menuModeWriteVersion.current;
    void storage
      .getItem(MAIN_MENU_MODE_KEY)
      .then((storedMode) => {
        if (!mounted || menuModeWriteVersion.current !== readVersion) return;
        if (storedMode === "Adventure" || storedMode === "Survival") {
          setSelectedMainMenuMode(storedMode);
        } else if (storedMode !== null) {
          console.error("Saved main menu mode is invalid.", storedMode);
        }
      })
      .catch((error: unknown) => {
        console.error("Could not load the saved main menu mode.", error);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const onMainMenuModeChange = useCallback((mode: MainMenuMode) => {
    menuModeWriteVersion.current += 1;
    setSelectedMainMenuMode(mode);
    menuModeWriteQueue.current = menuModeWriteQueue.current
      .then(() => storage.setItem(MAIN_MENU_MODE_KEY, mode))
      .catch((error: unknown) => {
        console.error("Could not save the selected main menu mode.", error);
      });
  }, []);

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
  const openAdventure = useCallback(() => {
    router.push({
      pathname: "/adventure",
      params: {
        hero: hero.id,
        skinId: selectedSkin.id,
        skinColor: selectedSkin.color,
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
    } as Href);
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
    (): MultiplayerLobbyParams => ({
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
  const lobby = useMultiplayerLobby(getLobbyParams);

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
    onToggleOrbSkin: (skinId) =>
      void equipment.toggleOrbSkin(skinId, playerLevel.level),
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
    selectedMainMenuMode,
    onMainMenuModeChange,
    playerName: profile.profileName,
    profilePicture: profile.profilePicture,
    profileBorder: profile.profileBorder,
    unreadMailCount,
    multiplayerView: lobby.multiplayerView,
    onMultiplayerViewChange: lobby.setMultiplayerView,
    onStartBattle: startBattle,
    onOpenAdventure: openAdventure,
    onHostMatch: lobby.hostMultiplayerMatch,
    onJoinMatch: lobby.joinMultiplayerMatch,
    isStartingHost: lobby.isStartingHost,
    isConnecting: lobby.isConnecting,
    statusMessage: lobby.statusMessage,
    nearbyRooms: lobby.nearbyRooms,
    isDiscoveringRooms: lobby.isDiscoveringRooms,
    roomDiscoveryMessage: lobby.roomDiscoveryMessage,
    onRefreshNearbyRooms: lobby.refreshNearbyRooms,
    roomCode: lobby.roomCode,
    onRoomCodeChange: lobby.setRoomCode,
    onPlayerNameChange: profile.setProfileName,
    onPlayerNameCommit: profile.commitProfileName,
  };
}
