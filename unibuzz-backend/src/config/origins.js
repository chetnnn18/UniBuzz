const productionOrigin = "https://unibuzzlpu.vercel.app";

export function getAllowedOrigins() {
  const configured = (process.env.CLIENT_URL || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
  const defaults = process.env.NODE_ENV === "production"
    ? [productionOrigin]
    : ["http://localhost:5173"];
  return [...new Set([...defaults, ...configured])];
}
