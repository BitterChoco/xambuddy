import { Text } from "@/components/ui/pixel-font";
import { PixelArtImage } from "@/components/ui/pixel-ui";
import PlayerSprite from "@/components/ui/player-sprite";
import { SoundPressable as Pressable } from "@/components/ui/sound-pressable";
import {
  ITEM_RARITIES,
  getRarityCardImage,
  type BundledImage,
} from "@/constants/game-catalog";
import type { StoreCurrency } from "@/constants/store-pricing";
import { getRemoteAssetSource } from "@/services/assets";
import { Image } from "expo-image";
import type { ReactNode } from "react";
import {
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";

const coinIcon = getRemoteAssetSource("game/icons/coin_1.png");
const diamondIcon = getRemoteAssetSource("game/icons/diamond_1.png");

type ItemCardData = {
  id: string;
  name: string;
  kind: string;
  rarity?: string;
  image?: BundledImage;
  owned?: boolean;
  price?: {
    finalPrice: number;
    discountPercent: number;
    currency: StoreCurrency;
  };
};

type ItemCardProps = {
  item: ItemCardData;
  selected: boolean;
  onPress: () => void;
  accessibilityLabel?: string;
  statusLabel?: string;
  cardStyle?: StyleProp<ViewStyle>;
  eagerImage?: boolean;
  disabled?: boolean;
  showOwnedLabel?: boolean;
  cardBackgroundOpacity?: number;
  badge?: ReactNode;
  accessory?: ReactNode;
};

const currencyName = (currency: StoreCurrency) =>
  currency === "diamond" ? "Diamonds" : "Coins";
const currencyIcon = (currency: StoreCurrency) =>
  currency === "diamond" ? diamondIcon : coinIcon;
const getCardBackground = (rarity?: string) =>
  getRarityCardImage(
    ITEM_RARITIES.find((itemRarity) => itemRarity === rarity?.toLowerCase()),
  );

export function ItemCard({
  item,
  selected,
  onPress,
  accessibilityLabel,
  statusLabel,
  cardStyle,
  eagerImage = false,
  disabled = false,
  showOwnedLabel = true,
  cardBackgroundOpacity = 0.55,
  badge,
  accessory,
}: ItemCardProps) {
  const isHero = item.kind === "hero";
  const defaultAccessibilityLabel = item.price
    ? `${item.name}, ${item.price.finalPrice.toLocaleString()} ${currencyName(item.price.currency)}`
    : item.name;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? defaultAccessibilityLabel}
      accessibilityState={{ disabled, selected }}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.card,
        cardStyle,
        disabled && styles.disabledCard,
        selected && styles.selectedCard,
      ]}
    >
      <Image
        source={getCardBackground(item.rarity)}
        style={[styles.cardBackground, { opacity: cardBackgroundOpacity }]}
        contentFit="fill"
        pointerEvents="none"
      />
      <PixelArtImage
        asset={selected ? "selectedItemCard" : "itemCard"}
        style={StyleSheet.absoluteFill}
      />
      {!item.owned && item.price && item.price.discountPercent > 0 && (
        <View pointerEvents="none" style={styles.saleBadge}>
          <Text style={styles.saleBadgeText}>SALE</Text>
        </View>
      )}
      {badge}
      <View pointerEvents="none" style={styles.artwork}>
        {isHero ? (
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
            loading={eagerImage ? "eager" : undefined}
          />
        ) : null}
      </View>
      {accessory}
      <View pointerEvents="none" style={styles.infoOverlay}>
        <Text numberOfLines={1} style={styles.itemName}>
          {item.name.toUpperCase()}
        </Text>
        {statusLabel ? (
          <Text numberOfLines={1} style={styles.ownedLabel}>
            {statusLabel}
          </Text>
        ) : item.owned && showOwnedLabel ? (
          <Text numberOfLines={1} style={styles.ownedLabel}>
            OWNED
          </Text>
        ) : item.price ? (
          <View style={styles.priceRow}>
            <Image
              source={currencyIcon(item.price.currency)}
              style={styles.itemPriceIcon}
              contentFit="contain"
              accessibilityLabel={currencyName(item.price.currency)}
            />
            <Text numberOfLines={1} style={styles.itemPrice}>
              {item.price.finalPrice.toLocaleString()}
            </Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    position: "relative",
    width: "22%",
    height: 85,
    maxWidth: 100,
    maxHeight: 100,
    alignItems: "center",
    overflow: "hidden",
    padding: 0,
    borderRadius: 12,
    borderWidth: 0,
    borderColor: "transparent",
    backgroundColor: "rgba(8, 15, 39, 0.94)",
  },
  selectedCard: {
    borderColor: "transparent",
  },
  disabledCard: { opacity: 0.58 },
  cardBackground: {
    ...StyleSheet.absoluteFill,
    opacity: 0.55,
    borderRadius: 20,
  },
  artwork: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 1,
    alignItems: "center",
    justifyContent: "center",
    margin: 15,
  },
  infoOverlay: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 3,
    alignItems: "center",
    paddingHorizontal: 5,
    paddingVertical: 4,
    backgroundColor: "rgba(0, 0, 0, 0.55)",
    margin: 5,
    borderRadius: 9,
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
  },
  itemImage: { ...StyleSheet.absoluteFill },
  itemName: {
    width: "100%",
    marginTop: 2,
    color: "#f0fdf4",
    fontSize: 8,
    textAlign: "center",
  },
  itemPrice: { marginTop: 3, color: "#fef3c7", fontSize: 8 },
  ownedLabel: {
    marginTop: 3,
    color: "#86efac",
    fontSize: 8,
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  itemPriceIcon: { width: 12, height: 12 },
});
