import express from "express";
import mongoose from "mongoose";
import Contact from "../models/Contact.js";
import { requireAdmin } from "../middlewares/adminAuth.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { contactRateLimit } from "../middlewares/contactRateLimit.js";

const router = express.Router();
const subjects = ["Tư vấn sản phẩm", "Đặt bánh sinh nhật", "Đặt bánh theo yêu cầu", "Hỏi về giá sản phẩm", "Các vấn đề khác"];
const statuses = ["pending", "processing", "resolved"];

router.post("/", contactRateLimit, asyncHandler(async (req, res) => {
  const body = req.body || {};
  const fullName = typeof body.fullName === "string" ? body.fullName.trim().replace(/[^\P{C}\t\n\r]/gu, "") : "";
  const phone = typeof body.phone === "string" ? body.phone.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const subject = typeof body.subject === "string" ? body.subject.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";

  if (fullName.length < 2 || fullName.length > 100) return res.status(400).json({ success: false, error: "Họ và tên không hợp lệ." });
  if (!/^[0-9+().\s-]{8,20}$/.test(phone)) return res.status(400).json({ success: false, error: "Số điện thoại không hợp lệ." });
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ success: false, error: "Email không hợp lệ." });
  if (!subjects.includes(subject)) return res.status(400).json({ success: false, error: "Chủ đề liên hệ không hợp lệ." });
  if (message.length < 2 || message.length > 2000) return res.status(400).json({ success: false, error: "Nội dung liên hệ không hợp lệ." });

  try {
    const contact = await Contact.create({ fullName, phone, email: email || undefined, subject, message, status: "pending" });
    res.status(201).json({
      success: true,
      message: "Đã nhận yêu cầu liên hệ thành công.",
      data: { _id: contact._id, fullName: contact.fullName, subject: contact.subject, status: contact.status, createdAt: contact.createdAt }
    });
  } catch (error) {
    console.error("Contact create failed:", error.message);
    res.status(503).json({ success: false, error: "Không thể lưu yêu cầu lúc này." });
  }
}));

router.get("/stats", requireAdmin, asyncHandler(async (req, res) => {
  const stats = await Promise.all(statuses.map((status) => Contact.countDocuments({ status })));
  const [pending, processing, resolved] = stats;
  res.json({ success: true, data: { total: pending + processing + resolved, pending, processing, resolved } });
}));

router.get("/", requireAdmin, asyncHandler(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
  const search = String(req.query.search || "").trim().slice(0, 100);
  const status = String(req.query.status || "all");
  const filter = {};
  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const pattern = new RegExp(escaped, "i");
    filter.$or = [{ fullName: pattern }, { phone: pattern }];
  }
  if (status !== "all") {
    if (!statuses.includes(status)) return res.status(400).json({ success: false, error: "Trạng thái lọc không hợp lệ." });
    filter.status = status;
  }
  if (req.query.from || req.query.to) {
    filter.createdAt = {};
    if (req.query.from) {
      const from = new Date(`${req.query.from}T00:00:00.000Z`);
      if (!Number.isNaN(from.getTime())) filter.createdAt.$gte = from;
    }
    if (req.query.to) {
      const to = new Date(`${req.query.to}T23:59:59.999Z`);
      if (!Number.isNaN(to.getTime())) filter.createdAt.$lte = to;
    }
  }
  const [data, total] = await Promise.all([
    Contact.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Contact.countDocuments(filter)
  ]);
  res.json({ success: true, data, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
}));

router.get("/:id", requireAdmin, asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, error: "Mã liên hệ không hợp lệ." });
  const contact = await Contact.findById(req.params.id).lean();
  if (!contact) return res.status(404).json({ success: false, error: "Không tìm thấy yêu cầu liên hệ." });
  res.json({ success: true, data: contact });
}));

router.patch("/:id/status", requireAdmin, asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, error: "Mã liên hệ không hợp lệ." });
  const status = req.body?.status;
  if (!statuses.includes(status)) return res.status(400).json({ success: false, error: "Trạng thái cập nhật không hợp lệ." });
  const contact = await Contact.findByIdAndUpdate(req.params.id, { status }, { new: true, runValidators: true }).lean();
  if (!contact) return res.status(404).json({ success: false, error: "Không tìm thấy yêu cầu liên hệ." });
  res.json({ success: true, message: "Đã cập nhật trạng thái.", data: contact });
}));

router.delete("/:id", requireAdmin, asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, error: "Mã liên hệ không hợp lệ." });
  const contact = await Contact.findByIdAndDelete(req.params.id).lean();
  if (!contact) return res.status(404).json({ success: false, error: "Không tìm thấy yêu cầu liên hệ." });
  res.json({ success: true, message: "Đã xóa yêu cầu liên hệ.", data: { _id: contact._id } });
}));

export default router;
