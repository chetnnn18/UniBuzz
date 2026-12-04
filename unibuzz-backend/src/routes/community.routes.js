import express from "express";
import { protect, optionalAuth } from "../middleware/auth.js";
import {
  getCommunities,
  getMyCommunities,
  getCommunity,
  createCommunity,
  updateCommunity,
  deleteCommunity,
  toggleJoinCommunity,
  getJoinRequests,
  reviewJoinRequest,
} from "../controllers/community.controller.js";

const router = express.Router();

router.get("/mine", protect, getMyCommunities);

router.get("/", optionalAuth, getCommunities);
router.post("/", protect, createCommunity);

router.get("/:id", optionalAuth, getCommunity);
router.patch("/:id", protect, updateCommunity);
router.delete("/:id", protect, deleteCommunity);

router.post("/:id/join", protect, toggleJoinCommunity);
router.get("/:id/requests", protect, getJoinRequests);
router.patch("/:id/requests/:userId", protect, reviewJoinRequest);

export default router;
