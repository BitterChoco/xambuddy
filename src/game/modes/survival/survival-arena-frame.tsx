import type { SurvivalUiStyles } from "@/game/modes/survival/survival-ui.types";
import type { ReactNode } from "react";
import { View } from "react-native";

/** Shared bounded arena viewport, scaling the game world to the available screen. */
export function SurvivalArenaFrame({
  styles,
  scale,
  children,
}: {
  styles: SurvivalUiStyles;
  scale: number;
  children: ReactNode;
}) {
  return (
    <View style={styles.arenaStage}>
      <View style={[styles.arena, { transform: [{ scale }] }]}>{children}</View>
    </View>
  );
}
