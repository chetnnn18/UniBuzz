import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";

const conversationRoom = (id) => `conversation:${id}`;

function readCookie(cookieHeader, name) {
  const pair = cookieHeader?.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${name}=`));
  return pair ? decodeURIComponent(pair.slice(name.length + 1)) : null;
}

export default function initChatSocket(io) {
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token || readCookie(socket.handshake.headers.cookie, "token");
      if (!token || !process.env.JWT_SECRET) return next(new Error("Authentication required"));
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select("+tokenVersion");
      if (!user || (decoded.ver ?? 0) !== (user.tokenVersion || 0)) return next(new Error("Invalid or expired token"));
      socket.user = user;
      socket.sessionVersion = user.tokenVersion || 0;
      next();
    } catch {
      next(new Error("Invalid or expired token"));
    }
  });

  io.on("connection", (socket) => {
    const sessionIsCurrent = async () => {
      const user = await User.findById(socket.user._id).select("+tokenVersion");
      if (!user || (user.tokenVersion || 0) !== socket.sessionVersion) {
        socket.disconnect(true);
        return false;
      }
      socket.user = user;
      return true;
    };

    socket.on("join_conversation", async (payload = {}) => {
      try {
        if (!(await sessionIsCurrent())) return;
        const conversationId = payload?.conversationId;
        if (!conversationId) return;
        const conversation = await Conversation.findById(conversationId).select("participants");
        if (conversation?.participants.some((id) => String(id) === String(socket.user._id))) {
          socket.join(conversationRoom(conversationId));
        }
      } catch { /* Ignore malformed or inaccessible room requests. */ }
    });

    socket.on("leave_conversation", (payload = {}) => {
      const conversationId = payload?.conversationId;
      if (conversationId) socket.leave(conversationRoom(conversationId));
    });

    socket.on("send_message", async (payload = {}, acknowledge) => {
      const respond = typeof acknowledge === "function" ? acknowledge : () => {};
      try {
        if (!(await sessionIsCurrent())) {
          respond({ success: false, message: "Session is no longer valid" });
          return;
        }
        const conversationId = payload?.conversationId;
        const text = payload?.text;
        if (!conversationId || typeof text !== "string" || !text.trim() || text.trim().length > 4000) {
          respond({ success: false, message: "Conversation and message text are required" });
          return;
        }
        const conversation = await Conversation.findById(conversationId);
        if (!conversation) {
          respond({ success: false, message: "Conversation not found" });
          return;
        }
        const isParticipant = conversation.participants.some((id) => String(id) === String(socket.user._id));
        if (!isParticipant) {
          respond({ success: false, message: "You are not a participant in this conversation" });
          return;
        }

        const message = await Message.create({
          conversation: conversation._id,
          sender: socket.user._id,
          text: text.trim(),
          readBy: [socket.user._id],
        });
        conversation.lastMessage = message._id;
        await conversation.save();
        await message.populate("sender", "name username avatar");
        io.to(conversationRoom(conversationId)).emit("message:new", message);
        respond({ success: true, data: message });
      } catch (error) {
        respond({ success: false, message: error.name === "ValidationError" ? error.message : "Message could not be sent" });
      }
    });

    socket.on("typing", async (payload = {}) => {
      try {
        if (!(await sessionIsCurrent())) return;
        const { conversationId, isTyping } = payload || {};
        if (typeof conversationId !== "string" || typeof isTyping !== "boolean") return;
        const conversation = await Conversation.findById(conversationId).select("participants");
        if (!conversation?.participants.some((id) => String(id) === String(socket.user._id))) return;
        socket.to(conversationRoom(conversationId)).emit("typing", {
          userId: socket.user._id,
          username: socket.user.username,
          isTyping: Boolean(isTyping),
        });
      } catch { /* Ignore malformed typing events. */ }
    });
  });
}
