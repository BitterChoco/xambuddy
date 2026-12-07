import {
  getRemoteAssetSource,
  readRemoteAssetJson,
} from "@/services/assets";

export type WeaponId = string;
export type WeaponBonuses = {
  burn?: number;
  critical?: number;
  duration?: number;
  explosion?: number;
  freeze?: number;
  knockback?: number;
  lifesteal?: number;
  pierce?: number;
  poison?: number;
  radius?: number;
  slow?: number;
};

export type WeaponRecord = {
  id: WeaponId;
  name: string;
  rarity: string;
  baseDamage: number;
  bonuses: WeaponBonuses;
  weaponImage: ReturnType<typeof getRemoteAssetSource>;
  projectileImage: ReturnType<typeof getRemoteAssetSource>;
  highDamageProjectileImage: ReturnType<typeof getRemoteAssetSource>;
  impactImage: ReturnType<typeof getRemoteAssetSource>;
};

type RemoteWeaponRecord = {
  id: string;
  name: string;
  rarity: string;
  "base-damage": number;
  "image-weapon": string;
  "image-projectile-1": string;
  "image-projectile-2": string;
  "image-impact": string;
  bonuses: WeaponBonuses;
};
type RemoteWeaponCatalog = { items: RemoteWeaponRecord[] };

const defaultWeapon: WeaponRecord = {
  id: "pistol-xr",
  name: "Pistol XR",
  rarity: "rare",
  baseDamage: 15,
  bonuses: {},
  weaponImage: getRemoteAssetSource("game/weapon/weapon_1-1.png"),
  projectileImage: getRemoteAssetSource("game/weapon/weapon_1-2.png"),
  highDamageProjectileImage: getRemoteAssetSource("game/weapon/weapon_1-3.png"),
  impactImage: getRemoteAssetSource("game/weapon/weapon_1-4.png"),
};

export let WEAPONS: WeaponRecord[] = [defaultWeapon];
export let DEFAULT_WEAPON_ID: WeaponId = defaultWeapon.id;

export async function initializeRemoteWeaponCatalog() {
  const catalog = await readRemoteAssetJson<RemoteWeaponCatalog>(
    "game/constants/weapons.json",
  );
  const records = catalog.items;
  if (!Array.isArray(records) || records.length === 0) {
    throw new Error("The remote weapon catalog is empty.");
  }

  const weapons = records.map((record) => {
    if (
      !record.id ||
      !record.name ||
      !record.rarity ||
      !record["image-weapon"] ||
      !record["image-projectile-1"] ||
      !record["image-projectile-2"] ||
      !record["image-impact"] ||
      !Number.isFinite(record["base-damage"])
    ) {
      throw new Error("The remote weapon catalog contains an invalid entry.");
    }

    return {
      id: record.id,
      name: record.name,
      rarity: record.rarity.toLowerCase(),
      baseDamage: Math.max(1, Math.floor(record["base-damage"])),
      bonuses: record.bonuses ?? {},
      weaponImage: getRemoteAssetSource(
        `game/weapon/${record["image-weapon"]}`,
      ),
      projectileImage: getRemoteAssetSource(
        `game/weapon/${record["image-projectile-1"]}`,
      ),
      highDamageProjectileImage: getRemoteAssetSource(
        `game/weapon/${record["image-projectile-2"]}`,
      ),
      impactImage: getRemoteAssetSource(
        `game/weapon/${record["image-impact"]}`,
      ),
    };
  });

  WEAPONS = weapons;
  DEFAULT_WEAPON_ID =
    weapons.find((weapon) => weapon.id === defaultWeapon.id)?.id ??
    weapons[0].id;
}

export function isWeaponId(value: string): value is WeaponId {
  return WEAPONS.some((weapon) => weapon.id === value);
}

export function getWeaponAssets(weaponId?: string): WeaponRecord {
  return (
    WEAPONS.find((weapon) => weapon.id === weaponId) ??
    WEAPONS.find((weapon) => weapon.id === DEFAULT_WEAPON_ID) ??
    defaultWeapon
  );
}

export function getWeaponBonusSummary(weapon: WeaponRecord) {
  const bonuses = weapon.bonuses;
  const details: string[] = [];

  if (bonuses.burn) details.push(`Burn ${bonuses.burn}/s`);
  if (bonuses.poison) details.push(`Poison ${bonuses.poison}/s`);
  if (bonuses.freeze !== undefined) details.push("Freeze");
  if (bonuses.slow) details.push(`Slow -${bonuses.slow} speed`);
  if (bonuses.pierce !== undefined) details.push("Piercing");
  if (bonuses.critical) details.push(`Critical ${bonuses.critical}%`);
  if (bonuses.knockback) details.push(`Knockback +${bonuses.knockback}`);
  if (bonuses.explosion) {
    details.push(
      `Explosion ${bonuses.explosion} · Radius ${bonuses.radius ?? 1}x`,
    );
  }
  if (bonuses.lifesteal) details.push(`Lifesteal +${bonuses.lifesteal}`);
  if (
    bonuses.duration &&
    (bonuses.burn ||
      bonuses.poison ||
      bonuses.freeze !== undefined ||
      bonuses.slow)
  ) {
    details.push(`${bonuses.duration}s duration`);
  }

  return details.join(" · ");
}
