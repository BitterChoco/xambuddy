/** Multiplayer gameplay mode types and protocol state coordination for local two-player sessions. */
export {
  createMultiplayerSocket,
  startLocalHostServer,
  stopLocalHostServer,
} from "@/services/local-multiplayer-network";
export type { MultiplayerSocket } from "@/services/local-multiplayer.types";
