import { storage } from "@/services/storage";

import {
    DEFAULT_HERO_ID,
    HEROES,
    PROFILE_BORDERS,
    PROFILE_PICTURE_CHOICES,
} from "@/constants/game-catalog";
import { DEV_GRANT_ALL_STORE_ITEMS } from "@/constants/development-config";
import { BUDDIES } from "@/game/character/buddy/buddy-catalog";
import {
    DEFAULT_ORB_SKIN_ID,
    ORB_SKINS,
} from "@/game/character/orb/orb-catalog";
import {
  DEFAULT_WEAPON_ID,
  isWeaponId,
  type WeaponId,
  WEAPONS,
} from "@/game/character/weapon/weapon-catalog";
import {
  isTowerId,
  MAX_EQUIPPED_TOWERS,
  type TowerId,
} from "@/game/character/tower/tower-catalog";

const INVENTORY_STORAGE_KEY = DEV_GRANT_ALL_STORE_ITEMS
  ? "wild-paw.player-inventory.dev"
  : "wild-paw.player-inventory";
const inventoryListeners = new Set<(inventory: PlayerInventory) => void>();

export type PlayerInventory = {
  heroes: string[];
  profilePictures: string[];
  skins: string[];
  weapons: WeaponId[];
  equippedWeapon: WeaponId;
  equippedTowers: TowerId[];
  equippedOrb: boolean;
  orbSkins: string[];
  equippedOrbSkin: string;
  buddies: string[];
  equippedBuddy: string;
  borders: string[];
};

export const DEFAULT_PLAYER_INVENTORY: PlayerInventory = {
  heroes: [],
  profilePictures: [],
  skins: [],
  weapons: [DEFAULT_WEAPON_ID],
  equippedWeapon: DEFAULT_WEAPON_ID,
  equippedTowers: [],
  equippedOrb: false,
  orbSkins: [DEFAULT_ORB_SKIN_ID],
  equippedOrbSkin: DEFAULT_ORB_SKIN_ID,
  buddies: [],
  equippedBuddy: "",
  borders: [],
};

export function initializeDefaultPlayerInventory() {
  const ownedHeroes = DEV_GRANT_ALL_STORE_ITEMS
    ? HEROES.map((hero) => hero.id)
    : [DEFAULT_HERO_ID];
  DEFAULT_PLAYER_INVENTORY.weapons.splice(
    0,
    DEFAULT_PLAYER_INVENTORY.weapons.length,
    ...new Set(
      DEV_GRANT_ALL_STORE_ITEMS
        ? WEAPONS.map((weapon) => weapon.id)
        : [DEFAULT_WEAPON_ID],
    ),
  );
  DEFAULT_PLAYER_INVENTORY.equippedWeapon = DEFAULT_WEAPON_ID;
  DEFAULT_PLAYER_INVENTORY.heroes.splice(
    0,
    DEFAULT_PLAYER_INVENTORY.heroes.length,
    ...ownedHeroes,
  );
  DEFAULT_PLAYER_INVENTORY.profilePictures.splice(
    0,
    DEFAULT_PLAYER_INVENTORY.profilePictures.length,
    ...PROFILE_PICTURE_CHOICES.filter((picture) =>
      DEV_GRANT_ALL_STORE_ITEMS ||
      DEFAULT_PLAYER_INVENTORY.heroes.includes(picture.id),
    ).map((picture) => picture.id),
  );
  DEFAULT_PLAYER_INVENTORY.skins.splice(
    0,
    DEFAULT_PLAYER_INVENTORY.skins.length,
    ...(DEV_GRANT_ALL_STORE_ITEMS
      ? HEROES.flatMap((hero) =>
          hero.skins.map((skin) => `${hero.id}:${skin.id}`),
        )
      : []),
  );
  DEFAULT_PLAYER_INVENTORY.orbSkins.splice(
    0,
    DEFAULT_PLAYER_INVENTORY.orbSkins.length,
    ...(DEV_GRANT_ALL_STORE_ITEMS
      ? ORB_SKINS.map((skin) => skin.id)
      : [DEFAULT_ORB_SKIN_ID]),
  );
  DEFAULT_PLAYER_INVENTORY.buddies.splice(
    0,
    DEFAULT_PLAYER_INVENTORY.buddies.length,
    ...(DEV_GRANT_ALL_STORE_ITEMS ? BUDDIES.map((buddy) => buddy.id) : []),
  );
  DEFAULT_PLAYER_INVENTORY.borders.splice(
    0,
    DEFAULT_PLAYER_INVENTORY.borders.length,
    ...(DEV_GRANT_ALL_STORE_ITEMS
      ? PROFILE_BORDERS.filter((border) => border.id !== "none").map(
          (border) => border.id,
        )
      : []),
  );
}

const validOrbSkinIds = new Set(ORB_SKINS.map((skin) => skin.id));

function normalizeInventory(value: unknown): PlayerInventory {
  if (!value || typeof value !== "object") {
    return DEFAULT_PLAYER_INVENTORY;
  }

  const stored = value as {
    heroes?: unknown;
    profilePictures?: unknown;
    skins?: unknown;
    weapons?: unknown;
    equippedWeapon?: unknown;
    equippedTowers?: unknown;
    equippedOrb?: unknown;
    orbSkins?: unknown;
    equippedOrbSkin?: unknown;
    buddies?: unknown;
    equippedBuddy?: unknown;
    borders?: unknown;
  };
  const validHeroIds = new Set(HEROES.map((hero) => hero.id));
  const validProfilePictureIds = new Set(
    PROFILE_PICTURE_CHOICES.map((picture) => picture.id),
  );
  const validSkinIds = new Set(
    HEROES.flatMap((hero) => hero.skins.map((skin) => `${hero.id}:${skin.id}`)),
  );
  const validBuddyIds = new Set(BUDDIES.map((buddy) => buddy.id));
  const validBorderIds = new Set(
    PROFILE_BORDERS.filter((border) => border.id !== "none").map(
      (border) => border.id,
    ),
  );
  const heroes = Array.isArray(stored.heroes)
    ? stored.heroes.filter(
        (id): id is string => typeof id === "string" && validHeroIds.has(id),
      )
    : [];
  const storedProfilePictures = Array.isArray(stored.profilePictures)
    ? stored.profilePictures.filter(
        (id): id is string =>
          typeof id === "string" && validProfilePictureIds.has(id),
      )
    : [];
  const ownedHeroes = Array.from(
    new Set([
      DEFAULT_HERO_ID,
      ...(DEV_GRANT_ALL_STORE_ITEMS ? HEROES.map((hero) => hero.id) : []),
      ...heroes,
    ]),
  );
  const profilePictures = Array.from(
    new Set([
      ...(DEV_GRANT_ALL_STORE_ITEMS
        ? PROFILE_PICTURE_CHOICES.map((picture) => picture.id)
        : []),
      ...storedProfilePictures,
      ...ownedHeroes.filter((heroId) => validProfilePictureIds.has(heroId)),
    ]),
  );
  const skins = Array.from(
    new Set([
      ...(DEV_GRANT_ALL_STORE_ITEMS
        ? HEROES.flatMap((hero) =>
            hero.skins.map((skin) => `${hero.id}:${skin.id}`),
          )
        : []),
      ...(Array.isArray(stored.skins)
        ? stored.skins.filter(
            (id): id is string =>
              typeof id === "string" && validSkinIds.has(id),
          )
        : []),
    ]),
  );
  const weapons = Array.isArray(stored.weapons)
    ? stored.weapons.filter(
        (id): id is WeaponId => typeof id === "string" && isWeaponId(id),
      )
    : [];
  const ownedWeapons = Array.from(
    new Set<WeaponId>([
      DEFAULT_WEAPON_ID,
      ...(DEV_GRANT_ALL_STORE_ITEMS
        ? WEAPONS.map((weapon) => weapon.id)
        : []),
      ...weapons,
    ]),
  );
  const equippedWeapon =
    typeof stored.equippedWeapon === "string" &&
    isWeaponId(stored.equippedWeapon) &&
    ownedWeapons.includes(stored.equippedWeapon)
      ? stored.equippedWeapon
      : DEFAULT_WEAPON_ID;
  const equippedTowers = Array.isArray(stored.equippedTowers)
    ? stored.equippedTowers
        .filter(
          (id): id is TowerId => typeof id === "string" && isTowerId(id),
        )
        .slice(0, MAX_EQUIPPED_TOWERS)
    : [];
  const orbSkins = Array.isArray(stored.orbSkins)
    ? stored.orbSkins.filter(
        (id): id is string => typeof id === "string" && validOrbSkinIds.has(id),
      )
    : [];
  const ownedOrbSkins = Array.from(
    new Set([
      DEFAULT_ORB_SKIN_ID,
      ...(DEV_GRANT_ALL_STORE_ITEMS
        ? ORB_SKINS.map((skin) => skin.id)
        : []),
      ...orbSkins,
    ]),
  );
  const equippedOrbSkin =
    typeof stored.equippedOrbSkin === "string" &&
    ownedOrbSkins.includes(stored.equippedOrbSkin)
      ? stored.equippedOrbSkin
      : DEFAULT_ORB_SKIN_ID;
  const buddies = Array.isArray(stored.buddies)
    ? stored.buddies.filter(
        (id): id is string => typeof id === "string" && validBuddyIds.has(id),
      )
    : [];
  const ownedBuddies = Array.from(
    new Set([
      ...(DEV_GRANT_ALL_STORE_ITEMS ? BUDDIES.map((buddy) => buddy.id) : []),
      ...buddies,
    ]),
  );
  const borders = Array.isArray(stored.borders)
    ? Array.from(
        new Set(
          [
            ...(DEV_GRANT_ALL_STORE_ITEMS
              ? Array.from(validBorderIds)
              : []),
            ...stored.borders.filter(
              (id): id is string =>
                typeof id === "string" && validBorderIds.has(id),
            ),
          ],
        ),
      )
    : DEV_GRANT_ALL_STORE_ITEMS
      ? Array.from(validBorderIds)
      : [];
  const equippedBuddy =
    typeof stored.equippedBuddy === "string" &&
    ownedBuddies.includes(stored.equippedBuddy)
      ? stored.equippedBuddy
      : "";

  return {
    heroes: ownedHeroes,
    profilePictures,
    skins: Array.from(new Set(skins)),
    weapons: ownedWeapons,
    equippedWeapon,
    equippedTowers,
    equippedOrb: stored.equippedOrb === true,
    orbSkins: ownedOrbSkins,
    equippedOrbSkin,
    buddies: ownedBuddies,
    equippedBuddy,
    borders,
  };
}

/** Persistent ownership and equipment for heroes, weapons, skins, orbs, buddies, and profile items. */
export async function loadPlayerInventory() {
  const storedInventory = await storage.getItem(INVENTORY_STORAGE_KEY);
  if (!storedInventory) {
    return DEFAULT_PLAYER_INVENTORY;
  }

  try {
    return normalizeInventory(JSON.parse(storedInventory) as unknown);
  } catch {
    return DEFAULT_PLAYER_INVENTORY;
  }
}

export async function savePlayerInventory(inventory: PlayerInventory) {
  const normalizedInventory = normalizeInventory(inventory);
  await storage.setItem(
    INVENTORY_STORAGE_KEY,
    JSON.stringify(normalizedInventory),
  );
  for (const listener of inventoryListeners) listener(normalizedInventory);
}

export function subscribeToPlayerInventory(
  listener: (inventory: PlayerInventory) => void,
) {
  inventoryListeners.add(listener);
  return () => {
    inventoryListeners.delete(listener);
  };
}
