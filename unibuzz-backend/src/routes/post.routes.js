import express from "express";
import { protect, optionalAuth } from "../middleware/auth.js";
import {
  getPosts,
  getTrending,
  getCompanies,
  getPost,
  createPost,
  updatePost,
  deletePost,
  votePost,
  toggleSavePost,
} from "../controllers/post.controller.js";
import { getComments, addComment } from "../controllers/comment.controller.js";

const router = express.Router();

router.get("/companies", getCompanies);
router.get("/trending", getTrending);

router.get("/", optionalAuth, getPosts);
router.post("/", protect, createPost);

router.get("/:id", optionalAuth, getPost);
router.patch("/:id", protect, updatePost);
router.delete("/:id", protect, deletePost);

router.post("/:id/vote", protect, votePost);
router.post("/:id/save", protect, toggleSavePost);

router.get("/:postId/comments", getComments);
router.post("/:postId/comments", protect, addComment);

export default router;
