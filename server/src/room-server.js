import { randomInt } from "node:crypto";
import { createServer } from "node:http";
import { Server } from "socket.io";

const ROOM_CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const ROOM_CODE_LENGTH = 6;
const MAX_PLAYERS_PER_ROOM = 2;
// Keep these server-side bounds aligned with survival-config and enemy-system.
const PLAYER_RADIUS = 18;
const ARENA_WIDTH = 640;
const ARENA_HEIGHT = 360;
const ARENA_FENCE_PADDING = 48;
const MAX_MOVEMENT_SPEED = 900;
const MOVEMENT_STEP_GRACE = 24;
const MIN_MOVEMENT_INTERVAL_MS = 20;
const MOVEMENT_WARNING_INTERVAL_MS = 5000;

function createRoomCode(rooms) {
  let roomCode = "";
  do {
    roomCode = Array.from({ length: ROOM_CODE_LENGTH }, () =>
      ROOM_CODE_ALPHABET[randomInt(ROOM_CODE_ALPHABET.length)],
    ).join("");
  } while (rooms.has(roomCode));
  return roomCode;
}

function parseMessage(rawMessage) {
  const message =
    typeof rawMessage === "string" ? JSON.parse(rawMessage) : rawMessage;
  if (!message || typeof message !== "object" || Array.isArray(message)) {
    throw new Error("Invalid message");
  }
  return message;
}

function sendMessage(socket, message) {
  socket.emit("message", JSON.stringify(message));
}

// Keep accepted positions bounded and role-owned before relaying them as the remote target.
function validateMovement(message, playerId, previousState, receivedAt) {
  const { x, y, velocityX, velocityY, direction, moving } = message;
  if (
    message.playerId !== playerId ||
    ![x, y, velocityX, velocityY].every(Number.isFinite) ||
    !direction ||
    typeof direction !== "object" ||
    !Number.isFinite(direction.x) ||
    !Number.isFinite(direction.y) ||
    typeof moving !== "boolean"
  ) {
    return null;
  }

  const minX = ARENA_FENCE_PADDING + PLAYER_RADIUS;
  const maxX = ARENA_WIDTH - minX;
  const minY = ARENA_FENCE_PADDING + PLAYER_RADIUS;
  const maxY = ARENA_HEIGHT - minY;
  if (x < minX || x > maxX || y < minY || y > maxY) return null;
  if (Math.hypot(velocityX, velocityY) > MAX_MOVEMENT_SPEED) return null;

  const directionLength = Math.hypot(direction.x, direction.y);
  if (
    directionLength > 1.1 ||
    (moving && (directionLength < 0.9 || directionLength > 1.1))
  ) {
    return null;
  }

  if (previousState) {
    const elapsedMilliseconds = receivedAt - previousState.receivedAt;
    if (elapsedMilliseconds < MIN_MOVEMENT_INTERVAL_MS) return null;
    const elapsedSeconds = Math.max(
      0,
      Math.min(1, elapsedMilliseconds / 1000),
    );
    const allowedDistance =
      MAX_MOVEMENT_SPEED * elapsedSeconds + MOVEMENT_STEP_GRACE;
    if (Math.hypot(x - previousState.x, y - previousState.y) > allowedDistance) {
      return null;
    }
  }

  return {
    playerId,
    x,
    y,
    velocityX,
    velocityY,
    direction: { x: direction.x, y: direction.y },
    moving,
    receivedAt,
  };
}

function warnRejectedMovement(socket) {
  const now = Date.now();
  if (
    now - (socket.data.lastMovementWarningAt ?? 0) <
    MOVEMENT_WARNING_INTERVAL_MS
  ) {
    return;
  }
  socket.data.lastMovementWarningAt = now;
  console.warn(`Rejected invalid movement update from ${socket.id}.`);
}

function makePlayer(message, role, socketId) {
  return {
    id: socketId,
    name:
      typeof message.name === "string" && message.name.trim()
        ? message.name.trim().slice(0, 24)
        : role === "host"
          ? "Player 1"
          : "Player 2",
    role,
    hero: typeof message.hero === "string" ? message.hero : "dog",
    skinId: typeof message.skinId === "string" ? message.skinId : "",
    skinColor:
      typeof message.skinColor === "string" ? message.skinColor : "#7dd3fc",
    profilePicture:
      typeof message.profilePicture === "string"
        ? message.profilePicture
        : "dog",
    profileBorder:
      typeof message.profileBorder === "string" ? message.profileBorder : "none",
    orbEquipped: message.orbEquipped === true,
    orbSkinId: typeof message.orbSkinId === "string" ? message.orbSkinId : "orb_1",
    buddyId: typeof message.buddyId === "string" ? message.buddyId : "",
    weaponId:
      typeof message.weaponId === "string" ? message.weaponId : "pistol-xr",
    equippedTowerIds: Array.isArray(message.equippedTowerIds)
      ? message.equippedTowerIds
          .filter((towerId) => typeof towerId === "string")
          .slice(0, 2)
      : [],
    ready: role === "host",
  };
}

function getRoomState(room) {
  return {
    type: "room-state",
    room: {
      id: room.code,
      host: room.host,
      players: room.players,
      gameState: room.gameState,
    },
  };
}

function getClientNetworkAddress(socket) {
  const forwardedFor = socket.handshake.headers["x-forwarded-for"];
  const forwardedAddress =
    typeof forwardedFor === "string"
      ? forwardedFor.split(",").pop()
      : Array.isArray(forwardedFor)
        ? forwardedFor.join(",").split(",").pop()
        : "";
  const address =
    (forwardedAddress || "").trim() || socket.handshake.address || "";
  return address.trim().replace(/^::ffff:/i, "").toLowerCase();
}

function getDiscoveryNetworkKey(address) {
  const octets = address.split(".").map(Number);
  if (
    octets.length === 4 &&
    octets.every((octet) => Number.isInteger(octet) && octet >= 0 && octet <= 255)
  ) {
    const [first, second, third] = octets;
    const isPrivateAddress =
      first === 10 ||
      (first === 172 && second >= 16 && second <= 31) ||
      (first === 192 && second === 168) ||
      (first === 169 && second === 254);
    if (isPrivateAddress) {
      // Private IPv4 peers on a typical Wi-Fi LAN have different host addresses within one /24.
      return `ipv4-subnet:${first}.${second}.${third}`;
    }
  }
  return `address:${address}`;
}

export function createMultiplayerServer() {
  const rooms = new Map();
  const httpServer = createServer((request, response) => {
    if (request.url === "/health") {
      response.writeHead(200, { "Content-Type": "application/json" });
      response.end(
        JSON.stringify({ status: "online", rooms: rooms.size }),
      );
      return;
    }

    response.writeHead(404, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ error: "Not found" }));
  });
  const io = new Server(httpServer, {
    cors: { origin: "*" },
    maxHttpBufferSize: 1_000_000,
  });

  io.on("connection", (socket) => {
    const networkAddress = getDiscoveryNetworkKey(
      getClientNetworkAddress(socket),
    );
    const rejectRoomAction = (message) => {
      sendMessage(socket, { type: "room-error", message });
    };

    socket.on("message", (rawMessage) => {
      let message;
      try {
        message = parseMessage(rawMessage);
      } catch {
        rejectRoomAction("The server received an invalid message.");
        return;
      }

      if (message.type === "discover-rooms") {
        const now = Date.now();
        if (now - (socket.data.lastRoomDiscoveryAt ?? 0) < 1000) return;
        socket.data.lastRoomDiscoveryAt = now;
        const discoveredRooms = networkAddress
          ? Array.from(rooms.values())
              .filter(
                (room) =>
                  room.networkAddress === networkAddress &&
                  room.players.length < MAX_PLAYERS_PER_ROOM,
              )
              .map((room) => ({
                roomCode: room.code,
                hostName: room.host.name,
                playerCount: room.players.length,
                isRunning: room.gameState?.isRunning === true,
              }))
          : [];
        sendMessage(socket, {
          type: "discovered-rooms",
          rooms: discoveredRooms,
        });
        return;
      }

      if (message.type === "register") {
        if (socket.data.roomCode) {
          rejectRoomAction("This connection is already in a room.");
          return;
        }

        if (message.role === "host") {
          const roomCode = createRoomCode(rooms);
          const host = makePlayer(message, "host", socket.id);
          const room = {
            code: roomCode,
            host,
            players: [host],
            gameState: null,
            movementStates: { host: null, join: null },
            networkAddress,
          };
          rooms.set(roomCode, room);
          socket.data.roomCode = roomCode;
          socket.data.role = "host";
          void socket.join(roomCode);
          sendMessage(socket, {
            type: "host-accepted",
            roomId: roomCode,
            roomCode,
          });
          sendMessage(socket, getRoomState(room));
          return;
        }

        if (message.role !== "join") {
          rejectRoomAction("Choose whether to host or join a room.");
          return;
        }

        const roomCode =
          typeof message.roomCode === "string"
            ? message.roomCode.trim().toUpperCase()
            : "";
        const room = rooms.get(roomCode);
        if (!room) {
          rejectRoomAction("Room code not found. Check the code and try again.");
          return;
        }
        if (room.players.length >= MAX_PLAYERS_PER_ROOM) {
          rejectRoomAction("This room is full.");
          return;
        }

        const guest = makePlayer(message, "guest", socket.id);
        room.players.push(guest);
        socket.data.roomCode = roomCode;
        socket.data.role = "guest";
        void socket.join(roomCode);
        sendMessage(socket, {
          type: "join-accepted",
          roomId: roomCode,
          roomCode,
          host: room.host,
          players: room.players,
        });
        io.to(roomCode).emit("message", JSON.stringify(getRoomState(room)));
        return;
      }

      const roomCode = socket.data.roomCode;
      const role = socket.data.role;
      const room = roomCode ? rooms.get(roomCode) : undefined;
      if (!room || !role) return;

      if (message.type === "player-movement") {
        const playerId = role === "host" ? "host" : "join";
        const receivedAt = Date.now();
        const movement = validateMovement(
          message,
          playerId,
          room.movementStates[playerId],
          receivedAt,
        );
        if (!movement) {
          warnRejectedMovement(socket);
          return;
        }

        room.movementStates[playerId] = movement;
        const { receivedAt: _receivedAt, ...playerState } = movement;
        socket.to(roomCode).emit(
          "message",
          JSON.stringify({ type: "player-movement", ...playerState }),
        );
        return;
      }

      if (message.type === "profile-update") {
        const player = room.players.find((entry) => entry.id === socket.id);
        if (!player) return;
        if (typeof message.weaponId === "string") {
          player.weaponId = message.weaponId;
        }
        if (Array.isArray(message.equippedTowerIds)) {
          player.equippedTowerIds = message.equippedTowerIds
            .filter((towerId) => typeof towerId === "string")
            .slice(0, 2);
        }
        if (role === "host") room.host = player;
        io.to(roomCode).emit("message", JSON.stringify(getRoomState(room)));
        return;
      }

      if (message.type === "ready") {
        room.players = room.players.map((player) =>
          player.id === socket.id
            ? { ...player, ready: message.ready === true }
            : player,
        );
        if (role === "host") {
          room.host =
            room.players.find((player) => player.id === socket.id) ?? room.host;
        }
        io.to(roomCode).emit("message", JSON.stringify(getRoomState(room)));
        return;
      }

      if (message.type === "command") {
        socket.to(roomCode).emit(
          "message",
          JSON.stringify({
            type: "room-command",
            action: message.action,
            powerUpId:
              typeof message.powerUpId === "string"
                ? message.powerUpId
                : undefined,
            source: socket.id,
          }),
        );
        return;
      }

      if (message.type === "input" && role === "guest") {
        io.to(room.host.id).emit(
          "message",
          JSON.stringify({
            type: "remote-input",
            sourceRole: "guest",
            input: message.input,
          }),
        );
        return;
      }

      if (message.type === "action" && role === "guest") {
        io.to(room.host.id).emit(
          "message",
          JSON.stringify({
            type: "player-action",
            sourceRole: "guest",
            action: message.action,
            direction: message.direction,
            grenadeRange: message.grenadeRange,
            towerSlot: message.towerSlot,
          }),
        );
        return;
      }

      if (message.type === "sync" && role === "host") {
        room.gameState = message.payload ?? room.gameState;
        socket.to(roomCode).emit(
          "message",
          JSON.stringify({
            type: "remote-sync",
            payload: room.gameState,
          }),
        );
      }
    });

    socket.on("disconnect", () => {
      const roomCode = socket.data.roomCode;
      const role = socket.data.role;
      const room = roomCode ? rooms.get(roomCode) : undefined;
      if (!room || !role) return;

      if (role === "host") {
        socket.to(roomCode).emit(
          "message",
          JSON.stringify({
            type: "lobby-closed",
          }),
        );
        rooms.delete(roomCode);
        return;
      }

      room.players = room.players.filter((player) => player.id !== socket.id);
      room.movementStates.join = null;
      io.to(roomCode).emit("message", JSON.stringify(getRoomState(room)));
    });
  });

  return { httpServer, io, rooms };
}
