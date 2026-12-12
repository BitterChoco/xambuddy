/**
 * Store feature screen for filtering, sorting, previewing, and purchasing catalog items with currencies.
 */

import { BackIcon } from "@/components/ui/back-icon";
import { CurrencyBalanceBadge } from "@/components/ui/currency-balance-badge";
import { ItemCard } from "@/components/ui/item-card";
import { ItemPreviewCard } from "@/components/ui/item-preview-card";
import { Text } from "@/components/ui/pixel-font";
import { pixelScreenStyles } from "@/components/ui/pixel-screen-styles";
import { PixelScreenTitle } from "@/components/ui/pixel-screen-title";
import {
  PixelArtImage,
  PixelPanelFrame,
  PixelTitleBox,
} from "@/components/ui/pixel-ui";
import { SoundPressable as Pressable } from "@/components/ui/sound-pressable";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  awardCoins,
  getCoinBalance,
  spendCoins,
  subscribeToCoinBalance,
} from "@/constants/coin-wallet";
import { GRANT_ALL_STORE_ITEMS } from "@/constants/development-config";
import {
  awardDiamonds,
  getDiamondBalance,
  spendDiamonds,
  subscribeToDiamondBalance,
} from "@/constants/diamond-wallet";
import {
  DEFAULT_HERO_ID,
  getHeroImage,
  getSkinImage,
  HEROES,
  ITEM_RARITIES,
  PROFILE_BORDERS,
  PROFILE_PICTURE_CHOICES,
  type BundledImage,
  type ItemRarity,
} from "@/constants/game-catalog";
import {
  getPlayerLevelProgress,
  getPlayerXp,
  subscribeToPlayerXp,
} from "@/constants/player-experience";
import {
  DEFAULT_PLAYER_INVENTORY,
  loadPlayerInventory,
  savePlayerInventory,
  type PlayerInventory,
} from "@/constants/player-inventory";
import {
  getBuddyPricing,
  getHeroPricing,
  getOrbPricing,
  getProfileBorderPricing,
  getProfilePicturePricing,
  getSkinPricing,
  getWeaponPricing,
  type StoreCurrency,
} from "@/constants/store-pricing";
import {
  BUDDIES,
  getBuddyBonusSummary,
} from "@/game/character/buddy/buddy-catalog";
import {
  DEFAULT_ORB_SKIN_ID,
  ORB_SKINS,
} from "@/game/character/orb/orb-catalog";
import {
  getWeaponBonusSummary,
  WEAPONS,
} from "@/game/character/weapon/weapon-catalog";
import { getRemoteAssetSource } from "@/services/assets";

const backdrop = getRemoteAssetSource("game/functions/background_1.png");

type StoreTab =
  | "hero"
  | "skin"
  | "orb"
  | "buddy"
  | "weapon"
  | "border"
  | "picture";
type Price = {
  price: number;
  discountPercent: number;
  finalPrice: number;
  currency: StoreCurrency;
};
type StoreItem = {
  key: string;
  id: string;
  kind: StoreTab;
  name: string;
  subtitle: string;
  rarity: ItemRarity;
  image?: BundledImage;
  profilePicture?: BundledImage;
  profilePictureName?: string;
  price: Price;
  owned: boolean;
  locked: boolean;
  description?: string;
};

type RarityFilter = ItemRarity | "all";
type SortOrder = "featured" | "low-to-high" | "high-to-low";

// Coins are sorted before diamonds since the two can't be compared.
const comparePrices = (a: StoreItem, b: StoreItem) =>
  Number(a.price.currency === "diamond") -
    Number(b.price.currency === "diamond") ||
  a.price.finalPrice - b.price.finalPrice;

export default function StoreScreen() {
  const { width } = useWindowDimensions();
  const { tab: requestedTab } = useLocalSearchParams<{ tab?: StoreTab }>();
  const [tab, setTab] = useState<StoreTab>(() =>
    requestedTab === "skin" ||
    requestedTab === "orb" ||
    requestedTab === "buddy" ||
    requestedTab === "weapon" ||
    requestedTab === "border" ||
    requestedTab === "picture"
      ? requestedTab
      : "hero",
  );
  const [rarity, setRarity] = useState<RarityFilter>("all");
  const [ownedOnly, setOwnedOnly] = useState(false);
  const [sortOrder, setSortOrder] = useState<SortOrder>("featured");
  const [selectedKey, setSelectedKey] = useState("");
  const [inventory, setInventory] = useState<PlayerInventory>(
    DEFAULT_PLAYER_INVENTORY,
  );
  const [inventoryLoaded, setInventoryLoaded] = useState(false);
  const [coinBalance, setCoinBalance] = useState(0);
  const [diamondBalance, setDiamondBalance] = useState(0);
  const [playerXp, setPlayerXp] = useState(0);
  const [purchasingItem, setPurchasingItem] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const playerLevel = getPlayerLevelProgress(playerXp);
  const isCompact = width < 760;

  useEffect(() => {
    let mounted = true;
    const unsubscribeCoins = subscribeToCoinBalance(setCoinBalance);
    const unsubscribeDiamonds = subscribeToDiamondBalance(setDiamondBalance);
    const unsubscribeXp = subscribeToPlayerXp(setPlayerXp);

    void Promise.all([
      getCoinBalance(),
      getDiamondBalance(),
      getPlayerXp(),
      loadPlayerInventory(),
    ])
      .then(([balance, diamonds, xp, loadedInventory]) => {
        if (!mounted) return;
        setCoinBalance(balance);
        setDiamondBalance(diamonds);
        setPlayerXp(xp);
        setInventory(loadedInventory);
      })
      .catch(() => {
        if (mounted) setMessage("Could not load your collection.");
      })
      .finally(() => {
        if (mounted) setInventoryLoaded(true);
      });

    return () => {
      mounted = false;
      unsubscribeCoins();
      unsubscribeDiamonds();
      unsubscribeXp();
    };
  }, []);

  const allItems = useMemo<StoreItem[]>(() => {
    const heroes = HEROES.filter((hero) => hero.id !== DEFAULT_HERO_ID).map(
      (hero) => ({
        key: `hero:${hero.id}`,
        id: hero.id,
        kind: "hero" as const,
        name: hero.name,
        subtitle: `${hero.type} hero`,
        rarity: hero.rarity ?? "common",
        image: getHeroImage(hero.id),
        profilePicture: PROFILE_PICTURE_CHOICES.find(
          (picture) => picture.id === hero.id,
        )?.source,
        profilePictureName: PROFILE_PICTURE_CHOICES.find(
          (picture) => picture.id === hero.id,
        )?.name,
        price: getHeroPricing(hero.id),
        owned: inventory.heroes.includes(hero.id),
        locked: false,
        description: hero.ability,
      }),
    );
    const skins = HEROES.flatMap((hero) =>
      hero.skins.map((skin) => ({
        key: `skin:${hero.id}:${skin.id}`,
        id: `${hero.id}:${skin.id}`,
        kind: "skin" as const,
        name: skin.name,
        subtitle: `${hero.name} skin`,
        rarity: skin.rarity ?? "common",
        image: getSkinImage(hero.id, skin.id),
        price: getSkinPricing(hero.id, skin.id),
        owned: inventory.skins.includes(`${hero.id}:${skin.id}`),
        locked: false,
      })),
    );
    const orbs = ORB_SKINS.filter((orb) => orb.id !== DEFAULT_ORB_SKIN_ID).map(
      (orb) => ({
        key: `orb:${orb.id}`,
        id: orb.id,
        kind: "orb" as const,
        name: orb.name,
        subtitle: "Orb companion skin",
        rarity: orb.rarity as ItemRarity,
        image: orb.orbImage,
        price: getOrbPricing(orb.id),
        owned: inventory.orbSkins.includes(orb.id),
        locked: false,
      }),
    );
    const buddies = BUDDIES.map((buddy) => ({
      key: `buddy:${buddy.id}`,
      id: buddy.id,
      kind: "buddy" as const,
      name: buddy.name,
      subtitle: ``,
      rarity: buddy.rarity,
      image: buddy.source,
      price: getBuddyPricing(buddy.id, buddy.rarity),
      owned: inventory.buddies.includes(buddy.id),
      locked: !GRANT_ALL_STORE_ITEMS && playerLevel.level < 10,
      description: getBuddyBonusSummary(buddy),
    }));
    const weapons = WEAPONS.map((weapon) => ({
      key: `weapon:${weapon.id}`,
      id: weapon.id,
      kind: "weapon" as const,
      name: weapon.name,
      subtitle: `${weapon.baseDamage} base damage`,
      rarity:
        ITEM_RARITIES.find((rarityOption) => rarityOption === weapon.rarity) ??
        "common",
      image: weapon.weaponImage,
      price: getWeaponPricing(weapon.id),
      owned: inventory.weapons.includes(weapon.id),
      locked: false,
      description: getWeaponBonusSummary(weapon),
    }));
    const borders = PROFILE_BORDERS.filter(
      (border) => border.id !== "none",
    ).map((border) => ({
      key: `border:${border.id}`,
      id: border.id,
      kind: "border" as const,
      name: border.name,
      subtitle: "Profile picture frame",
      rarity: border.rarity ?? "common",
      image: border.source,
      price: getProfileBorderPricing(border.id),
      owned: inventory.borders.includes(border.id),
      locked: false,
    }));
    const pictures = PROFILE_PICTURE_CHOICES.map((picture) => ({
      key: `picture:${picture.id}`,
      id: picture.id,
      kind: "picture" as const,
      name: picture.name,
      subtitle: "Profile picture",
      rarity: picture.rarity ?? "common",
      image: picture.source,
      price: getProfilePicturePricing(picture.id),
      owned: inventory.profilePictures.includes(picture.id),
      locked: false,
    }));
    return [
      ...heroes,
      ...skins,
      ...orbs,
      ...buddies,
      ...weapons,
      ...borders,
      ...pictures,
    ];
  }, [inventory, playerLevel.level]);

  const items = useMemo(() => {
    const visible = allItems.filter((item) => {
      if (item.kind !== tab) return false;
      if (rarity !== "all" && item.rarity !== rarity) return false;
      if (ownedOnly && !item.owned) return false;
      return true;
    });
    if (sortOrder === "low-to-high") {
      visible.sort(comparePrices);
    } else if (sortOrder === "high-to-low") {
      visible.sort((a, b) => comparePrices(b, a));
    }
    return visible;
  }, [allItems, ownedOnly, rarity, sortOrder, tab]);

  const selectedItem =
    items.find((item) => item.key === selectedKey) ?? items[0] ?? null;

  const getBalance = (item: StoreItem) =>
    item.price.currency === "diamond" ? diamondBalance : coinBalance;
  const cannotAffordSelected =
    !!selectedItem && getBalance(selectedItem) < selectedItem.price.finalPrice;

  const purchaseItem = async (item: StoreItem) => {
    if (item.owned || item.locked || purchasingItem) return;
    if (
      item.kind === "skin" &&
      !inventory.heroes.includes(item.id.split(":")[0])
    ) {
      setMessage(
        `Unlock ${item.subtitle.split(" · ")[0]} first to buy this skin.`,
      );
      return;
    }
    const isDiamond = item.price.currency === "diamond";
    const notEnoughMessage = isDiamond
      ? "Not enough diamonds yet."
      : "Not enough coins yet. Play a match to earn more!";
    if (getBalance(item) < item.price.finalPrice) {
      setMessage(notEnoughMessage);
      return;
    }

    setPurchasingItem(item.id);
    setMessage("");
    let currencySpent = false;
    try {
      const spent = isDiamond
        ? await spendDiamonds(item.price.finalPrice)
        : await spendCoins(item.price.finalPrice);
      if (!spent) {
        setMessage(notEnoughMessage);
        return;
      }
      currencySpent = item.price.finalPrice > 0;
      const nextInventory: PlayerInventory = {
        ...inventory,
        heroes:
          item.kind === "hero"
            ? [...inventory.heroes, item.id]
            : inventory.heroes,
        profilePictures:
          item.kind === "picture" ||
          (item.kind === "hero" && item.profilePicture)
            ? [...inventory.profilePictures, item.id]
            : inventory.profilePictures,
        skins:
          item.kind === "skin"
            ? [...inventory.skins, item.id]
            : inventory.skins,
        orbSkins:
          item.kind === "orb"
            ? [...inventory.orbSkins, item.id]
            : inventory.orbSkins,
        buddies:
          item.kind === "buddy"
            ? [...inventory.buddies, item.id]
            : inventory.buddies,
        weapons:
          item.kind === "weapon"
            ? [...inventory.weapons, item.id]
            : inventory.weapons,
        borders:
          item.kind === "border"
            ? [...inventory.borders, item.id]
            : inventory.borders,
      };
      await savePlayerInventory(nextInventory);
      setInventory(nextInventory);
      setMessage(`${item.name} added to your collection!`);
    } catch {
      if (currencySpent) {
        const refund = isDiamond ? awardDiamonds : awardCoins;
        await refund(item.price.finalPrice).catch(() => undefined);
      }
      setMessage("Purchase could not be saved. Please try again.");
    } finally {
      setPurchasingItem(null);
    }
  };

  const cycleSort = () => {
    setSortOrder((current) =>
      current === "featured"
        ? "low-to-high"
        : current === "low-to-high"
          ? "high-to-low"
          : "featured",
    );
  };

  const tabLabels: { id: StoreTab; label: string }[] = [
    { id: "hero", label: "HEROES" },
    { id: "skin", label: "SKINS" },
    { id: "orb", label: "ORBS" },
    { id: "buddy", label: "BUDDIES" },
    { id: "weapon", label: "WEAPONS" },
    { id: "border", label: "BORDERS" },
    { id: "picture", label: "PICTURES" },
  ];

  return (
    <SafeAreaView style={styles.safeArea}>
      <Image
        source={backdrop}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        pointerEvents="none"
      />
      <View style={styles.scrim} />
      <View style={[styles.page, StyleSheet.absoluteFill]}>
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to menu"
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <BackIcon />
          </Pressable>
          <PixelTitleBox style={styles.titleGroup}>
            <PixelScreenTitle style={styles.title}>STORE</PixelScreenTitle>
          </PixelTitleBox>
          <View style={styles.currencyBalances}>
            <CurrencyBalanceBadge balance={diamondBalance} kind="diamond" />
            <CurrencyBalanceBadge balance={coinBalance} kind="coin" />
          </View>
        </View>

        <View style={styles.tabs}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {tabLabels.map((entry) => (
                <Pressable
                  key={entry.id}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: tab === entry.id }}
                  onPress={() => {
                    setTab(entry.id);
                    setSelectedKey("");
                    setMessage("");
                  }}
                  style={[styles.tab, tab === entry.id && styles.activeTab]}
                >
                  <PixelArtImage
                    asset={tab === entry.id ? "selectedTab" : "tab"}
                    style={StyleSheet.absoluteFill}
                  />
                  <Text
                    style={[
                      styles.tabText,
                      tab === entry.id && styles.activeTabText,
                    ]}
                  >
                    {entry.label}
                  </Text>
                </Pressable>
              ))}
          </ScrollView>
        </View>

        <PixelPanelFrame style={styles.card}>
          <View style={styles.toolbar}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterList}
            >
              {["all", ...ITEM_RARITIES].map((value) => {
                const selected = rarity === value;
                const label = value === "all" ? "All rarities" : value;
                return (
                  <Pressable
                    key={value}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => setRarity(value as RarityFilter)}
                    style={[styles.chip, selected && styles.selectedChip]}
                  >
                    <PixelArtImage
                      asset={selected ? "yellowButton" : "blueButton"}
                      style={StyleSheet.absoluteFill}
                    />
                    <Text
                      style={[
                        styles.chipText,
                        selected && styles.selectedChipText,
                      ]}
                    >
                      {label.toUpperCase()}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                ownedOnly ? "Show all items" : "Show owned items only"
              }
              accessibilityState={{ selected: ownedOnly }}
              onPress={() => setOwnedOnly((value) => !value)}
              style={[styles.chip, ownedOnly && styles.selectedChip]}
            >
              <PixelArtImage
                asset={ownedOnly ? "yellowButton" : "blueButton"}
                style={StyleSheet.absoluteFill}
              />
              <Text
                style={[styles.chipText, ownedOnly && styles.selectedChipText]}
              >
                {ownedOnly ? "OWNED" : "OWNED"}
              </Text>
            </Pressable>
            <Pressable onPress={cycleSort} style={styles.chip}>
              <PixelArtImage
                asset="blueButton"
                style={StyleSheet.absoluteFill}
              />
              <Text style={styles.chipText}>
                {sortOrder === "featured"
                  ? "FEATURED"
                  : sortOrder === "low-to-high"
                    ? "PRICE ↑"
                    : "PRICE ↓"}
              </Text>
            </Pressable>
          </View>

          {!!message && <Text style={styles.message}>{message}</Text>}

          {!inventoryLoaded ? (
            <View style={styles.loadingArea}>
              <Text style={styles.emptyText}>Loading your collection…</Text>
            </View>
          ) : (
            <View
              style={[styles.storeBody, isCompact && styles.storeBodyCompact]}
            >
              <View style={styles.catalogPane}>
                {items.length === 0 ? (
                  <View style={styles.emptyArea}>
                    <Text style={styles.emptyText}>
                      No items match these filters.
                    </Text>
                  </View>
                ) : (
                  <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.catalogGrid}
                  >
                    {items.map((item) => (
                      <ItemCard
                        key={item.key}
                        item={item}
                        selected={selectedItem?.key === item.key}
                        onPress={() => {
                          setSelectedKey(item.key);
                          setMessage("");
                        }}
                      />
                    ))}
                  </ScrollView>
                )}
              </View>

              <ItemPreviewCard
                item={selectedItem}
                compact={isCompact}
                extraInfo={
                  selectedItem?.kind === "buddy" &&
                  selectedItem.description ? (
                    <View style={styles.buddyPreviewBonuses}>
                      <Text style={styles.buddyPreviewLabel}>
                        PASSIVE BUFFS
                      </Text>
                      <Text style={styles.buddyPreviewText}>
                        {selectedItem.description}
                      </Text>
                    </View>
                  ) : undefined
                }
                canAfford={!cannotAffordSelected}
                isBusy={!!purchasingItem}
                isPurchasing={purchasingItem === selectedItem?.id}
                onPurchase={
                  selectedItem
                    ? () => void purchaseItem(selectedItem)
                    : undefined
                }
                lockedLabel="UNLOCKS AT LEVEL 10"
                lockedActionLabel="LEVEL 10 REQUIRED"
              />
            </View>
          )}
        </PixelPanelFrame>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: pixelScreenStyles.safeArea,
  scrim: pixelScreenStyles.scrim,
  page: pixelScreenStyles.page,
  header: pixelScreenStyles.header,
  backButton: pixelScreenStyles.backButton,
  titleGroup: pixelScreenStyles.titleGroup,
  title: pixelScreenStyles.title,
  card: pixelScreenStyles.card,
  tabs: pixelScreenStyles.tabs,
  tab: pixelScreenStyles.tab,
  activeTab: pixelScreenStyles.activeTab,
  tabText: pixelScreenStyles.tabText,
  activeTabText: pixelScreenStyles.selectedTabText,
  content: pixelScreenStyles.content,
  currencyBalances: { flexDirection: "row", alignItems: "center", gap: 6, marginLeft: 'auto', },
  toolbar: {
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(217, 249, 157, 0.12)",
    marginBottom: -10,
  },
  filterList: { alignItems: "center"},
  chip: {
    position: "relative",
    overflow: "hidden",
    minHeight: 25,
    paddingTop: 2,
    paddingHorizontal: 10,
    justifyContent: "center",
  },
  selectedChip: {
    borderColor: "transparent",
    backgroundColor: "transparent",
  },
  chipText: { color: "#d0d8ed", fontSize: 7},
  selectedChipText: { color: "#1a1b28" },
  message: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    color: "#f8dc65",
    fontSize: 10,
  },
  storeBody: { flex: 1, flexDirection: "row", gap: 10, padding: 14 },
  storeBodyCompact: { flexDirection: "column-reverse" },
  catalogPane: { flex: 1.5, minHeight: 0 },
  catalogGrid: {
    width: "100%",
    maxWidth: 424,
    alignSelf: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    alignContent: "flex-start",
    justifyContent: "center",
    gap: 8,
    paddingBottom: 8,
  },
  emptyArea: { flex: 1, alignItems: "center", justifyContent: "center" },
  loadingArea: { flex: 1, alignItems: "center", justifyContent: "center" },
  emptyText: { color: "#cbd5e1", fontSize: 12, textAlign: "center" },
  buddyPreviewBonuses: { marginTop: 6, alignItems: "center", gap: 4 },
  buddyPreviewLabel: {
    color: "#bef264",
    fontSize: 8,
    textAlign: "center",
  },
  buddyPreviewText: {
    color: "#cbd5e1",
    fontSize: 7,
    textAlign: "center",
  },
});
