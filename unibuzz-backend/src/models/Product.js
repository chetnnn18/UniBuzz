import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    seller: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, maxlength: 1000, default: "" },
    price: { type: Number, required: true, min: 0 },
    category: {
      type: String,
      enum: ["Electronics", "Books", "Furniture", "Cycles", "Accessories", "Other"],
      default: "Other",
    },
    condition: {
      type: String,
      enum: ["Like New", "Excellent", "Good", "Used"],
      default: "Good",
    },
    campus: { type: String, default: "LPU, Punjab" },
    image: { type: String, default: "" },
    status: { type: String, enum: ["available", "sold"], default: "available" },
  },
  { timestamps: true }
);

productSchema.index({ title: "text", description: "text" });

export default mongoose.model("Product", productSchema);
