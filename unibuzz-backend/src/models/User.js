import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { isValidCollegeRegistrationNumber, isValidEmail, isValidPassword } from "../utils/validators.js";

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
      validate: { validator: isValidEmail, message: "Please provide a valid email address" },
    },
    collegeRegistrationNumber: {
      type: String,
      validate: {
        validator: (value) => value === undefined || isValidCollegeRegistrationNumber(value),
        message: "College registration number must contain at least 8 digits",
      },
    },
    password: {
      type: String,
      required: true,
      minlength: 8,
      select: false,
      validate: { validator: isValidPassword, message: "Password must be at least 8 characters and include a special character" },
    },
    tokenVersion: { type: Number, default: 0, select: false },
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
      allowDmsFromAnyone: { type: Boolean, default: true },
      showOnlineStatus: { type: Boolean, default: true },
    },
  },
  { timestamps: true }
);

// Missing values on legacy users are excluded, so they can continue to sign in
// and complete the field later without placeholder data or duplicate-key issues.
userSchema.index(
  { collegeRegistrationNumber: 1 },
  {
    unique: true,
    partialFilterExpression: { collegeRegistrationNumber: { $type: "string" } },
    name: "collegeRegistrationNumber_1",
  }
);

userSchema.pre("save", async function hashPassword() {
  if (!this.isModified("password")) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.methods.toSafeObject = function toSafeObject() {
  const obj = this.toObject();
  delete obj.password;
  delete obj.tokenVersion;
  return obj;
};

export default mongoose.model("User", userSchema);
