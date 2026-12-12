import { ARENA_HEIGHT, ARENA_WIDTH } from "@/game/modes/survival/survival-config";
import type { SurvivalUiStyles } from "@/game/modes/survival/survival-ui.types";
import {
  GestureDetector,
  type PanGesture,
} from "react-native-gesture-handler";
import type { ReactNode } from "react";
import { Animated, View } from "react-native";

/** Shared bounded arena viewport, scaling the game world to the available screen. */
export function SurvivalArenaFrame({
  styles,
  scale,
  cameraX,
  cameraY,
  cameraPosition,
  cameraGesture,
  onViewportLayout,
  children,
}: {
  styles: SurvivalUiStyles;
  scale: number;
  cameraX: number;
  cameraY: number;
  cameraPosition?: Animated.ValueXY;
  cameraGesture?: PanGesture;
  onViewportLayout: (size: { width: number; height: number }) => void;
  children: ReactNode;
}) {
  const arenaStage = (
    <View
      style={styles.arenaStage}
      onLayout={({ nativeEvent }) => onViewportLayout(nativeEvent.layout)}
    >
      <Animated.View
        style={[
          styles.arena,
          {
            left: cameraPosition
              ? Animated.add(
                  cameraPosition.x,
                  (ARENA_WIDTH * (scale - 1)) / 2,
                )
              : cameraX + (ARENA_WIDTH * (scale - 1)) / 2,
            top: cameraPosition
              ? Animated.add(
                  cameraPosition.y,
                  (ARENA_HEIGHT * (scale - 1)) / 2,
                )
              : cameraY + (ARENA_HEIGHT * (scale - 1)) / 2,
            transform: [{ scale }],
          },
        ]}
      >
        {children}
      </Animated.View>
    </View>
  );

  return cameraGesture ? (
    <GestureDetector gesture={cameraGesture}>{arenaStage}</GestureDetector>
  ) : (
    arenaStage
  );
}
