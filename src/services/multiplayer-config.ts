const configuredServerUrl =
  process.env.EXPO_PUBLIC_MULTIPLAYER_SERVER_URL?.trim() ?? "";

export function getMultiplayerServerUrl() {
  if (!configuredServerUrl) return "";

  try {
    const url = new URL(configuredServerUrl);
    if (url.protocol !== "https:" && url.protocol !== "http:") return "";
    return url.toString().replace(/\/$/, "");
  } catch {
    return "";
  }
}
