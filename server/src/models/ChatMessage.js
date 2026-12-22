import mongoose from "mongoose";

const messageSchema = new mongoose.Schema({
  conversation: { type: mongoose.Schema.Types.ObjectId, ref: "ChatConversation", required: true, index: true },
  senderType: { type: String, enum: ["customer", "staff"], required: true },
  senderName: { type: String, trim: true, maxlength: 100, default: "" },
  content: { type: String, required: true, trim: true, minlength: 1, maxlength: 2000 },
  createdAt: { type: Date, default: Date.now }
}, { versionKey: false });

messageSchema.index({ conversation: 1, createdAt: 1 });

export default mongoose.models.ChatMessage
  || mongoose.model("ChatMessage", messageSchema);
