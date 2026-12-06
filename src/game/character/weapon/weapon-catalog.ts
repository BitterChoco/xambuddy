import { getRemoteAssetSource } from "@/services/assets";

export const WEAPONS = [
  {
    id: "weapon_1",
    weaponImage: getRemoteAssetSource("game/weapon/weapon_1-1.png"),
    projectileImage: getRemoteAssetSource("game/weapon/weapon_1-2.png"),
    highDamageProjectileImage: getRemoteAssetSource(
      "game/weapon/weapon_1-3.png",
    ),
    impactImage: getRemoteAssetSource("game/weapon/weapon_1-4.png"),
  },
] as const;

export type WeaponId = (typeof WEAPONS)[number]["id"];

export const DEFAULT_WEAPON_ID: WeaponId = WEAPONS[0].id;

export function isWeaponId(value: string): value is WeaponId {
  return WEAPONS.some((weapon) => weapon.id === value);
}

export function getWeaponAssets(weaponId?: string) {
  return WEAPONS.find((weapon) => weapon.id === weaponId) ?? WEAPONS[0];
}
