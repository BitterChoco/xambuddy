import { BackIcon } from "@/components/ui/back-icon";
import { CurrencyBalanceBadge } from "@/components/ui/currency-balance-badge";
import { ItemCard } from "@/components/ui/item-card";
import { ItemPreviewCard } from "@/components/ui/item-preview-card";
import { NewBadge } from "@/components/ui/new-badge";
import { Text } from "@/components/ui/pixel-font";
import { pixelScreenStyles } from "@/components/ui/pixel-screen-styles";
import { PixelScreenTitle } from "@/components/ui/pixel-screen-title";
import { PixelArtImage, PixelTitleBox } from "@/components/ui/pixel-ui";
import { SoundPressable as Pressable } from "@/components/ui/sound-pressable";
import { Image } from "expo-image";
import { useState } from "react";
import {
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";

import {
  getSkinImage,
  type HeroRecord,
  type SkinRecord,
} from "@/constants/game-catalog";
import type { ItemKind } from "@/constants/new-items";
import type { PlayerInventory } from "@/constants/player-inventory";
import {
  getBuddy,
  getBuddyBonusSummary,
} from "@/game/character/buddy/buddy-catalog";
import {
  getOrbSkin,
  ORB_SKINS,
} from "@/game/character/orb/orb-catalog";
import {
  MAX_EQUIPPED_TOWERS,
  TOWERS,
  type TowerId,
} from "@/game/character/tower/tower-catalog";
import {
  getWeaponAssets,
  getWeaponBonusSummary,
  WEAPONS,
  type WeaponId,
} from "@/game/character/weapon/weapon-catalog";
import { getRemoteAssetSource } from "@/services/assets";

export type HeroSelectionTab = "hero" | "orb" | "buddy" | "weapon" | "tower";
type StoreCardTab = "hero" | "skin" | "orb" | "buddy" | "weapon";
const storeIcon = getRemoteAssetSource("game/icons/shop_1.png");

type HeroSelectionScreenProps = {
  coinBalance: number;
  diamondBalance: number;
  hero: HeroRecord;
  ownedHeroes: HeroRecord[];
  selectedHero: string;
  onSelectHero: (heroId: string) => void;
  heroMessage: string;
  ownedSkins: SkinRecord[];
  selectedSkin: SkinRecord;
  onSelectSkin: (skinId: string) => void;
  selectionTab: HeroSelectionTab;
  onSelectionTabChange: (tab: HeroSelectionTab) => void;
  inventory: PlayerInventory;
  inventoryLoaded: boolean;
  playerLevel: number;
  orbMessage: string;
  buddyMessage: string;
  weaponMessage: string;
  onToggleOrbSkin: (skinId: string) => void;
  onEquipBuddy: (buddyId: string) => void;
  onEquipWeapon: (weaponId: WeaponId) => void;
  onEquipTower: (towerId: TowerId) => void;
  onUnequipTower: (slot: number) => void;
  onOpenStore: (tab: StoreCardTab) => void;
  isNew: (kind: ItemKind, id: string) => boolean;
  hasNew: Record<ItemKind, boolean>;
  onItemSeen: (kind: ItemKind, id: string) => void;
  onBack: () => void;
};

/**
 * Hero and skin selection interface used by the main menu before starting or configuring gameplay.
 */
export function HeroSelectionScreen({
  coinBalance,
  diamondBalance,
  hero,
  ownedHeroes,
  selectedHero,
  onSelectHero,
  heroMessage,
  ownedSkins,
  selectedSkin,
  onSelectSkin,
  selectionTab,
  onSelectionTabChange,
  inventory,
  inventoryLoaded,
  playerLevel,
  orbMessage,
  buddyMessage,
  weaponMessage,
  onToggleOrbSkin,
  onEquipBuddy,
  onEquipWeapon,
  onEquipTower,
  onUnequipTower,
  onOpenStore,
  isNew,
  hasNew,
  onItemSeen,
  onBack,
}: HeroSelectionScreenProps) {
  const [showingHeroSkins, setShowingHeroSkins] = useState(false);
  const [previewTowerId, setPreviewTowerId] = useState("");
  const { width } = useWindowDimensions();
  const isCompact = width < 760;
  const equippedWeapon = getWeaponAssets(inventory.equippedWeapon);
  const equippedOrb = inventory.equippedOrb
    ? getOrbSkin(inventory.equippedOrbSkin)
    : undefined;
  const equippedBuddy = inventory.equippedBuddy
    ? getBuddy(inventory.equippedBuddy)
    : undefined;
  const equippedTower =
    inventory.equippedTowers.length > 0
      ? TOWERS.find((tower) => tower.id === previewTowerId) ??
        TOWERS.find(
          (tower) =>
            tower.id ===
            inventory.equippedTowers[inventory.equippedTowers.length - 1],
        )
      : undefined;
  const tabs: { id: HeroSelectionTab; label: string; badge: boolean }[] = [
    { id: "hero", label: "Heroes", badge: hasNew.hero || hasNew.skin },
    { id: "orb", label: "Orb", badge: hasNew.orb },
    { id: "buddy", label: "Buddies", badge: hasNew.buddy },
    { id: "weapon", label: "Weapons", badge: false },
    { id: "tower", label: "Towers", badge: false },
  ];

  const renderStoreCard = (storeTab: StoreCardTab) => (
    <ItemCard
      key={`visit-store-${storeTab}`}
      item={{
        id: `visit-store-${storeTab}`,
        name: "Buy More",
        kind: "store",
        rarity: "common",
        image: storeIcon,
      }}
      selected={false}
      onPress={() => onOpenStore(storeTab)}
      accessibilityLabel={`Visit ${storeTab} store`}
      cardStyle={styles.storeItemCard}
      cardBackgroundOpacity={0}
    />
  );

  const renderTowerPreviewFooter = () => (
    <>
      {!equippedTower && (
        <View style={styles.towerInstructions}>
          <Text style={styles.towerInstructionText}>
            SELECT A TOWER FROM THE COLLECTION TO FILL AN EQUIPPED SLOT.
          </Text>
          <Text style={styles.towerInstructionText}>
            DUPLICATES ARE ALLOWED.
          </Text>
          <Text style={styles.towerInstructionText}>
            TAP AN EQUIPPED SLOT TO REMOVE IT.
          </Text>
        </View>
      )}
      <Text style={styles.sectionLabel}>
        EQUIPPED TOWERS · {inventory.equippedTowers.length}/
        {MAX_EQUIPPED_TOWERS}
      </Text>
      <View style={styles.towerSlots}>
        {Array.from({ length: MAX_EQUIPPED_TOWERS }, (_, slot) => {
          const towerId = inventory.equippedTowers[slot];
          const tower = TOWERS.find((item) => item.id === towerId);
          return (
            <Pressable
              key={`tower-slot-${slot}`}
              accessibilityRole="button"
              accessibilityLabel={
                tower
                  ? `Unequip ${tower.name} from slot ${slot + 1}`
                  : `Tower slot ${slot + 1} empty`
              }
              accessibilityState={{ disabled: !tower }}
              disabled={!tower}
              onPress={() => {
                if (tower) onUnequipTower(slot);
              }}
              style={styles.towerSlot}
            >
              <PixelArtImage
                asset={tower ? "selectedItemCard" : "itemCard"}
                style={StyleSheet.absoluteFill}
              />
              {tower ? (
                <>
                  <Image
                    source={tower.towerImage}
                    style={styles.towerSlotImage}
                    contentFit="contain"
                  />
                  <View style={styles.towerSlotInfo}>
                    <Text numberOfLines={1} style={styles.towerSlotName}>
                      {tower.name}
                    </Text>
                    <Text style={styles.towerSlotRemove}>REMOVE</Text>
                  </View>
                </>
              ) : (
                <Text style={styles.towerSlotEmpty}>
                  SLOT {slot + 1} · EMPTY
                </Text>
              )}
            </Pressable>
          );
        })}
      </View>
    </>
  );

  const renderCatalog = () => {
    if (!inventoryLoaded) {
      return (
        <View style={styles.emptyArea}>
          <Text style={styles.emptyText}>Loading your collection…</Text>
        </View>
      );
    }

    if (selectionTab === "hero") {
      if (!showingHeroSkins) {
        return (
          <View style={styles.collectionContent}>
            {!!heroMessage && (
              <Text style={styles.errorMessage}>{heroMessage}</Text>
            )}
            <Text style={styles.sectionLabel}>OWNED HEROES</Text>
            <View style={styles.catalogGrid}>
              {ownedHeroes.map((entry) => {
                const selected = selectedHero === entry.id;
                const hasNewSkin = entry.skins.some((skin) => {
                  const skinId = `${entry.id}:${skin.id}`;
                  return (
                    inventory.skins.includes(skinId) &&
                    isNew("skin", skinId)
                  );
                });
                return (
                  <ItemCard
                    key={entry.id}
                    item={{
                      id: entry.id,
                      name: entry.name,
                      kind: "hero",
                      rarity: entry.rarity ?? "common",
                      owned: true,
                    }}
                    selected={selected}
                    onPress={() => {
                      onItemSeen("hero", entry.id);
                      onSelectHero(entry.id);
                      setShowingHeroSkins(true);
                    }}
                    accessibilityLabel={`${entry.name}, ${selected ? "selected" : "select hero"}`}
                    statusLabel={selected ? "SELECTED" : "SELECT"}
                    badge={
                      isNew("hero", entry.id) || hasNewSkin ? (
                        <NewBadge />
                      ) : undefined
                    }
                  />
                );
              })}
              {renderStoreCard("hero")}
            </View>
          </View>
        );
      }

      return (
        <View>
          {!!heroMessage && (
            <Text style={styles.errorMessage}>{heroMessage}</Text>
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Return to the hero list"
            onPress={() => setShowingHeroSkins(false)}
            style={[styles.secondaryButton, styles.selectHeroButton]}
          >
            <PixelArtImage
              asset="yellowButton"
              style={StyleSheet.absoluteFill}
            />
            <Text style={styles.secondaryButtonText}>SELECT HERO</Text>
          </Pressable>
          <Text style={styles.sectionLabel}>
            SKINS · {hero.name.toUpperCase()}
          </Text>
          <View style={styles.catalogGrid}>
            <ItemCard
              item={{
                id: hero.id,
                name: "Default",
                kind: "hero",
                rarity: hero.rarity ?? "common",
                owned: true,
              }}
              selected={!selectedSkin.id}
              onPress={() => onSelectSkin("")}
              accessibilityLabel={`Default skin for ${hero.name}, ${selectedSkin.id ? "select" : "selected"}`}
              statusLabel={selectedSkin.id ? "EQUIP" : "EQUIPPED"}
            />
            {ownedSkins.map((skin) => {
              const selected = selectedSkin.id === skin.id;
              return (
                <ItemCard
                  key={skin.id}
                  item={{
                    id: skin.id,
                    name: skin.name,
                    kind: "skin",
                    rarity: skin.rarity ?? "common",
                    image: getSkinImage(hero.id, skin.id),
                    owned: true,
                  }}
                  selected={selected}
                  onPress={() => {
                    onItemSeen("skin", `${hero.id}:${skin.id}`);
                    onSelectSkin(skin.id);
                  }}
                  accessibilityLabel={`${selected ? "Unequip" : "Equip"} ${skin.name} skin`}
                  statusLabel={selected ? "EQUIPPED" : "EQUIP"}
                  eagerImage
                  badge={
                    isNew("skin", `${hero.id}:${skin.id}`) ? (
                      <NewBadge />
                    ) : undefined
                  }
                />
              );
            })}
            {renderStoreCard("skin")}
          </View>
        </View>
      );
    }

    if (selectionTab === "orb") {
      return (
        <View style={styles.orbContent}>
          <Text style={styles.sectionLabel}>OWNED ORBS</Text>
          <View style={styles.catalogGrid}>
            {ORB_SKINS.filter((orb) => inventory.orbSkins.includes(orb.id)).map(
              (orb) => {
                const selected =
                  inventory.equippedOrb &&
                  inventory.equippedOrbSkin === orb.id;
                const disabled = playerLevel < 5;
                return (
                  <ItemCard
                    key={orb.id}
                    item={{
                      id: orb.id,
                      name: orb.name,
                      kind: "orb",
                      rarity: orb.rarity,
                      image: orb.orbImage,
                      owned: true,
                    }}
                    selected={selected}
                    disabled={disabled}
                    onPress={() => {
                      onItemSeen("orb", orb.id);
                      onToggleOrbSkin(orb.id);
                    }}
                    accessibilityLabel={`${selected ? "Unequip" : "Equip"} ${orb.name}`}
                    statusLabel={
                      disabled ? "LOCKED" : selected ? "UNEQUIP" : "EQUIP"
                    }
                    badge={
                      isNew("orb", orb.id) ? <NewBadge /> : undefined
                    }
                  />
                );
              },
            )}
            {renderStoreCard("orb")}
          </View>
          <Text style={styles.helperText}>
            Automatically targets nearby enemies and fires a laser.
          </Text>
          {!!orbMessage && (
            <Text style={styles.statusMessage}>{orbMessage}</Text>
          )}
        </View>
      );
    }

    if (selectionTab === "weapon") {
      const weapons = WEAPONS.filter((weapon) =>
        inventory.weapons.includes(weapon.id),
      );
      return (
        <View style={styles.weaponContent}>
          <Text style={styles.sectionLabel}>OWNED WEAPONS</Text>
          <View style={styles.catalogGrid}>
            {weapons.map((weapon) => {
              const selected = inventory.equippedWeapon === weapon.id;
              return (
                <ItemCard
                  key={weapon.id}
                  item={{
                    id: weapon.id,
                    name: weapon.name,
                    kind: "weapon",
                    rarity: weapon.rarity,
                    image: weapon.weaponImage,
                    owned: true,
                  }}
                  selected={selected}
                  onPress={() => onEquipWeapon(weapon.id)}
                  accessibilityLabel={`${weapon.name}, ${selected ? "equipped" : "equip"}; ${weapon.baseDamage} base damage`}
                  statusLabel={selected ? "EQUIPPED" : "EQUIP"}
                />
              );
            })}
            {renderStoreCard("weapon")}
          </View>
          {!!weaponMessage && (
            <Text style={styles.statusMessage}>{weaponMessage}</Text>
          )}
        </View>
      );
    }

    if (selectionTab === "tower") {
      return (
        <View style={styles.towerContent}>
          <Text style={styles.sectionLabel}>OWNED TOWERS</Text>
          <View style={styles.catalogGrid}>
            {TOWERS.map((tower) => {
              const equippedCount = inventory.equippedTowers.filter(
                (id) => id === tower.id,
              ).length;
              const label =
                equippedCount > 0
                  ? `EQUIPPED ×${equippedCount} · TAP TO ADD`
                  : inventory.equippedTowers.length >= MAX_EQUIPPED_TOWERS
                    ? "SLOTS FULL"
                    : "TAP TO EQUIP";
              return (
                <ItemCard
                  key={tower.id}
                  item={{
                    id: tower.id,
                    name: tower.name,
                    kind: "tower",
                    rarity: tower.rarity,
                    image: tower.towerImage,
                    owned: true,
                  }}
                  selected={equippedCount > 0}
                  onPress={() => {
                    setPreviewTowerId(tower.id);
                    onEquipTower(tower.id);
                  }}
                  accessibilityLabel={`${tower.name}, ${tower.health} health, ${tower.cooldown} second cooldown, ${equippedCount} equipped`}
                  statusLabel={label}
                  accessory={
                    <View
                      pointerEvents="none"
                      style={styles.towerEffectBadge}
                    >
                      <Image
                        source={tower.effectImage}
                        style={styles.towerEffectImage}
                        contentFit="contain"
                      />
                    </View>
                  }
                />
              );
            })}
          </View>
        </View>
      );
    }

    const buddies = inventory.buddies
      .map((id) => getBuddy(id))
      .filter((buddy) => buddy !== undefined);
    if (playerLevel < 10) {
      return (
        <View style={styles.collectionContent}>
          <Text style={styles.sectionLabel}>
            BUDDY SYSTEM · UNLOCKS AT LEVEL 10
          </Text>
          <Text style={styles.helperText}>
            Reach player level 10 to unlock buddies and their permanent powers.
          </Text>
          <View style={styles.catalogGrid}>{renderStoreCard("buddy")}</View>
        </View>
      );
    }
    if (buddies.length === 0) {
      return (
        <View style={styles.collectionContent}>
          <Text style={styles.emptyText}>
            No buddies owned yet. Find a companion in the store.
          </Text>
          <View style={styles.catalogGrid}>{renderStoreCard("buddy")}</View>
        </View>
      );
    }

    return (
      <View style={styles.collectionContent}>
        <Text style={styles.sectionLabel}>OWNED BUDDIES</Text>
        <View style={styles.catalogGrid}>
          {buddies.map((buddy) => {
            const selected = inventory.equippedBuddy === buddy.id;
            return (
              <ItemCard
                key={buddy.id}
                item={{
                  id: buddy.id,
                  name: buddy.name,
                  kind: "buddy",
                  rarity: buddy.rarity,
                  image: buddy.source,
                  owned: true,
                }}
                selected={selected}
                onPress={() => {
                  onItemSeen("buddy", buddy.id);
                  onEquipBuddy(buddy.id);
                }}
                accessibilityLabel={`${selected ? "Unequip" : "Equip"} ${buddy.name}; ${getBuddyBonusSummary(buddy)}`}
                statusLabel={selected ? "EQUIPPED" : "EQUIP"}
                badge={
                  isNew("buddy", buddy.id) ? <NewBadge /> : undefined
                }
              />
            );
          })}
          {renderStoreCard("buddy")}
        </View>
      </View>
    );
  };

  return (
    <View style={[styles.page, StyleSheet.absoluteFill]}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to menu"
          onPress={onBack}
          style={styles.backButton}
        >
          <BackIcon />
        </Pressable>
        <PixelTitleBox style={styles.titleGroup}>
          <PixelScreenTitle style={styles.title}>LOADOUT</PixelScreenTitle>
        </PixelTitleBox>
        <View style={styles.currencyBalances}>
          <CurrencyBalanceBadge balance={diamondBalance} kind="diamond" />
          <CurrencyBalanceBadge balance={coinBalance} kind="coin" />
        </View>
      </View>

      <View style={styles.tabs}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {tabs.map((tab) => (
            <Pressable
              key={tab.id}
              accessibilityRole="tab"
              accessibilityState={{ selected: selectionTab === tab.id }}
              onPress={() => {
                if (tab.id !== "hero") setShowingHeroSkins(false);
                onSelectionTabChange(tab.id);
              }}
              style={styles.tab}
            >
              <PixelArtImage
                asset={selectionTab === tab.id ? "selectedTab" : "tab"}
                style={StyleSheet.absoluteFill}
              />
              <Text
                style={[
                  styles.tabText,
                  selectionTab === tab.id && styles.activeTabText,
                ]}
              >
                {tab.label}
              </Text>
              {tab.badge && <NewBadge style={{ top: 2, right: 2 }} />}
            </Pressable>
          ))}
        </ScrollView>
      </View>

      <View style={styles.card}>
        <PixelArtImage
          asset="panelBorder"
          style={StyleSheet.absoluteFill}
        />
        <View style={[styles.storeBody, isCompact && styles.storeBodyCompact]}>
          <View style={styles.catalogPane}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.catalogScroll}
            >
              {renderCatalog()}
            </ScrollView>
          </View>
          <ItemPreviewCard
            compact={isCompact}
            item={
              selectionTab === "weapon"
                ? {
                    id: equippedWeapon.id,
                    name: equippedWeapon.name,
                    kind: "weapon",
                    rarity: equippedWeapon.rarity,
                    subtitle: `${equippedWeapon.baseDamage} base damage`,
                    image: equippedWeapon.weaponImage,
                  }
                : selectionTab === "orb"
                  ? equippedOrb
                    ? {
                        id: equippedOrb.id,
                        name: equippedOrb.name,
                        kind: "orb",
                        rarity: equippedOrb.rarity,
                        image: equippedOrb.orbImage,
                        subtitle: "EQUIPPED",
                      }
                    : null
                  : selectionTab === "buddy"
                    ? equippedBuddy
                      ? {
                          id: equippedBuddy.id,
                          name: equippedBuddy.name,
                          kind: "buddy",
                          rarity: equippedBuddy.rarity,
                          image: equippedBuddy.source,
                          subtitle: "EQUIPPED",
                        }
                      : null
                    : selectionTab === "tower"
                      ? equippedTower
                        ? {
                            id: equippedTower.id,
                            name: equippedTower.name,
                            kind: "tower",
                            rarity: equippedTower.rarity,
                            image: equippedTower.towerImage,
                            subtitle: "EQUIPPED",
                          }
                        : null
                      : {
                        id: hero.id,
                        name: hero.name,
                        kind: "hero",
                        skinId: selectedSkin.id,
                        rarity: hero.rarity ?? "common",
                        subtitle: selectedSkin.id
                          ? `${selectedSkin.name} equipped`
                          : "Default appearance",
                      }
            }
            rarityLabel={
              selectionTab === "weapon"
                ? `${equippedWeapon.rarity.toUpperCase()} · WEAPON`
                : selectionTab === "orb"
                  ? equippedOrb
                    ? `${equippedOrb.rarity.toUpperCase()} · ORB`
                    : undefined
                  : selectionTab === "buddy"
                    ? equippedBuddy
                      ? `${equippedBuddy.rarity.toUpperCase()} · BUDDY`
                      : undefined
                    : selectionTab === "tower"
                      ? equippedTower
                        ? `${equippedTower.rarity.toUpperCase()} · TOWER`
                        : undefined
                      : `${hero.type.toUpperCase()} · ${(hero.rarity ?? "common").toUpperCase()}`
            }
            emptyTitle={
              selectionTab === "orb" && !equippedOrb
                ? "No Orb Equipped"
                : selectionTab === "buddy" && !equippedBuddy
                  ? "No Buddy Equipped"
                  : undefined
            }
            emptyLabel={
              selectionTab === "orb" && !equippedOrb
                ? playerLevel < 5
                  ? "UNLOCKS AT LEVEL 5"
                  : ""
                : selectionTab === "buddy" && !equippedBuddy
                  ? playerLevel < 10
                    ? "UNLOCKS AT LEVEL 10"
                    : inventory.buddies.length === 0
                      ? "NO BUDDIES OWNED" : ""
                  : undefined
            }
            emptySubtitle={
              selectionTab === "orb" && !equippedOrb
                ? playerLevel < 5
                  ? "Reach level 5 to unlock orbs."
                  : "Tap an orb in your collection to equip it."
                : selectionTab === "buddy" && !equippedBuddy
                  ? playerLevel < 10
                    ? "Reach level 10 to unlock buddies."
                    : inventory.buddies.length === 0
                      ? "Visit the Buddy Store to get one."
                      : "Tap a buddy in your collection to equip it."
                  : undefined
            }
            extraInfo={
              selectionTab === "weapon" ? (
                <Text numberOfLines={5} style={styles.detailDescription}>
                  {getWeaponBonusSummary(equippedWeapon) || "Standard shots"}
                </Text>
              ) : selectionTab === "orb" ? (
                <Text numberOfLines={4} style={styles.detailDescription}>
                  Automatically targets nearby enemies and fires a laser.
                </Text>
              ) : selectionTab === "buddy" ? (
                <Text numberOfLines={5} style={styles.detailDescription}>
                  {equippedBuddy
                    ? `Permanent passive bonuses: ${getBuddyBonusSummary(equippedBuddy)}`
                    : "Buddies provide permanent passive stat bonuses during gameplay."}
                </Text>
              ) : selectionTab === "tower" ? null : (
                <>
                  <Text numberOfLines={4} style={styles.detailDescription}>
                    {hero.ability}
                  </Text>
                  <View style={styles.statRow}>
                    {(["power", "speed", "defense"] as const).map((stat) => (
                      <View key={stat} style={styles.statBox}>
                        <Text style={styles.statLabel}>{stat.toUpperCase()}</Text>
                        <Text style={styles.statValue}>
                          {hero.stats[stat]}
                        </Text>
                      </View>
                    ))}
                  </View>
                </>
              )
            }
            footer={
              selectionTab === "tower"
                ? renderTowerPreviewFooter()
                : undefined
            }
          />
        </View>
      </View>
    </View>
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
  storeBody: { flex: 1, flexDirection: "row", gap: 10, padding: 14 },
  storeBodyCompact: { flexDirection: "column-reverse" },
  catalogPane: { flex: 1.5, minHeight: 0 },
  catalogScroll: { flexGrow: 1, paddingBottom: 8 },
  catalogGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignContent: "flex-start",
    justifyContent: "center",
    gap: 8,
  },
  selectHeroButton: {
    alignSelf: "flex-start",
    marginBottom: 8,
    position: "relative",
    overflow: "hidden",
    backgroundColor: "transparent",
  },
  storeItemCard: { backgroundColor: "#04dd28" },
  itemCardSelected: {
    borderColor: "transparent",
    backgroundColor: "rgba(8, 15, 39, 0.94)",
  },
  itemName: {
    width: "100%",
    color: "#f0fdf4",
    fontSize: 10,
    textAlign: "center",
  },
  itemMeta: {
    marginTop: 3,
    color: "#bef264",
    fontSize: 8,
    textAlign: "center",
  },
  selectedLabel: {
    marginTop: 3,
    color: "#86efac",
    fontSize: 8,
    textAlign: "center",
  },
  detailDescription: {
    marginTop: 7,
    color: "#cbd5e1",
    fontSize: 10,
    lineHeight: 14,
    textAlign: "center",
  },
  statRow: { flexDirection: "row", alignSelf: "stretch", gap: 6, marginTop: 8 },
  statBox: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: "rgba(163, 230, 53, 0.1)",
  },
  statLabel: { color: "#9bb7aa", fontSize: 7 },
  statValue: {
    marginTop: 2,
    color: "#d9f99d",
    fontSize: 13,
  },
  emptyArea: {
    flex: 1,
    minHeight: 130,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 12,
  },
  emptyText: { color: "#cbd5e1", fontSize: 12, textAlign: "center" },
  secondaryButton: {
    minHeight: 34,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
    borderRadius: 9,
    backgroundColor: "#a3e635",
  },
  secondaryButtonText: { color: "#14220b", fontSize: 9 },
  orbContent: { alignItems: "center", gap: 9, paddingBottom: 10 },
  collectionContent: {
    width: "100%",
    alignItems: "center",
    gap: 9,
    paddingBottom: 10,
  },
  sectionLabel: {
    width: "100%",
    marginTop: 4,
    color: "#bef264",
    fontSize: 9,
    textAlign: "center",
  },
  helperText: { color: "#cbd5e1", fontSize: 8, textAlign: "center" },
  towerInstructions: { gap: 5 },
  towerInstructionText: {
    color: "#cbd5e1",
    fontSize: 11,
    lineHeight: 16,
    textAlign: "center",
  },
  statusMessage: {
    color: "#bef264",
    fontSize: 10,
    textAlign: "center",
  },
  errorMessage: {
    color: "#fca5a5",
    fontSize: 10,
    textAlign: "center",
  },
  towerContent: { gap: 8, paddingBottom: 10 },
  towerSlots: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 4,
  },
  towerSlot: {
    flex: 1,
    minHeight: 54,
    position: "relative",
    overflow: "hidden",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 8,
    borderRadius: 10,
    backgroundColor: "transparent",
  },
  towerSlotImage: { width: 38, height: 38 },
  towerSlotInfo: { flex: 1, minWidth: 0 },
  towerSlotName: {
    color: "#f0fdf4",
    fontSize: 9,
  },
  towerSlotRemove: {
    marginTop: 3,
    color: "#bef264",
    fontSize: 8,
  },
  towerSlotEmpty: {
    color: "#94a3b8",
    fontSize: 9,
  },
  towerEffectBadge: {
    position: "absolute",
    top: 5,
    right: 5,
    zIndex: 2,
    width: 24,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 7,
    backgroundColor: "rgba(0, 0, 0, 0.65)",
  },
  towerEffectImage: { width: 18, height: 18 },
  weaponContent: { alignItems: "center", gap: 10, paddingBottom: 10 },
});
