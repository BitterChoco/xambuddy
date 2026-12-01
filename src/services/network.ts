export { getLocalHostAddresses } from "@/services/local-host-address";
export {
    createMultiplayerSocket, getLastProbeError,
    probeLocalServer,
    startLocalHostServer,
    stopLocalHostServer
} from "@/services/local-multiplayer-network";
export type { MultiplayerSocket } from "@/services/local-multiplayer.types";
export type { LocalHostAddress } from "../../modules/local-network-address";

