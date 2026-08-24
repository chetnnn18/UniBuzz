import asyncHandler from "express-async-handler";
import Product from "../models/Product.js";

// @desc  List marketplace products — supports category + search filters
// @route GET /api/marketplace?category=Electronics&search=macbook
// @access Public
export const getProducts = asyncHandler(async (req, res) => {
  const { category, search } = req.query;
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
  if (!title?.trim() || price === undefined) {
    res.status(400);
    throw new Error("Title and price are required");
  }

  const product = await Product.create({
    seller: req.user._id,
    title: title.trim(),
    description,
    price,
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
  editable.forEach((field) => {
    if (req.body[field] !== undefined) product[field] = req.body[field];
  });

  await product.save();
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
