/**
 * Store feature screen for filtering, sorting, previewing, and purchasing catalog items with currencies.
 */

import { BackIcon } from "@/components/ui/back-icon";
import {
  PixelArtImage,
  PixelPanelFrame,
  PixelTitleBox,
} from "@/components/ui/pixel-ui";
import PlayerSprite from "@/components/ui/player-sprite";
import { SoundPressable as Pressable } from "@/components/ui/sound-pressable";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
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
  getRarityCardImage,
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
  getOrbRarityColor,
  ORB_SKINS,
} from "@/game/character/orb/orb-catalog";
import {
  getWeaponBonusSummary,
  WEAPONS,
} from "@/game/character/weapon/weapon-catalog";
import { getRemoteAssetSource } from "@/services/assets";

const backdrop = getRemoteAssetSource("game/functions/background_1.png");
const storeIcon = getRemoteAssetSource("game/icons/shop_1.png");
const coinIcon = getRemoteAssetSource("game/icons/coin_1.png");
const diamondIcon = getRemoteAssetSource("game/icons/diamond_1.png");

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

const currencyLabel = (currency: StoreCurrency) =>
  currency === "diamond" ? "DIAMONDS" : "COINS";
const currencyName = (currency: StoreCurrency) =>
  currency === "diamond" ? "Diamonds" : "Coins";
const currencyIcon = (currency: StoreCurrency) =>
  currency === "diamond" ? diamondIcon : coinIcon;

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
  const [heroFilter, setHeroFilter] = useState("all");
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
        subtitle: `${hero.name} · ${hero.type}`,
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
      subtitle: `${buddy.rarity} buddy`,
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
      if (
        tab === "skin" &&
        heroFilter !== "all" &&
        !item.id.startsWith(`${heroFilter}:`)
      ) {
        return false;
      }
      return true;
    });
    if (sortOrder === "low-to-high") {
      visible.sort(comparePrices);
    } else if (sortOrder === "high-to-low") {
      visible.sort((a, b) => comparePrices(b, a));
    }
    return visible;
  }, [allItems, heroFilter, ownedOnly, rarity, sortOrder, tab]);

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
    { id: "hero", label: "Heroes" },
    { id: "skin", label: "Skins" },
    { id: "orb", label: "Orbs" },
    { id: "buddy", label: "Buddies" },
    { id: "weapon", label: "Weapons" },
    { id: "border", label: "Borders" },
    { id: "picture", label: "Pictures" },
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
      <View style={styles.page}>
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
            <Text style={styles.eyebrow}>WILD PAW · MARKET</Text>
            <Text style={styles.title}>Store</Text>
          </PixelTitleBox>
          <Image
            source={storeIcon}
            style={styles.headerIcon}
            contentFit="contain"
            accessibilityLabel="Store"
          />
          <View style={styles.currencyBalances}>
            <View style={[styles.balanceBadge, styles.diamondBalanceBadge]}>
              <Image
                source={diamondIcon}
                style={styles.coinIcon}
                contentFit="contain"
                accessibilityLabel="Diamonds"
              />
              <Text style={styles.balanceText}>
                {diamondBalance.toLocaleString()}
              </Text>
            </View>
            <View style={styles.balanceBadge}>
              <Image
                source={coinIcon}
                style={styles.coinIcon}
                contentFit="contain"
                accessibilityLabel="Coins"
              />
              <Text style={styles.balanceText}>
                {coinBalance.toLocaleString()}
              </Text>
            </View>
          </View>
        </View>

        <PixelPanelFrame style={styles.card}>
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
              {tab === "skin" && (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.filterList}
                >
                  {[{ id: "all", name: "All heroes" }, ...HEROES].map(
                    (hero) => (
                      <Pressable
                        key={hero.id}
                        accessibilityRole="button"
                        accessibilityState={{
                          selected: heroFilter === hero.id,
                        }}
                        onPress={() => setHeroFilter(hero.id)}
                        style={[
                          styles.chip,
                          heroFilter === hero.id && styles.selectedChip,
                        ]}
                      >
                        <PixelArtImage
                          asset={
                            heroFilter === hero.id
                              ? "yellowButton"
                              : "blueButton"
                          }
                          style={StyleSheet.absoluteFill}
                        />
                        <Text
                          style={[
                            styles.chipText,
                            heroFilter === hero.id && styles.selectedChipText,
                          ]}
                        >
                          {hero.name.toUpperCase()}
                        </Text>
                      </Pressable>
                    ),
                  )}
                </ScrollView>
              )}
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
                {ownedOnly ? "OWNED ✓" : "OWNED"}
              </Text>
            </Pressable>
            <Pressable onPress={cycleSort} style={styles.sortButton}>
              <PixelArtImage
                asset="blueButton"
                style={StyleSheet.absoluteFill}
              />
              <Text style={styles.sortText}>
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
                    {items.map((item) => {
                      const selected = selectedItem?.key === item.key;
                      return (
                        <Pressable
                          key={item.key}
                          accessibilityRole="button"
                          accessibilityLabel={`${item.name}, ${item.price.finalPrice.toLocaleString()} ${currencyName(item.price.currency)}`}
                          accessibilityState={{ selected }}
                          onPress={() => {
                            setSelectedKey(item.key);
                            setMessage("");
                          }}
                          style={[
                            styles.itemCard,
                            selected && styles.itemCardSelected,
                          ]}
                        >
                          <Image
                            source={getRarityCardImage(item.rarity)}
                            style={styles.itemCardBackground}
                            contentFit="fill"
                            pointerEvents="none"
                          />
                          <PixelArtImage
                            asset={selected ? "selectedItemCard" : "itemCard"}
                            style={StyleSheet.absoluteFill}
                          />
                          {!item.owned && item.price.discountPercent > 0 && (
                            <View pointerEvents="none" style={styles.saleBadge}>
                              <Text style={styles.saleBadgeText}>SALE</Text>
                            </View>
                          )}
                          <View
                            pointerEvents="none"
                            style={styles.itemCardArtwork}
                          >
                            {item.kind === "hero" ? (
                              <PlayerSprite
                                hero={item.id}
                                row={4}
                                displaySize={48}
                                fallbackScaleX={1}
                              />
                            ) : item.image ? (
                              <Image
                                source={item.image}
                                style={styles.itemImage}
                                contentFit="contain"
                              />
                            ) : null}
                          </View>
                          <View
                            pointerEvents="none"
                            style={styles.itemCardInfoOverlay}
                          >
                            <Text numberOfLines={1} style={styles.itemName}>
                              {item.name}
                            </Text>
                            {item.owned ? (
                              <Text
                                numberOfLines={1}
                                style={styles.ownedLabel}
                              >
                                OWNED
                              </Text>
                            ) : (
                              <View style={styles.priceRow}>
                                <Image
                                  source={currencyIcon(item.price.currency)}
                                  style={styles.itemPriceIcon}
                                  contentFit="contain"
                                  accessibilityLabel={currencyName(
                                    item.price.currency,
                                  )}
                                />
                                <Text
                                  numberOfLines={1}
                                  style={styles.itemPrice}
                                >
                                  {item.price.finalPrice.toLocaleString()}
                                </Text>
                              </View>
                            )}
                          </View>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                )}
              </View>

              <PixelPanelFrame
                style={[
                  styles.detailPane,
                  isCompact && styles.detailPaneCompact,
                ]}
              >
                {selectedItem ? (
                  <View
                    style={[
                      styles.detailContent,
                      isCompact && styles.detailContentCompact,
                    ]}
                  >
                    <View style={styles.detailImageFrame}>
                      {selectedItem.kind === "hero" ? (
                        <PlayerSprite
                          hero={selectedItem.id}
                          row={4}
                          displaySize={100}
                          fallbackScaleX={1}
                          accessibilityLabel={`${selectedItem.name} preview`}
                        />
                      ) : selectedItem.image ? (
                        <Image
                          source={selectedItem.image}
                          style={styles.detailImage}
                          contentFit="contain"
                          accessibilityLabel={`${selectedItem.name} preview`}
                        />
                      ) : null}
                    </View>
                    <View style={styles.detailInfo}>
                      <Text
                        style={[
                          styles.detailRarity,
                          selectedItem.kind === "orb" && {
                            color: getOrbRarityColor(
                              selectedItem.rarity as
                                | "common"
                                | "rare"
                                | "epic"
                                | "legendary"
                                | "mythic",
                            ),
                          },
                        ]}
                      >
                        {selectedItem.rarity.toUpperCase()}
                      </Text>
                      <Text numberOfLines={2} style={styles.detailTitle}>
                        {selectedItem.name}
                      </Text>
                      {(selectedItem.kind === "skin" ||
                        selectedItem.kind === "weapon") && (
                        <Text style={styles.detailSubtitle}>
                          {selectedItem.subtitle}
                        </Text>
                      )}
                      {selectedItem.kind === "hero" &&
                        selectedItem.profilePicture && (
                          <View style={styles.detailProfilePictureBonus}>
                            <Image
                              source={selectedItem.profilePicture}
                              style={styles.detailProfilePicturePreview}
                              contentFit="cover"
                              accessibilityLabel={`${selectedItem.profilePictureName ?? selectedItem.name} profile picture preview`}
                            />
                            <Text style={styles.detailProfilePictureText}>
                              +{" "}
                              {selectedItem.profilePictureName ??
                                selectedItem.name}{" "}
                              Profile Picture
                            </Text>
                          </View>
                        )}
                      {!!selectedItem.description && (
                        <Text
                          numberOfLines={3}
                          style={styles.detailDescription}
                        >
                          {selectedItem.description}
                        </Text>
                      )}
                      {!selectedItem.owned &&
                        selectedItem.price.discountPercent > 0 && (
                          <View style={styles.discountRow}>
                            <Image
                              source={currencyIcon(selectedItem.price.currency)}
                              style={styles.discountIcon}
                              contentFit="contain"
                              accessibilityLabel={currencyName(
                                selectedItem.price.currency,
                              )}
                            />
                            <Text style={styles.discountText}>
                              {selectedItem.price.price.toLocaleString()} ·{" "}
                              {selectedItem.price.discountPercent}% off
                            </Text>
                          </View>
                        )}
                      {selectedItem.owned || selectedItem.locked ? (
                        <Text style={styles.detailPrice}>
                          {selectedItem.owned
                            ? "IN YOUR COLLECTION"
                            : "UNLOCKS AT LEVEL 10"}
                        </Text>
                      ) : (
                        <View style={styles.priceRow}>
                          <Image
                            source={currencyIcon(selectedItem.price.currency)}
                            style={styles.detailPriceIcon}
                            contentFit="contain"
                            accessibilityLabel={currencyName(
                              selectedItem.price.currency,
                            )}
                          />
                          <Text style={styles.detailPrice}>
                            {selectedItem.price.finalPrice.toLocaleString()}
                          </Text>
                        </View>
                      )}
                      {!selectedItem.owned && (
                        <Pressable
                          accessibilityRole="button"
                          accessibilityState={{
                            disabled:
                              !!purchasingItem ||
                              selectedItem.locked ||
                              cannotAffordSelected,
                          }}
                          disabled={
                            !!purchasingItem ||
                            selectedItem.locked ||
                            cannotAffordSelected
                          }
                          onPress={() => void purchaseItem(selectedItem)}
                          style={[
                            styles.buyButton,
                            (!!purchasingItem ||
                              selectedItem.locked ||
                              cannotAffordSelected) &&
                              styles.disabledButton,
                          ]}
                        >
                          <PixelArtImage
                            asset="yellowButton"
                            style={StyleSheet.absoluteFill}
                          />
                          <Text style={styles.buyButtonText}>
                            {purchasingItem === selectedItem.id
                              ? "BUYING…"
                              : selectedItem.locked
                                ? "LEVEL 10 REQUIRED"
                                : cannotAffordSelected
                                  ? `NOT ENOUGH ${currencyLabel(selectedItem.price.currency)}`
                                  : "BUY ITEM"}
                          </Text>
                        </Pressable>
                      )}
                    </View>
                  </View>
                ) : (
                  <Text style={styles.emptyText}>
                    No items in this category.
                  </Text>
                )}
              </PixelPanelFrame>
            </View>
          )}
        </PixelPanelFrame>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#070e24" },
  scrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(2, 7, 24, 0.68)",
  },
  page: {
    flex: 1,
    width: "100%",
    maxWidth: 1200,
    alignSelf: "center",
    paddingHorizontal: 12,
    paddingTop: 4,
    paddingBottom: 4,
  },
  header: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 5,
  },
  backButton: {
    width: 58,
    height: 54,
    alignItems: "center",
    justifyContent: "center",
  },
  backButtonText: {
    color: "#d9f99d",
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 0.8,
  },
  titleGroup: { flex: 1 },
  eyebrow: {
    color: "#d8ccff",
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1.6,
  },
  title: {
    color: "#f5f7ff",
    fontSize: 19,
    fontWeight: "900",
    textShadowColor: "rgba(0,0,0,0.75)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 5,
  },
  headerIcon: { width: 34, height: 34 },
  balanceBadge: {
    minHeight: 34,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(126, 151, 220, 0.42)",
    backgroundColor: "rgba(8, 15, 39, 0.94)",
  },
  currencyBalances: { flexDirection: "row", alignItems: "center", gap: 6 },
  diamondBalanceBadge: { borderColor: "rgba(103, 232, 249, 0.55)" },
  coinIcon: { width: 22, height: 22 },
  balanceText: { color: "#f0fdf4", fontSize: 13, fontWeight: "900" },
  card: {
    flex: 1,
    overflow: "hidden",
    borderRadius: 14,
    borderWidth: 0,
    borderColor: "transparent",
    backgroundColor: "rgba(7, 14, 36, 0.96)",
    shadowColor: "#000",
    shadowOpacity: 0.4,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
  tabs: {
    flexDirection: "row",
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(126, 151, 220, 0.25)",
  },
  tab: {
    minWidth: 72,
    minHeight: 42,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    overflow: "hidden",
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderBottomWidth: 0,
    borderBottomColor: "transparent",
  },
  activeTab: { borderBottomColor: "transparent" },
  tabText: {
    color: "#c0c9e2",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.6,
  },
  activeTabText: { color: "#fff2ad" },
  toolbar: {
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(217, 249, 157, 0.12)",
  },
  filterList: { alignItems: "center", gap: 5, paddingRight: 4 },
  chip: {
    position: "relative",
    overflow: "hidden",
    minHeight: 26,
    justifyContent: "center",
    paddingHorizontal: 9,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "transparent",
    backgroundColor: "rgba(8, 15, 39, 0.94)",
  },
  selectedChip: {
    borderColor: "transparent",
    backgroundColor: "transparent",
  },
  chipText: { color: "#d0d8ed", fontSize: 8, fontWeight: "900" },
  selectedChipText: { color: "#1a1b28" },
  sortButton: {
    position: "relative",
    overflow: "hidden",
    minHeight: 26,
    justifyContent: "center",
    paddingHorizontal: 8,
    borderRadius: 8,
    backgroundColor: "transparent",
  },
  sortText: { color: "#eaf0ff", fontSize: 8, fontWeight: "900" },
  message: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    color: "#f8dc65",
    fontSize: 10,
    fontWeight: "700",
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
  itemCard: {
    position: "relative",
    width: "22%",
    maxWidth: 100,
    height: 98,
    alignItems: "center",
    overflow: "hidden",
    padding: 0,
    borderRadius: 12,
    borderWidth: 0,
    borderColor: "transparent",
    backgroundColor: "rgba(8, 15, 39, 0.94)",
  },
  itemCardSelected: {
    borderColor: "transparent",
  },
  itemCardBackground: { ...StyleSheet.absoluteFill, opacity: 0.55 },
  itemCardArtwork: {
    position: "absolute",
    top: 6,
    right: 6,
    bottom: 6,
    left: 6,
    zIndex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  itemCardInfoOverlay: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 3,
    alignItems: "center",
    paddingHorizontal: 5,
    paddingVertical: 4,
    backgroundColor: "rgba(0, 0, 0, 0.55)",
  },
  saleBadge: {
    position: "absolute",
    top: 7,
    right: -14,
    zIndex: 2,
    minWidth: 54,
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 3,
    backgroundColor: "#dc2626",
    transform: [{ rotate: "12deg" }],
  },
  saleBadgeText: {
    color: "#fff",
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 0.7,
  },
  itemImage: { ...StyleSheet.absoluteFill },
  itemName: {
    width: "100%",
    marginTop: 2,
    color: "#f0fdf4",
    fontSize: 10,
    fontWeight: "900",
    textAlign: "center",
  },
  itemPrice: { marginTop: 3, color: "#fef3c7", fontSize: 8, fontWeight: "800" },
  ownedLabel: {
    marginTop: 3,
    color: "#86efac",
    fontSize: 8,
    fontWeight: "900",
  },
  detailPane: {
    flex: 0.5,
    minWidth: 220,
    minHeight: 0,
    alignItems: "stretch",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "transparent",
    backgroundColor: "rgba(13, 19, 53, 0.9)",
  },
  detailPaneCompact: {
    width: "100%",
    minHeight: 210,
  },
  detailContent: {
    flex: 1,
    flexDirection: "row",
    alignItems: "stretch",
    gap: 8,
  },
  detailContentCompact: {
    width: "100%",
  },
  detailImageFrame: {
    flex: 1,
    minWidth: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  detailImage: { width: "100%", height: "100%" },
  detailInfo: {
    flex: 1,
    minWidth: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  detailRarity: {
    marginTop: 3,
    color: "#bef264",
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 1,
  },
  detailTitle: {
    marginTop: 4,
    color: "#f0fdf4",
    fontSize: 16,
    fontWeight: "900",
    textAlign: "center",
  },
  detailSubtitle: {
    marginTop: 3,
    color: "#9bb7aa",
    fontSize: 10,
    textAlign: "center",
  },
  detailProfilePictureBonus: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(103, 232, 249, 0.35)",
    backgroundColor: "rgba(8, 47, 73, 0.3)",
  },
  detailProfilePicturePreview: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: "rgba(103, 232, 249, 0.8)",
  },
  detailProfilePictureText: {
    color: "#a5f3fc",
    fontSize: 9,
    fontWeight: "800",
  },
  detailDescription: {
    marginTop: 7,
    color: "#cbd5e1",
    fontSize: 10,
    lineHeight: 14,
    textAlign: "center",
  },
  discountText: {
    color: "#fcd34d",
    fontSize: 9,
    fontWeight: "800",
  },
  discountRow: {
    marginTop: 7,
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  discountIcon: { width: 11, height: 11 },
  priceRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  itemPriceIcon: { width: 12, height: 12 },
  detailPriceIcon: { width: 16, height: 16 },
  detailPrice: {
    marginTop: 8,
    color: "#ffda54",
    fontSize: 11,
    fontWeight: "900",
  },
  buyButton: {
    position: "relative",
    overflow: "hidden",
    minHeight: 40,
    minWidth: 140,
    maxWidth: "100%",
    alignSelf: "center",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 9,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: "transparent",
  },
  disabledButton: { opacity: 0.5 },
  buyButtonText: {
    color: "#231b05",
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 0.5,
    textAlign: "center",
  },
  emptyArea: { flex: 1, alignItems: "center", justifyContent: "center" },
  loadingArea: { flex: 1, alignItems: "center", justifyContent: "center" },
  emptyText: { color: "#cbd5e1", fontSize: 12, textAlign: "center" },
});
