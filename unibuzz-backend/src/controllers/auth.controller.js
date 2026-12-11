import asyncHandler from "express-async-handler";
import User from "../models/User.js";
import generateToken from "../utils/generateToken.js";
import jwt from "jsonwebtoken";
import { getLoginIdentityQuery, isSafeAssetUrl, isValidCollegeRegistrationNumber, isValidEmail, isValidPassword, normalizeEmail } from "../utils/validators.js";

const cookieOptions = {
  httpOnly: true,
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 30 * 24 * 60 * 60 * 1000,
};

function sendAuthenticatedUser(res, user, status = 200) {
  const token = generateToken(user);
  res.cookie("token", token, cookieOptions);
  return res.status(status).json({ success: true, token, user: user.toSafeObject() });
}

// @desc  Register a new user
// @route POST /api/auth/register
// @access Public
export const register = asyncHandler(async (req, res) => {
  const { name, username, email, password, campus, collegeRegistrationNumber } = req.body;

  if (![name, username, email, password, collegeRegistrationNumber].every((value) => typeof value === "string" && value.trim())) {
    res.status(400);
    throw new Error("Name, username, email, college registration number and password are all required");
  }

  const normalizedEmail = normalizeEmail(email);
  if (!isValidEmail(normalizedEmail)) {
    res.status(400);
    throw new Error("Please enter a valid email address");
  }
  if (!isValidCollegeRegistrationNumber(collegeRegistrationNumber)) {
    res.status(400);
    throw new Error("College registration number must contain at least 8 digits with no spaces or symbols");
  }
  if (!isValidPassword(password)) {
    res.status(400);
    throw new Error("Password must be at least 8 characters and include a special character");
  }
  if (campus !== undefined && typeof campus !== "string") {
    res.status(400);
    throw new Error("Campus must be a string");
  }
  const normalizedUsername = username.trim().toLowerCase();
  const existing = await User.findOne({
    $or: [
      { email: normalizedEmail },
      { username: normalizedUsername },
      { collegeRegistrationNumber },
    ],
  });
  if (existing) {
    res.status(409);
    throw new Error("An account already exists with one or more of these details");
  }

  const user = await User.create({
    name: name.trim(),
    username: normalizedUsername,
    email: normalizedEmail,
    collegeRegistrationNumber,
    password,
    campus,
    avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name.trim())}`,
  });

  sendAuthenticatedUser(res, user, 201);
});

// @desc  Log in with email or college registration number + password
// @route POST /api/auth/login
// @access Public
export const login = asyncHandler(async (req, res) => {
  const { identifier, email, password } = req.body;
  const rawIdentifier = identifier ?? email;

  if (typeof rawIdentifier !== "string" || !rawIdentifier.trim() || typeof password !== "string" || !password) {
    res.status(400);
    throw new Error("Email or college registration number and password are required");
  }

  const identityQuery = getLoginIdentityQuery(rawIdentifier);
  const user = await User.findOne(identityQuery).select("+password +tokenVersion");

  if (!user || !(await user.comparePassword(password))) {
    res.status(401);
    throw new Error("Invalid credentials");
  }

  sendAuthenticatedUser(res, user);
});

export const logout = asyncHandler(async (req, res) => {
  const authorization = req.headers.authorization;
  const token = req.cookies?.token || (authorization?.startsWith("Bearer ") ? authorization.slice(7).trim() : null);
  if (token && process.env.JWT_SECRET) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select("+tokenVersion");
      if (user && (decoded.ver ?? 0) === (user.tokenVersion || 0)) {
        user.tokenVersion = (user.tokenVersion || 0) + 1;
        await user.save();
      }
    } catch {
      // Always clear the browser cookie, even if the supplied session is invalid.
    }
  }
  const { maxAge, ...clearOptions } = cookieOptions;
  res.clearCookie("token", clearOptions);
  res.json({ success: true, message: "Logged out" });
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
  if (allowed.some((field) => req.body[field] !== undefined && typeof req.body[field] !== "string")) {
    res.status(400);
    throw new Error("Profile fields must be strings");
  }
  if (req.body.name !== undefined && !req.body.name.trim()) {
    res.status(400);
    throw new Error("Name cannot be empty");
  }
  if (req.body.avatar !== undefined && !isSafeAssetUrl(req.body.avatar)) {
    res.status(400);
    throw new Error("Avatar must be a valid http(s) URL or relative path");
  }
  allowed.forEach((field) => {
    if (req.body[field] !== undefined) req.user[field] = req.body[field].trim();
  });
  await req.user.save();
  res.json({ success: true, user: req.user.toSafeObject() });
});

// One-time completion path for legacy accounts created before this field existed.
export const addCollegeRegistrationNumber = asyncHandler(async (req, res) => {
  const { collegeRegistrationNumber } = req.body;
  if (!isValidCollegeRegistrationNumber(collegeRegistrationNumber)) {
    res.status(400);
    throw new Error("College registration number must contain at least 8 digits with no spaces or symbols");
  }
  if (req.user.collegeRegistrationNumber) {
    res.status(409);
    throw new Error("College registration number has already been set");
  }
  req.user.collegeRegistrationNumber = collegeRegistrationNumber;
  await req.user.save();
  res.json({ success: true, user: req.user.toSafeObject() });
});

// @desc  Update notification/privacy preferences
// @route PATCH /api/auth/me/preferences
// @access Private
export const updatePreferences = asyncHandler(async (req, res) => {
  const { notificationPrefs, privacyPrefs } = req.body;
  for (const [name, value] of [["notificationPrefs", notificationPrefs], ["privacyPrefs", privacyPrefs]]) {
    if (value !== undefined && (!value || typeof value !== "object" || Array.isArray(value))) {
      res.status(400);
      throw new Error(`${name} must be an object`);
    }
  }
  if (notificationPrefs) {
    req.user.notificationPrefs = { ...req.user.notificationPrefs.toObject(), ...pickBooleans(notificationPrefs, ["comments", "dms", "communityActivity", "weeklyDigest"]) };
  }
  if (privacyPrefs) {
    req.user.privacyPrefs = { ...req.user.privacyPrefs.toObject(), ...pickBooleans(privacyPrefs, ["showProfile", "allowDmsFromAnyone", "showOnlineStatus"]) };
  }
  await req.user.save();
  res.json({ success: true, user: req.user.toSafeObject() });
});

function pickBooleans(value, allowed) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(allowed.filter((key) => typeof value[key] === "boolean").map((key) => [key, value[key]]));
}

// @desc  Change password
// @route PATCH /api/auth/me/password
// @access Private
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (typeof currentPassword !== "string" || !currentPassword || typeof newPassword !== "string" || !newPassword) {
    res.status(400);
    throw new Error("Current and new password are both required");
  }
  if (!isValidPassword(newPassword)) {
    res.status(400);
    throw new Error("New password must be at least 8 characters and include a special character");
  }

  const user = await User.findById(req.user._id).select("+password +tokenVersion");
  if (!user) {
    res.status(401);
    throw new Error("Not authorized: user no longer exists");
  }
  if (!(await user.comparePassword(currentPassword))) {
    res.status(401);
    throw new Error("Current password is incorrect");
  }

  user.password = newPassword;
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();
  const token = generateToken(user);
  res.cookie("token", token, cookieOptions);
  res.json({ success: true, token, message: "Password updated; other sessions were signed out" });
});
