import asyncHandler from "express-async-handler";
import Product from "../models/Product.js";
import { isSafeAssetUrl } from "../utils/validators.js";

// @desc  List marketplace products — supports category + search filters
// @route GET /api/marketplace?category=Electronics&search=macbook
// @access Public
export const getProducts = asyncHandler(async (req, res) => {
  const { category, search } = req.query;
  if (category !== undefined && typeof category !== "string") {
    res.status(400);
    throw new Error("category must be a string");
  }
  if (search !== undefined && (typeof search !== "string" || search.length > 100)) {
    res.status(400);
    throw new Error("search must be a string of at most 100 characters");
  }
  const query = { status: "available" };
  if (category && category !== "All") query.category = category;
  if (search) query.$text = { $search: search };

  const products = await Product.find(query)
    .populate("seller", "name username avatar campus")
    .sort({ createdAt: -1 });

  res.json({ success: true, data: products });
});

// @desc  Get a single product
// @route GET /api/marketplace/:id
// @access Public
export const getProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id).populate(
    "seller",
    "name username avatar campus"
  );
  if (!product) {
    res.status(404);
    throw new Error("Product not found");
  }
  res.json({ success: true, data: product });
});

// @desc  List a product for sale
// @route POST /api/marketplace
// @access Private
export const createProduct = asyncHandler(async (req, res) => {
  const { title, description, price, category, condition, campus, image } = req.body;
  const parsedPrice = typeof price === "number" ? price : typeof price === "string" && price.trim() ? Number(price) : NaN;
  if (typeof title !== "string" || !title.trim() || !Number.isFinite(parsedPrice) || parsedPrice < 0) {
    res.status(400);
    throw new Error("Title and price are required");
  }
  for (const [field, value] of Object.entries({ description, category, condition, campus, image })) {
    if (value !== undefined && typeof value !== "string") {
      res.status(400);
      throw new Error(`${field} must be a string`);
    }
  }
  if (image !== undefined && !isSafeAssetUrl(image)) {
    res.status(400);
    throw new Error("image must be a valid http(s) URL or relative path");
  }

  const product = await Product.create({
    seller: req.user._id,
    title: title.trim(),
    description,
    price: parsedPrice,
    category,
    condition,
    campus: campus || req.user.campus,
    image,
  });

  await product.populate("seller", "name username avatar campus");
  res.status(201).json({ success: true, data: product });
});

// @desc  Update own listing
// @route PATCH /api/marketplace/:id
// @access Private (seller only)
export const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    res.status(404);
    throw new Error("Product not found");
  }
  if (String(product.seller) !== String(req.user._id)) {
    res.status(403);
    throw new Error("You can only edit your own listings");
  }

  const editable = ["title", "description", "price", "category", "condition", "campus", "image", "status"];
  for (const field of ["title", "description", "category", "condition", "campus", "image", "status"]) {
    if (req.body[field] !== undefined && typeof req.body[field] !== "string") {
      res.status(400);
      throw new Error(`${field} must be a string`);
    }
  }
  if (req.body.title !== undefined && !req.body.title.trim()) {
    res.status(400);
    throw new Error("Title cannot be empty");
  }
  if (req.body.image !== undefined && !isSafeAssetUrl(req.body.image)) {
    res.status(400);
    throw new Error("image must be a valid http(s) URL or relative path");
  }
  if (req.body.price !== undefined) {
    const parsedPrice = typeof req.body.price === "number" ? req.body.price : typeof req.body.price === "string" && req.body.price.trim() ? Number(req.body.price) : NaN;
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      res.status(400);
      throw new Error("Price must be a non-negative number");
    }
    product.price = parsedPrice;
  }
  editable.forEach((field) => {
    if (field !== "price" && req.body[field] !== undefined) product[field] = req.body[field];
  });
  if (typeof product.title === "string") product.title = product.title.trim();
  if (typeof product.description === "string") product.description = product.description.trim();

  await product.save();
  await product.populate("seller", "name username avatar campus");
  res.json({ success: true, data: product });
});

// @desc  Remove own listing
// @route DELETE /api/marketplace/:id
// @access Private (seller only)
export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    res.status(404);
    throw new Error("Product not found");
  }
  if (String(product.seller) !== String(req.user._id)) {
    res.status(403);
    throw new Error("You can only delete your own listings");
  }

  await product.deleteOne();
  res.json({ success: true, message: "Listing removed" });
});
