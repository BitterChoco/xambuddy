import { Stack, useLocalSearchParams } from "expo-router";

import { DEFAULT_HERO_ID } from "@/constants/game-catalog";
import { AdventureGame } from "@/game/modes/adventure/adventure-game";
import { SurvivalGame } from "@/game/modes/survival/survival-game";

/**
 * Game route feature screen that translates Expo Router parameters into SurvivalGame props,
 * with defaults for hero and selected cosmetics.
 */
export default function GameScreen() {
  const {
    hero,
    skinId,
    skinColor,
    mode,
    multiplayerRole,
    roomCode,
    playerName,
    profilePicture,
    profileBorder,
    orbEquipped,
    orbSkinId,
    buddyId,
    adventureLevel,
  } = useLocalSearchParams<{
    hero?: string;
    skinId?: string;
    skinColor?: string;
    mode?: string;
    multiplayerRole?: string;
    roomCode?: string;
    playerName?: string;
    profilePicture?: string;
    profileBorder?: string;
    orbEquipped?: string;
    orbSkinId?: string;
    buddyId?: string;
    adventureLevel?: string;
  }>();
  const gameProps = {
    selectedHero: hero ?? DEFAULT_HERO_ID,
    selectedSkinId: skinId,
    selectedSkinColor: skinColor,
    multiplayerMode: mode,
    multiplayerRole,
    roomCode,
    playerName,
    profilePicture,
    profileBorder,
    orbEquipped: orbEquipped === "true",
    orbSkinId,
    buddyId,
  };
  const parsedAdventureLevel = Number(adventureLevel);
  const validAdventureLevel =
    Number.isInteger(parsedAdventureLevel) &&
    parsedAdventureLevel >= 1 &&
    parsedAdventureLevel <= 50;
  const resolvedAdventureLevel = validAdventureLevel
    ? parsedAdventureLevel
    : 1;

  return (
    <>
      <Stack.Screen
        options={{
          gestureEnabled: false,
          fullScreenGestureEnabled: false,
        }}
      />
      {mode === "adventure" ? (
        <AdventureGame {...gameProps} level={resolvedAdventureLevel} />
      ) : (
        <SurvivalGame {...gameProps} />
      )}
    </>
  );
}
