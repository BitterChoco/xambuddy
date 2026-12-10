import { BackIcon } from "@/components/ui/back-icon";
import { PixelArtImage } from "@/components/ui/pixel-ui";
import { NewBadge } from "@/components/ui/new-badge";
import PlayerSprite from "@/components/ui/player-sprite";
import { SoundPressable as Pressable } from "@/components/ui/sound-pressable";
import { Image } from "expo-image";
import {
  ScrollView,
  StyleSheet,
  Text,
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
import { ORB_SKINS } from "@/game/character/orb/orb-catalog";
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
  towerMessage: string;
  onToggleOrbEquipment: () => void;
  onEquipOrbSkin: (skinId: string) => void;
  onEquipBuddy: (buddyId: string) => void;
  onEquipWeapon: (weaponId: WeaponId) => void;
  onEquipTower: (towerId: TowerId) => void;
  onUnequipTower: (slot: number) => void;
  onOpenStore: (tab: "skin" | "buddy" | "weapon") => void;
  isNew: (kind: ItemKind, id: string) => boolean;
  hasNew: Record<ItemKind, boolean>;
  onItemSeen: (kind: ItemKind, id: string) => void;
  onBack: () => void;
};

const coinIcon = getRemoteAssetSource("game/icons/coin_1.png");
const diamondIcon = getRemoteAssetSource("game/icons/diamond_1.png");

function Artwork({
  source,
  size,
}: {
  source: number | { uri: string; width?: number; height?: number } | undefined;
  size: number;
}) {
  if (!source) return null;

  return (
    <Image
      source={source}
      style={{ width: size, height: size }}
      contentFit="contain"
      loading="eager"
    />
  );
}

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
  towerMessage,
  onToggleOrbEquipment,
  onEquipOrbSkin,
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
  const { width } = useWindowDimensions();
  const isCompact = width < 760;
  const equippedWeapon = getWeaponAssets(inventory.equippedWeapon);
  const tabs: { id: HeroSelectionTab; label: string; badge: boolean }[] = [
    { id: "hero", label: "Heroes", badge: hasNew.hero || hasNew.skin },
    { id: "orb", label: "Orb", badge: hasNew.orb },
    { id: "buddy", label: "Buddies", badge: hasNew.buddy },
    { id: "weapon", label: "Weapons", badge: false },
    { id: "tower", label: "Towers", badge: false },
  ];

  const renderCatalog = () => {
    if (!inventoryLoaded) {
      return (
        <View style={styles.emptyArea}>
          <Text style={styles.emptyText}>Loading your collection…</Text>
        </View>
      );
    }

    if (selectionTab === "hero") {
      return (
        <View style={styles.heroCollection}>
          {!!heroMessage && (
            <Text style={styles.errorMessage}>{heroMessage}</Text>
          )}
          <View style={styles.heroCollectionSection}>
            <Text style={styles.sectionLabel}>YOUR HEROES</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalCatalog}
            >
              {ownedHeroes.map((entry) => {
                const selected = selectedHero === entry.id;
                return (
                  <Pressable
                    key={entry.id}
                    accessibilityRole="button"
                    accessibilityLabel={`${entry.name}, ${selected ? "selected" : "select hero"}`}
                    accessibilityState={{ selected }}
                    onPress={() => {
                      onItemSeen("hero", entry.id);
                      onSelectHero(entry.id);
                    }}
                    style={[
                      styles.itemCard,
                      styles.horizontalItemCard,
                      selected && styles.itemCardSelected,
                    ]}
                  >
                    {isNew("hero", entry.id) && <NewBadge />}
                    <Image
                      source={getRemoteAssetSource(
                        `game/functions/card/hero_card_${entry.rarity ?? "common"}.png`,
                      )}
                      style={styles.itemCardBackground}
                      contentFit="fill"
                      pointerEvents="none"
                    />
                    <PixelArtImage
                      asset={selected ? "selectedItemCard" : "itemCard"}
                      style={StyleSheet.absoluteFill}
                    />
                    <View
                      pointerEvents="none"
                      style={styles.itemCardArtwork}
                    >
                      <PlayerSprite
                        hero={entry.id}
                        row={4}
                        displaySize={56}
                        fallbackScaleX={1}
                      />
                    </View>
                    <View
                      pointerEvents="none"
                      style={styles.itemCardInfoOverlay}
                    >
                      <Text numberOfLines={1} style={styles.itemName}>
                        {entry.name}
                      </Text>
                      <Text
                        style={selected ? styles.selectedLabel : styles.itemMeta}
                      >
                        {selected ? "SELECTED" : "SELECT"}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          <View style={styles.heroCollectionSection}>
            <Text style={styles.sectionLabel}>
              SKINS · {hero.name.toUpperCase()}
            </Text>
            {ownedSkins.length ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.horizontalCatalog}
              >
                {ownedSkins.map((skin) => {
                  const selected = selectedSkin.id === skin.id;
                  return (
                    <Pressable
                      key={skin.id}
                      accessibilityRole="button"
                      accessibilityLabel={`${selected ? "Unequip" : "Equip"} ${skin.name} skin`}
                      accessibilityState={{ selected }}
                      onPress={() => {
                        onItemSeen("skin", `${hero.id}:${skin.id}`);
                        onSelectSkin(skin.id);
                      }}
                      style={[
                        styles.itemCard,
                        styles.horizontalItemCard,
                        selected && styles.itemCardSelected,
                      ]}
                    >
                      {isNew("skin", `${hero.id}:${skin.id}`) && <NewBadge />}
                      <Image
                        source={getRemoteAssetSource(
                          `game/functions/card/hero_card_${skin.rarity ?? "common"}.png`,
                        )}
                        style={styles.itemCardBackground}
                        contentFit="fill"
                        pointerEvents="none"
                      />
                      <PixelArtImage
                        asset={selected ? "selectedItemCard" : "itemCard"}
                        style={StyleSheet.absoluteFill}
                      />
                      <View
                        pointerEvents="none"
                        style={styles.itemCardArtwork}
                      >
                        <Artwork
                          source={getSkinImage(hero.id, skin.id)}
                          size={56}
                        />
                      </View>
                      <View
                        pointerEvents="none"
                        style={styles.itemCardInfoOverlay}
                      >
                        <Text numberOfLines={1} style={styles.itemName}>
                          {skin.name}
                        </Text>
                        <Text
                          style={
                            selected ? styles.selectedLabel : styles.itemMeta
                          }
                        >
                          {selected ? "EQUIPPED" : "EQUIP"}
                        </Text>
                      </View>
                    </Pressable>
                  );
                })}
              </ScrollView>
            ) : (
              <View style={styles.skinEmptyState}>
                <Text style={styles.emptyText}>No skins owned yet.</Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => onOpenStore("skin")}
                  style={styles.secondaryButton}
                >
                  <Text style={styles.secondaryButtonText}>
                    VISIT SKIN STORE
                  </Text>
                </Pressable>
              </View>
            )}
          </View>
        </View>
      );
    }

    if (selectionTab === "orb") {
      return (
        <View style={styles.companionContent}>
          <View style={styles.companionGrid}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                playerLevel < 5
                  ? "Orb locked until level 5"
                  : inventory.equippedOrb
                    ? "Unequip orb"
                    : "Equip orb"
              }
              accessibilityState={{
                disabled: playerLevel < 5,
                selected: inventory.equippedOrb,
              }}
              disabled={playerLevel < 5}
              onPress={onToggleOrbEquipment}
              style={[
                styles.companionCard,
                inventory.equippedOrb && styles.itemCardSelected,
                playerLevel < 5 && styles.lockedCard,
              ]}
            >
              <Image
                source={getRemoteAssetSource("game/orbs/orb_1-1.png")}
                style={styles.companionImage}
                contentFit="contain"
              />
              <Text style={styles.itemName}>Orb companion</Text>
              <Text
                style={
                  inventory.equippedOrb ? styles.selectedLabel : styles.itemMeta
                }
              >
                {playerLevel < 5
                  ? "UNLOCKS AT LEVEL 5"
                  : inventory.equippedOrb
                    ? "EQUIPPED · TAP TO UNEQUIP"
                    : "UNLOCKED · TAP TO EQUIP"}
              </Text>
            </Pressable>
          </View>
          <Text style={styles.sectionLabel}>OWNED ORB SKINS</Text>
          <View style={styles.catalogGrid}>
            {ORB_SKINS.filter((orb) => inventory.orbSkins.includes(orb.id)).map(
              (orb) => {
                const selected = inventory.equippedOrbSkin === orb.id;
                return (
                  <Pressable
                    key={orb.id}
                    accessibilityRole="button"
                    accessibilityLabel={`${selected ? "Equipped" : "Equip"} ${orb.name}`}
                    accessibilityState={{ disabled: playerLevel < 5, selected }}
                    disabled={playerLevel < 5}
                    onPress={() => {
                      onItemSeen("orb", orb.id);
                      onEquipOrbSkin(orb.id);
                    }}
                    style={[
                      styles.itemCard,
                      selected && styles.itemCardSelected,
                      playerLevel < 5 && styles.lockedCard,
                    ]}
                  >
                    {isNew("orb", orb.id) && <NewBadge />}
                    <Image
                      source={getRemoteAssetSource(
                        `game/functions/card/hero_card_${orb.rarity}.png`,
                      )}
                      style={styles.itemCardBackground}
                      contentFit="fill"
                      pointerEvents="none"
                    />
                    <PixelArtImage
                      asset={selected ? "selectedItemCard" : "itemCard"}
                      style={StyleSheet.absoluteFill}
                    />
                    <View
                      pointerEvents="none"
                      style={styles.itemCardArtwork}
                    >
                      <Image
                        source={orb.orbImage}
                        style={styles.itemCardArtworkImage}
                        contentFit="contain"
                      />
                    </View>
                    <View
                      pointerEvents="none"
                      style={styles.itemCardInfoOverlay}
                    >
                      <Text numberOfLines={1} style={styles.itemName}>
                        {orb.name}
                      </Text>
                      <Text
                        style={selected ? styles.selectedLabel : styles.itemMeta}
                      >
                        {playerLevel < 5
                          ? "LOCKED"
                          : selected
                            ? "EQUIPPED"
                            : "EQUIP"}
                      </Text>
                    </View>
                  </Pressable>
                );
              },
            )}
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
          <Text style={styles.sectionLabel}>YOUR WEAPONS</Text>
          <View style={styles.catalogGrid}>
            {weapons.map((weapon) => {
              const selected = inventory.equippedWeapon === weapon.id;
              return (
                <Pressable
                  key={weapon.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${weapon.name}, ${selected ? "equipped" : "equip"}; ${weapon.baseDamage} base damage`}
                  accessibilityState={{ selected }}
                  onPress={() => onEquipWeapon(weapon.id)}
                  style={[
                    styles.itemCard,
                    selected && styles.itemCardSelected,
                  ]}
                >
                  <Image
                    source={getRemoteAssetSource(
                      `game/functions/card/hero_card_${weapon.rarity}.png`,
                    )}
                    style={styles.itemCardBackground}
                    contentFit="fill"
                    pointerEvents="none"
                  />
                  <PixelArtImage
                    asset={selected ? "selectedItemCard" : "itemCard"}
                    style={StyleSheet.absoluteFill}
                  />
                  <View
                    pointerEvents="none"
                    style={styles.itemCardArtwork}
                  >
                    <Image
                      source={weapon.weaponImage}
                      style={styles.itemCardArtworkImage}
                      contentFit="contain"
                    />
                  </View>
                  <View
                    pointerEvents="none"
                    style={styles.itemCardInfoOverlay}
                  >
                    <Text numberOfLines={1} style={styles.itemName}>
                      {weapon.name}
                    </Text>
                    <Text
                      style={selected ? styles.selectedLabel : styles.itemMeta}
                    >
                      {selected ? "EQUIPPED" : "EQUIP"}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => onOpenStore("weapon")}
            style={styles.secondaryButton}
          >
            <Text style={styles.secondaryButtonText}>VISIT WEAPON STORE</Text>
          </Pressable>
          {!!weaponMessage && (
            <Text style={styles.statusMessage}>{weaponMessage}</Text>
          )}
        </View>
      );
    }

    if (selectionTab === "tower") {
      return (
        <View style={styles.towerContent}>
          <Text style={styles.sectionLabel}>
            EQUIPPED TOWERS · {inventory.equippedTowers.length}/
            {MAX_EQUIPPED_TOWERS}
          </Text>
          <Text style={styles.helperText}>
            All towers are owned. Tap a tower to equip it; duplicates are
            allowed. Tap an equipped slot to remove it.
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
                  style={[
                    styles.towerSlot,
                    tower && styles.towerSlotEquipped,
                  ]}
                >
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
          <Text style={styles.sectionLabel}>ALL TOWERS</Text>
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
                <Pressable
                  key={tower.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${tower.name}, ${tower.health} health, ${tower.cooldown} second cooldown, ${equippedCount} equipped`}
                  accessibilityState={{ selected: equippedCount > 0 }}
                  onPress={() => onEquipTower(tower.id)}
                  style={[
                    styles.itemCard,
                    equippedCount > 0 && styles.itemCardSelected,
                  ]}
                >
                  <Image
                    source={getRemoteAssetSource(
                      `game/functions/card/hero_card_${tower.rarity}.png`,
                    )}
                    style={styles.itemCardBackground}
                    contentFit="fill"
                    pointerEvents="none"
                  />
                  <PixelArtImage
                    asset={
                      equippedCount > 0 ? "selectedItemCard" : "itemCard"
                    }
                    style={StyleSheet.absoluteFill}
                  />
                  <View pointerEvents="none" style={styles.itemCardArtwork}>
                    <Image
                      source={tower.towerImage}
                      style={styles.itemCardArtworkImage}
                      contentFit="contain"
                    />
                  </View>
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
                  <View
                    pointerEvents="none"
                    style={styles.itemCardInfoOverlay}
                  >
                    <Text numberOfLines={1} style={styles.itemName}>
                      {tower.name}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={
                        equippedCount > 0
                          ? styles.selectedLabel
                          : styles.itemMeta
                      }
                    >
                      {label}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
          {!!towerMessage && (
            <Text style={styles.statusMessage}>{towerMessage}</Text>
          )}
        </View>
      );
    }

    const buddies = inventory.buddies
      .map((id) => getBuddy(id))
      .filter((buddy) => buddy !== undefined);
    if (playerLevel < 10) {
      return (
        <View style={styles.emptyArea}>
          <Text style={styles.sectionLabel}>
            BUDDY SYSTEM · UNLOCKS AT LEVEL 10
          </Text>
          <Text style={styles.helperText}>
            Reach player level 10 to unlock buddies and their permanent powers.
          </Text>
        </View>
      );
    }
    if (buddies.length === 0) {
      return (
        <View style={styles.emptyArea}>
          <Text style={styles.emptyText}>
            No buddies owned yet. Find a companion in the store.
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => onOpenStore("buddy")}
            style={styles.secondaryButton}
          >
            <Text style={styles.secondaryButtonText}>VISIT BUDDY STORE</Text>
          </Pressable>
        </View>
      );
    }

    return (
      <View style={styles.catalogGrid}>
        {buddies.map((buddy) => {
          const selected = inventory.equippedBuddy === buddy.id;
          return (
            <Pressable
              key={buddy.id}
              accessibilityRole="button"
              accessibilityLabel={`${selected ? "Unequip" : "Equip"} ${buddy.name}; ${getBuddyBonusSummary(buddy)}`}
              accessibilityState={{ selected }}
              onPress={() => {
                onItemSeen("buddy", buddy.id);
                onEquipBuddy(buddy.id);
              }}
              style={[
                styles.itemCard,
                styles.buddyCard,
                selected && styles.itemCardSelected,
              ]}
            >
              {isNew("buddy", buddy.id) && <NewBadge />}
              <Image
                source={getRemoteAssetSource(
                  `game/functions/card/hero_card_${buddy.rarity}.png`,
                )}
                style={styles.itemCardBackground}
                contentFit="fill"
                pointerEvents="none"
              />
              <PixelArtImage
                asset={selected ? "selectedItemCard" : "itemCard"}
                style={StyleSheet.absoluteFill}
              />
              <View pointerEvents="none" style={styles.itemCardArtwork}>
                <Image
                  source={buddy.source}
                  style={styles.itemCardArtworkImage}
                  contentFit="contain"
                />
              </View>
              <View
                pointerEvents="none"
                style={styles.itemCardInfoOverlay}
              >
                <Text numberOfLines={1} style={styles.itemName}>
                  {buddy.name}
                </Text>
                <Text style={selected ? styles.selectedLabel : styles.itemMeta}>
                  {selected ? "EQUIPPED" : "EQUIP"}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    );
  };

  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to menu"
          onPress={onBack}
          style={styles.backButton}
        >
          <BackIcon />
        </Pressable>
        <View style={styles.titleGroup}>
          <PixelArtImage
            asset="titleBox"
            style={StyleSheet.absoluteFill}
          />
          <Text style={styles.eyebrow}>WILD PAW · COLLECTION</Text>
          <Text style={styles.title}>Choose Your Hero</Text>
        </View>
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

      <View style={styles.card}>
        <PixelArtImage
          asset="panelBorder"
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.tabs}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {tabs.map((tab) => (
              <Pressable
                key={tab.id}
                accessibilityRole="tab"
                accessibilityState={{ selected: selectionTab === tab.id }}
                onPress={() => onSelectionTabChange(tab.id)}
                style={[
                  styles.tab,
                  selectionTab === tab.id && styles.activeTab,
                ]}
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

        <View style={[styles.storeBody, isCompact && styles.storeBodyCompact]}>
          <View style={styles.catalogPane}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.catalogScroll}
            >
              {renderCatalog()}
            </ScrollView>
          </View>
          <View
            style={[styles.detailPane, isCompact && styles.detailPaneCompact]}
          >
            {selectionTab === "weapon" ? (
              <View style={styles.detailContent}>
                <View style={styles.detailImageFrame}>
                  <Image
                    source={equippedWeapon.weaponImage}
                    style={styles.weaponDetailImage}
                    contentFit="contain"
                    accessibilityLabel={`${equippedWeapon.name} preview`}
                  />
                </View>
                <View style={styles.detailInfo}>
                  <Text style={styles.detailRarity}>
                    {equippedWeapon.rarity.toUpperCase()} · WEAPON
                  </Text>
                  <Text numberOfLines={2} style={styles.detailTitle}>
                    {equippedWeapon.name}
                  </Text>
                  <Text style={styles.detailSubtitle}>
                    {equippedWeapon.baseDamage} base damage
                  </Text>
                  <Text numberOfLines={5} style={styles.detailDescription}>
                    {getWeaponBonusSummary(equippedWeapon) || "Standard shots"}
                  </Text>
                </View>
              </View>
            ) : (
              <View style={styles.detailContent}>
                <View style={styles.detailImageFrame}>
                  <View style={styles.heroSpritePreviewFrame}>
                    <PlayerSprite
                      hero={hero.id}
                      row={4}
                      displaySize={100}
                      fallbackScaleX={1}
                      accessibilityLabel={`${hero.name} preview`}
                    />
                  </View>
                </View>
                <View style={styles.detailInfo}>
                  <Text style={[styles.detailRarity, { color: hero.accent }]}>
                    {hero.type.toUpperCase()} ·{" "}
                    {(hero.rarity ?? "common").toUpperCase()}
                  </Text>
                  <Text numberOfLines={2} style={styles.detailTitle}>
                    {hero.name}
                  </Text>
                  <Text style={styles.detailSubtitle}>
                    {selectedSkin.id
                      ? `${selectedSkin.name} equipped`
                      : "Default appearance"}
                  </Text>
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
                </View>
              </View>
            )}
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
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
  titleGroup: {
    flex: 1,
    position: "relative",
    minHeight: 46,
    justifyContent: "center",
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  eyebrow: {
    color: "#c5b5ff",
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
  heroCollection: {
    flex: 1,
    minHeight: 278,
    gap: 8,
    paddingBottom: 4,
  },
  heroCollectionSection: {
    flex: 1,
    minHeight: 132,
  },
  horizontalCatalog: {
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 2,
    paddingVertical: 4,
  },
  horizontalItemCard: {
    width: 108,
    height: 112,
    minHeight: 0,
    padding: 0,
  },
  heroSpritePreviewFrame: {
    width: 100,
    height: 100,
    alignItems: "center",
    justifyContent: "center",
  },
  skinEmptyState: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingHorizontal: 10,
  },
  itemCard: {
    width: 112,
    minHeight: 142,
    alignItems: "center",
    overflow: "hidden",
    padding: 0,
    borderRadius: 12,
    position: "relative",
    borderWidth: 0,
    borderColor: "transparent",
    backgroundColor: "rgba(8, 15, 39, 0.94)",
  },
  itemCardSelected: {
    borderColor: "transparent",
    backgroundColor: "rgba(8, 15, 39, 0.94)",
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
  itemCardArtworkImage: {
    width: "100%",
    height: "100%",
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
  itemName: {
    width: "100%",
    color: "#f0fdf4",
    fontSize: 10,
    fontWeight: "900",
    textAlign: "center",
  },
  itemMeta: {
    marginTop: 3,
    color: "#bef264",
    fontSize: 8,
    fontWeight: "900",
    textAlign: "center",
  },
  selectedLabel: {
    marginTop: 3,
    color: "#86efac",
    fontSize: 8,
    fontWeight: "900",
    textAlign: "center",
  },
  detailPane: {
    width: 280,
    minHeight: 0,
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(163, 230, 53, 0.28)",
    backgroundColor: "rgba(15, 35, 25, 0.86)",
  },
  detailPaneCompact: { width: "100%", minHeight: 230 },
  detailContent: {
    flex: 1,
    flexDirection: "row",
    alignItems: "stretch",
    gap: 8,
  },
  detailImageFrame: {
    flex: 1,
    minWidth: 0,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 16,
  },
  detailInfo: {
    flex: 1,
    minWidth: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  detailRarity: {
    marginTop: 7,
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
  statLabel: { color: "#9bb7aa", fontSize: 7, fontWeight: "900" },
  statValue: {
    marginTop: 2,
    color: "#d9f99d",
    fontSize: 13,
    fontWeight: "900",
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
  secondaryButtonText: { color: "#14220b", fontSize: 9, fontWeight: "900" },
  companionContent: { alignItems: "center", gap: 9, paddingBottom: 10 },
  companionGrid: {
    width: "100%",
    flexDirection: "row",
    justifyContent: "center",
  },
  companionCard: {
    width: 180,
    minHeight: 135,
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(217, 249, 157, 0.25)",
    backgroundColor: "rgba(15, 35, 25, 0.94)",
  },
  companionImage: { width: 68, height: 68 },
  lockedCard: { opacity: 0.58 },
  sectionLabel: {
    width: "100%",
    marginTop: 4,
    color: "#bef264",
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 0.8,
    textAlign: "center",
  },
  helperText: { color: "#cbd5e1", fontSize: 10, textAlign: "center" },
  statusMessage: {
    color: "#bef264",
    fontSize: 10,
    fontWeight: "700",
    textAlign: "center",
  },
  errorMessage: {
    color: "#fca5a5",
    fontSize: 10,
    fontWeight: "700",
    textAlign: "center",
  },
  buddyCard: { minHeight: 154 },
  towerContent: { gap: 8, paddingBottom: 10 },
  towerSlots: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 4,
  },
  towerSlot: {
    flex: 1,
    minHeight: 54,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(217, 249, 157, 0.2)",
    backgroundColor: "rgba(15, 35, 25, 0.94)",
  },
  towerSlotEquipped: {
    borderColor: "rgba(163, 230, 53, 0.65)",
    backgroundColor: "rgba(48, 75, 35, 0.8)",
  },
  towerSlotImage: { width: 38, height: 38 },
  towerSlotInfo: { flex: 1, minWidth: 0 },
  towerSlotName: {
    color: "#f0fdf4",
    fontSize: 9,
    fontWeight: "900",
  },
  towerSlotRemove: {
    marginTop: 3,
    color: "#bef264",
    fontSize: 8,
    fontWeight: "900",
  },
  towerSlotEmpty: {
    color: "#94a3b8",
    fontSize: 9,
    fontWeight: "800",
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
  weaponDetailImage: { width: 110, height: 110 },
});
