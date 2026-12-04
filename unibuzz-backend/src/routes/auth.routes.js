import express from "express";
import { protect } from "../middleware/auth.js";
import { createRateLimiter } from "../middleware/rateLimiter.js";
import {
  register,
  login,
  getMe,
  updateMe,
  updatePreferences,
  changePassword,
  logout,
  addCollegeRegistrationNumber,
} from "../controllers/auth.controller.js";

const router = express.Router();

const authAttemptLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: "Too many authentication attempts. Please try again later.",
});

router.post("/register", authAttemptLimiter, register);
router.post("/login", authAttemptLimiter, login);
router.post("/logout", logout);
router.get("/me", protect, getMe);
router.patch("/me", protect, updateMe);
router.patch("/me/college-registration-number", protect, addCollegeRegistrationNumber);
router.patch("/me/preferences", protect, updatePreferences);
router.patch("/me/password", authAttemptLimiter, protect, changePassword);

export default router;
