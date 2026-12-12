import { io } from "socket.io-client";

import { getMultiplayerServerUrl } from "@/services/multiplayer-config";
import type {
  MultiplayerMessageEvent,
  MultiplayerSocket,
} from "@/services/multiplayer-socket.types";

export function createMultiplayerSocket(): MultiplayerSocket {
  const serverUrl = getMultiplayerServerUrl();
  let readyState = 0;
  let isClosed = false;
  let disconnectSocket = () => {};
  const adapter: MultiplayerSocket = {
    get readyState() {
      return readyState;
    },
    onopen: null,
    onmessage: null,
    onerror: null,
    onclose: null,
    send(data: string) {
      if (readyState === 1) socket.send(data);
    },
    sendVolatile(data: string) {
      if (readyState === 1) socket.volatile.emit("message", data);
    },
    close() {
      isClosed = true;
      readyState = 3;
      disconnectSocket();
    },
  };

  if (!serverUrl) {
    void Promise.resolve().then(() => {
      if (isClosed) return;
      readyState = 3;
      const message =
        "Online multiplayer is not configured. Set EXPO_PUBLIC_MULTIPLAYER_SERVER_URL to the deployed server URL.";
      adapter.onerror?.({ message });
      adapter.onclose?.();
    });
    return adapter;
  }

  const socket = io(serverUrl, {
    autoConnect: false,
    reconnection: false,
    timeout: 60000,
    transports: ["websocket"],
  });
  disconnectSocket = () => socket.disconnect();
  socket.on("connect", () => {
    if (isClosed) return;
    readyState = 1;
    adapter.onopen?.();
  });
  socket.on("message", (data: unknown) => {
    if (isClosed) return;
    const message = typeof data === "string" ? data : JSON.stringify(data);
    const event: MultiplayerMessageEvent = { data: message };
    adapter.onmessage?.(event);
  });
  socket.on("connect_error", (error: Error) => {
    if (isClosed) return;
    readyState = 3;
    adapter.onerror?.({ message: error.message });
    adapter.onclose?.();
  });
  socket.on("disconnect", (reason: string) => {
    if (isClosed) return;
    const wasConnected = readyState === 1;
    readyState = 3;
    if (wasConnected && !isClosed) {
      adapter.onerror?.({ message: reason });
      adapter.onclose?.();
    }
  });

  socket.connect();
  return adapter;
}
