import express from "express";
import Category from "../models/Category.js";
import Cake from "../models/Cake.js";
import { requireAdmin } from "../middlewares/adminAuth.js";

const router = express.Router();

router.get("/", async (req, res, next) => {
  try {
    let categories = await Category.find({ isActive: true }).sort({ sortOrder: 1, name: 1 }).lean();
    const names = await Cake.distinct("category");
    const managedNames = new Set(categories.map((category) => category.name));
    const missingLegacyCategories = names
      .filter((name) => !managedNames.has(name))
      .sort((a, b) => a.localeCompare(b, "vi"))
      .map((name, index) => ({
        _id: `legacy-${index}`,
        name,
        sortOrder: categories.length + index,
        isActive: true,
        legacy: true
      }));
    if (missingLegacyCategories.length > 0) {
      categories = [...categories, ...missingLegacyCategories];
    }
    res.json({ success: true, data: categories });
  } catch (error) { next(error); }
});

router.post("/", requireAdmin, async (req, res, next) => {
  try {
    const name = String(req.body?.name || "").trim();
    if (!name || name.length > 60) return res.status(400).json({ success: false, error: "Tên danh mục không hợp lệ." });
    const category = await Category.create({ name, sortOrder: Number(req.body.sortOrder) || 0 });
    res.status(201).json({ success: true, data: category });
  } catch (error) {
    if (error.code === 11000) return res.status(400).json({ success: false, error: "Danh mục đã tồn tại." });
    next(error);
  }
});

router.put("/:id", requireAdmin, async (req, res, next) => {
  try {
    const name = String(req.body?.name || "").trim();
    if (!name || name.length > 60) return res.status(400).json({ success: false, error: "Tên danh mục không hợp lệ." });
    if (String(req.params.id).startsWith("legacy-")) {
      const originalName = String(req.body.originalName || "").trim();
      const category = await Category.findOneAndUpdate(
        { name: originalName || name },
        { name, sortOrder: Number(req.body.sortOrder) || 0, isActive: true },
        { upsert: true, new: true, runValidators: true }
      );
      if (originalName && originalName !== name) {
        await Cake.updateMany({ category: originalName }, { $set: { category: name } });
      }
      return res.json({ success: true, data: category });
    }
    const category = await Category.findByIdAndUpdate(
      req.params.id,
      { name, sortOrder: Number(req.body.sortOrder) || 0, isActive: req.body.isActive !== false },
      { new: true, runValidators: true }
    );
    if (!category) return res.status(404).json({ success: false, error: "Không tìm thấy danh mục." });
    res.json({ success: true, data: category });
  } catch (error) {
    if (error.code === 11000) return res.status(400).json({ success: false, error: "Danh mục đã tồn tại." });
    next(error);
  }
});

router.delete("/:id", requireAdmin, async (req, res, next) => {
  try {
    if (String(req.params.id).startsWith("legacy-")) {
      return res.status(400).json({ success: false, error: "Danh mục này được tạo từ sản phẩm hiện có. Hãy thêm lại danh mục trước khi quản lý." });
    }
    const category = await Category.findById(req.params.id);
    if (!category) return res.status(404).json({ success: false, error: "Không tìm thấy danh mục." });
    const cakeCount = await Cake.countDocuments({ category: category.name });
    if (cakeCount > 0) return res.status(400).json({ success: false, error: "Không thể xóa danh mục đang có sản phẩm." });
    await category.deleteOne();
    res.json({ success: true, message: "Đã xóa danh mục." });
  } catch (error) { next(error); }
});

export default router;
