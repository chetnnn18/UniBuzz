import asyncHandler from "express-async-handler";
import Happening from "../models/Happening.js";

// @desc  List happenings — optional category filter
// @route GET /api/happenings?category=Placement
// @access Public
export const getHappenings = asyncHandler(async (req, res) => {
  const { category } = req.query;
  if (category !== undefined && typeof category !== "string") {
    res.status(400);
    throw new Error("category must be a string");
  }
  if (category && !["Placement", "Hiring", "Event", "Campus", "All"].includes(category)) {
    res.status(400);
    throw new Error("category is invalid");
  }
  const query = {};
  if (category && category !== "All") query.category = category;

  const happenings = await Happening.find(query).sort({ createdAt: -1 }).limit(50);
  res.json({ success: true, data: happenings });
});

// @desc  Post a happening (moderator/admin only)
// @route POST /api/happenings
// @access Private
export const createHappening = asyncHandler(async (req, res) => {
  if (!["moderator", "admin"].includes(req.user.role)) {
    res.status(403);
    throw new Error("Only moderators can post campus happenings");
  }

  const { title, company, category } = req.body;
  if (typeof title !== "string" || !title.trim()) {
    res.status(400);
    throw new Error("Title is required");
  }
  if (company !== undefined && typeof company !== "string") {
    res.status(400);
    throw new Error("company must be a string");
  }
  if (category !== undefined && typeof category !== "string") {
    res.status(400);
    throw new Error("category must be a string");
  }

  const happening = await Happening.create({
    title: title.trim(),
    company,
    category,
    postedBy: req.user._id,
  });

  res.status(201).json({ success: true, data: happening });
});

// @desc  Delete a happening (moderator/admin only)
// @route DELETE /api/happenings/:id
// @access Private
export const deleteHappening = asyncHandler(async (req, res) => {
  if (!["moderator", "admin"].includes(req.user.role)) {
    res.status(403);
    throw new Error("Only moderators can remove campus happenings");
  }

  const happening = await Happening.findById(req.params.id);
  if (!happening) {
    res.status(404);
    throw new Error("Happening not found");
  }

  await happening.deleteOne();
  res.json({ success: true, message: "Happening removed" });
});
