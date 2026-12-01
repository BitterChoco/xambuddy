import {
    createAudioPlayer,
    setAudioModeAsync,
    type AudioPlayer,
} from "expo-audio";

export type AppAudioPlayer = AudioPlayer;

export async function configureAppAudio(
  mode: Parameters<typeof setAudioModeAsync>[0],
) {
  await setAudioModeAsync(mode);
}

export function createAppAudioPlayer(source: number | { uri: string }) {
  return createAudioPlayer(source);
}
