import asyncHandler from "express-async-handler";
import Comment from "../models/Comment.js";
import Post from "../models/Post.js";

// @desc  List comments for a post
// @route GET /api/posts/:postId/comments
// @access Public
export const getComments = asyncHandler(async (req, res) => {
  const postExists = await Post.exists({ _id: req.params.postId });
  if (!postExists) {
    res.status(404);
    throw new Error("Post not found");
  }
  const comments = await Comment.find({ post: req.params.postId })
    .populate("author", "name username avatar")
    .sort({ createdAt: 1 });

  res.json({ success: true, data: comments });
});

// @desc  Add a comment to a post
// @route POST /api/posts/:postId/comments
// @access Private
export const addComment = asyncHandler(async (req, res) => {
  const { content, parentComment } = req.body;
  if (typeof content !== "string" || !content.trim()) {
    res.status(400);
    throw new Error("Comment content is required");
  }

  const post = await Post.findById(req.params.postId);
  if (!post) {
    res.status(404);
    throw new Error("Post not found");
  }

  if (parentComment) {
    const parent = await Comment.findOne({ _id: parentComment, post: post._id });
    if (!parent) {
      res.status(400);
      throw new Error("Parent comment does not belong to this post");
    }
  }

  const comment = await Comment.create({
    post: post._id,
    author: req.user._id,
    content: content.trim(),
    parentComment: parentComment || null,
  });

  post.commentCount += 1;
  await post.save();

  await comment.populate("author", "name username avatar");
  res.status(201).json({ success: true, data: comment });
});

// @desc  Delete own comment
// @route DELETE /api/comments/:id
// @access Private (author or moderator/admin)
export const deleteComment = asyncHandler(async (req, res) => {
  const comment = await Comment.findById(req.params.id);
  if (!comment) {
    res.status(404);
    throw new Error("Comment not found");
  }

  const isOwner = String(comment.author) === String(req.user._id);
  const isPrivileged = ["moderator", "admin"].includes(req.user.role);
  if (!isOwner && !isPrivileged) {
    res.status(403);
    throw new Error("You don't have permission to delete this comment");
  }

  await comment.deleteOne();
  await Post.findByIdAndUpdate(comment.post, [{ $set: { commentCount: { $max: [0, { $subtract: ["$commentCount", 1] }] } } }]);

  res.json({ success: true, message: "Comment deleted" });
});
