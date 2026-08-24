import asyncHandler from "express-async-handler";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";

// @desc  List the logged-in user's conversations (optionally filtered by type)
// @route GET /api/chat/conversations?type=dm|group
// @access Private
export const getConversations = asyncHandler(async (req, res) => {
  const { type } = req.query;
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
  if (!userId) {
    res.status(400);
    throw new Error("userId is required");
  }
  if (String(userId) === String(req.user._id)) {
    res.status(400);
    throw new Error("You can't DM yourself");
  }

  let conversation = await Conversation.findOne({
    type: "dm",
    participants: { $all: [req.user._id, userId], $size: 2 },
  });

  if (!conversation) {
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
  if (!name?.trim()) {
    res.status(400);
    throw new Error("Group name is required");
  }

  const participants = [...new Set([req.user._id.toString(), ...participantIds])];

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
  const query = { conversation: conversation._id };
  if (before) query._id = { $lt: before };

  const messages = await Message.find(query)
    .populate("sender", "name username avatar")
    .sort({ createdAt: -1 })
    .limit(Number(limit));

  res.json({ success: true, data: messages.reverse() });
});

// @desc  Send a message via REST (Socket.io handles real-time delivery separately)
// @route POST /api/chat/conversations/:id/messages  { text }
// @access Private (participants only)
export const sendMessage = asyncHandler(async (req, res) => {
  const { text } = req.body;
  if (!text?.trim()) {
    res.status(400);
    throw new Error("Message text is required");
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
