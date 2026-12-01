import { getProfileBorder } from "@/constants/player-profile";
import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";

/** Resolves and renders an owned profile border over a profile portrait. */
export function ProfileBorderOverlay({ borderId }: { borderId: string }) {
  const border = getProfileBorder(borderId);

  if (!border.source) {
    return null;
  }

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Image
        source={border.source}
        contentFit="contain"
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}
