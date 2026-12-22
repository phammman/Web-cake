import mongoose from "mongoose";

const conversationSchema = new mongoose.Schema({
  visitorKey: { type: String, required: true, unique: true, select: false },
  customerName: { type: String, trim: true, maxlength: 100, default: "Khách truy cập" },
  status: { type: String, enum: ["open", "resolved"], default: "open" },
  lastMessageAt: { type: Date, default: Date.now }
}, { timestamps: true, versionKey: false });

conversationSchema.index({ status: 1, lastMessageAt: -1 });

export default mongoose.models.ChatConversation
  || mongoose.model("ChatConversation", conversationSchema);
