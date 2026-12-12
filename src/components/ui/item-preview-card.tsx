import { Text } from "@/components/ui/pixel-font";
import { PixelArtImage, PixelPanelFrame } from "@/components/ui/pixel-ui";
import PlayerSprite from "@/components/ui/player-sprite";
import { SoundPressable as Pressable } from "@/components/ui/sound-pressable";
import type { BundledImage } from "@/constants/game-catalog";
import type { StoreCurrency } from "@/constants/store-pricing";
import {
  getOrbRarityColor,
  type OrbSkin,
} from "@/game/character/orb/orb-catalog";
import { getRemoteAssetSource } from "@/services/assets";
import { Image } from "expo-image";
import {
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import type { ReactNode } from "react";

const coinIcon = getRemoteAssetSource("game/icons/coin_1.png");
const diamondIcon = getRemoteAssetSource("game/icons/diamond_1.png");

type PreviewPrice = {
  price: number;
  discountPercent: number;
  finalPrice: number;
  currency: StoreCurrency;
};

export type ItemPreviewCardItem = {
  id: string;
  name: string;
  kind: string;
  skinId?: string;
  rarity: string;
  subtitle?: string;
  image?: BundledImage;
  profilePicture?: BundledImage;
  profilePictureName?: string;
  price?: PreviewPrice;
  owned?: boolean;
  locked?: boolean;
};

type ItemPreviewCardProps = {
  item: ItemPreviewCardItem | null;
  compact?: boolean;
  canAfford?: boolean;
  isBusy?: boolean;
  isPurchasing?: boolean;
  onPurchase?: () => void;
  rarityLabel?: string;
  extraInfo?: ReactNode;
  footer?: ReactNode;
  emptyTitle?: string;
  emptyLabel?: string;
  emptySubtitle?: string;
  panelStyle?: StyleProp<ViewStyle>;
  ownedLabel?: string;
  lockedLabel?: string;
  lockedActionLabel?: string;
};

const currencyLabel = (currency: StoreCurrency) =>
  currency === "diamond" ? "DIAMONDS" : "COINS";
const currencyName = (currency: StoreCurrency) =>
  currency === "diamond" ? "Diamonds" : "Coins";
const currencyIcon = (currency: StoreCurrency) =>
  currency === "diamond" ? diamondIcon : coinIcon;

export function ItemPreviewCard({
  item,
  compact = false,
  canAfford = true,
  isBusy = false,
  isPurchasing = false,
  onPurchase,
  rarityLabel,
  extraInfo,
  footer,
  emptyTitle,
  emptyLabel,
  emptySubtitle,
  panelStyle,
  ownedLabel = "IN YOUR COLLECTION",
  lockedLabel = "LOCKED",
  lockedActionLabel = "LOCKED",
}: ItemPreviewCardProps) {
  const isOwned = item?.owned === true;
  const isLocked = item?.locked === true;
  const price = item?.price;
  const purchaseDisabled = isBusy || isLocked || !canAfford;
  const hasFooter = footer !== undefined && footer !== null;

  return (
    <PixelPanelFrame
      style={[
        styles.panel,
        compact && styles.panelCompact,
        hasFooter && styles.panelWithFooter,
        hasFooter && compact && styles.panelWithFooterCompact,
        panelStyle,
      ]}
    >
      {item ? (
        <View style={[styles.content, compact && styles.contentCompact]}>
          <View style={styles.imageFrame}>
            {item.kind === "hero" ? (
              <PlayerSprite
                hero={item.id}
                skinId={item.skinId}
                row={4}
                displaySize={100}
                fallbackScaleX={1}
                accessibilityLabel={`${item.name} preview`}
              />
            ) : item.image ? (
              <Image
                source={item.image}
                style={styles.image}
                contentFit="contain"
                accessibilityLabel={`${item.name} preview`}
              />
            ) : null}
          </View>
          <View style={styles.info}>
            <Text
              style={[
                styles.rarity,
                item.kind === "orb" && {
                  color: getOrbRarityColor(item.rarity as OrbSkin["rarity"]),
                },
              ]}
            >
              {rarityLabel ?? item.rarity.toUpperCase()}
            </Text>
            <Text numberOfLines={2} style={styles.title}>
              {item.name}
            </Text>
            {item.subtitle ? (
              <Text style={styles.subtitle}>{item.subtitle}</Text>
            ) : null}
            {extraInfo}
            {item.kind === "hero" && item.profilePicture ? (
              <View style={styles.profilePictureBonus}>
                <Image
                  source={item.profilePicture}
                  style={styles.profilePicturePreview}
                  contentFit="cover"
                  accessibilityLabel={`${item.profilePictureName ?? item.name} profile picture preview`}
                />
                <Text style={styles.profilePictureText}>
                  + PROFILE PICTURE
                </Text>
              </View>
            ) : null}
            {!isOwned && price && price.discountPercent > 0 ? (
              <View style={styles.discountRow}>
                <Image
                  source={currencyIcon(price.currency)}
                  style={styles.discountIcon}
                  contentFit="contain"
                  accessibilityLabel={currencyName(price.currency)}
                />
                <Text style={styles.discountText}>
                  {price.price.toLocaleString()} · {price.discountPercent}% off
                </Text>
              </View>
            ) : null}
            {isOwned || isLocked ? (
              <Text style={styles.price}>
                {isOwned ? ownedLabel : lockedLabel}
              </Text>
            ) : price ? (
              <View style={styles.priceRow}>
                <Image
                  source={currencyIcon(price.currency)}
                  style={styles.priceIcon}
                  contentFit="contain"
                  accessibilityLabel={currencyName(price.currency)}
                />
                <Text style={styles.price}>
                  {price.finalPrice.toLocaleString()}
                </Text>
              </View>
            ) : null}
            {!isOwned && onPurchase ? (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: purchaseDisabled }}
                disabled={purchaseDisabled}
                onPress={onPurchase}
                style={[
                  styles.buyButton,
                  purchaseDisabled && styles.disabledButton,
                ]}
              >
                <PixelArtImage
                  asset="yellowButton"
                  style={StyleSheet.absoluteFill}
                />
                <Text style={styles.buyButtonText}>
                  {isPurchasing
                    ? "BUYING…"
                    : isLocked
                      ? lockedActionLabel
                      : !canAfford && price
                        ? `NOT ENOUGH ${currencyLabel(price.currency)}`
                        : "BUY ITEM"}
                </Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      ) : emptyTitle ? (
        <View style={[styles.content, compact && styles.contentCompact]}>
          <View style={styles.imageFrame}>
            <View style={styles.emptyArtwork}>
              <Text style={styles.emptyArtworkLabel}>NONE</Text>
            </View>
          </View>
          <View style={styles.info}>
            {emptyLabel ? (
              <Text style={styles.rarity}>{emptyLabel}</Text>
            ) : null}
            <Text numberOfLines={2} style={styles.title}>
              {emptyTitle}
            </Text>
            {emptySubtitle ? (
              <Text style={styles.subtitle}>{emptySubtitle}</Text>
            ) : null}
            {extraInfo}
          </View>
        </View>
      ) : (
        hasFooter ? null : (
          <Text style={styles.emptyText}>No items in this category.</Text>
        )
      )}
      {hasFooter ? <View style={styles.footer}>{footer}</View> : null}
    </PixelPanelFrame>
  );
}

const styles = StyleSheet.create({
  panel: {
    flex: 0.5,
    minWidth: 220,
    minHeight: 0,
    alignItems: "stretch",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
    padding: 20,
    borderRadius: 35,
    borderWidth: 1,
    borderColor: "transparent",
    backgroundColor: "rgba(13, 19, 53, 0.9)",
  },
  panelCompact: {
    width: "100%",
    minHeight: 210,
  },
  panelWithFooter: {
    flexDirection: "column",
  },
  panelWithFooterCompact: {
    minHeight: 300,
  },
  content: {
    flex: 1,
    flexDirection: "row",
    alignItems: "stretch",
    gap: 8,
  },
  contentCompact: {
    width: "100%",
  },
  footer: {
    width: "100%",
    marginTop: 8,
    gap: 6,
  },
  imageFrame: {
    flex: 1,
    minWidth: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyArtwork: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  emptyArtworkLabel: {
    color: "#94a3b8",
    fontSize: 10,
  },
  image: { width: "100%", height: "100%" },
  info: {
    flex: 1,
    minWidth: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  rarity: {
    marginTop: 3,
    color: "#bef264",
    fontSize: 8,
  },
  title: {
    marginTop: 4,
    color: "#f0fdf4",
    fontSize: 16,
    textAlign: "center",
  },
  subtitle: {
    marginTop: 3,
    color: "#9bb7aa",
    fontSize: 10,
    textAlign: "center",
  },
  profilePictureBonus: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 6,
    padding: 4,
    paddingRight: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(103, 232, 249, 0.35)",
    backgroundColor: "rgba(8, 47, 73, 0.3)",
  },
  profilePicturePreview: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: "rgba(103, 232, 249, 0.8)",
  },
  profilePictureText: {
    color: "#a5f3fc",
    fontSize: 6,
  },
  discountText: {
    color: "#fcd34d",
    fontSize: 9,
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
  priceIcon: { width: 16, height: 16 },
  price: {
    marginTop: 8,
    color: "#ffda54",
    fontSize: 8,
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
    textAlign: "center",
  },
  emptyText: { color: "#cbd5e1", fontSize: 12, textAlign: "center" },
});
