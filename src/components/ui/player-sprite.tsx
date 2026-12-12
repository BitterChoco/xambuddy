import AnimatedSprite from "@/components/ui/sprite";
import { getHeroImage } from "@/constants/player-profile";
import { getRemoteAssetSource, hasRemoteAsset } from "@/services/assets";
import { Image } from "expo-image";
import { useMemo, useState } from "react";
import { ImageStyle, StyleProp } from "react-native";

type PlayerSpriteProps = {
  hero: string;
  skinId?: string;
  row: number;
  displaySize: number;
  fallbackScaleX: number;
  animationSpeed?: number;
  accessibilityLabel?: string;
  style?: StyleProp<ImageStyle>;
};

export default function PlayerSprite({
  hero,
  skinId,
  row,
  displaySize,
  fallbackScaleX,
  animationSpeed = 250,
  accessibilityLabel,
  style,
}: PlayerSpriteProps) {
  const baseSpritePath = `game/sprite/sprite_${hero}_1.png`;
  const skinSpritePath = skinId
    ? `game/sprite/sprite_${hero}_${skinId}_1.png`
    : undefined;
  const [failedSpritePath, setFailedSpritePath] = useState<string | null>(null);
  const spritePath =
    skinSpritePath &&
    hasRemoteAsset(skinSpritePath) &&
    failedSpritePath !== skinSpritePath
      ? skinSpritePath
      : baseSpritePath;
  const spriteSource = useMemo(
    () => getRemoteAssetSource(spritePath),
    [spritePath],
  );
  const fallbackSource = useMemo(
    () =>
      getHeroImage(hero) ??
      getRemoteAssetSource(`game/heroes/type/${hero}.png`),
    [hero],
  );

  if (!hasRemoteAsset(spritePath) || failedSpritePath === spritePath) {
    return (
      <Image
        source={fallbackSource}
        contentFit="contain"
        pointerEvents="none"
        accessibilityLabel={accessibilityLabel}
        style={[
          { width: "100%", height: "100%" },
          style,
          { transform: [{ scaleX: fallbackScaleX }] },
        ]}
      />
    );
  }

  return (
    <AnimatedSprite
      source={spriteSource}
      totalFrames={2}
      totalRows={5}
      frameSize={64}
      animationRow={row}
      isAnimating
      animationSpeed={animationSpeed}
      displaySize={(displaySize * 100) / 64}
      style={style}
      onError={() => setFailedSpritePath(spritePath)}
      accessibilityLabel={accessibilityLabel}
    />
  );
}
