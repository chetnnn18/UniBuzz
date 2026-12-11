/**
 * Validates MongoDB URI structure without ever exposing credentials in errors or logs.
 */
export function validateMongoUri(uri) {
  if (typeof uri !== "string" || !uri.trim()) {
    throw new Error("MONGO_URI is not configured.");
  }

  const trimmed = uri.trim();
  if (!trimmed.startsWith("mongodb://") && !trimmed.startsWith("mongodb+srv://")) {
    throw new Error("MONGO_URI must start with 'mongodb://' or 'mongodb+srv://'.");
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error(
      "MONGO_URI is malformed. If your database username or password contains special characters (@, :, /, ?, #, $, %), URL-encode them first."
    );
  }

  if (!parsed.hostname || parsed.hostname.startsWith("$") || !parsed.hostname.includes(".")) {
    if (parsed.hostname !== "localhost") {
      throw new Error(
        "MONGO_URI has an invalid cluster hostname. If your password contains '@', encode it as '%40' so it is not parsed as part of the host."
      );
    }
  }

  return trimmed;
}

/**
 * Validates required runtime environment variables at server startup.
 */
export function validateEnv() {
  validateMongoUri(process.env.MONGO_URI);

  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret || jwtSecret.length < 32) {
    throw new Error("JWT_SECRET must be set and contain at least 32 characters.");
  }
  if (jwtSecret.startsWith("replace_this_with")) {
    throw new Error("JWT_SECRET is still using the example placeholder value. Set a strong random secret.");
  }

  if (process.env.PORT !== undefined && process.env.PORT !== "") {
    const portNumber = Number(process.env.PORT);
    if (!Number.isInteger(portNumber) || portNumber < 1 || portNumber > 65535) {
      throw new Error("PORT must be a valid TCP port number between 1 and 65535.");
    }
  }

  if (process.env.NODE_ENV === "production" && !process.env.CLIENT_URL?.trim()) {
    console.warn("CLIENT_URL is not set in production; only the default production origin will be allowed by CORS.");
  }
}
