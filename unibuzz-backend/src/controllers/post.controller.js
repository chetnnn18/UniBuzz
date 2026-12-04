import asyncHandler from "express-async-handler";
import mongoose from "mongoose";
import Post from "../models/Post.js";
import Comment from "../models/Comment.js";
import Community from "../models/Community.js";
import User from "../models/User.js";

const postTypes = new Set([
  "General",
  "Interview Experience",
  "OA Experience",
  "Company Review",
  "Placement Update",
  "Campus Update",
]);

function serializePost(post, userId, savedByMe = false) {
  const obj = post.toObject ? post.toObject({ virtuals: true }) : post;
  const myVote = userId
    ? (obj.votes || []).find((v) => String(v.user) === String(userId))?.value || 0
    : 0;

  const isOwner = Boolean(userId && String(obj.author?._id || obj.author) === String(userId));
  return {
    id: obj._id,
    isOwner,
    author: obj.anonymous
      ? { name: "Anonymous", username: "anonymous", avatar: null }
      : {
          id: obj.author?._id,
          name: obj.author?.name || "Unknown student",
          username: obj.author?.username || "",
          avatar: obj.author?.avatar || null,
        },
    company: obj.company,
    title: obj.title,
    content: obj.content,
    role: obj.role,
    badge: obj.badge,
    postType: obj.postType,
    tags: obj.tags,
    community: obj.community,
    upvotes: obj.score ?? obj._computedScore ?? 0,
    commentCount: obj.commentCount,
    myVote,
    saved: userId ? Boolean(savedByMe || obj.savedByMe) : false,
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
  };
}

// @desc  List posts — supports company filter, tab (following/campus/saved), search, pagination
// @route GET /api/posts?company=amazon&tab=saved&search=...&page=1&limit=10
// @access Public (personalized if authenticated)
export const getPosts = asyncHandler(async (req, res) => {
  const { company, tab, search, postType, sort = "new", page = 1, limit = 10 } = req.query;
  if (company !== undefined && typeof company !== "string") {
    res.status(400);
    throw new Error("company must be a string");
  }
  if (tab !== undefined && !["saved", "campus", "all"].includes(String(tab).toLowerCase())) {
    res.status(400);
    throw new Error("tab must be saved, campus or all");
  }
  if (search !== undefined && (typeof search !== "string" || search.length > 200)) {
    res.status(400);
    throw new Error("search must be a string of at most 200 characters");
  }
  if (postType !== undefined && (typeof postType !== "string" || !postTypes.has(postType))) {
    res.status(400);
    throw new Error("postType is invalid");
  }
  const pageNumber = Number(page);
  const pageSize = Number(limit);
  if (!Number.isInteger(pageNumber) || pageNumber < 1 || !Number.isInteger(pageSize) || pageSize < 1) {
    res.status(400);
    throw new Error("page and limit must be positive integers");
  }
  if (pageSize > 50) {
    res.status(400);
    throw new Error("limit cannot be greater than 50");
  }
  if (!["new", "hot", "top"].includes(String(sort).toLowerCase())) {
    res.status(400);
    throw new Error("sort must be new, hot or top");
  }
  const query = {};

  if (company && company !== "all") {
    const escapedCompany = String(company).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    query.company = new RegExp(`^${escapedCompany}$`, "i");
  }
  if (postType) query.postType = postType;
  if (search) query.$text = { $search: search };

  const selectedTab = String(tab || "all").toLowerCase();
  if (selectedTab === "saved") {
    if (!req.user) {
      res.status(401);
      throw new Error("Log in to view saved posts");
    }
    query._id = { $in: req.user.savedPosts };
  }
  if (selectedTab === "campus") {
    if (!req.user) {
      res.status(401);
      throw new Error("Log in to view campus posts");
    }
    const campusUsers = await User.find({ campus: req.user.campus }).select("_id");
    query.author = { $in: campusUsers.map((user) => user._id) };
  }

  const skip = (pageNumber - 1) * pageSize;

  let posts;
  let total;
  if (["hot", "top"].includes(String(sort).toLowerCase())) {
    const [rankedPosts, resultCount] = await Promise.all([
      Post.aggregate([
        { $match: query },
        { $addFields: { _computedScore: { $reduce: { input: { $ifNull: ["$votes", []] }, initialValue: 0, in: { $add: ["$$value", "$$this.value"] } } } } },
        { $sort: { _computedScore: -1, createdAt: -1 } },
        { $skip: skip },
        { $limit: pageSize },
      ]),
      Post.countDocuments(query),
    ]);
    posts = await Post.populate(rankedPosts, { path: "author", select: "name username avatar" });
    total = resultCount;
  } else {
    [posts, total] = await Promise.all([
      Post.find(query).populate("author", "name username avatar").sort({ createdAt: -1 }).skip(skip).limit(pageSize),
      Post.countDocuments(query),
    ]);
  }

  const savedSet = req.user ? new Set(req.user.savedPosts.map(String)) : new Set();
  const data = posts.map((p) => serializePost(p, req.user?._id, savedSet.has(String(p._id))));

  res.json({
    success: true,
    data,
    pagination: {
      page: pageNumber,
      limit: pageSize,
      total,
      pages: Math.ceil(total / pageSize),
    },
  });
});

// @desc  Trending posts — top by score within the last 7 days
// @route GET /api/posts/trending
// @access Public
export const getTrending = asyncHandler(async (req, res) => {
  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const posts = await Post.aggregate([
    { $match: { createdAt: { $gte: since } } },
    {
      $addFields: {
        score: {
          $reduce: {
            input: { $ifNull: ["$votes", []] },
            initialValue: 0,
            in: { $add: ["$$value", "$$this.value"] },
          },
        },
      },
    },
    { $sort: { score: -1, createdAt: -1 } },
    { $limit: 5 },
    { $project: { _id: 1, title: 1, commentCount: 1, score: 1 } },
  ]);

  res.json({
    success: true,
    data: posts.map((p) => ({
      id: p._id,
      title: p.title,
      commentCount: p.commentCount,
      score: p.score,
    })),
  });
});

// @desc  Get a single post
// @route GET /api/posts/:id
// @access Public
export const getPost = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id).populate("author", "name username avatar");
  if (!post) {
    res.status(404);
    throw new Error("Post not found");
  }
  const savedByMe = req.user?.savedPosts.some((id) => String(id) === String(post._id)) || false;
  res.json({ success: true, data: serializePost(post, req.user?._id, savedByMe) });
});

// @desc  Create a post
// @route POST /api/posts
// @access Private
export const createPost = asyncHandler(async (req, res) => {
  const { company, title, content, role, badge, postType, tags, anonymous, community } = req.body;

  if (![company, title, content].every((value) => typeof value === "string" && value.trim())) {
    res.status(400);
    throw new Error("Company, title and content are required");
  }
  for (const [field, value] of Object.entries({ role, badge, postType })) {
    if (value !== undefined && typeof value !== "string") {
      res.status(400);
      throw new Error(`${field} must be a string`);
    }
  }
  if (community !== undefined && community !== null && community !== "") {
    if (typeof community !== "string" || !mongoose.isValidObjectId(community)) {
      res.status(400);
      throw new Error("community must be a valid community ID");
    }
    const targetCommunity = await Community.findById(community).select("privacy members");
    if (!targetCommunity) {
      res.status(404);
      throw new Error("Community not found");
    }
    if (
      targetCommunity.privacy === "private" &&
      !targetCommunity.members.some((member) => String(member) === String(req.user._id))
    ) {
      res.status(403);
      throw new Error("You must be a member to post in this private community");
    }
  }
  if (anonymous !== undefined && typeof anonymous !== "boolean") {
    res.status(400);
    throw new Error("anonymous must be a boolean");
  }
  if (tags !== undefined && !Array.isArray(tags) && typeof tags !== "string") {
    res.status(400);
    throw new Error("tags must be an array or a string");
  }
  if (Array.isArray(tags) && (tags.length > 20 || tags.some((tag) => typeof tag !== "string"))) {
    res.status(400);
    throw new Error("tags must contain at most 20 strings");
  }

  const post = await Post.create({
    author: req.user._id,
    company: company.trim(),
    title: title.trim(),
    content: content.trim(),
    role,
    badge,
    postType,
    community: community || null,
    anonymous: Boolean(anonymous),
    tags: Array.isArray(tags)
      ? tags
      : typeof tags === "string"
      ? tags.split(/[\s,]+/).filter(Boolean)
      : [],
  });

  await post.populate("author", "name username avatar");
  res.status(201).json({ success: true, data: serializePost(post, req.user._id) });
});

// @desc  Update own post
// @route PATCH /api/posts/:id
// @access Private (author only)
export const updatePost = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) {
    res.status(404);
    throw new Error("Post not found");
  }
  if (String(post.author) !== String(req.user._id)) {
    res.status(403);
    throw new Error("You can only edit your own posts");
  }

  const editable = ["title", "content", "role", "badge", "postType", "tags"];
  for (const field of ["title", "content", "role", "badge", "postType"]) {
    if (req.body[field] !== undefined && typeof req.body[field] !== "string") {
      res.status(400);
      throw new Error(`${field} must be a string`);
    }
  }
  if (["title", "content"].some((field) => req.body[field] !== undefined && !req.body[field].trim())) {
    res.status(400);
    throw new Error("Title and content cannot be empty");
  }
  if (req.body.tags !== undefined && !Array.isArray(req.body.tags) && typeof req.body.tags !== "string") {
    res.status(400);
    throw new Error("tags must be an array or a string");
  }
  if (Array.isArray(req.body.tags) && (req.body.tags.length > 20 || req.body.tags.some((tag) => typeof tag !== "string"))) {
    res.status(400);
    throw new Error("tags must contain at most 20 strings");
  }
  editable.forEach((field) => {
    if (req.body[field] !== undefined) post[field] = req.body[field];
  });
  for (const field of ["title", "content", "role", "badge", "postType"]) {
    if (typeof post[field] === "string") post[field] = post[field].trim();
  }
  if (Array.isArray(req.body.tags)) post.tags = req.body.tags.map((tag) => tag.trim()).filter(Boolean);
  if (typeof req.body.tags === "string") post.tags = req.body.tags.split(/[\s,]+/).filter(Boolean);

  await post.save();
  await post.populate("author", "name username avatar");
  res.json({ success: true, data: serializePost(post, req.user._id) });
});

// @desc  Delete own post
// @route DELETE /api/posts/:id
// @access Private (author or moderator/admin)
export const deletePost = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) {
    res.status(404);
    throw new Error("Post not found");
  }
  const isOwner = String(post.author) === String(req.user._id);
  const isPrivileged = ["moderator", "admin"].includes(req.user.role);
  if (!isOwner && !isPrivileged) {
    res.status(403);
    throw new Error("You don't have permission to delete this post");
  }

  await Comment.deleteMany({ post: post._id });
  await post.deleteOne();
  res.json({ success: true, message: "Post deleted" });
});

// @desc  Upvote / downvote a post (toggle if same value sent again)
// @route POST /api/posts/:id/vote  { value: 1 | -1 }
// @access Private
export const votePost = asyncHandler(async (req, res) => {
  const { value } = req.body;
  if (![1, -1].includes(value)) {
    res.status(400);
    throw new Error("value must be 1 (upvote) or -1 (downvote)");
  }

  const post = await Post.findById(req.params.id);
  if (!post) {
    res.status(404);
    throw new Error("Post not found");
  }

  const existingIndex = post.votes.findIndex((v) => String(v.user) === String(req.user._id));

  if (existingIndex === -1) {
    post.votes.push({ user: req.user._id, value });
  } else if (post.votes[existingIndex].value === value) {
    post.votes.splice(existingIndex, 1); // toggle off
  } else {
    post.votes[existingIndex].value = value; // switch vote
  }

  await post.save();
  await post.populate("author", "name username avatar");
  res.json({ success: true, data: serializePost(post, req.user._id) });
});

// @desc  Save / unsave a post (toggle)
// @route POST /api/posts/:id/save
// @access Private
export const toggleSavePost = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) {
    res.status(404);
    throw new Error("Post not found");
  }

  const user = await User.findById(req.user._id);
  const alreadySaved = user.savedPosts.some((id) => String(id) === String(post._id));

  if (alreadySaved) {
    user.savedPosts = user.savedPosts.filter((id) => String(id) !== String(post._id));
  } else {
    user.savedPosts.push(post._id);
  }
  await user.save();

  res.json({ success: true, saved: !alreadySaved });
});

// @desc  Distinct company names in use (drives the company filter bar)
// @route GET /api/posts/companies
// @access Public
export const getCompanies = asyncHandler(async (req, res) => {
  const companies = await Post.distinct("company");
  res.json({ success: true, data: companies.sort() });
});
