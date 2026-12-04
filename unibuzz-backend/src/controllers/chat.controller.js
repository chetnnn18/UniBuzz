import asyncHandler from "express-async-handler";
import mongoose from "mongoose";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import User from "../models/User.js";
import Community from "../models/Community.js";

// @desc  List the logged-in user's conversations (optionally filtered by type)
// @route GET /api/chat/conversations?type=dm|group
// @access Private
export const getConversations = asyncHandler(async (req, res) => {
  const { type } = req.query;
  if (type && !["dm", "group"].includes(type)) {
    res.status(400);
    throw new Error("type must be dm or group");
  }
  const query = { participants: req.user._id };
  if (type) query.type = type;

  const conversations = await Conversation.find(query)
    .populate("participants", "name username avatar")
    .populate({ path: "lastMessage", select: "text sender createdAt" })
    .sort({ updatedAt: -1 });

  const data = conversations.map((c) => {
    const other =
      c.type === "dm" ? c.participants.find((p) => String(p._id) !== String(req.user._id)) : null;

    return {
      id: c._id,
      type: c.type,
      name: c.type === "group" ? c.name : other?.name,
      avatar: c.type === "dm" ? other?.avatar : null,
      participants: c.participants,
      lastMessage: c.lastMessage,
      updatedAt: c.updatedAt,
    };
  });

  res.json({ success: true, data });
});

// @desc  Start (or fetch existing) 1:1 DM thread with another user
// @route POST /api/chat/conversations/dm  { userId }
// @access Private
export const startDM = asyncHandler(async (req, res) => {
  const { userId } = req.body;
  if (typeof userId !== "string" || !mongoose.isValidObjectId(userId)) {
    res.status(400);
    throw new Error("A valid userId is required");
  }
  if (String(userId) === String(req.user._id)) {
    res.status(400);
    throw new Error("You can't DM yourself");
  }

  const recipient = await User.findById(userId);
  if (!recipient) {
    res.status(404);
    throw new Error("User not found");
  }

  let conversation = await Conversation.findOne({
    type: "dm",
    participants: { $all: [req.user._id, userId], $size: 2 },
  });

  if (!conversation) {
    if (!recipient.privacyPrefs.allowDmsFromAnyone) {
      res.status(403);
      throw new Error("This user does not accept direct messages from everyone");
    }
    conversation = await Conversation.create({
      type: "dm",
      participants: [req.user._id, userId],
    });
  }

  await conversation.populate("participants", "name username avatar");
  res.status(201).json({ success: true, data: conversation });
});

// @desc  Create a group chat (typically tied to a community)
// @route POST /api/chat/conversations/group  { name, participantIds, communityId }
// @access Private
export const createGroupChat = asyncHandler(async (req, res) => {
  const { name, participantIds = [], communityId } = req.body;
  if (typeof name !== "string" || !name.trim()) {
    res.status(400);
    throw new Error("Group name is required");
  }
  if (!Array.isArray(participantIds) || participantIds.length > 100 || participantIds.some((id) => typeof id !== "string" || !mongoose.isValidObjectId(id))) {
    res.status(400);
    throw new Error("participantIds must be an array of at most 100 valid user IDs");
  }
  if (communityId !== undefined && communityId !== null && (typeof communityId !== "string" || !mongoose.isValidObjectId(communityId))) {
    res.status(400);
    throw new Error("communityId must be a valid community ID");
  }

  const participants = [...new Set([req.user._id.toString(), ...participantIds])];
  const foundUsers = await User.countDocuments({ _id: { $in: participants } });
  if (foundUsers !== participants.length) {
    res.status(400);
    throw new Error("One or more group participants do not exist");
  }
  if (communityId) {
    const community = await Community.findById(communityId);
    if (!community) {
      res.status(404);
      throw new Error("Community not found");
    }
    const isMember = community.members.some((member) => String(member) === String(req.user._id));
    const allMembers = participants.every((participant) => community.members.some((member) => String(member) === participant));
    if (!isMember || !allMembers) {
      res.status(403);
      throw new Error("Group participants must be members of the linked community");
    }
  }

  const conversation = await Conversation.create({
    type: "group",
    name: name.trim(),
    participants,
    community: communityId || null,
  });

  await conversation.populate("participants", "name username avatar");
  res.status(201).json({ success: true, data: conversation });
});

// @desc  Get message history for a conversation
// @route GET /api/chat/conversations/:id/messages?before=<messageId>&limit=30
// @access Private (participants only)
export const getMessages = asyncHandler(async (req, res) => {
  const conversation = await Conversation.findById(req.params.id);
  if (!conversation) {
    res.status(404);
    throw new Error("Conversation not found");
  }
  if (!conversation.participants.some((p) => String(p) === String(req.user._id))) {
    res.status(403);
    throw new Error("You're not a participant in this conversation");
  }

  const { before, limit = 30 } = req.query;
  const pageSize = Number(limit);
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) {
    res.status(400);
    throw new Error("limit must be an integer from 1 to 100");
  }
  const query = { conversation: conversation._id };
  if (before !== undefined) {
    if (typeof before !== "string" || !mongoose.isValidObjectId(before)) {
      res.status(400);
      throw new Error("before must be a valid message ID");
    }
    query._id = { $lt: before };
  }

  const messages = await Message.find(query)
    .populate("sender", "name username avatar")
    .sort({ createdAt: -1 })
    .limit(pageSize);

  res.json({ success: true, data: messages.reverse() });
});

// @desc  Send a message via REST (Socket.io handles real-time delivery separately)
// @route POST /api/chat/conversations/:id/messages  { text }
// @access Private (participants only)
export const sendMessage = asyncHandler(async (req, res) => {
  const { text } = req.body;
  if (typeof text !== "string" || !text.trim() || text.trim().length > 4000) {
    res.status(400);
    throw new Error("Message text is required and must be at most 4000 characters");
  }

  const conversation = await Conversation.findById(req.params.id);
  if (!conversation) {
    res.status(404);
    throw new Error("Conversation not found");
  }
  if (!conversation.participants.some((p) => String(p) === String(req.user._id))) {
    res.status(403);
    throw new Error("You're not a participant in this conversation");
  }

  const message = await Message.create({
    conversation: conversation._id,
    sender: req.user._id,
    text: text.trim(),
    readBy: [req.user._id],
  });

  conversation.lastMessage = message._id;
  await conversation.save();
  await message.populate("sender", "name username avatar");

  // Broadcast to the room if Socket.io is attached to the app
  const io = req.app.get("io");
  if (io) io.to(`conversation:${conversation._id}`).emit("message:new", message);

  res.status(201).json({ success: true, data: message });
});
