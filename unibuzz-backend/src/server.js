import "dotenv/config";
import { createServer } from "http";
import { Server } from "socket.io";
import mongoose from "mongoose";

import app from "./app.js";
import connectDB from "./config/db.js";
import initChatSocket from "./sockets/chatSocket.js";
import { getAllowedOrigins } from "./config/origins.js";

const PORT = process.env.PORT || 5000;

async function start() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET must contain at least 32 characters");
  }
  await connectDB();

  const httpServer = createServer(app);

  const allowedOrigins = getAllowedOrigins();

  const io = new Server(httpServer, {
    cors: { origin: allowedOrigins, credentials: true },
  });

  initChatSocket(io);

  // Let REST controllers (e.g. sendMessage) emit through the same io instance
  app.set("io", io);

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`UniBuzz API running on port ${PORT} (${process.env.NODE_ENV || "development"})`);
  });

  let shuttingDown = false;
  const shutdown = (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`Received ${signal}; shutting down UniBuzz gracefully...`);
    io.close(() => {
      httpServer.close(async () => {
        try {
          if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect();
          }
        } finally {
          process.exit(0);
        }
      });
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));

  process.on("unhandledRejection", () => {
    console.error("Unhandled backend rejection; shutting down the server.");
    httpServer.close(() => process.exit(1));
  });
}

start().catch((err) => {
  console.error(`UniBuzz startup failed (${err.name || "Error"}). Configure MONGO_URI and JWT_SECRET.`);
  process.exitCode = 1;
});
