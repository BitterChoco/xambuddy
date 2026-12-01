import {
    DEFAULT_PROFILE_BORDER,
    DEFAULT_PROFILE_PICTURE,
    isProfilePictureId,
    type ProfilePictureId,
} from "@/constants/game-catalog";
import { loadPlayerInventory } from "@/constants/player-inventory";
import { storage } from "@/services/storage";
import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";

const PROFILE_STORAGE_KEY = "wild-paw.player-profile";

type StoredProfile = {
  name?: unknown;
  avatar?: unknown;
  picture?: unknown;
  border?: unknown;
};

export function usePlayerProfile() {
  const [profileName, setProfileName] = useState("Player 1");
  const [profilePicture, setProfilePicture] = useState<ProfilePictureId>(
    DEFAULT_PROFILE_PICTURE,
  );
  const [profileBorder, setProfileBorder] = useState(DEFAULT_PROFILE_BORDER);
  const [profileLoaded, setProfileLoaded] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let mounted = true;
      setProfileLoaded(false);

      void storage
        .getItem(PROFILE_STORAGE_KEY)
        .then(async (storedProfile) => {
          if (!mounted || !storedProfile) return;
          const ownedInventory = await loadPlayerInventory();
          const parsed = JSON.parse(storedProfile) as StoredProfile;
          if (typeof parsed.name === "string" && parsed.name.trim()) {
            setProfileName(parsed.name.trim().slice(0, 20));
          }

          const savedPicture = parsed.picture ?? parsed.avatar;
          if (
            isProfilePictureId(savedPicture) &&
            ownedInventory.profilePictures.includes(savedPicture)
          ) {
            setProfilePicture(savedPicture);
          }
          if (
            parsed.border === "none" ||
            (typeof parsed.border === "string" &&
              ownedInventory.borders.includes(parsed.border))
          ) {
            setProfileBorder(parsed.border);
          }
        })
        .catch(() => undefined)
        .finally(() => {
          if (mounted) setProfileLoaded(true);
        });

      return () => {
        mounted = false;
      };
    }, []),
  );

  useEffect(() => {
    if (!profileLoaded) return;
    void storage
      .setItem(
        PROFILE_STORAGE_KEY,
        JSON.stringify({
          name: profileName,
          picture: profilePicture,
          border: profileBorder,
        }),
      )
      .catch(() => undefined);
  }, [profileBorder, profileLoaded, profileName, profilePicture]);

  const commitProfileName = useCallback(() => {
    setProfileName((currentName) => currentName.trim() || "Player 1");
  }, []);

  return {
    profileName,
    setProfileName,
    commitProfileName,
    profilePicture,
    profileBorder,
    profileLoaded,
  };
}
