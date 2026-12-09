import { randomInt } from "node:crypto";
import { createServer } from "node:http";
import { Server } from "socket.io";

const ROOM_CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const ROOM_CODE_LENGTH = 6;
const MAX_PLAYERS_PER_ROOM = 2;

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
            type: "room-error",
            message: "The host disconnected. Create a new room to continue.",
          }),
        );
        rooms.delete(roomCode);
        return;
      }

      room.players = room.players.filter((player) => player.id !== socket.id);
      io.to(roomCode).emit("message", JSON.stringify(getRoomState(room)));
    });
  });

  return { httpServer, io, rooms };
}
