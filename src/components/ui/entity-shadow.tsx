import { StyleSheet, View } from "react-native";

type EntityShadowProps = {
  x: number;
  y: number;
  width: number;
  height: number;
  opacity?: number;
};

export default function EntityShadow({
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

const styles = StyleSheet.create({
  shadow: {
    position: "absolute",
    borderRadius: 999,
    backgroundColor: "#000",
    shadowColor: "#000",
    shadowOpacity: 0.24,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
  },
});
