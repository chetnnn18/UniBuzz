import asyncHandler from "express-async-handler";
import User from "../models/User.js";

// @desc  Get a public user profile by username
// @route GET /api/users/:username
// @access Public
export const getUserByUsername = asyncHandler(async (req, res) => {
  const user = await User.findOne({ username: req.params.username.toLowerCase() });
  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  const isPrivate = !user.privacyPrefs.showProfile;
  if (isPrivate) {
    res.status(403);
    throw new Error("This profile is private");
  }

  res.json({
    success: true,
    data: {
      id: user._id,
      name: user.name,
      username: user.username,
      avatar: user.avatar,
      bio: user.bio,
      campus: user.campus,
      createdAt: user.createdAt,
    },
  });
});
