import { getRemoteAssetSource } from "@/services/assets";
import { Image } from "expo-image";
import type { ReactNode } from "react";
import {
  StyleSheet,
  View,
  type ImageStyle,
  type StyleProp,
  type ViewStyle,
} from "react-native";

const pixelAssets = {
  titleBox: getRemoteAssetSource("game/icons/title_box_1.png"),
  backButton: getRemoteAssetSource("game/icons/button_back_1.png"),
  yellowButton: getRemoteAssetSource("game/icons/button_yellow_1.png"),
  panelBorder: getRemoteAssetSource("game/icons/border_panel_1.png"),
  itemCard: getRemoteAssetSource("game/icons/border_item_card_blue_1.png"),
  selectedItemCard: getRemoteAssetSource(
    "game/icons/border_item_card_yellow_1.png",
  ),
  tab: getRemoteAssetSource("game/icons/tab_button_1.png"),
  selectedTab: getRemoteAssetSource("game/icons/tab_button_selected_1.png"),
  blueButton: getRemoteAssetSource("game/icons/button_blue_1.png"),
  purpleButton: getRemoteAssetSource("game/icons/button_purple_1.png"),
};

export type PixelAssetName = keyof typeof pixelAssets;

export function PixelArtImage({
  asset,
  style,
}: {
  asset: PixelAssetName;
  style?: StyleProp<ImageStyle>;
}) {
  return (
    <Image
      source={pixelAssets[asset]}
      style={style}
      contentFit="fill"
      pointerEvents="none"
    />
  );
}

export function PixelTitleBox({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.titleBox, style]}>
      <PixelArtImage asset="titleBox" style={[StyleSheet.absoluteFill]} />
      {children}
    </View>
  );
}

export function PixelPanelFrame({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.panelFrame, style]}>
      <PixelArtImage asset="panelBorder" style={StyleSheet.absoluteFill} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  titleBox: {
    position: "relative",
    justifyContent: "center",
  },
  panelFrame: {
    position: "relative",
  },
});
