import mongoose from "mongoose";

const scheduleSchema = new mongoose.Schema({
  label: { type: String, required: true, trim: true, maxlength: 40 },
  openTime: { type: String, default: "" },
  closeTime: { type: String, default: "" },
  isClosed: { type: Boolean, default: false }
}, { _id: false });

const storeSettingsSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100, default: "Glu Cake" },
  ownerName: { type: String, trim: true, maxlength: 100, default: "" },
  phone: { type: String, trim: true, maxlength: 20, default: "" },
  email: { type: String, trim: true, lowercase: true, maxlength: 254, default: "" },
  address: { type: String, trim: true, maxlength: 255, default: "" },
  storeImageUrl: { type: String, trim: true, maxlength: 2048, default: "" },
  storeImagePublicId: { type: String, trim: true, default: "" },
  ownerImageUrl: { type: String, trim: true, maxlength: 2048, default: "" },
  ownerImagePublicId: { type: String, trim: true, default: "" },
  latitude: { type: Number, default: null },
  longitude: { type: Number, default: null },
  mapUrl: { type: String, trim: true, maxlength: 2048, default: "" },
  mapEmbedUrl: { type: String, trim: true, maxlength: 2048, default: "" },
  directionsUrl: { type: String, trim: true, maxlength: 2048, default: "" },
  mapQuery: { type: String, trim: true, maxlength: 255, default: "" },
  facebookUrl: { type: String, trim: true, maxlength: 2048, default: "" },
  messengerUrl: { type: String, trim: true, maxlength: 2048, default: "" },
  zaloUrl: { type: String, trim: true, maxlength: 2048, default: "" },
  tiktokUrl: { type: String, trim: true, maxlength: 2048, default: "" },
  schedule: { type: [scheduleSchema], default: [
    { label: "Thứ 2", openTime: "06:00", closeTime: "22:30", isClosed: false },
    { label: "Thứ 3", openTime: "06:00", closeTime: "22:30", isClosed: false },
    { label: "Thứ 4", openTime: "06:00", closeTime: "22:30", isClosed: false },
    { label: "Thứ 5", openTime: "06:00", closeTime: "22:30", isClosed: false },
    { label: "Thứ 6", openTime: "06:00", closeTime: "22:30", isClosed: false },
    { label: "Thứ 7", openTime: "06:00", closeTime: "22:30", isClosed: false },
    { label: "Chủ nhật", openTime: "06:00", closeTime: "22:30", isClosed: false }
  ] }
}, { timestamps: true, versionKey: false });

export default mongoose.models.StoreSettings
  || mongoose.model("StoreSettings", storeSettingsSchema);
