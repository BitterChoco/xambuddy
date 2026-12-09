import {
  savePlayerInventory,
  type PlayerInventory,
} from "@/constants/player-inventory";
import { getBuddy } from "@/game/character/buddy/buddy-catalog";
import { getOrbSkin } from "@/game/character/orb/orb-catalog";
import {
  isTowerId,
  MAX_EQUIPPED_TOWERS,
  type TowerId,
} from "@/game/character/tower/tower-catalog";
import {
  isWeaponId,
  type WeaponId,
} from "@/game/character/weapon/weapon-catalog";
import { getMultiplayerServerUrl } from "@/services/multiplayer-config";

import type { Href } from "expo-router";

export async function equipOrb(
  inventory: PlayerInventory,
  inventoryLoaded: boolean,
  playerLevel: number,
): Promise<{ inventory: PlayerInventory; ok: boolean }> {
  if (playerLevel < 5 || !inventoryLoaded) {
    return { inventory, ok: false };
  }
  const nextInventory = { ...inventory, equippedOrb: !inventory.equippedOrb };
  await savePlayerInventory(nextInventory);
  return { inventory: nextInventory, ok: true };
}

export async function equipOrbSkin(
  inventory: PlayerInventory,
  inventoryLoaded: boolean,
  playerLevel: number,
  orbSkinId: string,
): Promise<{ inventory: PlayerInventory; ok: boolean }> {
  if (
    playerLevel < 5 ||
    !inventoryLoaded ||
    !inventory.orbSkins.includes(orbSkinId)
  ) {
    return { inventory, ok: false };
  }
  const nextInventory = { ...inventory, equippedOrbSkin: orbSkinId };
  await savePlayerInventory(nextInventory);
  return { inventory: nextInventory, ok: true };
}

export async function equipBuddy(
  inventory: PlayerInventory,
  inventoryLoaded: boolean,
  playerLevel: number,
  buddyId: string,
): Promise<{ inventory: PlayerInventory; ok: boolean }> {
  if (
    playerLevel < 10 ||
    !inventoryLoaded ||
    (buddyId !== "" && !inventory.buddies.includes(buddyId))
  ) {
    return { inventory, ok: false };
  }
  const nextInventory = {
    ...inventory,
    equippedBuddy: inventory.equippedBuddy === buddyId ? "" : buddyId,
  };
  await savePlayerInventory(nextInventory);
  return { inventory: nextInventory, ok: true };
}

export async function equipWeapon(
  inventory: PlayerInventory,
  inventoryLoaded: boolean,
  weaponId: WeaponId,
): Promise<{ inventory: PlayerInventory; ok: boolean }> {
  if (
    !inventoryLoaded ||
    !isWeaponId(weaponId) ||
    !inventory.weapons.includes(weaponId)
  ) {
    return { inventory, ok: false };
  }
  const nextInventory = { ...inventory, equippedWeapon: weaponId };
  await savePlayerInventory(nextInventory);
  return { inventory: nextInventory, ok: true };
}

export async function equipTower(
  inventory: PlayerInventory,
  inventoryLoaded: boolean,
  towerId: TowerId,
): Promise<{ inventory: PlayerInventory; ok: boolean }> {
  if (
    !inventoryLoaded ||
    !isTowerId(towerId) ||
    inventory.equippedTowers.length >= MAX_EQUIPPED_TOWERS
  ) {
    return { inventory, ok: false };
  }
  const nextInventory = {
    ...inventory,
    equippedTowers: [...inventory.equippedTowers, towerId],
  };
  await savePlayerInventory(nextInventory);
  return { inventory: nextInventory, ok: true };
}

export async function unequipTower(
  inventory: PlayerInventory,
  inventoryLoaded: boolean,
  slot: number,
): Promise<{ inventory: PlayerInventory; ok: boolean }> {
  if (
    !inventoryLoaded ||
    !Number.isInteger(slot) ||
    slot < 0 ||
    slot >= inventory.equippedTowers.length
  ) {
    return { inventory, ok: false };
  }
  const equippedTowers = [...inventory.equippedTowers];
  equippedTowers.splice(slot, 1);
  const nextInventory = { ...inventory, equippedTowers };
  await savePlayerInventory(nextInventory);
  return { inventory: nextInventory, ok: true };
}

export function selectSkin(
  inventory: PlayerInventory,
  heroId: string,
  selectedSkins: Record<string, string>,
  skinId: string,
): Record<string, string> | null {
  if (!inventory.skins.includes(`${heroId}:${skinId}`)) return null;
  const next = { ...selectedSkins };
  if (next[heroId] === skinId) delete next[heroId];
  else next[heroId] = skinId;
  return next;
}

export type MultiplayerLobbyParams = {
  heroId: string;
  skinId: string;
  skinColor: string;
  playerName: string;
  profilePicture: string;
  profileBorder: string;
  inventory: PlayerInventory;
  playerLevel: number;
};

export async function connectToMultiplayerLobby(
  roomCode: string,
  role: "host" | "join",
  params: MultiplayerLobbyParams,
): Promise<{ pushed: boolean; message: string; href?: Href }> {
  if (!getMultiplayerServerUrl()) {
    return {
      pushed: false,
      message:
        "Online multiplayer is not configured. Set EXPO_PUBLIC_MULTIPLAYER_SERVER_URL to the deployed server URL.",
    };
  }

  const normalizedRoomCode = roomCode.trim().toUpperCase().replace(/[\s-]/g, "");
  if (
    role === "join" &&
    !/^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$/.test(normalizedRoomCode)
  ) {
    return {
      pushed: false,
      message: "Enter the 6-character room code shared by the host.",
    };
  }

  return {
    pushed: true,
    message: "",
    href: {
      pathname: "/game",
      params: {
        hero: params.heroId,
        skinId: params.skinId,
        skinColor: params.skinColor,
        mode: role === "host" ? "online-host" : "online-join",
        multiplayerRole: role,
        roomCode: role === "join" ? normalizedRoomCode : "",
        playerName: params.playerName,
        profilePicture: params.profilePicture,
        profileBorder: params.profileBorder,
        orbEquipped: String(
          params.inventory.equippedOrb && params.playerLevel >= 5,
        ),
        orbSkinId: params.inventory.equippedOrbSkin,
        buddyId:
          params.playerLevel >= 10 &&
          params.inventory.buddies.includes(params.inventory.equippedBuddy)
            ? params.inventory.equippedBuddy
            : "",
      },
    },
  };
}

export function getEquippedOrbSkinName(orbSkinId: string) {
  return getOrbSkin(orbSkinId).name;
}

export function getEquippedBuddyName(buddyId: string) {
  return getBuddy(buddyId)?.name ?? "Buddy";
}
