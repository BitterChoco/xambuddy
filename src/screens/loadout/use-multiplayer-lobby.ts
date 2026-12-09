import {
  connectToMultiplayerLobby,
  type MultiplayerLobbyParams,
} from "@/screens/loadout/loadout-controller";
import { router } from "expo-router";
import { useCallback, useRef, useState } from "react";

type MultiplayerView = "choice" | "host" | "join";

export function useMultiplayerLobby(
  getLobbyParams: () => MultiplayerLobbyParams,
) {
  const [multiplayerView, setMultiplayerView] =
    useState<MultiplayerView>("choice");
  const [roomCode, setRoomCode] = useState("");
  const [isStartingHost, setIsStartingHost] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const connectingRef = useRef(false);

  const connect = useCallback(
    async (code: string, role: "host" | "join") => {
      if (connectingRef.current) return;
      connectingRef.current = true;
      setIsConnecting(true);
      setStatusMessage("");
      if (role === "host") setIsStartingHost(true);

      try {
        const result = await connectToMultiplayerLobby(
          code,
          role,
          getLobbyParams(),
        );
        setStatusMessage(result.message);
        if (result.href) router.push(result.href);
      } catch (error) {
        console.error("Could not start online multiplayer.", error);
        setStatusMessage(
          role === "host"
            ? "Could not create a room. Check your connection and try again."
            : "Could not join the room. Check the code and try again.",
        );
      } finally {
        connectingRef.current = false;
        setIsConnecting(false);
        if (role === "host") setIsStartingHost(false);
      }
    },
    [getLobbyParams],
  );

  const hostMultiplayerMatch = useCallback(
    () => void connect("", "host"),
    [connect],
  );
  const joinMultiplayerMatch = useCallback(
    (code: string) => void connect(code, "join"),
    [connect],
  );

  return {
    multiplayerView,
    setMultiplayerView,
    roomCode,
    setRoomCode,
    isStartingHost,
    isConnecting,
    statusMessage,
    hostMultiplayerMatch,
    joinMultiplayerMatch,
  };
}
