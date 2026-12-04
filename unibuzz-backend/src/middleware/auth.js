import jwt from "jsonwebtoken";
import asyncHandler from "express-async-handler";
import User from "../models/User.js";

function readToken(req) {
  const header = req.headers.authorization;
  if (header?.startsWith("Bearer ")) return header.slice(7).trim();
  return req.cookies?.token;
}

export const protect = asyncHandler(async (req, res, next) => {
  const token = readToken(req);
  if (!token) {
    res.status(401);
    throw new Error("Not authorized: no token provided");
  }
  if (!process.env.JWT_SECRET) {
    res.status(500);
    throw new Error("Authentication is not configured");
  }

  let decoded;
  try { decoded = jwt.verify(token, process.env.JWT_SECRET); }
  catch {
    res.status(401);
    throw new Error("Not authorized: invalid or expired token");
  }

  const user = await User.findById(decoded.id).select("+tokenVersion");
  if (!user || (decoded.ver ?? 0) !== (user.tokenVersion || 0)) {
    res.status(401);
    throw new Error("Not authorized: invalid or expired session");
  }
  req.user = user;
  next();
});

export const optionalAuth = asyncHandler(async (req, res, next) => {
  const token = readToken(req);
  if (!token || !process.env.JWT_SECRET) return next();
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select("+tokenVersion");
    if (user && (decoded.ver ?? 0) === (user.tokenVersion || 0)) req.user = user;
  } catch (error) {
    if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") return next();
    throw error;
  }
  next();
});

export const requireRole = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    res.status(403);
    throw new Error("You don't have permission to perform this action");
  }
  next();
};
