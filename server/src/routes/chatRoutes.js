import express from "express";
import mongoose from "mongoose";
import ChatConversation from "../models/ChatConversation.js";
import ChatMessage from "../models/ChatMessage.js";
import { requireAdmin } from "../middlewares/adminAuth.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { conversationsByIp, messagesByIp, messagesByKey } from "../utils/chatLimits.js";

const router = express.Router();

function guestKey(req) {
  return String(req.headers["x-chat-key"] || "").trim();
}

function getGuest(req, res) {
  const key = guestKey(req);
  if (!/^[a-f0-9-]{36}$/i.test(key)) {
    res.status(400).json({ success: false, error: "Phiên trò chuyện không hợp lệ." });
    return null;
  }
  return key;
}

router.post("/conversations", asyncHandler(async (req, res) => {
  const key = getGuest(req, res);
  if (!key) return;
  let conversation = await ChatConversation.findOne({ visitorKey: key }).select("+visitorKey");
  if (!conversation) {
    if (!conversationsByIp.hit(req.ip)) return res.status(429).json({ success: false, error: "Bạn tạo quá nhiều hội thoại. Vui lòng thử lại sau." });
    const name = String(req.body?.customerName || "").trim().slice(0, 100);
    conversation = await ChatConversation.create({
      visitorKey: key,
      customerName: name || "Khách truy cập"
    });
  }
  res.status(200).json({
    success: true,
    data: { _id: conversation._id, status: conversation.status, customerName: conversation.customerName }
  });
}));

router.get("/conversations/:id/messages", asyncHandler(async (req, res) => {
  const key = getGuest(req, res);
  if (!key) return;
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ success: false, error: "Mã hội thoại không hợp lệ." });
  }
  const conversation = await ChatConversation.findOne({ _id: req.params.id, visitorKey: key }).select("+visitorKey");
  if (!conversation) return res.status(404).json({ success: false, error: "Không tìm thấy hội thoại." });
  const messages = await ChatMessage.find({ conversation: conversation._id }).sort({ createdAt: 1 }).lean();
  const publicConversation = conversation.toObject();
  delete publicConversation.visitorKey;
  res.json({ success: true, data: { conversation: publicConversation, messages } });
}));

router.post("/conversations/:id/messages", asyncHandler(async (req, res) => {
  const key = getGuest(req, res);
  if (!key) return;
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ success: false, error: "Mã hội thoại không hợp lệ." });
  }
  const conversation = await ChatConversation.findOne({ _id: req.params.id, visitorKey: key }).select("+visitorKey");
  if (!conversation) return res.status(404).json({ success: false, error: "Không tìm thấy hội thoại." });

  if (!messagesByIp.hit(req.ip) || !messagesByKey.hit(key)) {
    return res.status(429).json({ success: false, error: "Bạn gửi tin nhắn quá nhanh. Vui lòng thử lại sau." });
  }

  const content = String(req.body?.content || "").trim();
  if (!content || content.length > 2000) {
    return res.status(400).json({ success: false, error: "Nội dung tin nhắn không hợp lệ." });
  }
  const message = await ChatMessage.create({
    conversation: conversation._id,
    senderType: "customer",
    senderName: conversation.customerName,
    content
  });
  conversation.lastMessageAt = message.createdAt;
  await conversation.save();
  const io = req.app.get("io");
  io?.to(`conversation:${conversation._id}`).emit("chat:new-message", message);
  io?.to("staff").emit("chat:conversation-updated", { conversationId: conversation._id });
  res.status(201).json({ success: true, data: message });
}));

router.get("/admin/conversations", requireAdmin, asyncHandler(async (req, res) => {
  const conversations = await ChatConversation.find().sort({ lastMessageAt: -1 }).lean();
  const ids = conversations.map((item) => item._id);
  const latest = await ChatMessage.aggregate([
    { $match: { conversation: { $in: ids } } },
    { $sort: { createdAt: -1 } },
    { $group: { _id: "$conversation", message: { $first: "$$ROOT" } } }
  ]);
  const latestMap = new Map(latest.map((item) => [String(item._id), item.message]));
  res.json({
    success: true,
    data: conversations.map((item) => ({ ...item, latestMessage: latestMap.get(String(item._id)) || null }))
  });
}));

router.get("/admin/conversations/:id/messages", requireAdmin, asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, error: "Mã hội thoại không hợp lệ." });
  const conversation = await ChatConversation.findById(req.params.id).lean();
  if (!conversation) return res.status(404).json({ success: false, error: "Không tìm thấy hội thoại." });
  const messages = await ChatMessage.find({ conversation: conversation._id }).sort({ createdAt: 1 }).lean();
  res.json({ success: true, data: { conversation, messages } });
}));

router.patch("/admin/conversations/:id/status", requireAdmin, asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, error: "Mã hội thoại không hợp lệ." });
  if (!["open", "resolved"].includes(req.body?.status)) return res.status(400).json({ success: false, error: "Trạng thái hội thoại không hợp lệ." });
  const conversation = await ChatConversation.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true }).lean();
  if (!conversation) return res.status(404).json({ success: false, error: "Không tìm thấy hội thoại." });
  res.json({ success: true, data: conversation });
}));

router.post("/admin/conversations/:id/messages", requireAdmin, asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, error: "Mã hội thoại không hợp lệ." });
  const conversation = await ChatConversation.findById(req.params.id);
  if (!conversation) return res.status(404).json({ success: false, error: "Không tìm thấy hội thoại." });
  const content = String(req.body?.content || "").trim();
  if (!content || content.length > 2000) return res.status(400).json({ success: false, error: "Nội dung tin nhắn không hợp lệ." });
  const message = await ChatMessage.create({
    conversation: conversation._id,
    senderType: "staff",
    senderName: "Nhân viên Glu Cake",
    content
  });
  conversation.lastMessageAt = message.createdAt;
  await conversation.save();
  const io = req.app.get("io");
  io?.to(`conversation:${conversation._id}`).emit("chat:new-message", message);
  io?.to("staff").emit("chat:conversation-updated", { conversationId: conversation._id });
  res.status(201).json({ success: true, data: message });
}));

export default router;
