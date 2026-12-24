import express from "express";
import multer from "multer";
import mongoose from "mongoose";
import Cake from "../models/Cake.js";
import Category from "../models/Category.js";
import { requireAdmin } from "../middlewares/adminAuth.js";
import { cloudinary } from "../config/cloudinary.js";

const router = express.Router();
function parseJsonOptions(value, fallback = []) {
  if (typeof value !== "string" || !value.trim()) return fallback;
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}
function cleanPricedOptions(value) {
  return parseJsonOptions(value).map((item) => ({
    name: String(item?.name || "").trim(),
    price: Math.max(0, Number(item?.price) || 0),
    sizePrices: Array.isArray(item?.sizePrices)
      ? item.sizePrices.map((entry) => ({
        size: String(entry?.size || "").trim(),
        price: Math.max(0, Number(entry?.price) || 0)
      })).filter((entry) => entry.size)
      : undefined
  })).filter((item) => item.name);
}
function cleanQuantityOptions(value) {
  return parseJsonOptions(value).map((item) => ({
    name: String(item?.name || "").trim(),
    quantity: Math.min(1000, Math.max(1, Number(item?.quantity) || 1)),
    price: Math.max(0, Number(item?.price) || 0)
  })).filter((item) => item.name);
}
function getCakeOptions(body) {
  return {
    basePrice: Math.max(0, Number(body.basePrice) || 0),
    cakeBases: cleanPricedOptions(body.cakeBases),
    creamTypes: cleanPricedOptions(body.creamTypes),
    decorationStyles: cleanPricedOptions(body.decorationStyles),
    sizes: cleanPricedOptions(body.sizes),
    heights: cleanPricedOptions(body.heights),
    accessories: cleanPricedOptions(body.accessories),
    quantityOptions: cleanQuantityOptions(body.quantityOptions)
  };
}
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 30, parts: 40 },
  fileFilter(req, file, callback) {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) {
      const error = new Error("Chỉ chấp nhận ảnh JPG, PNG hoặc WebP.");
      error.statusCode = 400;
      return callback(error);
    }
    callback(null, true);
  }
}).single("image");

router.get("/categories", async (req, res, next) => {
  try {
    const categories = await Cake.distinct("category");
    res.json({ data: categories.sort((a, b) => a.localeCompare(b, "vi")), count: categories.length });
  } catch (error) { next(error); }
});

router.get("/", async (req, res, next) => {
  try {
    const search = String(req.query.search || "").trim().slice(0, 100);
    const category = String(req.query.category || "").trim().slice(0, 60);
    const filter = {};
    if (category && category !== "all") filter.category = category;
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const pattern = new RegExp(escaped, "i");
      filter.$or = [{ name: pattern }, { category: pattern }, { ingredients: pattern }, { description: pattern }];
    }
    const cakes = await Cake.find(filter).sort({ createdAt: -1, _id: 1 }).lean();
    res.json({ data: cakes, count: cakes.length });
  } catch (error) { next(error); }
});

router.get("/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, error: "Mã sản phẩm không hợp lệ." });
    }
    const cake = await Cake.findById(req.params.id).lean();
    if (!cake) {
      return res.status(404).json({ success: false, error: "Không tìm thấy sản phẩm." });
    }
    res.json({ success: true, data: cake });
  } catch (error) { next(error); }
});

router.post("/", requireAdmin, upload, async (req, res, next) => {
  try {
    let imageUrl = typeof req.body.imageUrl === "string" ? req.body.imageUrl.trim() : "";
    let imagePublicId = "";
    if (req.file) {
      const uploaded = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream({ folder: "glu-cake/cakes", resource_type: "image" }, (error, result) => {
          if (error) reject(error); else resolve(result);
        });
        stream.end(req.file.buffer);
      });
      imageUrl = uploaded.secure_url;
      imagePublicId = uploaded.public_id;
    }
    const name = String(req.body.name || "").trim();
    const categoryName = String(req.body.category || "").trim();
    const ingredients = String(req.body.ingredients || "").trim();
    if (!name || !categoryName || !imageUrl) {
      return res.status(400).json({ success: false, error: "Tên, danh mục và ảnh là bắt buộc." });
    }
    if (name.length > 100 || categoryName.length > 60 || ingredients.length > 1000) {
      return res.status(400).json({ success: false, error: "Thông tin sản phẩm vượt quá độ dài cho phép." });
    }
    const category = await Category.findOne({ name: categoryName, isActive: true });
    const legacyCategory = !category
      ? await Cake.exists({ category: categoryName })
      : true;
    if (!legacyCategory) {
      return res.status(400).json({ success: false, error: "Danh mục sản phẩm không hợp lệ." });
    }
    const cake = await Cake.create({
      name,
      category: categoryName,
      ingredients,
      imageUrl,
      imagePublicId,
      ...getCakeOptions(req.body)
    });
    res.status(201).json({ success: true, data: cake });
  } catch (error) { next(error); }
});

router.put("/:id", requireAdmin, upload, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, error: "Mã sản phẩm không hợp lệ." });
    const existing = await Cake.findById(req.params.id);
    if (!existing) return res.status(404).json({ success: false, error: "Không tìm thấy sản phẩm." });
    let imageUrl = existing.imageUrl;
    let imagePublicId = existing.imagePublicId || "";
    if (req.file) {
      const uploaded = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream({ folder: "glu-cake/cakes", resource_type: "image" }, (error, result) => {
          if (error) reject(error); else resolve(result);
        });
        stream.end(req.file.buffer);
      });
      if (imagePublicId) await cloudinary.uploader.destroy(imagePublicId).catch(() => null);
      imageUrl = uploaded.secure_url;
      imagePublicId = uploaded.public_id;
    }
    const name = String(req.body.name || existing.name).trim();
    const categoryName = String(req.body.category || existing.category).trim();
    const ingredients = String(req.body.ingredients ?? existing.ingredients).trim();
    if (!name || !categoryName) {
      return res.status(400).json({ success: false, error: "Tên và danh mục là bắt buộc." });
    }
    if (name.length > 100 || categoryName.length > 60 || ingredients.length > 1000) {
      return res.status(400).json({ success: false, error: "Thông tin sản phẩm vượt quá độ dài cho phép." });
    }
    existing.name = name;
    existing.category = categoryName;
    existing.ingredients = ingredients;
    existing.imageUrl = imageUrl;
    existing.imagePublicId = imagePublicId;
    Object.assign(existing, getCakeOptions(req.body));
    await existing.save();
    res.json({ success: true, data: existing });
  } catch (error) { next(error); }
});

router.delete("/:id", requireAdmin, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, error: "Mã sản phẩm không hợp lệ." });
    const cake = await Cake.findByIdAndDelete(req.params.id);
    if (!cake) return res.status(404).json({ success: false, error: "Không tìm thấy sản phẩm." });
    if (cake.imagePublicId) await cloudinary.uploader.destroy(cake.imagePublicId).catch(() => null);
    res.json({ success: true, ok: true });
  } catch (error) { next(error); }
});

export default router;
