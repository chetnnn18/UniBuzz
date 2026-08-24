import asyncHandler from "express-async-handler";
import Community from "../models/Community.js";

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
    createdAt: obj.createdAt,
  };
}

// @desc  List communities — supports category + search filters
// @route GET /api/communities?category=Tech&search=web
// @access Public (personalized "joined" flag if authenticated)
export const getCommunities = asyncHandler(async (req, res) => {
  const { category, search } = req.query;
  const query = {};
  if (category && category !== "All") query.category = category;
  if (search) query.name = new RegExp(search, "i");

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
  res.json({ success: true, data: serializeCommunity(community, req.user?._id) });
});

// @desc  Create a community
// @route POST /api/communities
// @access Private
export const createCommunity = asyncHandler(async (req, res) => {
  const { name, description, category, privacy } = req.body;
  if (!name?.trim() || !description?.trim()) {
    res.status(400);
    throw new Error("Name and description are required");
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
  editable.forEach((field) => {
    if (req.body[field] !== undefined) community[field] = req.body[field];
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

  if (alreadyJoined) {
    community.members = community.members.filter((m) => String(m) !== String(req.user._id));
  } else {
    community.members.push(req.user._id);
  }

  await community.save();
  res.json({ success: true, joined: !alreadyJoined, memberCount: community.members.length });
});
