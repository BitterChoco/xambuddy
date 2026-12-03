import { ARENA_HEIGHT, ARENA_WIDTH } from "@/game/modes/survival/survival-config";
import type { SurvivalUiStyles } from "@/game/modes/survival/survival-ui.types";
import type { ReactNode } from "react";
import { View } from "react-native";

/** Shared bounded arena viewport, scaling the game world to the available screen. */
export function SurvivalArenaFrame({
  styles,
  scale,
  cameraX,
  cameraY,
  onViewportLayout,
  children,
}: {
  styles: SurvivalUiStyles;
  scale: number;
  cameraX: number;
  cameraY: number;
  onViewportLayout: (size: { width: number; height: number }) => void;
  children: ReactNode;
}) {
  return (
    <View
      style={styles.arenaStage}
      onLayout={({ nativeEvent }) => onViewportLayout(nativeEvent.layout)}
    >
      <View
        style={[
          styles.arena,
          {
            left: cameraX + (ARENA_WIDTH * (scale - 1)) / 2,
            top: cameraY + (ARENA_HEIGHT * (scale - 1)) / 2,
            transform: [{ scale }],
          },
        ]}
      >
        {children}
      </View>
    </View>
  );
}
