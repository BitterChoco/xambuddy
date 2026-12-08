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
import {
  getLastProbeError,
  getLocalHostAddresses,
  probeLocalServer,
  startLocalHostServer,
  stopLocalHostServer,
} from "@/services/network";

import type { Href } from "expo-router";
import type { LocalHostAddress } from "../../../modules/local-network-address";

export type LocalHost = {
  id: string;
  name: string;
  address: string;
  status: "online" | "offline";
};

export function normalizeLocalHostAddress(value: string) {
  return value
    .trim()
    .replace(/^tcp:\/\//i, "")
    .replace(/^https?:\/\//i, "")
    .split("/")[0]
    .replace(/:\d+$/, "");
}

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

export async function refreshLocalHosts(
  manualHostAddress: string,
  signal?: AbortSignal,
): Promise<{ hosts: LocalHost[]; message: string }> {
  const localAddresses = await getLocalHostAddresses();
  const wifiAddresses = localAddresses.filter(({ interfaceName }) =>
    /wifi|wlan|wi-fi|soft.?ap|hotspot/i.test(interfaceName),
  );
  const addressesToScan = wifiAddresses.length ? wifiAddresses : localAddresses;
  const networkPrefixes = new Set(
    addressesToScan.flatMap(({ address }: LocalHostAddress) => {
      const octets = address.split(".").map(Number);
      const isLanIpv4 =
        octets.length === 4 &&
        octets.every(
          (octet: number) =>
            Number.isInteger(octet) && octet >= 0 && octet <= 255,
        ) &&
        octets[0] !== 0 &&
        octets[0] !== 127 &&
        !(octets[0] === 169 && octets[1] === 254) &&
        octets[0] < 224;
      return isLanIpv4 ? [octets.slice(0, 3).join(".")] : [];
    }),
  );
  const manualAddress = normalizeLocalHostAddress(manualHostAddress);
  const candidateAddresses = new Set<string>();
  if (manualAddress) candidateAddresses.add(manualAddress);
  for (const address of [
    "192.168.43.1",
    "192.168.1.1",
    "192.168.0.1",
    "10.0.0.1",
    "172.20.10.1",
  ])
    candidateAddresses.add(address);

  if (networkPrefixes.size > 0) {
    for (const networkPrefix of networkPrefixes) {
      for (let hostOctet = 1; hostOctet <= 254; hostOctet += 1) {
        const address = `${networkPrefix}.${hostOctet}`;
        if (!localAddresses.some((entry) => entry.address === address)) {
          candidateAddresses.add(address);
        }
      }
    }
  }

  const addresses = Array.from(candidateAddresses);
  const discovered: LocalHost[] = [];
  let nextAddressIndex = 0;
  const workerCount = Math.min(8, addresses.length);
  await Promise.all(
    Array.from({ length: workerCount }, async () => {
      while (!signal?.aborted && nextAddressIndex < addresses.length) {
        const address = addresses[nextAddressIndex];
        nextAddressIndex += 1;
        try {
          if (await probeLocalServer(address, 1500, 1)) {
            discovered.push({
              id: `host-${address}`,
              name: `Local host ${address}`,
              address,
              status: "online",
            });
          }
        } catch {
          // Ignore unreachable addresses during the LAN scan.
        }
      }
    }),
  );
  discovered.sort((first, second) => {
    const firstLastOctet = Number(first.address.split(".").at(-1));
    const secondLastOctet = Number(second.address.split(".").at(-1));
    return firstLastOctet - secondLastOctet;
  });
  return {
    hosts: discovered,
    message:
      discovered.length > 0
        ? `Found ${discovered.length} available host${discovered.length === 1 ? "" : "s"} on this Wi-Fi network.`
        : "No hosts found. Make sure a phone is hosting on the same Wi-Fi or hotspot, then refresh.",
  };
}

export type LocalLobbyParams = {
  heroId: string;
  skinId: string;
  skinColor: string;
  playerName: string;
  profilePicture: string;
  profileBorder: string;
  inventory: PlayerInventory;
  playerLevel: number;
};

export async function connectToLocalLobby(
  address: string,
  role: "host" | "join",
  params: LocalLobbyParams,
): Promise<{
  pushed: boolean;
  message: string;
  href?: Href;
  hostAddresses?: LocalHostAddress[];
}> {
  if (role === "host") {
    try {
      await startLocalHostServer();
      const hostAddresses = await getLocalHostAddresses();
      const hostIpAddress = hostAddresses[0]?.address ?? "";
      if (
        hostIpAddress &&
        !(await probeLocalServer(hostIpAddress, 1500, 1))
      ) {
        const reason = getLastProbeError();
        stopLocalHostServer();
        return {
          pushed: false,
          message: `Hosting started, but this phone could not reach its own LAN address ${hostIpAddress}:8765${reason ? ` (${reason})` : ""}. Check the active Wi-Fi or hotspot connection and try again.`,
        };
      }
      return {
        pushed: true,
        message: hostIpAddress
          ? `Hosted on this phone at ${hostIpAddress}:8765.`
          : "Hosting is running, but no local IPv4 address was found. Check the phone's Wi-Fi or hotspot settings.",
        hostAddresses,
        href: {
          pathname: "/game",
          params: {
            hero: params.heroId,
            skinId: params.skinId,
            skinColor: params.skinColor,
            mode: "local-host",
            multiplayerRole: "host",
            hostAddress: "127.0.0.1",
            hostIpAddress,
            hostIpAddresses: JSON.stringify(hostAddresses),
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
    } catch {
      return {
        pushed: false,
        message:
          "Could not start hosting. Close any other local match and try again.",
      };
    }
  }

  const normalized = normalizeLocalHostAddress(address);
  if (!normalized) {
    return {
      pushed: false,
      message: "Enter the LAN IP shown on the host phone's lobby screen.",
    };
  }
  try {
    if (!(await probeLocalServer(normalized)))
      throw new Error("No local host responded");
    return {
      pushed: true,
      message: "",
      href: {
        pathname: "/game",
        params: {
          hero: params.heroId,
          skinId: params.skinId,
          skinColor: params.skinColor,
          mode: "local-join",
          multiplayerRole: "join",
          hostAddress: normalized,
          hostIpAddress: "",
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
  } catch {
    const reason = getLastProbeError();
    return {
      pushed: false,
      message: `Can't reach ${normalized}:8765${reason ? ` (${reason})` : ""}. Make sure the host has started the match and both phones are on the same Wi-Fi network.`,
    };
  }
}

export function getEquippedOrbSkinName(orbSkinId: string) {
  return getOrbSkin(orbSkinId).name;
}

export function getEquippedBuddyName(buddyId: string) {
  return getBuddy(buddyId)?.name ?? "Buddy";
}
