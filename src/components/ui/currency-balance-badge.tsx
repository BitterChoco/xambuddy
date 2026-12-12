import { Text } from "@/components/ui/pixel-font";
import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";

import { getRemoteAssetSource } from "@/services/assets";

const coinIcon = getRemoteAssetSource("game/icons/coin_1.png");
const diamondIcon = getRemoteAssetSource("game/icons/diamond_1.png");
const valueBorder = getRemoteAssetSource("game/icons/border_value_1.png");

export function CurrencyBalanceBadge({
  balance,
  kind,
}: {
  balance: number;
  kind: "coin" | "diamond";
}) {
  const isCoin = kind === "coin";

  return (
    <View style={styles.badge}>
      <Image
        source={valueBorder}
        style={StyleSheet.absoluteFill}
        contentFit="fill"
        pointerEvents="none"
      />
      <Image
        source={isCoin ? coinIcon : diamondIcon}
        style={styles.icon}
        contentFit="contain"
        accessibilityLabel={isCoin ? "Coins" : "Diamonds"}
      />
      <Text style={styles.value}>{balance.toLocaleString()}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    minHeight: 34,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 5,
    paddingLeft: 10,
    paddingRight: 12,
    paddingVertical: 5,
    minWidth: 70,
    overflow: "hidden",
  },
  icon: { width: 22, height: 22 },
  value: { color: "#f0fdf4", fontSize: 10, marginTop: 5 },
});
