import type { GameState } from "@/game/modes/survival/survival-types";
import type { MultiplayerSocket } from "@/services/network";
import { useEffect, useRef, useState, type MutableRefObject } from "react";

export type MultiplayerReadiness = { host: boolean; join: boolean };
export type MultiplayerConnectionStatus =
  | "connecting"
  | "connected"
  | "disconnected";
export type LobbyPlayer = {
  id: string;
  name?: string;
  role?: string;
  ready?: boolean;
  hero?: string;
  profilePicture?: string;
  profileBorder?: string;
  orbSkinId?: string;
  buddyId?: string;
  weaponId?: string;
  equippedTowerIds?: string[];
};

/** Keeps multiplayer connection, room, readiness, and latest-game references together. */
export function useSurvivalMultiplayer(
  game: GameState,
  startsInLobby: boolean,
  simulationRef?: MutableRefObject<GameState>,
) {
  const [readiness, setReadiness] = useState<MultiplayerReadiness>({
    host: true,
    join: false,
  });
  const [isLobby, setIsLobby] = useState(startsInLobby);
  const [isLobbyClosed, setIsLobbyClosed] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionStatus, setConnectionStatus] =
    useState<MultiplayerConnectionStatus>(
      startsInLobby ? "connecting" : "disconnected",
    );
  const [players, setPlayers] = useState<LobbyPlayer[]>([]);
  const readinessRef = useRef(readiness);
  const socketRef = useRef<MultiplayerSocket | null>(null);
  const fallbackGameRef = useRef(game);
  const gameRef = simulationRef ?? fallbackGameRef;

  useEffect(() => {
    readinessRef.current = readiness;
  }, [readiness]);

  useEffect(
    () => () => {
      socketRef.current?.close();
      socketRef.current = null;
    },
    [],
  );

  return {
    readiness,
    setReadiness,
    readinessRef,
    isLobby,
    setIsLobby,
    isLobbyClosed,
    setIsLobbyClosed,
    isConnected,
    setIsConnected,
    connectionStatus,
    setConnectionStatus,
    players,
    setPlayers,
    socketRef,
    gameRef,
  };
}
