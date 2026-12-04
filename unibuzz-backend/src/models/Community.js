import mongoose from "mongoose";

const communitySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, unique: true, maxlength: 80 },
    description: { type: String, required: true, maxlength: 500 },
    category: {
      type: String,
      enum: ["Tech", "Careers", "Campus", "Sports", "Arts", "Other"],
      default: "Other",
    },
    privacy: { type: String, enum: ["public", "private"], default: "public" },
    creator: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    members: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    moderators: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    joinRequests: [{ user: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, requestedAt: { type: Date, default: Date.now } }],
  },
  { timestamps: true }
);

communitySchema.virtual("memberCount").get(function memberCount() {
  return this.members.length;
});

communitySchema.set("toJSON", { virtuals: true });
communitySchema.set("toObject", { virtuals: true });

export default mongoose.model("Community", communitySchema);
