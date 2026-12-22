import mongoose from "mongoose";

const contactSchema = new mongoose.Schema({
  fullName: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
  phone: { type: String, required: true, trim: true, maxlength: 20 },
  email: { type: String, trim: true, lowercase: true, maxlength: 254, default: "" },
  subject: {
    type: String,
    required: true,
    enum: ["Tư vấn sản phẩm", "Đặt bánh sinh nhật", "Đặt bánh theo yêu cầu", "Hỏi về giá sản phẩm", "Các vấn đề khác"]
  },
  message: { type: String, required: true, trim: true, minlength: 2, maxlength: 2000 },
  status: { type: String, enum: ["pending", "processing", "resolved"], default: "pending" }
}, { timestamps: true, versionKey: false });

contactSchema.index({ status: 1, createdAt: -1 });

export default mongoose.models.Contact || mongoose.model("Contact", contactSchema);
