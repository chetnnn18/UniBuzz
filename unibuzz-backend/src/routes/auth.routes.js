import express from "express";
import { protect } from "../middleware/auth.js";
import {
  register,
  login,
  getMe,
  updateMe,
  updatePreferences,
  changePassword,
} from "../controllers/auth.controller.js";

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.get("/me", protect, getMe);
router.patch("/me", protect, updateMe);
router.patch("/me/preferences", protect, updatePreferences);
router.patch("/me/password", protect, changePassword);

export default router;
