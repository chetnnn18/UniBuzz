import mongoose from "mongoose";

const voteSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    value: { type: Number, enum: [1, -1], required: true },
  },
  { _id: false }
);

const postSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    anonymous: { type: Boolean, default: false },

    company: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    content: { type: String, required: true, maxlength: 5000 },
    role: { type: String, trim: true, default: "" },
    badge: {
      type: String,
      enum: ["Full Time", "Internship", ""],
      default: "",
    },
    postType: {
      type: String,
      enum: [
        "General",
        "Interview Experience",
        "OA Experience",
        "Company Review",
        "Placement Update",
        "Campus Update",
      ],
      default: "General",
    },
    tags: [{ type: String, trim: true }],

    community: { type: mongoose.Schema.Types.ObjectId, ref: "Community", default: null },

    votes: [voteSchema],
    commentCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

postSchema.virtual("score").get(function score() {
  return this.votes.reduce((sum, v) => sum + v.value, 0);
});

postSchema.set("toJSON", { virtuals: true });
postSchema.set("toObject", { virtuals: true });

postSchema.index({ title: "text", content: "text", tags: "text", company: "text" });
postSchema.index({ company: 1, createdAt: -1 });

export default mongoose.model("Post", postSchema);
