import "dotenv/config";
import { createServer } from "http";
import { Server } from "socket.io";

import app from "./app.js";
import connectDB from "./config/db.js";
import initChatSocket from "./sockets/chatSocket.js";

const PORT = process.env.PORT || 5000;

async function start() {
  await connectDB();

  const httpServer = createServer(app);

  const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
    .split(",")
    .map((o) => o.trim());

  const io = new Server(httpServer, {
    cors: { origin: allowedOrigins, credentials: true },
  });

  initChatSocket(io);

  // Let REST controllers (e.g. sendMessage) emit through the same io instance
  app.set("io", io);

  httpServer.listen(PORT, () => {
    console.log(`UniBuzz API running on port ${PORT} (${process.env.NODE_ENV || "development"})`);
  });

  process.on("unhandledRejection", (err) => {
    console.error(`Unhandled rejection: ${err.message}`);
    httpServer.close(() => process.exit(1));
  });
}

start();
