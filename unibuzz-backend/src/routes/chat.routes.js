import express from "express";
import { protect } from "../middleware/auth.js";
import {
  getConversations,
  startDM,
  createGroupChat,
  getMessages,
  sendMessage,
} from "../controllers/chat.controller.js";

const router = express.Router();

router.get("/conversations", protect, getConversations);
router.post("/conversations/dm", protect, startDM);
router.post("/conversations/group", protect, createGroupChat);

router.get("/conversations/:id/messages", protect, getMessages);
router.post("/conversations/:id/messages", protect, sendMessage);

export default router;
