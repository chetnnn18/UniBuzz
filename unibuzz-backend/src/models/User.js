import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      match: [/^[a-z0-9_.]{3,20}$/, "Username may only contain letters, numbers, underscores and dots"],
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, "Please provide a valid email"],
    },
    password: { type: String, required: true, minlength: 6, select: false },
    avatar: {
      type: String,
      default: "https://api.dicebear.com/7.x/initials/svg?seed=UB",
    },
    campus: { type: String, default: "LPU, Punjab" },
    bio: { type: String, maxlength: 300, default: "" },
    role: { type: String, enum: ["student", "moderator", "admin"], default: "student" },

    savedPosts: [{ type: mongoose.Schema.Types.ObjectId, ref: "Post" }],
    joinedCommunities: [{ type: mongoose.Schema.Types.ObjectId, ref: "Community" }],

    notificationPrefs: {
      comments: { type: Boolean, default: true },
      dms: { type: Boolean, default: true },
      communityActivity: { type: Boolean, default: false },
      weeklyDigest: { type: Boolean, default: true },
    },
    privacyPrefs: {
      showProfile: { type: Boolean, default: true },
      allowDmsFromAnyone: { type: Boolean, default: false },
      showOnlineStatus: { type: Boolean, default: true },
    },
  },
  { timestamps: true }
);

userSchema.pre("save", async function hashPassword(next) {
  if (!this.isModified("password")) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.methods.toSafeObject = function toSafeObject() {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

export default mongoose.model("User", userSchema);
