import { memo } from "react";
import { Animated, StyleSheet } from "react-native";

type EntityShadowProps = {
  x: number;
  y: number;
  width: number;
  height: number;
  opacity?: number;
  position?: Animated.ValueXY;
  offsetX?: number;
  offsetY?: number;
};

function EntityShadow({
  x,
  y,
  width,
  height,
  opacity = 0.24,
  position,
  offsetX = 0,
  offsetY = 0,
}: EntityShadowProps) {
  const shadowStyle = position
    ? {
        left: offsetX - width / 2,
        top: offsetY - height / 2,
        width,
        height,
        opacity,
        transform: position.getTranslateTransform(),
      }
    : {
        left: x - width / 2,
        top: y - height / 2,
        width,
        height,
        opacity,
      };

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.shadow, shadowStyle]}
    />
  );
}

export default memo(EntityShadow);

const styles = StyleSheet.create({
  shadow: {
    position: "absolute",
    borderRadius: 999,
    backgroundColor: "#000",
  },
});
