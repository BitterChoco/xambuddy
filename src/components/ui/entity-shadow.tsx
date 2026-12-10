import { memo } from "react";
import { StyleSheet, View } from "react-native";

type EntityShadowProps = {
  x: number;
  y: number;
  width: number;
  height: number;
  opacity?: number;
};

function EntityShadow({
  x,
  y,
  width,
  height,
  opacity = 0.24,
}: EntityShadowProps) {
  return (
    <View
      pointerEvents="none"
      style={[
        styles.shadow,
        {
          left: x - height / 2,
          top: y - height / 2,
          width: height,
          height,
          opacity,
          transform: [{ scaleX: width / height }],
        },
      ]}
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
