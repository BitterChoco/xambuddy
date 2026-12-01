import type { BundledImage } from "@/constants/game-catalog";
import { getRemoteAssetSource } from "@/services/remote-assets";

export type OrbSkin = {
  id: string;
  name: string;
  rarity: "common" | "rare" | "epic" | "legendary" | "mythic";
  orbImage: BundledImage;
  laserImage: BundledImage;
};

export const DEFAULT_ORB_SKIN_ID = "orb_1";

/** Static orb-skin catalog containing names, rarity tiers, and orb/laser image assets. */
export const ORB_SKINS: OrbSkin[] = [
  {
    id: "orb_1",
    name: "Scout Drone",
    rarity: "common",
    orbImage: getRemoteAssetSource("game/orbs/orb_1-1.png"),
    laserImage: getRemoteAssetSource("game/orbs/orb_1-2.png"),
  },
  {
    id: "orb_2",
    name: "Golden Warden",
    rarity: "common",
    orbImage: getRemoteAssetSource("game/orbs/orb_2-1.png"),
    laserImage: getRemoteAssetSource("game/orbs/orb_2-2.png"),
  },
  {
    id: "orb_3",
    name: "Void Stalker",
    rarity: "common",
    orbImage: getRemoteAssetSource("game/orbs/orb_3-1.png"),
    laserImage: getRemoteAssetSource("game/orbs/orb_3-2.png"),
  },
  {
    id: "orb_4",
    name: "Celestial Halo",
    rarity: "common",
    orbImage: getRemoteAssetSource("game/orbs/orb_4-1.png"),
    laserImage: getRemoteAssetSource("game/orbs/orb_4-2.png"),
  },
  {
    id: "orb_5",
    name: "Cupid Eye",
    rarity: "common",
    orbImage: getRemoteAssetSource("game/orbs/orb_5-1.png"),
    laserImage: getRemoteAssetSource("game/orbs/orb_5-2.png"),
  },
  {
    id: "orb_6",
    name: "Forest Guardian",
    rarity: "common",
    orbImage: getRemoteAssetSource("game/orbs/orb_6-1.png"),
    laserImage: getRemoteAssetSource("game/orbs/orb_6-2.png"),
  },
  {
    id: "orb_7",
    name: "Blazing Ember",
    rarity: "rare",
    orbImage: getRemoteAssetSource("game/orbs/orb_7-1.png"),
    laserImage: getRemoteAssetSource("game/orbs/orb_7-2.png"),
  },
  {
    id: "orb_8",
    name: "Frost Crystal",
    rarity: "rare",
    orbImage: getRemoteAssetSource("game/orbs/orb_8-1.png"),
    laserImage: getRemoteAssetSource("game/orbs/orb_8-2.png"),
  },
  {
    id: "orb_9",
    name: "Tidal Vortex",
    rarity: "rare",
    orbImage: getRemoteAssetSource("game/orbs/orb_9-1.png"),
    laserImage: getRemoteAssetSource("game/orbs/orb_9-2.png"),
  },
  {
    id: "orb_10",
    name: "Storm Core",
    rarity: "rare",
    orbImage: getRemoteAssetSource("game/orbs/orb_10-1.png"),
    laserImage: getRemoteAssetSource("game/orbs/orb_10-2.png"),
  },
  {
    id: "orb_11",
    name: "Cosmic Voyager",
    rarity: "rare",
    orbImage: getRemoteAssetSource("game/orbs/orb_11-1.png"),
    laserImage: getRemoteAssetSource("game/orbs/orb_11-2.png"),
  },
  {
    id: "orb_12",
    name: "Panda Pal",
    rarity: "rare",
    orbImage: getRemoteAssetSource("game/orbs/orb_12-1.png"),
    laserImage: getRemoteAssetSource("game/orbs/orb_12-2.png"),
  },
  {
    id: "orb_13",
    name: "Midnight Kitty",
    rarity: "rare",
    orbImage: getRemoteAssetSource("game/orbs/orb_13-1.png"),
    laserImage: getRemoteAssetSource("game/orbs/orb_13-2.png"),
  },
  {
    id: "orb_14",
    name: "Spring Bunny",
    rarity: "rare",
    orbImage: getRemoteAssetSource("game/orbs/orb_14-1.png"),
    laserImage: getRemoteAssetSource("game/orbs/orb_14-2.png"),
  },
  {
    id: "orb_15",
    name: "Festive Watcher",
    rarity: "epic",
    orbImage: getRemoteAssetSource("game/orbs/orb_15-1.png"),
    laserImage: getRemoteAssetSource("game/orbs/orb_15-2.png"),
  },
  {
    id: "orb_16",
    name: "Arcane Witchling",
    rarity: "epic",
    orbImage: getRemoteAssetSource("game/orbs/orb_16-1.png"),
    laserImage: getRemoteAssetSource("game/orbs/orb_16-2.png"),
  },
  {
    id: "orb_17",
    name: "Crimson Corsair",
    rarity: "epic",
    orbImage: getRemoteAssetSource("game/orbs/orb_17-1.png"),
    laserImage: getRemoteAssetSource("game/orbs/orb_17-2.png"),
  },
  {
    id: "orb_18",
    name: "Shadow Shinobi",
    rarity: "epic",
    orbImage: getRemoteAssetSource("game/orbs/orb_18-1.png"),
    laserImage: getRemoteAssetSource("game/orbs/orb_18-2.png"),
  },
  {
    id: "orb_19",
    name: "Imperial Sun",
    rarity: "epic",
    orbImage: getRemoteAssetSource("game/orbs/orb_19-1.png"),
    laserImage: getRemoteAssetSource("game/orbs/orb_19-2.png"),
  },
  {
    id: "orb_20",
    name: "Royal Monarch",
    rarity: "legendary",
    orbImage: getRemoteAssetSource("game/orbs/orb_20-1.png"),
    laserImage: getRemoteAssetSource("game/orbs/orb_20-2.png"),
  },
  {
    id: "orb_21",
    name: "Demon Overseer",
    rarity: "legendary",
    orbImage: getRemoteAssetSource("game/orbs/orb_21-1.png"),
    laserImage: getRemoteAssetSource("game/orbs/orb_21-2.png"),
  },
  {
    id: "orb_22",
    name: "Bull Guardian",
    rarity: "legendary",
    orbImage: getRemoteAssetSource("game/orbs/orb_22-1.png"),
    laserImage: getRemoteAssetSource("game/orbs/orb_22-2.png"),
  },
  {
    id: "orb_23",
    name: "Honeywing",
    rarity: "legendary",
    orbImage: getRemoteAssetSource("game/orbs/orb_23-1.png"),
    laserImage: getRemoteAssetSource("game/orbs/orb_23-2.png"),
  },
  {
    id: "orb_24",
    name: "Cyber Buddy",
    rarity: "legendary",
    orbImage: getRemoteAssetSource("game/orbs/orb_24-1.png"),
    laserImage: getRemoteAssetSource("game/orbs/orb_24-2.png"),
  },
  {
    id: "orb_25",
    name: "Pumpkin Sentinel",
    rarity: "legendary",
    orbImage: getRemoteAssetSource("game/orbs/orb_25-1.png"),
    laserImage: getRemoteAssetSource("game/orbs/orb_25-2.png"),
  },
  {
    id: "orb_26",
    name: "Spirit Bloom",
    rarity: "mythic",
    orbImage: getRemoteAssetSource("game/orbs/orb_26-1.png"),
    laserImage: getRemoteAssetSource("game/orbs/orb_26-2.png"),
  },
  {
    id: "orb_27",
    name: "Bone Relic",
    rarity: "mythic",
    orbImage: getRemoteAssetSource("game/orbs/orb_27-1.png"),
    laserImage: getRemoteAssetSource("game/orbs/orb_27-2.png"),
  },
  {
    id: "orb_28",
    name: "Lucky Clover",
    rarity: "mythic",
    orbImage: getRemoteAssetSource("game/orbs/orb_28-1.png"),
    laserImage: getRemoteAssetSource("game/orbs/orb_28-2.png"),
  },
  {
    id: "orb_29",
    name: "Rainbow Dreamer",
    rarity: "mythic",
    orbImage: getRemoteAssetSource("game/orbs/orb_29-1.png"),
    laserImage: getRemoteAssetSource("game/orbs/orb_29-2.png"),
  },
  {
    id: "orb_30",
    name: "Prismatic Nexus",
    rarity: "mythic",
    orbImage: getRemoteAssetSource("game/orbs/orb_30-1.png"),
    laserImage: getRemoteAssetSource("game/orbs/orb_30-2.png"),
  },
];

const orbSkinsById = new Map(ORB_SKINS.map((skin) => [skin.id, skin]));

export function getOrbSkin(id?: string | null) {
  return orbSkinsById.get(id ?? "") ?? orbSkinsById.get(DEFAULT_ORB_SKIN_ID)!;
}

export function getOrbRarityColor(rarity: OrbSkin["rarity"]) {
  switch (rarity) {
    case "common":
      return "#cbd5e1";
    case "rare":
      return "#60a5fa";
    case "epic":
      return "#c084fc";
    case "legendary":
      return "#fbbf24";
    case "mythic":
      return "#fb7185";
  }
}
