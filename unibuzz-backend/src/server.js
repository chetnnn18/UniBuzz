import "dotenv/config";
import { createServer } from "http";
import { Server } from "socket.io";
import mongoose from "mongoose";

import app from "./app.js";
import connectDB from "./config/db.js";
import { validateEnv } from "./config/env.js";
import initChatSocket from "./sockets/chatSocket.js";
import { getAllowedOrigins } from "./config/origins.js";

const PORT = Number(process.env.PORT) || 5000;

async function start() {
  validateEnv();
  await connectDB();

  const httpServer = createServer(app);

  const io = new Server(httpServer, {
    cors: {
      origin(origin, callback) {
        const allowedOrigins = getAllowedOrigins();
        if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
        callback(new Error(`CORS blocked for origin: ${origin}`));
      },
      credentials: true,
    },
  });

  initChatSocket(io);

  // Let REST controllers (e.g. sendMessage) emit through the same io instance
  app.set("io", io);

  await new Promise((resolve, reject) => {
    httpServer.once("error", reject);
    httpServer.listen(PORT, "0.0.0.0", () => {
      httpServer.off("error", reject);
      console.log(`UniBuzz API running on http://0.0.0.0:${PORT} (${process.env.NODE_ENV || "development"})`);
      resolve();
    });
  });

  let shuttingDown = false;
  const shutdown = (signal, exitCode = 0) => {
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
          process.exit(exitCode);
        }
      });
    });
    setTimeout(() => process.exit(exitCode || 1), 10000).unref();
  };

  process.on("SIGINT", () => shutdown("SIGINT", 0));
  process.on("SIGTERM", () => shutdown("SIGTERM", 0));

  process.on("unhandledRejection", (reason) => {
    console.error(`Unhandled backend rejection (${reason?.name || "Error"}); shutting down the server.`);
    shutdown("unhandledRejection", 1);
  });
}

start().catch((err) => {
  const safeMessage = err?.message ? err.message.replace(/\/\/[^@]+@/g, "//***:***@") : "Startup error";
  console.error(`UniBuzz startup failed (${err?.name || "Error"}): ${safeMessage}`);
  process.exit(1);
});
