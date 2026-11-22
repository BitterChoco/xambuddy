import { useEffect, useState } from "react";
import { Image, ImageStyle, StyleProp, View } from "react-native";

interface AnimatedSpriteProps {
  source: any;
  totalFrames: number;
  totalRows: number;
  frameSize: number;
  facing: 1 | -1 | 2;
  animationSpeed?: number;
  style?: StyleProp<ImageStyle>;
  displaySize: number;
}

export default function AnimatedSprite({
  source,
  totalFrames,
  totalRows,
  frameSize,
  facing,
  animationSpeed = 100,
  style,
  displaySize
}: AnimatedSpriteProps) {
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setFrame((prev) => (prev + 1) % totalFrames);
    }, animationSpeed);

    return () => clearInterval(interval);
  }, [totalFrames, animationSpeed]);

  const scale: number = (displaySize ?? 100) / 100;

  // 1  - right --> row index 0
  // -1 - left  --> row index 1
  // 2  - dead  --> row index 2
  const row = facing === 1 ? 0 : facing === -1 ? 1 : 2;

  return (
    <View
      style={[
        {
          justifyContent: "flex-start", // Align items at the top vertically
          alignItems: "center", // Center items horizontally
          width: frameSize,
          height: frameSize,
          overflow: "hidden",
          transform: [{ scale }],
        },
      ]}
    >
      <Image
        source={source}
        pointerEvents="none"
        style={[
          {
            position: "absolute",
            width: frameSize * totalFrames,
            height: frameSize * totalRows,
            left: -(frame * frameSize),
            top: -(row * frameSize),
          },
          style,
        ]}
      />
    </View>
  );
}
