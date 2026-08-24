import asyncHandler from "express-async-handler";
import User from "../models/User.js";
import generateToken from "../utils/generateToken.js";

// @desc  Register a new user
// @route POST /api/auth/register
// @access Public
export const register = asyncHandler(async (req, res) => {
  const { name, username, email, password, campus } = req.body;

  if (!name || !username || !email || !password) {
    res.status(400);
    throw new Error("Name, username, email and password are all required");
  }

  const existing = await User.findOne({ $or: [{ email }, { username }] });
  if (existing) {
    res.status(409);
    throw new Error(
      existing.email === email ? "Email is already registered" : "Username is already taken"
    );
  }

  const user = await User.create({
    name,
    username,
    email,
    password,
    campus,
    avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name)}`,
  });

  res.status(201).json({
    success: true,
    token: generateToken(user._id),
    user: user.toSafeObject(),
  });
});

// @desc  Log in with email/username + password
// @route POST /api/auth/login
// @access Public
export const login = asyncHandler(async (req, res) => {
  const { identifier, password } = req.body;

  if (!identifier || !password) {
    res.status(400);
    throw new Error("Email/username and password are required");
  }

  const user = await User.findOne({
    $or: [{ email: identifier.toLowerCase() }, { username: identifier.toLowerCase() }],
  }).select("+password");

  if (!user || !(await user.comparePassword(password))) {
    res.status(401);
    throw new Error("Invalid credentials");
  }

  res.json({
    success: true,
    token: generateToken(user._id),
    user: user.toSafeObject(),
  });
});

// @desc  Get the logged-in user's own profile
// @route GET /api/auth/me
// @access Private
export const getMe = asyncHandler(async (req, res) => {
  res.json({ success: true, user: req.user.toSafeObject() });
});

// @desc  Update profile fields (name, campus, bio, avatar)
// @route PATCH /api/auth/me
// @access Private
export const updateMe = asyncHandler(async (req, res) => {
  const allowed = ["name", "campus", "bio", "avatar"];
  allowed.forEach((field) => {
    if (req.body[field] !== undefined) req.user[field] = req.body[field];
  });
  await req.user.save();
  res.json({ success: true, user: req.user.toSafeObject() });
});

// @desc  Update notification/privacy preferences
// @route PATCH /api/auth/me/preferences
// @access Private
export const updatePreferences = asyncHandler(async (req, res) => {
  const { notificationPrefs, privacyPrefs } = req.body;
  if (notificationPrefs) {
    req.user.notificationPrefs = { ...req.user.notificationPrefs.toObject(), ...notificationPrefs };
  }
  if (privacyPrefs) {
    req.user.privacyPrefs = { ...req.user.privacyPrefs.toObject(), ...privacyPrefs };
  }
  await req.user.save();
  res.json({ success: true, user: req.user.toSafeObject() });
});

// @desc  Change password
// @route PATCH /api/auth/me/password
// @access Private
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    res.status(400);
    throw new Error("Current and new password are both required");
  }

  const user = await User.findById(req.user._id).select("+password");
  if (!(await user.comparePassword(currentPassword))) {
    res.status(401);
    throw new Error("Current password is incorrect");
  }

  user.password = newPassword;
  await user.save();
  res.json({ success: true, message: "Password updated" });
});
