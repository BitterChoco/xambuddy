import { useEffect, useState } from "react";
import { Image, ImageStyle, StyleProp, View } from "react-native";

/** Sprite rendering component that combines remote/bundled image sources with animation state. */
interface AnimatedSpriteProps {
  source: any;
  totalFrames: number;
  totalRows: number;
  frameSize: number;
  facing?: 1 | -1 | 2;
  animationRow?: number;
  isAnimating?: boolean;
  animationSpeed?: number;
  style?: StyleProp<ImageStyle>;
  overlayStyle?: StyleProp<ImageStyle>;
  overlayStyles?: (StyleProp<ImageStyle> | undefined)[];
  displaySize: number;
  onError?: () => void;
  accessibilityLabel?: string;
}

export default function AnimatedSprite({
  source,
  totalFrames,
  totalRows,
  frameSize,
  facing,
  animationRow,
  isAnimating,
  animationSpeed = 100,
  style,
  overlayStyle,
  overlayStyles,
  displaySize,
  onError,
  accessibilityLabel,
}: AnimatedSpriteProps) {
  const [frame, setFrame] = useState(0);
  const shouldAnimate = isAnimating ?? facing !== 2;

  useEffect(() => {
    if (!shouldAnimate) {
      return;
    }

    const interval = setInterval(() => {
      setFrame((prev) => (prev + 1) % totalFrames);
    }, animationSpeed);

    return () => clearInterval(interval);
  }, [shouldAnimate, totalFrames, animationSpeed]);

  const scale: number = (displaySize ?? 100) / 100;

  const row = animationRow ?? (facing === 1 ? 0 : facing === -1 ? 1 : 2);
  const displayedFrame = shouldAnimate ? frame : 0;
  const frameStyle = {
    position: "absolute" as const,
    width: frameSize * totalFrames,
    height: frameSize * totalRows,
    left: -(displayedFrame * frameSize),
    top: -(row * frameSize),
  };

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
        onError={onError}
        accessibilityLabel={accessibilityLabel}
        style={[frameStyle, style]}
      />
      {overlayStyle ? (
        <Image
          source={source}
          pointerEvents="none"
          style={[frameStyle, overlayStyle]}
        />
      ) : null}
      {overlayStyles?.map((style, index) =>
        style ? (
          <Image
            key={`overlay-${index}`}
            source={source}
            pointerEvents="none"
            style={[frameStyle, style]}
          />
        ) : null,
      )}
    </View>
  );
}
