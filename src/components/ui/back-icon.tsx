import { getRemoteAssetSource } from "@/services/assets";
import { Image } from "expo-image";

const backIcon = getRemoteAssetSource("game/icons/button_back_1.png");

/** Shared visual back-navigation icon for feature screens and modal surfaces. */
export function BackIcon() {
  return (
    <Image
      source={backIcon}
      style={{ width: 60, height: 65, alignSelf: "center" }}
      contentFit="contain"
      pointerEvents="none"
    />
  );
}
