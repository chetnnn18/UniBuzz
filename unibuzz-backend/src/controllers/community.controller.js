import asyncHandler from "express-async-handler";
import mongoose from "mongoose";
import Community from "../models/Community.js";

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function serializeCommunity(community, userId) {
  const obj = community.toObject ? community.toObject({ virtuals: true }) : community;
  return {
    id: obj._id,
    name: obj.name,
    description: obj.description,
    category: obj.category,
    privacy: obj.privacy,
    creator: obj.creator,
    memberCount: obj.memberCount,
    joined: userId ? obj.members.some((m) => String(m) === String(userId)) : false,
    joinRequested: userId ? obj.joinRequests?.some((request) => String(request.user?._id || request.user) === String(userId)) : false,
    createdAt: obj.createdAt,
  };
}

// @desc  List communities — supports category + search filters
// @route GET /api/communities?category=Tech&search=web
// @access Public (personalized "joined" flag if authenticated)
export const getCommunities = asyncHandler(async (req, res) => {
  const { category, search } = req.query;
  if (category !== undefined && typeof category !== "string") {
    res.status(400);
    throw new Error("category must be a string");
  }
  if (search !== undefined && (typeof search !== "string" || search.length > 80)) {
    res.status(400);
    throw new Error("search must be a string of at most 80 characters");
  }
  const query = {};
  if (category && category !== "All") query.category = category;
  if (search) query.name = new RegExp(escapeRegex(String(search).slice(0, 80)), "i");
  query.$or = req.user
    ? [{ privacy: "public" }, { privacy: "private", members: req.user._id }]
    : [{ privacy: "public" }];

  const communities = await Community.find(query).sort({ createdAt: -1 });
  res.json({
    success: true,
    data: communities.map((c) => serializeCommunity(c, req.user?._id)),
  });
});

// @desc  Communities the logged-in user created or moderates ("Manage Community")
// @route GET /api/communities/mine
// @access Private
export const getMyCommunities = asyncHandler(async (req, res) => {
  const communities = await Community.find({
    $or: [{ creator: req.user._id }, { moderators: req.user._id }],
  }).sort({ createdAt: -1 });

  res.json({ success: true, data: communities.map((c) => serializeCommunity(c, req.user._id)) });
});

// @desc  Get a single community
// @route GET /api/communities/:id
// @access Public
export const getCommunity = asyncHandler(async (req, res) => {
  const community = await Community.findById(req.params.id);
  if (!community) {
    res.status(404);
    throw new Error("Community not found");
  }
  if (community.privacy === "private" && !community.members.some((member) => String(member) === String(req.user?._id))) {
    res.status(404);
    throw new Error("Community not found");
  }
  res.json({ success: true, data: serializeCommunity(community, req.user?._id) });
});

// @desc  Create a community
// @route POST /api/communities
// @access Private
export const createCommunity = asyncHandler(async (req, res) => {
  const { name, description, category, privacy } = req.body;
  if (typeof name !== "string" || !name.trim() || typeof description !== "string" || !description.trim()) {
    res.status(400);
    throw new Error("Name and description are required");
  }
  if (category !== undefined && typeof category !== "string") {
    res.status(400);
    throw new Error("category must be a string");
  }
  if (privacy !== undefined && typeof privacy !== "string") {
    res.status(400);
    throw new Error("privacy must be a string");
  }

  const existing = await Community.findOne({ name: name.trim() });
  if (existing) {
    res.status(409);
    throw new Error("A community with this name already exists");
  }

  const community = await Community.create({
    name: name.trim(),
    description: description.trim(),
    category,
    privacy,
    creator: req.user._id,
    members: [req.user._id],
    moderators: [req.user._id],
  });

  res.status(201).json({ success: true, data: serializeCommunity(community, req.user._id) });
});

// @desc  Update a community (creator/moderator only)
// @route PATCH /api/communities/:id
// @access Private
export const updateCommunity = asyncHandler(async (req, res) => {
  const community = await Community.findById(req.params.id);
  if (!community) {
    res.status(404);
    throw new Error("Community not found");
  }

  const isModerator = community.moderators.some((m) => String(m) === String(req.user._id));
  if (!isModerator) {
    res.status(403);
    throw new Error("Only moderators can edit this community");
  }

  const editable = ["description", "category", "privacy"];
  for (const field of editable) {
    if (req.body[field] !== undefined && typeof req.body[field] !== "string") {
      res.status(400);
      throw new Error(`${field} must be a string`);
    }
  }
  if (req.body.description !== undefined && !req.body.description.trim()) {
    res.status(400);
    throw new Error("Description cannot be empty");
  }
  editable.forEach((field) => {
    if (req.body[field] !== undefined) community[field] = req.body[field].trim();
  });

  await community.save();
  res.json({ success: true, data: serializeCommunity(community, req.user._id) });
});

// @desc  Delete a community (creator only)
// @route DELETE /api/communities/:id
// @access Private
export const deleteCommunity = asyncHandler(async (req, res) => {
  const community = await Community.findById(req.params.id);
  if (!community) {
    res.status(404);
    throw new Error("Community not found");
  }
  if (String(community.creator) !== String(req.user._id)) {
    res.status(403);
    throw new Error("Only the creator can delete this community");
  }

  await community.deleteOne();
  res.json({ success: true, message: "Community deleted" });
});

// @desc  Join / leave a community (toggle)
// @route POST /api/communities/:id/join
// @access Private
export const toggleJoinCommunity = asyncHandler(async (req, res) => {
  const community = await Community.findById(req.params.id);
  if (!community) {
    res.status(404);
    throw new Error("Community not found");
  }

  const alreadyJoined = community.members.some((m) => String(m) === String(req.user._id));

  if (community.privacy === "private" && !alreadyJoined) {
    const requested = community.joinRequests.some((request) => String(request.user) === String(req.user._id));
    if (!requested) {
      community.joinRequests.push({ user: req.user._id });
      await community.save();
    }
    res.json({ success: true, joined: false, joinRequested: true, memberCount: community.members.length });
    return;
  }

  if (alreadyJoined) {
    if (String(community.creator) === String(req.user._id)) {
      res.status(400);
      throw new Error("Community creator cannot leave; delete the community instead");
    }
    community.members = community.members.filter((m) => String(m) !== String(req.user._id));
  } else {
    community.members.push(req.user._id);
  }

  await community.save();
  res.json({ success: true, joined: !alreadyJoined, memberCount: community.members.length });
});

export const getJoinRequests = asyncHandler(async (req, res) => {
  const community = await Community.findById(req.params.id);
  if (!community) {
    res.status(404);
    throw new Error("Community not found");
  }
  if (!community.moderators.some((moderator) => String(moderator) === String(req.user._id))) {
    res.status(403);
    throw new Error("Only moderators can review join requests");
  }
  await community.populate("joinRequests.user", "name username avatar");
  res.json({ success: true, data: community.joinRequests });
});

export const reviewJoinRequest = asyncHandler(async (req, res) => {
  const community = await Community.findById(req.params.id);
  if (!community) {
    res.status(404);
    throw new Error("Community not found");
  }
  if (!community.moderators.some((moderator) => String(moderator) === String(req.user._id))) {
    res.status(403);
    throw new Error("Only moderators can review join requests");
  }
  if (!mongoose.isValidObjectId(req.params.userId)) {
    res.status(400);
    throw new Error("Invalid userId");
  }
  const { approved } = req.body;
  if (typeof approved !== "boolean") {
    res.status(400);
    throw new Error("approved must be a boolean");
  }
  const requestIndex = community.joinRequests.findIndex((request) => String(request.user) === String(req.params.userId));
  if (requestIndex === -1) {
    res.status(404);
    throw new Error("Join request not found");
  }
  if (approved && !community.members.some((member) => String(member) === String(req.params.userId))) {
    community.members.push(req.params.userId);
  }
  community.joinRequests.splice(requestIndex, 1);
  await community.save();
  res.json({ success: true, approved, memberCount: community.members.length });
});
