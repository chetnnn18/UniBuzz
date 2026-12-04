import express from "express";
import { protect } from "../middleware/auth.js";
import {
  getHappenings,
  createHappening,
  deleteHappening,
} from "../controllers/happening.controller.js";

const router = express.Router();

router.get("/", getHappenings);
router.post("/", protect, createHappening);
router.delete("/:id", protect, deleteHappening);

export default router;
