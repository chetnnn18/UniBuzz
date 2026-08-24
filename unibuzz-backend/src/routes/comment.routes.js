import express from "express";
import { protect } from "../middleware/auth.js";
import { deleteComment } from "../controllers/comment.controller.js";

const router = express.Router();

router.delete("/:id", protect, deleteComment);

export default router;
