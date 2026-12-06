import {
  getSoundEffectsVolume,
  subscribeToSoundEffectsVolume,
} from "@/constants/player-settings";
import { getRemoteAssetSource } from "@/services/assets";
import { createAppAudioPlayer, type AppAudioPlayer } from "@/services/audio";
import { useCallback, type ComponentProps, type ReactNode } from "react";
import { Pressable as NativePressable, View } from "react-native";
import {
  GestureDetector,
  useTapGesture,
  type PanGesture,
} from "react-native-gesture-handler";

const buttonClickSound = getRemoteAssetSource("game/sound/button_click_1.mp3");
let clickPlayer: AppAudioPlayer | null = null;
let clickVolume = 0.75;
let hasInitializedVolume = false;

function initializeClickSound() {
  if (hasInitializedVolume) return;
  hasInitializedVolume = true;
  subscribeToSoundEffectsVolume((volume) => {
    clickVolume = volume;
    if (clickPlayer) clickPlayer.volume = volume;
  });
  void getSoundEffectsVolume().then((volume) => {
    clickVolume = volume;
    if (clickPlayer) clickPlayer.volume = volume;
  });
}

function playButtonClickSound() {
  initializeClickSound();
  if (clickVolume <= 0) return;

  try {
    clickPlayer ??= createAppAudioPlayer(buttonClickSound);
    clickPlayer.volume = clickVolume;
    void clickPlayer
      .seekTo(0)
      .then(() => clickPlayer?.play())
      .catch(() => undefined);
  } catch {
    // Keep button actions working if the sound asset is unavailable.
  }
}

/** Pressable wrapper that adds configured tap sound feedback to interactive controls. */
type SoundPressableProps = ComponentProps<typeof NativePressable>;

export function SoundPressable({ onPress, ...props }: SoundPressableProps) {
  const handlePress = useCallback<NonNullable<SoundPressableProps["onPress"]>>(
    (event) => {
      if (onPress) {
        playButtonClickSound();
        onPress(event);
      }
    },
    [onPress],
  );

  return <NativePressable {...props} onPress={handlePress} />;
}

type GestureSoundPressableProps = Omit<
  ComponentProps<typeof View>,
  "children" | "onAccessibilityTap"
> & {
  children: ReactNode;
  onPress: () => void;
  simultaneousWith: PanGesture | PanGesture[];
};

export function GestureSoundPressable({
  children,
  onPress,
  simultaneousWith,
  ...props
}: GestureSoundPressableProps) {
  const handlePress = useCallback(() => {
    playButtonClickSound();
    onPress();
  }, [onPress]);
  const gesture = useTapGesture({
    runOnJS: true,
    simultaneousWith,
    onActivate: handlePress,
  });

  return (
    <GestureDetector gesture={gesture}>
      <View
        {...props}
        accessible
        accessibilityRole="button"
        onAccessibilityTap={handlePress}
      >
        {children}
      </View>
    </GestureDetector>
  );
}
