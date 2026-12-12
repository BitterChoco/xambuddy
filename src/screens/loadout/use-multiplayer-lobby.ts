import {
  connectToMultiplayerLobby,
  type NearbyHostRoom,
  type MultiplayerLobbyParams,
} from "@/screens/loadout/loadout-controller";
import { createMultiplayerSocket } from "@/services/multiplayer-socket";
import type { MultiplayerSocket } from "@/services/multiplayer-socket.types";
import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";

type MultiplayerView = "choice" | "host" | "join";
const ROOM_DISCOVERY_REFRESH_MS = 5000;

function isNearbyHostRoom(room: unknown): room is NearbyHostRoom {
  if (!room || typeof room !== "object") return false;
  const candidate = room as Partial<NearbyHostRoom>;
  return (
    typeof candidate.roomCode === "string" &&
    typeof candidate.hostName === "string" &&
    typeof candidate.playerCount === "number" &&
    typeof candidate.isRunning === "boolean"
  );
}

export function useMultiplayerLobby(
  getLobbyParams: () => MultiplayerLobbyParams,
) {
  const [multiplayerView, setMultiplayerView] =
    useState<MultiplayerView>("choice");
  const [roomCode, setRoomCode] = useState("");
  const [isStartingHost, setIsStartingHost] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [nearbyRooms, setNearbyRooms] = useState<NearbyHostRoom[]>([]);
  const [isDiscoveringRooms, setIsDiscoveringRooms] = useState(false);
  const [roomDiscoveryMessage, setRoomDiscoveryMessage] = useState("");
  const connectingRef = useRef(false);
  const discoverySocketRef = useRef<MultiplayerSocket | null>(null);
  const requestDiscoveryRef = useRef<(() => void) | null>(null);

  const refreshNearbyRooms = useCallback(() => {
    const socket = discoverySocketRef.current;
    if (!socket || socket.readyState !== 1) {
      setRoomDiscoveryMessage(
        "Nearby search is not connected. You can still join with a room code.",
      );
      return;
    }
    requestDiscoveryRef.current?.();
  }, []);

  useEffect(() => {
    if (multiplayerView !== "join" || isConnecting) return;

    const socket = createMultiplayerSocket();
    discoverySocketRef.current = socket;
    let disposed = false;
    let responseTimeout: ReturnType<typeof setTimeout> | null = null;
    const requestDiscovery = () => {
      if (disposed || socket.readyState !== 1) return;
      if (responseTimeout) clearTimeout(responseTimeout);
      setIsDiscoveringRooms(true);
      responseTimeout = setTimeout(() => {
        setIsDiscoveringRooms(false);
        setRoomDiscoveryMessage(
          "Nearby discovery is unavailable. You can still join with a room code.",
        );
      }, 3000);
      socket.send(JSON.stringify({ type: "discover-rooms" }));
    };
    requestDiscoveryRef.current = requestDiscovery;

    socket.onopen = () => {
      if (disposed) return;
      setRoomDiscoveryMessage("");
      requestDiscovery();
    };
    socket.onmessage = ({ data }) => {
      if (disposed) return;
      let message: { type?: string; rooms?: unknown };
      try {
        message = JSON.parse(data) as { type?: string; rooms?: unknown };
      } catch (error) {
        console.error("Could not read nearby multiplayer rooms.", error);
        if (responseTimeout) clearTimeout(responseTimeout);
        setNearbyRooms([]);
        setRoomDiscoveryMessage("Nearby rooms could not be read.");
        setIsDiscoveringRooms(false);
        return;
      }
      if (
        message.type !== "discovered-rooms" ||
        !Array.isArray(message.rooms)
      ) {
        return;
      }
      if (responseTimeout) clearTimeout(responseTimeout);
      setNearbyRooms(message.rooms.filter(isNearbyHostRoom));
      setRoomDiscoveryMessage("");
      setIsDiscoveringRooms(false);
    };
    socket.onerror = () => {
      if (disposed) return;
      if (responseTimeout) clearTimeout(responseTimeout);
      setNearbyRooms([]);
      setRoomDiscoveryMessage(
        "Nearby search is unavailable. You can still join with a room code.",
      );
      setIsDiscoveringRooms(false);
    };
    socket.onclose = () => {
      if (disposed) return;
      if (responseTimeout) clearTimeout(responseTimeout);
      setNearbyRooms([]);
      setRoomDiscoveryMessage(
        "Nearby search disconnected. You can still join with a room code.",
      );
      setIsDiscoveringRooms(false);
    };

    const refreshInterval = setInterval(
      requestDiscovery,
      ROOM_DISCOVERY_REFRESH_MS,
    );
    return () => {
      disposed = true;
      clearInterval(refreshInterval);
      if (responseTimeout) clearTimeout(responseTimeout);
      socket.close();
      if (discoverySocketRef.current === socket) {
        discoverySocketRef.current = null;
      }
      if (requestDiscoveryRef.current === requestDiscovery) {
        requestDiscoveryRef.current = null;
      }
    };
  }, [isConnecting, multiplayerView]);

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
    nearbyRooms,
    isDiscoveringRooms,
    roomDiscoveryMessage,
    refreshNearbyRooms,
    hostMultiplayerMatch,
    joinMultiplayerMatch,
  };
}
