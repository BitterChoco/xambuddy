import { NewBadge } from "@/components/ui/new-badge";
import { ProfileBorderOverlay } from "@/components/ui/profile-border-overlay";
import { SoundPressable as Pressable } from "@/components/ui/sound-pressable";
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
  DEFAULT_PROFILE_BORDER,
  DEFAULT_PROFILE_PICTURE,
  getProfileBorderStyle,
  getSkinImage,
  HEROES,
  isProfilePictureId,
  PROFILE_PICTURES,
  type HeroRecord,
  type ProfilePictureId,
} from "@/constants/game-catalog";
import { useNewItems } from "@/constants/new-items";
import {
  getPlayerLevelProgress,
  getPlayerXp,
  subscribeToPlayerXp,
} from "@/constants/player-experience";
import {
  DEFAULT_PLAYER_INVENTORY,
  loadPlayerInventory,
  savePlayerInventory,
  subscribeToPlayerInventory,
  type PlayerInventory,
} from "@/constants/player-inventory";
import { getBuddy } from "@/game/character/buddy/buddy-catalog";
import { getOrbSkin } from "@/game/character/orb/orb-catalog";
import {
  HeroSelectionScreen,
  type HeroSelectionTab,
} from "@/screens/loadout/hero-selection-screen";
import {
  normalizeLocalHostAddress,
  type LocalHost,
} from "@/screens/loadout/loadout-controller";
import { MainMenuScreen } from "@/screens/menu/main-menu-screen";
import { getLocalHostAddresses } from "@/services/local-host-address";
import {
  getLastProbeError,
  probeLocalServer,
  startLocalHostServer,
} from "@/services/local-multiplayer-network";
import { useMailbox } from "@/services/mailbox";
import { getRemoteAssetSource } from "@/services/remote-assets";
import { useHasClaimableLoginReward } from "@/services/weekly-login";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Image } from "expo-image";
import { router, useFocusEffect, type Href } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const heroes = HEROES;
type HeroId = string;
type MenuScreen = "main" | "hero" | "play" | "multiplayer";
type MultiplayerView = "choice" | "host" | "join";

const buttonImage = getRemoteAssetSource("game/functions/button_1.png");
const menuBackground = require("@/assets/images/background_1.png");
const coinImage = getRemoteAssetSource("game/icons/coins_1.png");
const diamondImage = getRemoteAssetSource("game/icons/diamond_1.png");
const PROFILE_STORAGE_KEY = "wild-paw.player-profile";
const shopImage = getRemoteAssetSource("game/icons/shop_1.png");
const calendarImage = getRemoteAssetSource("game/icons/calendar_1.png");
const taskImage = getRemoteAssetSource("game/icons/task_1.png");
const homeImage = getRemoteAssetSource("game/icons/home_1.png");
const settingsImage = getRemoteAssetSource("game/icons/settings_1.png");
const emailImage = getRemoteAssetSource("game/icons/email_1.png");
const rankImage = getRemoteAssetSource("game/icons/rank_1.png");
const friendsImage = getRemoteAssetSource("game/icons/friends_1.png");

function CoinBalanceBadge({ balance }: { balance: number }) {
  return (
    <View style={styles.coinBalanceBadge}>
      <Image
        source={coinImage}
        style={styles.coinBalanceIcon}
        contentFit="contain"
        accessibilityLabel="Coins"
      />
      <Text style={styles.coinBalanceText}>{balance.toLocaleString()}</Text>
    </View>
  );
}

function DiamondBalanceBadge({ balance }: { balance: number }) {
  return (
    <View style={[styles.coinBalanceBadge, styles.diamondBalanceBadge]}>
      <Image
        source={diamondImage}
        style={styles.coinBalanceIcon}
        contentFit="contain"
        accessibilityLabel="Diamonds"
      />
      <Text style={styles.coinBalanceText}>{balance.toLocaleString()}</Text>
    </View>
  );
}

function ProfilePicture({
  name,
  picture,
  border,
  level,
  hasNew,
  onPress,
  onStorePress,
  onSettingsPress,
}: {
  name: string;
  picture: ProfilePictureId;
  border: string;
  level: number;
  hasNew: boolean;
  onPress: () => void;
  onStorePress: () => void;
  onSettingsPress: () => void;
}) {
  const hasLoginReward = useHasClaimableLoginReward();
  return (
    <View style={styles.profileRail}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open ${name}'s profile`}
        onPress={onPress}
        style={styles.profileBadge}
      >
        <View
          style={[styles.profilePictureFrame, getProfileBorderStyle(border)]}
        >
          <Image
            source={PROFILE_PICTURES[picture]}
            style={styles.profilePicture}
            contentFit="cover"
            accessibilityLabel={`${picture} profile portrait`}
          />
          <ProfileBorderOverlay borderId={border} />
          {hasNew && <NewBadge style={{ top: -5, right: -5, zIndex: 20 }} />}
        </View>
        <View style={styles.profileIdentity}>
          <Text style={styles.profileLevelBadge}>LVL {level}</Text>
          <Text numberOfLines={1} style={styles.profileNameBadge}>
            {name || "Player 1"}
          </Text>
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open store"
        onPress={onStorePress}
        style={styles.profileMenuIconTile}
      >
        <Image
          source={shopImage}
          style={styles.profileMenuIcon}
          contentFit="contain"
          accessibilityLabel="Shop"
        />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open events and rewards"
        onPress={() => router.push("/event" as Href)}
        style={styles.profileMenuIconTile}
      >
        {hasLoginReward && <NewBadge />}
        <Image
          source={calendarImage}
          style={styles.profileMenuIcon}
          contentFit="contain"
          accessibilityLabel="Events"
        />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open daily tasks"
        onPress={() => router.push("/tasks" as Href)}
        style={styles.profileMenuIconTile}
      >
        <Image
          source={taskImage}
          style={styles.profileMenuIcon}
          contentFit="contain"
          pointerEvents="none"
        />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open settings"
        onPress={onSettingsPress}
        style={styles.profileMenuIconTile}
      >
        <Image
          source={settingsImage}
          style={styles.profileMenuIcon}
          contentFit="contain"
          accessibilityLabel="Settings"
        />
      </Pressable>
    </View>
  );
}

function BackIconButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Back to menu"
      onPress={onPress}
      style={styles.profileMenuIconTile}
    >
      <Image
        source={homeImage}
        style={styles.profileMenuIcon}
        contentFit="contain"
      />
    </Pressable>
  );
}

function SpriteButton({
  title,
  subtitle,
  onPress,
  disabled = false,
  selected = false,
  compact = false,
  small = false,
  locked = false,
  emphasized = false,
}: {
  title: string;
  subtitle?: string;
  onPress: () => void;
  disabled?: boolean;
  selected?: boolean;
  compact?: boolean;
  small?: boolean;
  locked?: boolean;
  emphasized?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={locked ? `${title}, locked` : title}
      accessibilityState={{ disabled, selected }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.primaryButton,
        compact && styles.primaryButtonCompact,
        small && styles.primaryButtonSmall,
        disabled && styles.primaryButtonDisabled,
        (pressed || selected) && !disabled && styles.primaryButtonPressed,
      ]}
    >
      {({ pressed }) => (
        <>
          <Image
            source={buttonImage}
            contentFit="contain"
            style={styles.primaryButtonImage}
            pointerEvents="none"
          />
          {(pressed || selected) && !disabled && (
            <View
              pointerEvents="none"
              style={styles.primaryButtonPressedOverlay}
            />
          )}
          {locked && (
            <View pointerEvents="none" style={styles.lockBadge}>
              <Text style={styles.lockBadgeIcon}>
                ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â°ÃƒÆ’Ã¢â‚¬Â¦Ãƒâ€šÃ‚Â¸ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â‚¬Å¾Ã‚Â¢
              </Text>
            </View>
          )}
          <View pointerEvents="none" style={styles.primaryButtonLabels}>
            <Text
              style={[
                styles.primaryButtonText,
                compact && styles.primaryButtonCompactText,
                small && styles.primaryButtonSmallText,
                emphasized && styles.primaryButtonEmphasizedText,
                subtitle &&
                  (small
                    ? styles.primaryButtonSmallWithSubtitleText
                    : styles.primaryButtonWithSubtitleText),
              ]}
            >
              {title}
            </Text>
            {subtitle && (
              <Text
                style={[
                  styles.primaryButtonSubtitle,
                  small && styles.primaryButtonSmallSubtitle,
                ]}
              >
                {subtitle}
              </Text>
            )}
          </View>
        </>
      )}
    </Pressable>
  );
}

/**
 * Main-menu orchestrator combining player state, inventories, catalog data, navigation,
 * and local multiplayer lobby flows for the home/loadout experience.
 */
export function Loadout() {
  const [screen, setScreen] = useState<MenuScreen>("main");
  const [selectedHero, setSelectedHero] = useState<HeroId>(DEFAULT_HERO_ID);
  const [selectedSkins, setSelectedSkins] = useState<Record<HeroId, string>>(
    {},
  );
  const [inventory, setInventory] = useState<PlayerInventory>(
    DEFAULT_PLAYER_INVENTORY,
  );
  const [inventoryLoaded, setInventoryLoaded] = useState(false);
  const { unreadCount: unreadMailCount } = useMailbox();
  const {
    isNew: isNewItem,
    markSeen: markItemSeen,
    hasNew: hasNewItems,
  } = useNewItems(inventory, inventoryLoaded);
  const [selectionTab, setSelectionTab] = useState<HeroSelectionTab>("hero");
  const [coinBalance, setCoinBalance] = useState(0);
  const [diamondBalance, setDiamondBalance] = useState(0);
  const [playerXp, setPlayerXp] = useState(0);
  const [profileName, setProfileName] = useState("Player 1");
  const [profilePicture, setProfilePicture] = useState<ProfilePictureId>(
    DEFAULT_PROFILE_PICTURE,
  );
  const [profileBorder, setProfileBorder] = useState(DEFAULT_PROFILE_BORDER);
  const [orbMessage, setOrbMessage] = useState("");
  const [buddyMessage, setBuddyMessage] = useState("");
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [multiplayerView, setMultiplayerView] =
    useState<MultiplayerView>("choice");
  const [multiplayerName, setMultiplayerName] = useState("Player 1");
  const [manualHostAddress, setManualHostAddress] = useState("");
  const [isStartingHost, setIsStartingHost] = useState(false);
  const [isScanningHosts, setIsScanningHosts] = useState(false);
  const [localHosts, setLocalHosts] = useState<LocalHost[]>([]);
  const [hostScanMessage, setHostScanMessage] = useState(
    "Start hosting on this phone to see its address for other players.",
  );
  const playerLevel = getPlayerLevelProgress(playerXp);

  useEffect(() => {
    let isMounted = true;
    const unsubscribe = subscribeToCoinBalance(setCoinBalance);
    void getCoinBalance()
      .then((balance) => {
        if (isMounted) {
          setCoinBalance(balance);
        }
      })
      .catch(() => undefined);

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    const unsubscribe = subscribeToDiamondBalance(setDiamondBalance);
    void getDiamondBalance()
      .then((balance) => {
        if (isMounted) setDiamondBalance(balance);
      })
      .catch(() => undefined);

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    const unsubscribe = subscribeToPlayerXp(setPlayerXp);
    void getPlayerXp()
      .then((totalXp) => {
        if (isMounted) {
          setPlayerXp(totalXp);
        }
      })
      .catch(() => undefined);

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    const unsubscribe = subscribeToPlayerInventory(setInventory);
    void loadPlayerInventory()
      .then((loadedInventory) => {
        if (isMounted) {
          setInventory(loadedInventory);
          setSelectedHero((currentHero) =>
            loadedInventory.heroes.includes(currentHero)
              ? currentHero
              : DEFAULT_HERO_ID,
          );
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (isMounted) {
          setInventoryLoaded(true);
        }
      });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      let isMounted = true;
      setProfileLoaded(false);

      void AsyncStorage.getItem(PROFILE_STORAGE_KEY)
        .then(async (storedProfile) => {
          if (!isMounted || !storedProfile) {
            return;
          }

          const ownedInventory = await loadPlayerInventory();
          const parsed = JSON.parse(storedProfile) as {
            name?: unknown;
            avatar?: unknown;
            picture?: unknown;
            border?: unknown;
          };
          if (typeof parsed.name === "string" && parsed.name.trim()) {
            const savedName = parsed.name.trim().slice(0, 20);
            setProfileName(savedName);
            setMultiplayerName(savedName);
          }
          const savedPicture = parsed.picture ?? parsed.avatar;
          if (
            isProfilePictureId(savedPicture) &&
            ownedInventory.profilePictures.includes(savedPicture)
          ) {
            setProfilePicture(savedPicture);
          }
          if (
            parsed.border === "none" ||
            (typeof parsed.border === "string" &&
              ownedInventory.borders.includes(parsed.border))
          ) {
            setProfileBorder(parsed.border);
          }
        })
        .catch(() => undefined)
        .finally(() => {
          if (isMounted) {
            setProfileLoaded(true);
          }
        });

      return () => {
        isMounted = false;
      };
    }, []),
  );

  useEffect(() => {
    if (!profileLoaded) {
      return;
    }

    void AsyncStorage.setItem(
      PROFILE_STORAGE_KEY,
      JSON.stringify({
        name: profileName,
        picture: profilePicture,
        border: profileBorder,
      }),
    ).catch(() => undefined);
  }, [profileBorder, profileLoaded, profileName, profilePicture]);

  const hero = useMemo(
    () =>
      heroes.find((entry) => entry.id === selectedHero) ??
      heroes.find((entry) => entry.id === DEFAULT_HERO_ID) ??
      (heroes[0] as HeroRecord),
    [selectedHero],
  );

  const ownedHeroes = heroes.filter((entry) =>
    inventory.heroes.includes(entry.id),
  );
  const ownedSkins = hero.skins.filter((skin) =>
    inventory.skins.includes(`${hero.id}:${skin.id}`),
  );
  const selectedSkin = ownedSkins.find(
    (skin) => skin.id === selectedSkins[hero.id],
  ) ?? {
    id: "",
    name: "No skin equipped",
    color: hero.accent,
  };

  const updateProfileName = (name: string) => {
    setProfileName(name);
    setMultiplayerName(name);
  };

  const commitProfileName = () => {
    const savedName = profileName.trim() || "Player 1";
    updateProfileName(savedName);
  };

  const toggleOrbEquipment = async () => {
    if (playerLevel.level < 5 || !inventoryLoaded) {
      return;
    }

    const nextInventory = {
      ...inventory,
      equippedOrb: !inventory.equippedOrb,
    };
    try {
      await savePlayerInventory(nextInventory);
      setInventory(nextInventory);
      setOrbMessage(
        nextInventory.equippedOrb
          ? "Orb equipped. It will protect you in your next game."
          : "Orb unequipped.",
      );
    } catch {
      setOrbMessage("Could not save your orb equipment. Please try again.");
    }
  };

  const equipOrbSkin = async (orbSkinId: string) => {
    if (
      playerLevel.level < 5 ||
      !inventoryLoaded ||
      !inventory.orbSkins.includes(orbSkinId)
    ) {
      return;
    }

    const nextInventory = { ...inventory, equippedOrbSkin: orbSkinId };
    try {
      await savePlayerInventory(nextInventory);
      setInventory(nextInventory);
      setOrbMessage(`${getOrbSkin(orbSkinId).name} equipped.`);
    } catch {
      setOrbMessage("Could not save your orb skin. Please try again.");
    }
  };

  const equipBuddy = async (buddyId: string) => {
    if (
      playerLevel.level < 10 ||
      !inventoryLoaded ||
      (buddyId !== "" && !inventory.buddies.includes(buddyId))
    ) {
      return;
    }
    const nextInventory = {
      ...inventory,
      equippedBuddy: inventory.equippedBuddy === buddyId ? "" : buddyId,
    };
    try {
      await savePlayerInventory(nextInventory);
      setInventory(nextInventory);
      setBuddyMessage(
        nextInventory.equippedBuddy
          ? `${getBuddy(nextInventory.equippedBuddy)?.name ?? "Buddy"} equipped.`
          : "Buddy unequipped.",
      );
    } catch {
      setBuddyMessage("Could not save your buddy equipment. Please try again.");
    }
  };

  const selectSkin = (skinId: string) => {
    if (!inventory.skins.includes(`${hero.id}:${skinId}`)) {
      return;
    }
    setSelectedSkins((previous) => {
      const next = { ...previous };
      if (next[hero.id] === skinId) {
        delete next[hero.id];
      } else {
        next[hero.id] = skinId;
      }
      return next;
    });
  };

  const startBattle = () => {
    router.push({
      pathname: "/game",
      params: {
        hero: hero.id,
        skinId: selectedSkin.id,
        skinColor: selectedSkin.color,
        mode: "solo",
        playerName: profileName.trim() || "Player 1",
        profilePicture,
        profileBorder,
        orbEquipped: String(inventory.equippedOrb && playerLevel.level >= 5),
        orbSkinId: inventory.equippedOrbSkin,
        buddyId:
          playerLevel.level >= 10 &&
          inventory.buddies.includes(inventory.equippedBuddy)
            ? inventory.equippedBuddy
            : "",
      },
    });
  };

  const refreshLocalHosts = async () => {
    if (isScanningHosts) {
      return;
    }

    setIsScanningHosts(true);
    setLocalHosts([]);
    setHostScanMessage(
      "Checking common hotspot addresses and scanning the local network...",
    );

    try {
      const localAddresses = await getLocalHostAddresses();
      const wifiAddresses = localAddresses.filter(({ interfaceName }) =>
        /wifi|wlan|wi-fi|soft.?ap|hotspot/i.test(interfaceName),
      );
      const addressesToScan = wifiAddresses.length
        ? wifiAddresses
        : localAddresses;
      const networkPrefixes = new Set(
        addressesToScan.flatMap(({ address }) => {
          const octets = address.split(".").map(Number);
          const isLanIpv4 =
            octets.length === 4 &&
            octets.every(
              (octet) => Number.isInteger(octet) && octet >= 0 && octet <= 255,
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

      if (manualAddress) {
        candidateAddresses.add(manualAddress);
      }

      // Some phones report their cellular interface while hosting a hotspot.
      // Check common hotspot gateways before scanning the detected subnet.
      for (const address of [
        "192.168.43.1",
        "192.168.1.1",
        "192.168.0.1",
        "10.0.0.1",
        "172.20.10.1",
      ]) {
        candidateAddresses.add(address);
      }

      if (networkPrefixes.size > 0) {
        for (const networkPrefix of networkPrefixes) {
          for (let hostOctet = 1; hostOctet <= 254; hostOctet += 1) {
            const address = `${networkPrefix}.${hostOctet}`;
            if (!localAddresses.some((entry) => entry.address === address)) {
              candidateAddresses.add(address);
            }
          }
        }
        setHostScanMessage(
          `Scanning Wi-Fi/hotspot network${networkPrefixes.size > 1 ? "s" : ""}: ${Array.from(
            networkPrefixes,
          )
            .map((prefix) => `${prefix}.x`)
            .join(", ")}...`,
        );
      } else if (manualAddress) {
        setHostScanMessage(
          "Could not detect this device's Wi-Fi address; checking the entered address.",
        );
      } else {
        setHostScanMessage(
          "Could not detect a Wi-Fi address. Check that local network access is allowed, or enter the host IP manually.",
        );
      }

      const addresses = Array.from(candidateAddresses);
      const discovered: LocalHost[] = [];
      let nextAddressIndex = 0;
      const workerCount = Math.min(32, addresses.length);
      await Promise.all(
        Array.from({ length: workerCount }, async () => {
          while (nextAddressIndex < addresses.length) {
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
      setLocalHosts(discovered);
      setHostScanMessage(
        discovered.length > 0
          ? `Found ${discovered.length} available host${discovered.length === 1 ? "" : "s"} on this Wi-Fi network.`
          : "No hosts found. Make sure a phone is hosting on the same Wi-Fi or hotspot, then refresh.",
      );
    } catch {
      setLocalHosts([]);
      setHostScanMessage(
        "Could not scan this Wi-Fi network. Enter the host IP manually or check the network connection.",
      );
    } finally {
      setIsScanningHosts(false);
    }
  };

  const connectToLocalLobby = async (
    address: string,
    role: "host" | "join",
  ) => {
    if (role === "host") {
      setIsStartingHost(true);
      try {
        await startLocalHostServer();
        const hostIpAddresses = await getLocalHostAddresses();
        const hostIpAddress = hostIpAddresses[0]?.address ?? "";

        setHostScanMessage(
          hostIpAddress
            ? `Hosted on this phone at ${hostIpAddress}:8765.`
            : "Hosting is running, but no local IPv4 address was found. Check the phone's Wi-Fi or hotspot settings.",
        );
        router.push({
          pathname: "/game",
          params: {
            hero: hero.id,
            skinId: selectedSkin.id,
            skinColor: selectedSkin.color,
            mode: "local-host",
            multiplayerRole: "host",
            hostAddress: "127.0.0.1",
            hostIpAddress,
            hostIpAddresses: JSON.stringify(hostIpAddresses),
            playerName: multiplayerName.trim() || "Host",
            profilePicture,
            profileBorder,
            orbEquipped: String(
              inventory.equippedOrb && playerLevel.level >= 5,
            ),
            orbSkinId: inventory.equippedOrbSkin,
            buddyId:
              playerLevel.level >= 10 &&
              inventory.buddies.includes(inventory.equippedBuddy)
                ? inventory.equippedBuddy
                : "",
          },
        });
      } catch {
        setHostScanMessage(
          "Could not start hosting. Close any other local match and try again.",
        );
      } finally {
        setIsStartingHost(false);
      }
      return;
    }

    const normalized = normalizeLocalHostAddress(address);
    if (!normalized) {
      setHostScanMessage(
        "Enter the LAN IP shown on the host phone's lobby screen.",
      );
      return;
    }

    try {
      if (!(await probeLocalServer(normalized))) {
        throw new Error("No local host responded");
      }

      router.push({
        pathname: "/game",
        params: {
          hero: hero.id,
          skinId: selectedSkin.id,
          skinColor: selectedSkin.color,
          mode: "local-join",
          multiplayerRole: role,
          hostAddress: normalized,
          hostIpAddress: "",
          playerName: multiplayerName.trim() || "Player",
          profilePicture,
          profileBorder,
          orbEquipped: String(inventory.equippedOrb && playerLevel.level >= 5),
          orbSkinId: inventory.equippedOrbSkin,
          buddyId:
            playerLevel.level >= 10 &&
            inventory.buddies.includes(inventory.equippedBuddy)
              ? inventory.equippedBuddy
              : "",
        },
      });
    } catch {
      const reason = getLastProbeError();
      setHostScanMessage(
        `Can't reach ${normalized}:8765${reason ? ` (${reason})` : ""}. Make sure the host has started the match and both phones are on the same Wi-Fi network.`,
      );
    }
  };

  const hostLocalMatch = () => {
    connectToLocalLobby(manualHostAddress, "host");
  };

  const joinLocalMatch = (address: string) => {
    connectToLocalLobby(address, "join");
  };

  const renderMainMenu = () => (
    <MainMenuScreen
      hasNewItems={
        hasNewItems.hero ||
        hasNewItems.skin ||
        hasNewItems.orb ||
        hasNewItems.buddy
      }
      heroImage={getSkinImage(hero.id, selectedSkin.id)}
      orbImage={
        inventory.equippedOrb && playerLevel.level >= 5
          ? getOrbSkin(inventory.equippedOrbSkin).orbImage
          : undefined
      }
      buddyImage={
        playerLevel.level >= 10 &&
        inventory.buddies.includes(inventory.equippedBuddy)
          ? getBuddy(inventory.equippedBuddy)?.source
          : undefined
      }
      onHeroPress={() => setScreen("hero")}
      onPlayPress={() => setScreen("play")}
    />
  );

  const renderPlaySelector = () => (
    <View style={styles.menuPage}>
      <View style={styles.subScreenShell}>
        <View style={styles.playSelectionCard}>
          <View style={styles.playSelectionHeader}>
            <View style={styles.playHeaderSpacer} />
            <Text style={[styles.sectionTitle, styles.playSelectionTitle]}>
              Select Mode
            </Text>
            <View style={styles.playHeaderSpacer} />
          </View>

          <View style={styles.modeList}>
            {[
              {
                id: "solo",
                label: "Solo",
                isAvailable: true,
              },
              {
                id: "local",
                label: "Local Multiplayer",
                meta: "WiÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¹Ã…â€œFi / hotspot",
                isAvailable: true,
              },
              {
                id: "online",
                label: "Online Multiplayer",
                meta: "Coming soon",
                isAvailable: false,
              },
            ].map((mode) => {
              const available = mode.isAvailable;
              return (
                <SpriteButton
                  key={mode.id}
                  title={mode.label}
                  subtitle={!available ? mode.meta : undefined}
                  small
                  emphasized={mode.id === "solo"}
                  disabled={!available}
                  locked={!available}
                  onPress={() => {
                    if (mode.id === "solo") {
                      startBattle();
                    } else if (mode.id === "local") {
                      setScreen("multiplayer");
                    }
                  }}
                />
              );
            })}
          </View>
        </View>
      </View>
    </View>
  );

  const renderMultiplayerMenu = () => (
    <View style={styles.menuPage}>
      <View style={styles.subScreenShell}>
        <View style={styles.playSelectionCard}>
          <View style={styles.playSelectionHeader}>
            <View style={styles.playHeaderSpacer} />
            <Text style={[styles.sectionTitle, styles.playSelectionTitle]}>
              Local Match
            </Text>
            <View style={styles.playHeaderSpacer} />
          </View>

          {multiplayerView === "choice" && (
            <View style={styles.modeList}>
              <SpriteButton
                title="Host Match"
                subtitle="Open a lobby"
                small
                onPress={() => setMultiplayerView("host")}
              />
              <SpriteButton
                title="Join Match"
                subtitle="Pick a nearby host"
                small
                onPress={() => {
                  void refreshLocalHosts();
                  setMultiplayerView("join");
                }}
              />
            </View>
          )}

          {multiplayerView === "host" && (
            <View style={styles.multiplayerPanel}>
              <View style={styles.multiplayerNavRow}>
                <Pressable
                  onPress={() => setMultiplayerView("choice")}
                  style={styles.multiplayerBackButton}
                >
                  <Text style={styles.multiplayerBackButtonText}>Back</Text>
                </Pressable>
              </View>
              <Text style={styles.inputLabel}>Player name</Text>
              <TextInput
                value={multiplayerName}
                onChangeText={updateProfileName}
                onEndEditing={commitProfileName}
                autoCapitalize="words"
                placeholder="Player 1"
                style={styles.input}
              />
              <Text style={styles.helperText}>
                This phone will run the local lobby. Keep it open and connected
                to Wi-Fi while other players join.
              </Text>
              <SpriteButton
                title={isStartingHost ? "Starting..." : "Start hosting"}
                small
                disabled={isStartingHost}
                onPress={hostLocalMatch}
              />
              {!!hostScanMessage && (
                <Text style={styles.helperText}>{hostScanMessage}</Text>
              )}
            </View>
          )}

          {multiplayerView === "join" && (
            <View style={styles.multiplayerPanel}>
              <View style={styles.multiplayerNavRow}>
                <Pressable
                  onPress={() => setMultiplayerView("choice")}
                  style={styles.multiplayerBackButton}
                >
                  <Text style={styles.multiplayerBackButtonText}>Back</Text>
                </Pressable>
              </View>
              <Text style={styles.inputLabel}>Host IP address</Text>
              <TextInput
                value={manualHostAddress}
                onChangeText={setManualHostAddress}
                keyboardType="numbers-and-punctuation"
                placeholder="192.168.1.25"
                style={styles.input}
              />
              <View style={styles.inlineActions}>
                <Pressable
                  onPress={() => void refreshLocalHosts()}
                  disabled={isScanningHosts}
                  style={styles.inlineButton}
                >
                  <Text style={styles.inlineButtonText}>
                    {isScanningHosts ? "Scanning..." : "Refresh"}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => joinLocalMatch(manualHostAddress)}
                  style={styles.inlineButtonPrimary}
                >
                  <Text style={styles.inlineButtonText}>Connect</Text>
                </Pressable>
              </View>

              <Text style={styles.helperText}>{hostScanMessage}</Text>

              {localHosts.length === 0 && !isScanningHosts && (
                <Text style={styles.emptyHostState}>
                  No hosts responded yet. Try the same
                  WiÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¹Ã…â€œFi
                  network or hotspot, then refresh again.
                </Text>
              )}

              {localHosts.map((host) => (
                <Pressable
                  key={host.id}
                  onPress={() => joinLocalMatch(host.address)}
                  style={styles.hostCard}
                >
                  <Text style={styles.hostName}>{host.name}</Text>
                  <Text style={styles.hostAddress}>{host.address}</Text>
                  <Text style={styles.hostStatus}>Status: {host.status}</Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>
      </View>
    </View>
  );

  const renderHeroSelector = () => (
    <HeroSelectionScreen
      coinBalance={coinBalance}
      diamondBalance={diamondBalance}
      hero={hero}
      ownedHeroes={ownedHeroes}
      selectedHero={selectedHero}
      onSelectHero={setSelectedHero}
      ownedSkins={ownedSkins}
      selectedSkin={selectedSkin}
      onSelectSkin={selectSkin}
      selectionTab={selectionTab}
      onSelectionTabChange={setSelectionTab}
      inventory={inventory}
      inventoryLoaded={inventoryLoaded}
      playerLevel={playerLevel.level}
      orbMessage={orbMessage}
      buddyMessage={buddyMessage}
      onToggleOrbEquipment={() => void toggleOrbEquipment()}
      onEquipOrbSkin={(skinId) => void equipOrbSkin(skinId)}
      onEquipBuddy={(buddyId) => void equipBuddy(buddyId)}
      onOpenStore={(tab) =>
        router.push({ pathname: "/store", params: { tab } } as Href)
      }
      isNew={isNewItem}
      hasNew={hasNewItems}
      onItemSeen={markItemSeen}
      onBack={() => setScreen("main")}
    />
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <Image
        source={menuBackground}
        style={styles.menuBackground}
        contentFit="cover"
        pointerEvents="none"
      />
      {screen === "main"
        ? renderMainMenu()
        : screen === "play"
          ? renderPlaySelector()
          : screen === "multiplayer"
            ? renderMultiplayerMenu()
            : renderHeroSelector()}
      {screen !== "hero" && (
        <View pointerEvents="box-none" style={styles.coinBalancePosition}>
          <View style={styles.currencyBalanceGroup}>
            <DiamondBalanceBadge balance={diamondBalance} />
            <CoinBalanceBadge balance={coinBalance} />
          </View>
          {screen === "main" && (
            <View style={styles.menuShortcutStack}>
              <View style={styles.menuShortcutGroup}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Open mailbox"
                  onPress={() => router.push("/mail" as Href)}
                  style={styles.menuShortcutTile}
                >
                  {unreadMailCount > 0 && <NewBadge />}
                  <Image
                    source={emailImage}
                    style={styles.menuShortcutIcon}
                    contentFit="contain"
                    pointerEvents="none"
                  />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Open player rankings"
                  onPress={() => router.push("/rank" as Href)}
                  style={styles.menuShortcutTile}
                >
                  <Image
                    source={rankImage}
                    style={styles.menuShortcutIcon}
                    contentFit="contain"
                    pointerEvents="none"
                  />
                </Pressable>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Open friends"
                onPress={() => router.push("/friends" as Href)}
                style={styles.menuShortcutTile}
              >
                <Image
                  source={friendsImage}
                  style={styles.menuShortcutIcon}
                  contentFit="contain"
                  pointerEvents="none"
                />
              </Pressable>
            </View>
          )}
        </View>
      )}
      {screen !== "main" && screen !== "hero" && (
        <View style={styles.backIconPosition}>
          <BackIconButton onPress={() => setScreen("main")} />
        </View>
      )}
      {screen === "main" && (
        <View style={styles.profilePicturePosition}>
          <ProfilePicture
            name={profileName}
            picture={profilePicture}
            border={profileBorder}
            level={playerLevel.level}
            hasNew={hasNewItems.picture || hasNewItems.border}
            onPress={() => router.push("/profile" as Href)}
            onStorePress={() => router.push("/store" as Href)}
            onSettingsPress={() => router.push("/settings" as Href)}
          />
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "transparent",
  },
  menuBackground: {
    ...StyleSheet.absoluteFill,
  },
  menuPage: {
    flex: 1,
  },
  coinBalanceBadge: {
    minHeight: 34,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingHorizontal: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(217, 249, 157, 0.4)",
    backgroundColor: "rgba(5, 18, 14, 0.9)",
    zIndex: 30,
  },
  diamondBalanceBadge: {
    borderColor: "rgba(103, 232, 249, 0.55)",
  },
  currencyBalanceGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  coinBalancePosition: {
    position: "absolute",
    top: 10,
    right: 12,
    zIndex: 40,
    alignItems: "flex-end",
  },
  menuShortcutStack: {
    alignItems: "flex-end",
    gap: 8,
    marginTop: 10,
  },
  menuShortcutGroup: {
    alignItems: "flex-end",
    gap: 8,
  },
  menuShortcutTile: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: "rgba(255, 224, 160, 0.75)",
    backgroundColor: "rgba(5, 18, 14, 0.9)",
    shadowColor: "#000",
    shadowOpacity: 0.55,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 8,
  },
  menuShortcutDisabled: {
    opacity: 0.72,
  },
  menuShortcutIcon: {
    width: 30,
    height: 30,
  },
  profilePicturePosition: {
    position: "absolute",
    top: 10,
    left: 12,
    zIndex: 40,
  },
  profileAvatarLargeFrame: {
    width: 76,
    height: 76,
    padding: 3,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: "rgba(255, 224, 160, 0.9)",
    backgroundColor: "rgba(5, 18, 14, 0.9)",
  },
  profileAvatarLarge: {
    width: 64,
    height: 64,
    borderRadius: 17,
  },
  backIconPosition: {
    position: "absolute",
    top: 10,
    left: 12,
    zIndex: 50,
  },
  profileRail: {
    alignItems: "flex-start",
    gap: 12,
  },
  profileBadge: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 7,
  },
  profileIdentity: {
    maxWidth: 96,
    alignItems: "flex-start",
    justifyContent: "flex-end",
    gap: 2,
    paddingBottom: 2,
  },
  profileLevelBadge: {
    overflow: "hidden",
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(255, 224, 160, 0.8)",
    backgroundColor: "rgba(120, 83, 10, 0.72)",
    color: "#fff3c4",
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 0.6,
    textAlign: "center",
  },
  profilePictureFrame: {
    width: 58,
    height: 58,
    padding: 3,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: "rgba(255, 224, 160, 0.9)",
    backgroundColor: "rgba(5, 18, 14, 0.9)",
    shadowColor: "#000",
    shadowOpacity: 0.45,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 8,
  },
  profilePicture: {
    width: "100%",
    height: "100%",
    borderRadius: 5,
    shadowColor: "#000",
    shadowOpacity: 0.75,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
  profileNameBadge: {
    overflow: "hidden",
    maxWidth: 96,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(217, 249, 157, 0.55)",
    backgroundColor: "rgba(5, 18, 14, 0.9)",
    color: "#fff3c4",
    fontSize: 11,
    fontWeight: "900",
    textAlign: "left",
  },
  profileMenuIcon: {
    width: 30,
    height: 30,
  },
  profileMenuIconTile: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: "rgba(255, 224, 160, 0.75)",
    backgroundColor: "rgba(5, 18, 14, 0.9)",
    shadowColor: "#000",
    shadowOpacity: 0.55,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 8,
  },
  coinBalanceIcon: {
    width: 22,
    height: 22,
  },
  coinBalanceText: {
    color: "#f0fdf4",
    fontSize: 13,
    fontWeight: "900",
  },
  heroHeaderRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  mainMenuShell: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
    backgroundColor: "transparent",
  },
  mainMenuCard: {
    width: "100%",
    height: "95%",
    maxWidth: 340,
    alignItems: "center",
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 20,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: "rgba(255, 224, 160, 0.72)",
    backgroundColor: "rgba(5, 18, 14, 0.86)",
    shadowColor: "#000",
    shadowOpacity: 0.86,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 12,
  },
  subScreenShell: {
    flex: 1,
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 20,
    backgroundColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
  },
  playSelectionCard: {
    width: "100%",
    maxWidth: 480,
    padding: 20,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: "rgba(255, 224, 160, 0.72)",
    backgroundColor: "rgba(5, 18, 14, 0.86)",
    shadowColor: "#000",
    shadowOpacity: 0.86,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 12,
  },
  orbStatusMessage: {
    width: "100%",
    color: "#a7f3d0",
    fontSize: 9,
    fontWeight: "700",
    textAlign: "center",
  },
  playSelectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  playHeaderSpacer: {
    width: 68,
  },
  playSelectionTitle: {
    flex: 1,
    textAlign: "center",
    marginBottom: 0,
  },
  modeList: {
    width: "100%",
    alignItems: "center",
    gap: 4,
  },
  appShell: {
    flex: 1,
    paddingHorizontal: 12,
    paddingTop: 16,
    paddingBottom: 18,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  titleImageWrap: {
    width: "100%",
    maxWidth: 250,
  },
  titleImage: {
    width: "100%",
    aspectRatio: 1.5,
  },
  mainMenuStack: {
    width: "100%",
    maxWidth: 260,
    marginTop: 8,
    gap: 8,
  },
  multiplayerPanel: {
    width: "100%",
    gap: 12,
  },
  multiplayerNavRow: {
    flexDirection: "row",
    justifyContent: "flex-start",
  },
  multiplayerBackButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(255, 224, 160, 0.8)",
    backgroundColor: "rgba(16, 27, 22, 0.85)",
  },
  multiplayerBackButtonText: {
    color: "#fff3c4",
    fontSize: 12,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  inputLabel: {
    color: "#fff3c4",
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
  input: {
    borderWidth: 1,
    borderColor: "rgba(255, 224, 160, 0.8)",
    borderRadius: 12,
    backgroundColor: "rgba(12, 23, 18, 0.9)",
    color: "#f8f3d0",
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    fontWeight: "700",
  },
  helperText: {
    color: "#d9f5dc",
    fontSize: 13,
    lineHeight: 19,
  },
  hostAddressText: {
    color: "#fff3c4",
    fontSize: 15,
    fontWeight: "800",
    lineHeight: 22,
  },
  inlineActions: {
    flexDirection: "row",
    gap: 10,
  },
  inlineButton: {
    flex: 1,
    minHeight: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 224, 160, 0.8)",
    backgroundColor: "rgba(16, 27, 22, 0.85)",
  },
  inlineButtonPrimary: {
    flex: 1,
    minHeight: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(125, 211, 252, 0.9)",
    backgroundColor: "rgba(19, 40, 34, 0.9)",
  },
  inlineButtonText: {
    color: "#fff3c4",
    fontWeight: "800",
  },
  emptyHostState: {
    color: "#d9f5dc",
    fontSize: 13,
    lineHeight: 18,
  },
  hostCard: {
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(255, 224, 160, 0.7)",
    backgroundColor: "rgba(12, 23, 18, 0.82)",
    gap: 4,
  },
  hostName: {
    color: "#fff3c4",
    fontSize: 15,
    fontWeight: "800",
  },
  hostAddress: {
    color: "#d9f5dc",
    fontSize: 13,
    fontWeight: "600",
  },
  hostStatus: {
    color: "#7dd3fc",
    fontSize: 12,
    fontWeight: "700",
  },
  primaryButton: {
    width: "100%",
    aspectRatio: 3.1,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryButtonCompact: {
    width: 68,
  },
  primaryButtonSmall: {
    width: "88%",
    maxWidth: 240,
    aspectRatio: 4.5,
  },
  primaryButtonImage: {
    position: "absolute",
    width: "100%",
    height: "100%",
  },
  lockBadge: {
    position: "absolute",
    top: "12%",
    right: "14%",
    width: 30,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(255, 243, 196, 0.9)",
    backgroundColor: "rgba(41, 25, 12, 0.92)",
    zIndex: 2,
  },
  lockBadgeIcon: {
    fontSize: 11,
    lineHeight: 14,
  },
  primaryButtonPressed: {
    transform: [{ scale: 1.06 }],
  },
  primaryButtonPressedOverlay: {
    position: "absolute",
    width: "72%",
    height: "72%",
    borderRadius: 16,
    backgroundColor: "rgba(255, 232, 150, 0.2)",
  },
  primaryButtonLabels: {
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
  },
  primaryButtonDisabled: {
    opacity: 0.8,
  },
  primaryButtonText: {
    color: "#fff3c4",
    fontWeight: "900",
    fontSize: 20,
    textShadowColor: "#281507",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 3,
  },
  primaryButtonCompactText: {
    fontSize: 14,
  },
  primaryButtonWithSubtitleText: {
    fontSize: 17,
  },
  primaryButtonSmallText: {
    fontSize: 15,
  },
  primaryButtonEmphasizedText: {
    fontSize: 21,
  },
  primaryButtonSmallWithSubtitleText: {
    fontSize: 14,
  },
  primaryButtonSubtitle: {
    color: "#fff3c4",
    fontSize: 10,
    fontWeight: "800",
    marginTop: 1,
    textShadowColor: "#281507",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  primaryButtonSmallSubtitle: {
    fontSize: 9,
  },
  modePill: {
    backgroundColor: "#12302a",
    borderWidth: 1,
    borderColor: "#2dd4bf",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  modePillText: {
    color: "#d1fae5",
    fontWeight: "800",
    fontSize: 12,
    textTransform: "uppercase",
  },
  selectorRow: {
    flex: 1,
    flexDirection: "row",
    gap: 12,
    marginBottom: 12,
    alignItems: "stretch",
  },
  previewPanel: {
    flex: 2,
    minWidth: 0,
    backgroundColor: "rgba(5, 18, 14, 0.86)",
    borderWidth: 2,
    borderColor: "rgba(255, 224, 160, 0.72)",
    borderRadius: 28,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    shadowColor: "#000",
    shadowOpacity: 0.86,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 12,
  },
  heroPictureColumn: {
    width: "44%",
    alignItems: "center",
    justifyContent: "center",
  },
  heroDetailsColumn: {
    flex: 1,
    justifyContent: "center",
    gap: 12,
  },
  selectionPanel: {
    flex: 3,
    minWidth: 0,
    backgroundColor: "rgba(5, 18, 14, 0.86)",
    borderWidth: 2,
    borderColor: "rgba(255, 224, 160, 0.72)",
    borderRadius: 28,
    padding: 12,
    shadowColor: "#000",
    shadowOpacity: 0.86,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 12,
  },
  selectionTabs: {
    flexDirection: "row",
    gap: 8,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#2d5749",
  },
  selectionScroll: {
    flex: 1,
  },
  selectionTab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: "#0b1d16",
    borderWidth: 1,
    borderColor: "#254d40",
  },
  selectionTabActive: {
    backgroundColor: "#1c4937",
    borderColor: "#4ade80",
  },
  selectionTabIcon: {
    fontSize: 15,
  },
  selectionTabText: {
    color: "#9ab9a8",
    fontSize: 12,
    fontWeight: "800",
  },
  selectionTabTextActive: {
    color: "#f0fdf4",
  },
  selectionGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    paddingTop: 12,
    paddingBottom: 4,
  },
  selectionCard: {
    width: "18%",
    backgroundColor: "#0d1d17",
    borderWidth: 2,
    borderColor: "#315c4c",
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 3,
    alignItems: "center",
    marginBottom: 10,
  },
  selectionCardSelected: {
    backgroundColor: "#1f4d3c",
  },
  selectionOrbContent: {
    width: "100%",
    alignItems: "center",
    gap: 8,
  },
  selectionBuddyContent: {
    width: "100%",
    alignItems: "center",
    gap: 8,
  },
  selectionBuddyEmpty: {
    width: "100%",
    alignItems: "center",
    gap: 8,
    paddingVertical: 8,
  },
  selectionBuddyGrid: {
    width: "100%",
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 6,
  },
  selectionBuddyCard: {
    width: "30%",
    minHeight: 128,
    paddingHorizontal: 5,
    gap: 3,
  },
  selectionBuddyImage: {
    width: 52,
    height: 48,
  },
  selectionBuddyRarity: {
    color: "#fcd34d",
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 0.4,
  },
  selectionBuddyBonus: {
    color: "#cbd5e1",
    fontSize: 8,
    textAlign: "center",
  },
  selectionOrbCard: {
    width: "48%",
    minHeight: 138,
    gap: 5,
    paddingHorizontal: 8,
    borderColor: "#4ade80",
  },
  selectionOrbCardLocked: {
    opacity: 0.68,
    borderColor: "#315c4c",
  },
  selectionOrbSectionTitle: {
    width: "100%",
    marginTop: 4,
    color: "#a7f3d0",
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 0.8,
    textAlign: "center",
  },
  selectionOrbSkinList: {
    width: "100%",
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 6,
  },
  selectionOrbSkinCard: {
    width: 82,
    minHeight: 94,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    padding: 5,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: "#315c4c",
    backgroundColor: "#0d1d17",
  },
  selectionOrbSkinImage: {
    width: 52,
    height: 52,
  },
  selectionOrbSkinName: {
    maxWidth: "100%",
    color: "#ebfff4",
    fontSize: 8,
    fontWeight: "800",
    textAlign: "center",
  },
  selectionOrbSkinRarity: {
    fontSize: 7,
    fontWeight: "900",
    letterSpacing: 0.5,
    textAlign: "center",
  },
  selectionOrbImage: {
    width: 68,
    height: 68,
  },
  selectionOrbDescription: {
    color: "#a7f3d0",
    fontSize: 10,
    fontWeight: "600",
    textAlign: "center",
  },
  selectionArtwork: {
    width: 48,
    height: 48,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    marginBottom: 5,
  },
  selectionName: {
    color: "#ebfff4",
    fontSize: 11,
    fontWeight: "700",
    textAlign: "center",
  },
  skinEquipStatus: {
    color: "#a7f3d0",
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 0.6,
    marginTop: 4,
  },
  skinEquipStatusEquipped: {
    color: "#fde68a",
  },
  sectionTitle: {
    color: "#ebfff4",
    fontSize: 16,
    fontWeight: "800",
    marginBottom: 10,
  },
  previewHeader: {
    alignItems: "flex-start",
    width: "100%",
    gap: 2,
  },
  previewKicker: {
    color: "#94a3b8",
    fontSize: 10,
    textTransform: "uppercase",
    letterSpacing: 1.2,
    fontWeight: "700",
  },
  previewName: {
    color: "#f0fdf4",
    fontSize: 22,
    fontWeight: "900",
    marginTop: 3,
  },
  roleLabel: {
    fontSize: 11,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  heroPreview: {
    width: 124,
    height: 124,
    borderRadius: 30,
    alignSelf: "center",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
  },
  statRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 6,
  },
  statBox: {
    flex: 1,
    backgroundColor: "#122c25",
    borderRadius: 8,
    paddingVertical: 6,
    alignItems: "center",
  },
  statLabel: {
    color: "#9ae6b4",
    fontSize: 9,
    textTransform: "uppercase",
    fontWeight: "700",
  },
  statValue: {
    color: "#ebfff4",
    fontSize: 14,
    fontWeight: "900",
    marginTop: 2,
  },
  abilityBox: {
    backgroundColor: "#132b24",
    borderRadius: 10,
    padding: 8,
  },
  abilityTitle: {
    color: "#fef3c7",
    fontSize: 10,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  abilityText: {
    color: "#d1fae5",
    fontSize: 12,
    fontWeight: "700",
    marginTop: 4,
  },
  modeCard: {
    backgroundColor: "#0d1f1a",
    borderWidth: 1,
    borderColor: "#2d5749",
    borderRadius: 18,
    padding: 18,
  },
  modeCardSelected: {
    borderColor: "#22c55e",
    backgroundColor: "#102d23",
  },
  modeCardDisabled: {
    opacity: 0.6,
  },
  modeTitle: {
    color: "#f0fdf4",
    fontSize: 18,
    fontWeight: "800",
  },
  modeMeta: {
    color: "#9ae6b4",
    fontSize: 12,
    marginTop: 6,
  },
  launchButton: {
    backgroundColor: "#22c55e",
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  launchButtonText: {
    color: "#052e16",
    fontWeight: "900",
    fontSize: 16,
  },
  collectionStatusText: {
    width: "100%",
    color: "#cbd5e1",
    fontSize: 12,
    fontWeight: "700",
    lineHeight: 18,
    textAlign: "center",
    paddingHorizontal: 14,
    paddingVertical: 22,
  },
  buddyStoreLinkButton: {
    width: "100%",
    minHeight: 28,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 7,
    borderWidth: 1,
    borderColor: "#4ade80",
    backgroundColor: "#166534",
  },
  buddyStoreLinkText: {
    color: "#f0fdf4",
    fontSize: 7,
    fontWeight: "900",
    textAlign: "center",
  },
});
