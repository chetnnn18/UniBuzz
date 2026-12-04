import mongoose from "mongoose";

const conversationSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["group", "dm"], required: true },
    name: { type: String, trim: true, default: "" }, // used for group chats
    participants: [{ type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }],
    community: { type: mongoose.Schema.Types.ObjectId, ref: "Community", default: null }, // group chats tied to a community
    lastMessage: { type: mongoose.Schema.Types.ObjectId, ref: "Message", default: null },
  },
  { timestamps: true }
);

// Prevent duplicate 1:1 DM threads between the same two users
conversationSchema.index(
  { type: 1, participants: 1 },
  { partialFilterExpression: { type: "dm" } }
);

export default mongoose.model("Conversation", conversationSchema);
