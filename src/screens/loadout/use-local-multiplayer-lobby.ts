import {
    connectToLocalLobby as connectLocalLobby,
    refreshLocalHosts as discoverLocalHosts,
    type LocalHost,
    type LocalLobbyParams,
} from "@/screens/loadout/loadout-controller";
import { router } from "expo-router";
import { useCallback, useRef, useState } from "react";

type MultiplayerView = "choice" | "host" | "join";

const INITIAL_HOST_MESSAGE =
  "Start hosting on this phone to see its address for other players.";

export function useLocalMultiplayerLobby(
  getLobbyParams: () => LocalLobbyParams,
) {
  const [multiplayerView, setMultiplayerView] =
    useState<MultiplayerView>("choice");
  const [manualHostAddress, setManualHostAddress] = useState("");
  const [isStartingHost, setIsStartingHost] = useState(false);
  const [isScanningHosts, setIsScanningHosts] = useState(false);
  const [localHosts, setLocalHosts] = useState<LocalHost[]>([]);
  const [hostScanMessage, setHostScanMessage] = useState(INITIAL_HOST_MESSAGE);
  const scanningRef = useRef(false);

  const refreshLocalHosts = useCallback(async () => {
    if (scanningRef.current) return;
    scanningRef.current = true;
    setIsScanningHosts(true);
    setLocalHosts([]);
    setHostScanMessage(
      "Checking common hotspot addresses and scanning the local network...",
    );
    try {
      const result = await discoverLocalHosts(manualHostAddress);
      setLocalHosts(result.hosts);
      setHostScanMessage(result.message);
    } catch {
      setLocalHosts([]);
      setHostScanMessage(
        "Could not scan this Wi-Fi network. Enter the host IP manually or check the network connection.",
      );
    } finally {
      scanningRef.current = false;
      setIsScanningHosts(false);
    }
  }, [manualHostAddress]);

  const connect = useCallback(
    async (address: string, role: "host" | "join") => {
      if (role === "host") setIsStartingHost(true);
      try {
        const result = await connectLocalLobby(address, role, getLobbyParams());
        setHostScanMessage(result.message);
        if (result.href) router.push(result.href);
      } catch {
        setHostScanMessage(
          role === "host"
            ? "Could not start hosting. Close any other local match and try again."
            : "Could not connect to that local match. Check the host address and try again.",
        );
      } finally {
        if (role === "host") setIsStartingHost(false);
      }
    },
    [getLobbyParams],
  );

  const hostLocalMatch = useCallback(
    () => void connect(manualHostAddress, "host"),
    [connect, manualHostAddress],
  );
  const joinLocalMatch = useCallback(
    (address: string) => void connect(address, "join"),
    [connect],
  );

  return {
    multiplayerView,
    setMultiplayerView,
    manualHostAddress,
    setManualHostAddress,
    isStartingHost,
    isScanningHosts,
    localHosts,
    hostScanMessage,
    refreshLocalHosts,
    hostLocalMatch,
    joinLocalMatch,
  };
}
