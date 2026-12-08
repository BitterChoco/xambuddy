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
  const [isConnecting, setIsConnecting] = useState(false);
  const [isScanningHosts, setIsScanningHosts] = useState(false);
  const [localHosts, setLocalHosts] = useState<LocalHost[]>([]);
  const [hostScanMessage, setHostScanMessage] = useState(INITIAL_HOST_MESSAGE);
  const scanningRef = useRef(false);
  const connectingRef = useRef(false);
  const scanAbortControllerRef = useRef<AbortController | null>(null);
  const scanPromiseRef = useRef<Promise<void> | null>(null);

  const refreshLocalHosts = useCallback(() => {
    if (scanningRef.current || connectingRef.current) return;
    const abortController = new AbortController();
    scanningRef.current = true;
    scanAbortControllerRef.current = abortController;
    setIsScanningHosts(true);
    setLocalHosts([]);
    setHostScanMessage(
      "Checking common hotspot addresses and scanning the local network...",
    );

    const scanPromise = (async () => {
      try {
        const result = await discoverLocalHosts(
          manualHostAddress,
          abortController.signal,
        );
        if (!abortController.signal.aborted) {
          setLocalHosts(result.hosts);
          setHostScanMessage(result.message);
        }
      } catch {
        if (!abortController.signal.aborted) {
          setLocalHosts([]);
          setHostScanMessage(
            "Could not scan this Wi-Fi network. Enter the host IP manually or check the network connection.",
          );
        }
      } finally {
        if (scanAbortControllerRef.current === abortController) {
          scanAbortControllerRef.current = null;
          scanPromiseRef.current = null;
          scanningRef.current = false;
          setIsScanningHosts(false);
        }
      }
    })();
    scanPromiseRef.current = scanPromise;
    return scanPromise;
  }, [manualHostAddress]);

  const connect = useCallback(
    async (address: string, role: "host" | "join") => {
      if (connectingRef.current) return;
      connectingRef.current = true;
      setIsConnecting(true);
      if (role === "host") setIsStartingHost(true);

      try {
        if (scanningRef.current) {
          setHostScanMessage("Stopping host scan before connecting...");
          scanAbortControllerRef.current?.abort();
          await scanPromiseRef.current;
        }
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
        connectingRef.current = false;
        setIsConnecting(false);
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
    isConnecting,
    isScanningHosts,
    localHosts,
    hostScanMessage,
    refreshLocalHosts,
    hostLocalMatch,
    joinLocalMatch,
  };
}
