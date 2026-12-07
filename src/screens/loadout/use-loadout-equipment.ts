import { DEFAULT_HERO_ID } from "@/constants/game-catalog";
import {
    DEFAULT_PLAYER_INVENTORY,
    loadPlayerInventory,
    subscribeToPlayerInventory,
    type PlayerInventory,
} from "@/constants/player-inventory";
import {
  getSelectedHeroId,
  saveSelectedHeroId,
} from "@/constants/player-settings";
import {
    equipWeapon as persistWeaponEquipment,
    getEquippedBuddyName,
    getEquippedOrbSkinName,
    equipBuddy as persistBuddyEquipment,
    equipOrb as persistOrbEquipment,
    equipOrbSkin as persistOrbSkinEquipment,
    equipTower as persistTowerEquipment,
    selectSkin as toggleSkinSelection,
    unequipTower as persistTowerUnequipment,
} from "@/screens/loadout/loadout-controller";
import { getWeaponAssets, type WeaponId } from "@/game/character/weapon/weapon-catalog";
import { MAX_EQUIPPED_TOWERS, type TowerId } from "@/game/character/tower/tower-catalog";
import { useCallback, useEffect, useRef, useState } from "react";

export function useLoadoutEquipment() {
  const [inventory, setInventory] = useState<PlayerInventory>(
    DEFAULT_PLAYER_INVENTORY,
  );
  const [inventoryLoaded, setInventoryLoaded] = useState(false);
  const [selectedHero, setSelectedHero] = useState(DEFAULT_HERO_ID);
  const [heroMessage, setHeroMessage] = useState("");
  const [selectedSkins, setSelectedSkins] = useState<Record<string, string>>(
    {},
  );
  const [orbMessage, setOrbMessage] = useState("");
  const [buddyMessage, setBuddyMessage] = useState("");
  const [weaponMessage, setWeaponMessage] = useState("");
  const [towerMessage, setTowerMessage] = useState("");
  const selectedHeroRef = useRef(DEFAULT_HERO_ID);
  const selectedHeroSaveQueue = useRef(Promise.resolve());
  const mountedRef = useRef(false);

  useEffect(() => {
    let mounted = true;
    mountedRef.current = true;
    const unsubscribe = subscribeToPlayerInventory(setInventory);
    void loadPlayerInventory()
      .then(async (loadedInventory) => {
        if (!mounted) return;
        setInventory(loadedInventory);
        let savedHeroId: string;
        try {
          savedHeroId = await getSelectedHeroId();
        } catch {
          if (mounted) {
            selectedHeroRef.current = DEFAULT_HERO_ID;
            setSelectedHero(DEFAULT_HERO_ID);
            setHeroMessage(
              "Could not load your saved hero selection. Using the default hero.",
            );
          }
          return;
        }
        if (!mounted) return;
        const nextHeroId = loadedInventory.heroes.includes(savedHeroId)
          ? savedHeroId
          : DEFAULT_HERO_ID;
        selectedHeroRef.current = nextHeroId;
        setSelectedHero(nextHeroId);
        if (nextHeroId !== savedHeroId) {
          selectedHeroSaveQueue.current = selectedHeroSaveQueue.current
            .catch(() => undefined)
            .then(() => saveSelectedHeroId(nextHeroId))
            .catch(() => {
              if (selectedHeroRef.current === nextHeroId && mounted) {
                setHeroMessage(
                  "Could not save your selected hero. Please try again.",
                );
              }
            });
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (mounted) setInventoryLoaded(true);
      });
    return () => {
      mounted = false;
      mountedRef.current = false;
      unsubscribe();
    };
  }, []);

  const selectHero = useCallback(
    (heroId: string) => {
      if (!inventoryLoaded || !inventory.heroes.includes(heroId)) return;
      selectedHeroRef.current = heroId;
      setSelectedHero(heroId);
      setHeroMessage("");
      selectedHeroSaveQueue.current = selectedHeroSaveQueue.current
        .catch(() => undefined)
        .then(() => saveSelectedHeroId(heroId))
        .catch(() => {
          if (mountedRef.current && selectedHeroRef.current === heroId) {
            setHeroMessage(
              "Could not save your selected hero. Please try again.",
            );
          }
        });
    },
    [inventory.heroes, inventoryLoaded],
  );

  const toggleOrbEquipment = useCallback(
    async (playerLevel: number) => {
      try {
        const result = await persistOrbEquipment(
          inventory,
          inventoryLoaded,
          playerLevel,
        );
        if (!result.ok) return;
        setInventory(result.inventory);
        setOrbMessage(
          result.inventory.equippedOrb
            ? "Orb equipped. It will protect you in your next game."
            : "Orb unequipped.",
        );
      } catch {
        setOrbMessage("Could not save your orb equipment. Please try again.");
      }
    },
    [inventory, inventoryLoaded],
  );

  const equipOrbSkin = useCallback(
    async (orbSkinId: string, playerLevel: number) => {
      try {
        const result = await persistOrbSkinEquipment(
          inventory,
          inventoryLoaded,
          playerLevel,
          orbSkinId,
        );
        if (!result.ok) return;
        setInventory(result.inventory);
        setOrbMessage(`${getEquippedOrbSkinName(orbSkinId)} equipped.`);
      } catch {
        setOrbMessage("Could not save your orb skin. Please try again.");
      }
    },
    [inventory, inventoryLoaded],
  );

  const equipBuddy = useCallback(
    async (buddyId: string, playerLevel: number) => {
      try {
        const result = await persistBuddyEquipment(
          inventory,
          inventoryLoaded,
          playerLevel,
          buddyId,
        );
        if (!result.ok) return;
        setInventory(result.inventory);
        setBuddyMessage(
          result.inventory.equippedBuddy
            ? `${getEquippedBuddyName(result.inventory.equippedBuddy)} equipped.`
            : "Buddy unequipped.",
        );
      } catch {
        setBuddyMessage(
          "Could not save your buddy equipment. Please try again.",
        );
      }
    },
    [inventory, inventoryLoaded],
  );

  const equipWeapon = useCallback(
    async (weaponId: WeaponId) => {
      try {
        const result = await persistWeaponEquipment(
          inventory,
          inventoryLoaded,
          weaponId,
        );
        if (!result.ok) return;
        setInventory(result.inventory);
        setWeaponMessage(`${getWeaponAssets(weaponId).name} equipped.`);
      } catch {
        setWeaponMessage(
          "Could not save your weapon equipment. Please try again.",
        );
      }
    },
    [inventory, inventoryLoaded],
  );

  const equipTower = useCallback(
    async (towerId: TowerId) => {
      try {
        const result = await persistTowerEquipment(
          inventory,
          inventoryLoaded,
          towerId,
        );
        if (!result.ok) {
          if (inventory.equippedTowers.length >= MAX_EQUIPPED_TOWERS) {
            setTowerMessage(
              `You can equip up to ${MAX_EQUIPPED_TOWERS} towers.`,
            );
          }
          return;
        }
        setInventory(result.inventory);
        setTowerMessage(
          `Tower equipped (${result.inventory.equippedTowers.length}/${MAX_EQUIPPED_TOWERS}).`,
        );
      } catch {
        setTowerMessage(
          "Could not save your tower selection. Please try again.",
        );
      }
    },
    [inventory, inventoryLoaded],
  );

  const unequipTower = useCallback(
    async (slot: number) => {
      try {
        const result = await persistTowerUnequipment(
          inventory,
          inventoryLoaded,
          slot,
        );
        if (!result.ok) return;
        setInventory(result.inventory);
        setTowerMessage(
          `Tower removed (${result.inventory.equippedTowers.length}/${MAX_EQUIPPED_TOWERS}).`,
        );
      } catch {
        setTowerMessage(
          "Could not save your tower selection. Please try again.",
        );
      }
    },
    [inventory, inventoryLoaded],
  );

  const selectSkin = useCallback(
    (heroId: string, skinId: string) => {
      const next = toggleSkinSelection(
        inventory,
        heroId,
        selectedSkins,
        skinId,
      );
      if (next) setSelectedSkins(next);
    },
    [inventory, selectedSkins],
  );

  return {
    inventory,
    inventoryLoaded,
    selectedHero,
    selectHero,
    selectedSkins,
    heroMessage,
    orbMessage,
    buddyMessage,
    weaponMessage,
    towerMessage,
    toggleOrbEquipment,
    equipOrbSkin,
    equipBuddy,
    equipWeapon,
    equipTower,
    unequipTower,
    selectSkin,
  };
}
