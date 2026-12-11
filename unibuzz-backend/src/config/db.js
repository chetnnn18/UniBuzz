import mongoose from "mongoose";
import User from "../models/User.js";
import { validateMongoUri } from "./env.js";

let listenersRegistered = false;

function registerConnectionListeners() {
  if (listenersRegistered) return;
  listenersRegistered = true;

  mongoose.connection.on("error", (err) => {
    console.error(`MongoDB runtime error (${err?.name || "Error"}): ${err?.message || "Connection error"}`);
  });
  mongoose.connection.on("disconnected", () => {
    console.warn("MongoDB disconnected. Waiting for driver reconnect...");
  });
  mongoose.connection.on("reconnected", () => {
    console.log("MongoDB reconnected.");
  });
}

export function getDbStatus() {
  switch (mongoose.connection.readyState) {
    case 1:
      return "connected";
    case 2:
      return "connecting";
    case 3:
      return "disconnecting";
    default:
      return "disconnected";
  }
}

export default async function connectDB() {
  const uri = validateMongoUri(process.env.MONGO_URI);

  registerConnectionListeners();

  try {
    mongoose.set("strictQuery", true);
    // Allow dual-stack (IPv4/IPv6) resolution so NAT64/IPv6 networks reach Atlas cleanly.
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
    });
    await User.collection.createIndex(
      { collegeRegistrationNumber: 1 },
      {
        unique: true,
        partialFilterExpression: { collegeRegistrationNumber: { $type: "string" } },
        name: "collegeRegistrationNumber_1",
      }
    );
    console.log(`MongoDB connected: host=${conn.connection.host}, database=${conn.connection.name}`);
  } catch (err) {
    // Do not print the connection URI: MongoDB errors can include sensitive details.
    const errorCodes = new Set();
    const collectCode = (error) => {
      for (let current = error; current; current = current.cause) {
        if (current.code && /^[A-Z0-9_]+$/.test(current.code)) errorCodes.add(current.code);
      }
    };

    collectCode(err);
    for (const server of err.reason?.servers?.values?.() || []) {
      collectCode(server.error);
    }

    const detail = [...errorCodes].join(", ");
    console.error(
      `MongoDB connection or index initialization failed (${err.name || "Error"}${detail ? `; ${detail}` : ""}). Check Atlas IP Access List, URL-encoded credentials, DNS SRV resolution, and network/firewall settings.`
    );
    throw err;
  }
}
