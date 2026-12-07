import { useEffect, useId, useState } from "react";
import { Image, ImageStyle, StyleProp, View } from "react-native";

const animationSubscribers = new Map<number, Set<() => void>>();
const animationTimers = new Map<number, ReturnType<typeof setInterval>>();

function subscribeToAnimation(
  animationSpeed: number,
  subscriber: () => void,
) {
  let subscribers = animationSubscribers.get(animationSpeed);
  if (!subscribers) {
    subscribers = new Set();
    animationSubscribers.set(animationSpeed, subscribers);
  }
  subscribers.add(subscriber);

  if (!animationTimers.has(animationSpeed)) {
    animationTimers.set(
      animationSpeed,
      setInterval(() => {
        subscribers?.forEach((tick) => tick());
      }, animationSpeed),
    );
  }

  const unsubscribe = () => {
    subscribers?.delete(subscriber);
    if (subscribers?.size === 0) {
      const timer = animationTimers.get(animationSpeed);
      if (timer !== undefined) clearInterval(timer);
      animationTimers.delete(animationSpeed);
      animationSubscribers.delete(animationSpeed);
    }
  };
  return unsubscribe;
}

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
  const animationId = useId();
  const [frame, setFrame] = useState(() => {
    let phase = 0;
    for (const character of animationId) {
      phase = (phase * 31 + character.charCodeAt(0)) >>> 0;
    }
    return phase % totalFrames;
  });
  const shouldAnimate = isAnimating ?? facing !== 2;

  useEffect(() => {
    if (!shouldAnimate) {
      return;
    }

    return subscribeToAnimation(animationSpeed, () => {
      setFrame((prev) => (prev + 1) % totalFrames);
    });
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
