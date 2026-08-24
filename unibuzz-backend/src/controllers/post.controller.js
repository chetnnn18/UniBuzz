import asyncHandler from "express-async-handler";
import Post from "../models/Post.js";
import Comment from "../models/Comment.js";
import User from "../models/User.js";

function serializePost(post, userId) {
  const obj = post.toObject ? post.toObject({ virtuals: true }) : post;
  const myVote = userId
    ? obj.votes.find((v) => String(v.user) === String(userId))?.value || 0
    : 0;

  return {
    id: obj._id,
    author: obj.anonymous
      ? { name: "Anonymous", username: "anonymous", avatar: null }
      : {
          id: obj.author._id,
          name: obj.author.name,
          username: obj.author.username,
          avatar: obj.author.avatar,
        },
    company: obj.company,
    title: obj.title,
    content: obj.content,
    role: obj.role,
    badge: obj.badge,
    postType: obj.postType,
    tags: obj.tags,
    community: obj.community,
    upvotes: obj.score,
    commentCount: obj.commentCount,
    myVote,
    saved: userId ? Boolean(obj._savedByMe) : false,
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
  };
}

// @desc  List posts — supports company filter, tab (following/campus/saved), search, pagination
// @route GET /api/posts?company=amazon&tab=saved&search=...&page=1&limit=10
// @access Public (personalized if authenticated)
export const getPosts = asyncHandler(async (req, res) => {
  const { company, tab, search, postType, page = 1, limit = 10 } = req.query;
  const query = {};

  if (company && company !== "all") {
    query.company = new RegExp(`^${company}$`, "i");
  }
  if (postType) query.postType = postType;
  if (search) query.$text = { $search: search };

  if (tab === "saved") {
    if (!req.user) {
      res.status(401);
      throw new Error("Log in to view saved posts");
    }
    query._id = { $in: req.user.savedPosts };
  }

  const skip = (Number(page) - 1) * Number(limit);

  const [posts, total] = await Promise.all([
    Post.find(query)
      .populate("author", "name username avatar")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit)),
    Post.countDocuments(query),
  ]);

  const savedSet = req.user ? new Set(req.user.savedPosts.map(String)) : new Set();
  const data = posts.map((p) => {
    p._savedByMe = savedSet.has(String(p._id));
    return serializePost(p, req.user?._id);
  });

  res.json({
    success: true,
    data,
    pagination: {
      page: Number(page),
      limit: Number(limit),
      total,
      pages: Math.ceil(total / Number(limit)),
    },
  });
});

// @desc  Trending posts — top by score within the last 7 days
// @route GET /api/posts/trending
// @access Public
export const getTrending = asyncHandler(async (req, res) => {
  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const posts = await Post.find({ createdAt: { $gte: since } })
    .populate("author", "name username avatar")
    .then((all) => all.sort((a, b) => b.score - a.score).slice(0, 5));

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
  if (req.user) {
    post._savedByMe = req.user.savedPosts.some((id) => String(id) === String(post._id));
  }
  res.json({ success: true, data: serializePost(post, req.user?._id) });
});

// @desc  Create a post
// @route POST /api/posts
// @access Private
export const createPost = asyncHandler(async (req, res) => {
  const { company, title, content, role, badge, postType, tags, anonymous, community } = req.body;

  if (!company || !title || !content) {
    res.status(400);
    throw new Error("Company, title and content are required");
  }

  const post = await Post.create({
    author: req.user._id,
    company,
    title,
    content,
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
  editable.forEach((field) => {
    if (req.body[field] !== undefined) post[field] = req.body[field];
  });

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
