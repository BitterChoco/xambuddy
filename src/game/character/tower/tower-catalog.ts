import {
  getRemoteAssetSource,
  readRemoteAssetJson,
} from "@/services/assets";

export type TowerId = string;
export type TowerBonuses = {
  burn?: number;
  duration?: number;
  freeze?: number;
  heal?: number;
  poison?: number;
  shield?: number;
  slow?: number;
};

export type TowerRecord = {
  id: TowerId;
  name: string;
  rarity: string;
  health: number;
  cooldown: number;
  range: number;
  recharge?: number;
  bonuses: TowerBonuses;
  towerImage: ReturnType<typeof getRemoteAssetSource>;
  effectImage: ReturnType<typeof getRemoteAssetSource>;
};

type RemoteTowerRecord = {
  id: string;
  name: string;
  rarity: string;
  "image-tower": string;
  "image-effect": string;
  health: number;
  cooldown: number;
  range: number;
  recharge?: number;
  bonuses?: TowerBonuses;
};

type RemoteTowerCatalog = { items: RemoteTowerRecord[] };

export const MAX_EQUIPPED_TOWERS = 2;
export let TOWERS: TowerRecord[] = [];

export async function initializeRemoteTowerCatalog() {
  const catalog = await readRemoteAssetJson<RemoteTowerCatalog>(
    "game/constants/tower.json",
  );
  if (!Array.isArray(catalog.items) || catalog.items.length === 0) {
    throw new Error("The remote tower catalog is empty.");
  }

  const towers = catalog.items.map((tower) => {
    if (
      !tower.id ||
      !tower.name ||
      !tower.rarity ||
      !tower["image-tower"] ||
      !tower["image-effect"] ||
      !Number.isFinite(tower.health) ||
      tower.health <= 0 ||
      !Number.isFinite(tower.cooldown) ||
      tower.cooldown < 0 ||
      !Number.isFinite(tower.range) ||
      tower.range <= 0 ||
      (tower.recharge !== undefined &&
        (!Number.isFinite(tower.recharge) || tower.recharge < 0)) ||
      ((tower.bonuses?.shield ?? 0) > 0 &&
        (!Number.isFinite(tower.recharge) || (tower.recharge ?? 0) <= 0))
    ) {
      throw new Error("The remote tower catalog contains an invalid entry.");
    }

    return {
      id: tower.id,
      name: tower.name,
      rarity: tower.rarity.toLowerCase(),
      health: tower.health,
      cooldown: tower.cooldown,
      range: tower.range,
      recharge: tower.recharge,
      bonuses: tower.bonuses ?? {},
      towerImage: getRemoteAssetSource(`game/tower/${tower["image-tower"]}`),
      effectImage: getRemoteAssetSource(
        `game/effects/${tower["image-effect"]}`,
      ),
    };
  });

  if (new Set(towers.map((tower) => tower.id)).size !== towers.length) {
    throw new Error("The remote tower catalog contains duplicate IDs.");
  }

  TOWERS = towers;
}

export function isTowerId(value: string): value is TowerId {
  return TOWERS.some((tower) => tower.id === value);
}

export function getTowerById(value: string | undefined) {
  return TOWERS.find((tower) => tower.id === value);
}
