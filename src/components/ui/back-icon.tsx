import { Image } from "expo-image";
import { getRemoteAssetSource } from "@/services/assets";

const backIcon = getRemoteAssetSource("game/icons/button_back_1.png");

/** Shared visual back-navigation icon for feature screens and modal surfaces. */
export function BackIcon() {
  return (
    <Image
      source={backIcon}
      style={{ width: 54, height: 50, alignSelf: "center" }}
      contentFit="contain"
      pointerEvents="none"
    />
  );
}
