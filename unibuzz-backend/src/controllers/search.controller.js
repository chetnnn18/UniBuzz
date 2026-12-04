import asyncHandler from "express-async-handler";
import Post from "../models/Post.js";
import Community from "../models/Community.js";
import User from "../models/User.js";

// @desc  Search across posts, communities and users at once (powers the top search bar)
// @route GET /api/search?q=amazon
// @access Public (private communities are visible only to members)
export const globalSearch = asyncHandler(async (req, res) => {
  const { q } = req.query;
  if (typeof q !== "string" || !q.trim()) {
    res.status(400);
    throw new Error("Query param 'q' is required");
  }

  const escapedQuery = q.trim().slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(escapedQuery, "i");

  const communityFilter = req.user
    ? { name: regex, $or: [{ privacy: "public" }, { privacy: "private", members: req.user._id }] }
    : { name: regex, privacy: "public" };

  const [posts, communities, users] = await Promise.all([
    Post.find({ $or: [{ title: regex }, { company: regex }, { tags: regex }] })
      .select("title company postType createdAt")
      .limit(8),
    Community.find(communityFilter).select("name description category").limit(5),
    User.find({ "privacyPrefs.showProfile": true, $or: [{ name: regex }, { username: regex }] })
      .select("name username avatar")
      .limit(5),
  ]);

  res.json({ success: true, data: { posts, communities, users } });
});
