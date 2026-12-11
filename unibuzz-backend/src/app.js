import express from "express";
import path from "node:path";
import cors from "cors";
import morgan from "morgan";
import cookieParser from "cookie-parser";

import authRoutes from "./routes/auth.routes.js";
import postRoutes from "./routes/post.routes.js";
import commentRoutes from "./routes/comment.routes.js";
import communityRoutes from "./routes/community.routes.js";
import productRoutes from "./routes/product.routes.js";
import happeningRoutes from "./routes/happening.routes.js";
import chatRoutes from "./routes/chat.routes.js";
import searchRoutes from "./routes/search.routes.js";
import userRoutes from "./routes/user.routes.js";

import { notFound, errorHandler } from "./middleware/errorHandler.js";
import { createRateLimiter } from "./middleware/rateLimiter.js";
import { getAllowedOrigins } from "./config/origins.js";
import { getDbStatus } from "./config/db.js";

const app = express();

app.disable("x-powered-by");
app.set("trust proxy", 1);

// --- Security headers ---
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  next();
});

// --- Core middleware ---
app.use(
  cors({
    origin(origin, callback) {
      // allow no-origin requests (curl, mobile apps, server-to-server)
      const allowedOrigins = getAllowedOrigins();
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: "1mb" }));
app.use((req, res, next) => {
  if (req.body === undefined) {
    req.body = {};
    return next();
  }
  if (req.body === null || typeof req.body !== "object" || Array.isArray(req.body)) {
    return res.status(400).json({ success: false, message: "Request body must be a JSON object" });
  }
  next();
});
app.use((req, res, next) => {
  const repeatedParam = Object.entries(req.query).find(([, value]) => Array.isArray(value))?.[0];
  if (repeatedParam) {
    return res.status(400).json({ success: false, message: `Query parameter '${repeatedParam}' must be provided once` });
  }
  next();
});
app.use(cookieParser());
if (process.env.NODE_ENV !== "test") {
  app.use(morgan(process.env.NODE_ENV === "production" ? "combined" : "dev"));
}

// --- Health check ---
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    service: "unibuzz-backend",
    status: "ok",
    database: getDbStatus(),
    time: new Date().toISOString(),
  });
});

// --- Rate limiting ---
const apiLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 240,
  message: "Too many requests from this IP; please slow down",
});
app.use("/api", apiLimiter);

// --- Routes ---
app.use("/api/auth", authRoutes);
app.use("/api/posts", postRoutes);
app.use("/api/comments", commentRoutes);
app.use("/api/communities", communityRoutes);
app.use("/api/marketplace", productRoutes);
app.use("/api/happenings", happeningRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/search", searchRoutes);
app.use("/api/users", userRoutes);

if (process.env.FRONTEND_DIST_DIR) {
  app.use(express.static(process.env.FRONTEND_DIST_DIR));
  app.use((req, res, next) => {
    if (
      req.method !== "GET"
      || req.path === "/api"
      || req.path.startsWith("/api/")
      || req.path === "/socket.io"
      || req.path.startsWith("/socket.io/")
    ) {
      return next();
    }

    res.sendFile(path.join(process.env.FRONTEND_DIST_DIR, "index.html"), (err) => {
      if (err) next(err);
    });
  });
}

// --- 404 + error handling (must be last) ---
app.use(notFound);
app.use(errorHandler);

export default app;
