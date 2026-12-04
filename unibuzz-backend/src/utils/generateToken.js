import jwt from "jsonwebtoken";

export default function generateToken(user) {
  return jwt.sign({ id: user._id, ver: user.tokenVersion || 0 }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "30d",
  });
}
