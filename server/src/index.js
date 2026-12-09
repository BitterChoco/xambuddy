import { createMultiplayerServer } from "./room-server.js";

const port = Number(process.env.PORT ?? 10000);
const { httpServer } = createMultiplayerServer();

httpServer.listen(port, "0.0.0.0", () => {
  console.log(`Wild Paw multiplayer server listening on port ${port}`);
});
