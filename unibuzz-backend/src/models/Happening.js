import mongoose from "mongoose";

const happeningSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    company: { type: String, default: "Campus" },
    category: {
      type: String,
      enum: ["Placement", "Hiring", "Event", "Campus"],
      default: "Campus",
    },
    postedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

export default mongoose.model("Happening", happeningSchema);
