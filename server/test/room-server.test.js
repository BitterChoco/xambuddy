import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";
import { io as createClient } from "socket.io-client";
import { createMultiplayerServer } from "../src/room-server.js";

function waitForMessage(socket, predicate) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      socket.off("message", onMessage);
      reject(new Error("Timed out waiting for server message."));
    }, 3000);
    const onMessage = (rawMessage) => {
      const message =
        typeof rawMessage === "string" ? JSON.parse(rawMessage) : rawMessage;
      if (!predicate(message)) return;
      clearTimeout(timeout);
      socket.off("message", onMessage);
      resolve(message);
    };
    socket.on("message", onMessage);
  });
}

test("host codes admit one guest and close the lobby when the host leaves", async () => {
  const { httpServer, io } = createMultiplayerServer();
  httpServer.listen(0, "127.0.0.1");
  await once(httpServer, "listening");
  const address = httpServer.address();
  assert.ok(address && typeof address === "object");
  const url = `http://127.0.0.1:${address.port}`;
  const clients = [];

  const connectClient = async () => {
    const socket = createClient(url, {
      transports: ["websocket"],
      reconnection: false,
    });
    clients.push(socket);
    await once(socket, "connect");
    return socket;
  };

  try {
    const host = await connectClient();
    const hostAccepted = waitForMessage(
      host,
      (message) => message.type === "host-accepted",
    );
    host.send(JSON.stringify({ type: "register", role: "host" }));
    const { roomCode } = await hostAccepted;
    assert.match(roomCode, /^[2-9A-HJ-NP-Z]{6}$/);

    const guest = await connectClient();
    const joinAccepted = waitForMessage(
      guest,
      (message) => message.type === "join-accepted",
    );
    guest.send(
      JSON.stringify({
        type: "register",
        role: "join",
        roomCode: roomCode.toLowerCase(),
      }),
    );
    assert.equal((await joinAccepted).roomCode, roomCode);

    const syncedState = waitForMessage(
      guest,
      (message) => message.type === "remote-sync",
    );
    host.send(
      JSON.stringify({
        type: "sync",
        payload: { wave: 2 },
      }),
    );
    assert.deepEqual((await syncedState).payload, { wave: 2 });

    const remoteInput = waitForMessage(
      host,
      (message) => message.type === "remote-input",
    );
    guest.send(
      JSON.stringify({
        type: "input",
        input: { movement: { x: 1, y: 0 } },
      }),
    );
    assert.deepEqual((await remoteInput).input, {
      movement: { x: 1, y: 0 },
    });

    const rejectedGuest = await connectClient();
    const rejection = waitForMessage(
      rejectedGuest,
      (message) => message.type === "room-error",
    );
    rejectedGuest.send(
      JSON.stringify({ type: "register", role: "join", roomCode: "XXXXXX" }),
    );
    assert.match((await rejection).message, /Room code not found/);

    const lobbyClosed = waitForMessage(
      guest,
      (message) => message.type === "lobby-closed",
    );
    host.disconnect();
    assert.equal((await lobbyClosed).type, "lobby-closed");
  } finally {
    for (const client of clients) client.disconnect();
    await new Promise((resolve) => io.close(resolve));
  }
});

test("movement updates are role-bound, validated, and broadcast compactly", async () => {
  const { httpServer, io, rooms } = createMultiplayerServer();
  httpServer.listen(0, "127.0.0.1");
  await once(httpServer, "listening");
  const address = httpServer.address();
  assert.ok(address && typeof address === "object");
  const url = `http://127.0.0.1:${address.port}`;
  const clients = [];

  const connectClient = async () => {
    const socket = createClient(url, {
      transports: ["websocket"],
      reconnection: false,
    });
    clients.push(socket);
    await once(socket, "connect");
    return socket;
  };

  try {
    const host = await connectClient();
    const hostAccepted = waitForMessage(
      host,
      (message) => message.type === "host-accepted",
    );
    host.send(JSON.stringify({ type: "register", role: "host" }));
    const { roomCode } = await hostAccepted;

    const guest = await connectClient();
    const joinAccepted = waitForMessage(
      guest,
      (message) => message.type === "join-accepted",
    );
    guest.send(
      JSON.stringify({ type: "register", role: "join", roomCode }),
    );
    await joinAccepted;

    const receivedMovement = waitForMessage(
      host,
      (message) => message.type === "player-movement",
    );
    guest.send(
      JSON.stringify({
        type: "player-movement",
        playerId: "host",
        x: 320,
        y: 180,
        velocityX: 0,
        velocityY: 0,
        direction: { x: 1, y: 0 },
        moving: false,
      }),
    );
    guest.send(
      JSON.stringify({
        type: "player-movement",
        playerId: "join",
        x: 700,
        y: 180,
        velocityX: 0,
        velocityY: 0,
        direction: { x: 1, y: 0 },
        moving: false,
      }),
    );
    guest.send(
      JSON.stringify({
        type: "player-movement",
        playerId: "join",
        x: 320,
        y: 180,
        velocityX: 1001,
        velocityY: 0,
        direction: { x: 1, y: 0 },
        moving: true,
      }),
    );
    guest.send(
      JSON.stringify({
        type: "player-movement",
        playerId: "join",
        x: 320,
        y: 180,
        velocityX: 0,
        velocityY: 0,
        direction: { x: 1, y: 0 },
        moving: false,
      }),
    );

    const movement = await receivedMovement;
    assert.deepEqual(movement, {
      type: "player-movement",
      playerId: "join",
      x: 320,
      y: 180,
      velocityX: 0,
      velocityY: 0,
      direction: { x: 1, y: 0 },
      moving: false,
    });
    assert.deepEqual(
      Object.keys(rooms.get(roomCode).movementStates.join).sort(),
      [
        "direction",
        "moving",
        "playerId",
        "receivedAt",
        "velocityX",
        "velocityY",
        "x",
        "y",
      ].sort(),
    );

    const nextMovement = waitForMessage(
      host,
      (message) => message.type === "player-movement",
    );
    await new Promise((resolve) => setTimeout(resolve, 50));
    guest.send(
      JSON.stringify({
        type: "player-movement",
        playerId: "join",
        x: 500,
        y: 180,
        velocityX: 0,
        velocityY: 0,
        direction: { x: 1, y: 0 },
        moving: false,
      }),
    );
    guest.send(
      JSON.stringify({
        type: "player-movement",
        playerId: "join",
        x: 321,
        y: 180,
        velocityX: 0,
        velocityY: 0,
        direction: { x: 1, y: 0 },
        moving: false,
      }),
    );
    assert.equal((await nextMovement).x, 321);

    const closelySpacedMovement = waitForMessage(
      host,
      (message) => message.type === "player-movement",
    );
    await new Promise((resolve) => setTimeout(resolve, 30));
    guest.send(
      JSON.stringify({
        type: "player-movement",
        playerId: "join",
        x: 322,
        y: 180,
        velocityX: 0,
        velocityY: 0,
        direction: { x: 1, y: 0 },
        moving: false,
      }),
    );
    assert.equal((await closelySpacedMovement).x, 322);

    const movingUpdate = waitForMessage(
      host,
      (message) => message.type === "player-movement",
    );
    await new Promise((resolve) => setTimeout(resolve, 30));
    guest.send(
      JSON.stringify({
        type: "player-movement",
        playerId: "join",
        x: 328,
        y: 180,
        velocityX: 200,
        velocityY: 0,
        direction: { x: 1, y: 0 },
        moving: true,
      }),
    );
    assert.equal((await movingUpdate).moving, true);
  } finally {
    for (const client of clients) client.disconnect();
    await new Promise((resolve) => io.close(resolve));
  }
});

test("room discovery lists only available hosts on the same network", async () => {
  const { httpServer, io } = createMultiplayerServer();
  httpServer.listen(0, "127.0.0.1");
  await once(httpServer, "listening");
  const address = httpServer.address();
  assert.ok(address && typeof address === "object");
  const url = `http://127.0.0.1:${address.port}`;
  const clients = [];

  const connectClient = async (networkAddress) => {
    const socket = createClient(url, {
      transports: ["websocket"],
      reconnection: false,
      extraHeaders: { "x-forwarded-for": networkAddress },
    });
    clients.push(socket);
    await once(socket, "connect");
    return socket;
  };

  try {
    const host = await connectClient("192.0.2.10, 203.0.113.8");
    const hostAccepted = waitForMessage(
      host,
      (message) => message.type === "host-accepted",
    );
    host.send(
      JSON.stringify({
        type: "register",
        role: "host",
        name: "Nearby Host",
      }),
    );
    const { roomCode } = await hostAccepted;

    const nearbyClient = await connectClient("203.0.113.8");
    const nearbyRooms = waitForMessage(
      nearbyClient,
      (message) => message.type === "discovered-rooms",
    );
    nearbyClient.send(JSON.stringify({ type: "discover-rooms" }));
    assert.deepEqual((await nearbyRooms).rooms, [
      {
        roomCode,
        hostName: "Nearby Host",
        playerCount: 1,
        isRunning: false,
      },
    ]);

    const otherNetworkClient = await connectClient("203.0.113.9");
    const otherNetworkRooms = waitForMessage(
      otherNetworkClient,
      (message) => message.type === "discovered-rooms",
    );
    otherNetworkClient.send(JSON.stringify({ type: "discover-rooms" }));
    assert.deepEqual((await otherNetworkRooms).rooms, []);
  } finally {
    for (const client of clients) client.disconnect();
    await new Promise((resolve) => io.close(resolve));
  }
});

test("room discovery matches different private IPv4 addresses on the same Wi-Fi subnet", async () => {
  const { httpServer, io } = createMultiplayerServer();
  httpServer.listen(0, "127.0.0.1");
  await once(httpServer, "listening");
  const address = httpServer.address();
  assert.ok(address && typeof address === "object");
  const url = `http://127.0.0.1:${address.port}`;
  const clients = [];

  const connectClient = async (networkAddress) => {
    const socket = createClient(url, {
      transports: ["websocket"],
      reconnection: false,
      extraHeaders: { "x-forwarded-for": networkAddress },
    });
    clients.push(socket);
    await once(socket, "connect");
    return socket;
  };

  try {
    const host = await connectClient("192.168.1.20");
    const hostAccepted = waitForMessage(
      host,
      (message) => message.type === "host-accepted",
    );
    host.send(
      JSON.stringify({
        type: "register",
        role: "host",
        name: "Wi-Fi Host",
      }),
    );
    const { roomCode } = await hostAccepted;

    const nearbyClient = await connectClient("192.168.1.42");
    const nearbyRooms = waitForMessage(
      nearbyClient,
      (message) => message.type === "discovered-rooms",
    );
    nearbyClient.send(JSON.stringify({ type: "discover-rooms" }));
    assert.deepEqual((await nearbyRooms).rooms, [
      {
        roomCode,
        hostName: "Wi-Fi Host",
        playerCount: 1,
        isRunning: false,
      },
    ]);

    const otherSubnetClient = await connectClient("192.168.2.42");
    const otherSubnetRooms = waitForMessage(
      otherSubnetClient,
      (message) => message.type === "discovered-rooms",
    );
    otherSubnetClient.send(JSON.stringify({ type: "discover-rooms" }));
    assert.deepEqual((await otherSubnetRooms).rooms, []);
  } finally {
    for (const client of clients) client.disconnect();
    await new Promise((resolve) => io.close(resolve));
  }
});
