import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";

/**
 * Wires up Socket.io for real-time chat.
 *
 * Client connects with:  io(URL, { auth: { token: "<JWT>" } })
 *
 * Events:
 *   join_conversation   { conversationId }
 *   leave_conversation   { conversationId }
 *   send_message         { conversationId, text }        -> broadcasts "message:new"
 *   typing                { conversationId, isTyping }     -> broadcasts "typing"
 */
export default function initChatSocket(io) {
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error("Authentication required"));

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id);
      if (!user) return next(new Error("User not found"));

      socket.user = user;
      next();
    } catch (err) {
      next(new Error("Invalid or expired token"));
    }
  });

  io.on("connection", (socket) => {
    console.log(`Socket connected: ${socket.user.username} (${socket.id})`);

    socket.on("join_conversation", async ({ conversationId }) => {
      const conversation = await Conversation.findById(conversationId);
      if (!conversation) return;
      const isParticipant = conversation.participants.some(
        (p) => String(p) === String(socket.user._id)
      );
      if (!isParticipant) return;
      socket.join(`conversation:${conversationId}`);
    });

    socket.on("leave_conversation", ({ conversationId }) => {
      socket.leave(`conversation:${conversationId}`);
    });

    socket.on("send_message", async ({ conversationId, text }) => {
      if (!text?.trim()) return;

      const conversation = await Conversation.findById(conversationId);
      if (!conversation) return;
      const isParticipant = conversation.participants.some(
        (p) => String(p) === String(socket.user._id)
      );
      if (!isParticipant) return;

      const message = await Message.create({
        conversation: conversationId,
        sender: socket.user._id,
        text: text.trim(),
        readBy: [socket.user._id],
      });

      conversation.lastMessage = message._id;
      await conversation.save();
      await message.populate("sender", "name username avatar");

      io.to(`conversation:${conversationId}`).emit("message:new", message);
    });

    socket.on("typing", ({ conversationId, isTyping }) => {
      socket.to(`conversation:${conversationId}`).emit("typing", {
        userId: socket.user._id,
        username: socket.user.username,
        isTyping,
      });
    });

    socket.on("disconnect", () => {
      console.log(`Socket disconnected: ${socket.user.username} (${socket.id})`);
    });
  });
}
