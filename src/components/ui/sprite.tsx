import { useEffect, useState } from "react";
import { Image, ImageStyle, StyleProp, View } from "react-native";

/** Sprite rendering component that combines remote/bundled image sources with animation state. */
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
  displaySize,
}: AnimatedSpriteProps) {
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    if (facing === 2) {
      return;
    }

    const interval = setInterval(() => {
      setFrame((prev) => (prev + 1) % totalFrames);
    }, animationSpeed);

    return () => clearInterval(interval);
  }, [facing, totalFrames, animationSpeed]);

  const scale: number = (displaySize ?? 100) / 100;

  // Row 0 = Walk Right (animate frames index 0..7)
  // Row 1 = Walk Left (animate frames index 0..7)
  // Row 2 = Dead (always frame index 0)
  const row = facing === 1 ? 0 : facing === -1 ? 1 : 2;
  const displayedFrame = facing === 2 ? 0 : frame;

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
            left: -(displayedFrame * frameSize),
            top: -(row * frameSize),
          },
          style,
        ]}
      />
    </View>
  );
}
