import express from "express";
import multer from "multer";
import StoreSettings from "../models/StoreSettings.js";
import { requireAdmin } from "../middlewares/adminAuth.js";
import { cloudinary } from "../config/cloudinary.js";

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 2, fields: 30, parts: 34 },
  fileFilter(req, file, callback) {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) {
      const error = new Error("Chỉ chấp nhận ảnh JPG, PNG hoặc WebP.");
      error.statusCode = 400;
      return callback(error);
    }
    callback(null, true);
  },
}).fields([
  { name: "storeImage", maxCount: 1 },
  { name: "ownerImage", maxCount: 1 },
]);

function uploadImage(file, folder) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: "image" },
      (error, result) => {
        if (error) reject(error);
        else resolve(result);
      },
    );
    stream.end(file.buffer);
  });
}

function isGoogleMapsUrl(value) {
  if (!value) return true;
  try {
    const url = new URL(value);
    const hostname = url.hostname.toLowerCase();
    const validHost = [
      "google.com",
      "www.google.com",
      "maps.google.com",
      "maps.app.goo.gl",
      "goo.gl",
    ].includes(hostname);
    return (
      url.protocol === "https:" &&
      validHost &&
      ((hostname !== "google.com" && hostname !== "www.google.com") ||
        url.pathname.startsWith("/maps"))
    );
  } catch {
    return false;
  }
}

router.get("/", async (req, res, next) => {
  try {
    const settings = await StoreSettings.findOne()
      .sort({ updatedAt: -1 })
      .lean();
    res.json({ success: true, data: settings || null });
  } catch (error) {
    next(error);
  }
});

router.put("/", requireAdmin, upload, async (req, res, next) => {
  const uploadedImages = [];
  let saved = false;
  try {
    const body = req.body || {};
    let rawSchedule = body.schedule;
    if (typeof rawSchedule === "string") {
      try {
        rawSchedule = JSON.parse(rawSchedule);
      } catch {
        return res
          .status(400)
          .json({ success: false, error: "Lịch mở cửa không hợp lệ." });
      }
    }
    if (rawSchedule != null && !Array.isArray(rawSchedule)) {
      return res
        .status(400)
        .json({ success: false, error: "Lịch mở cửa không hợp lệ." });
    }
    const schedule = Array.isArray(rawSchedule)
      ? rawSchedule
          .map((item) => ({
            label: String(item.label || "")
              .trim()
              .slice(0, 40),
            openTime: String(item.openTime || "").trim(),
            closeTime: String(item.closeTime || "").trim(),
            isClosed: Boolean(item.isClosed),
          }))
          .filter((item) => item.label)
      : undefined;
    const existing = await StoreSettings.findOne().sort({ updatedAt: -1 });
    const files = req.files || {};
    let storeImageUrl =
      body.storeImageUrl === undefined
        ? existing?.storeImageUrl || ""
        : String(body.storeImageUrl || "").trim();
    let storeImagePublicId = existing?.storeImagePublicId || "";
    let ownerImageUrl =
      body.ownerImageUrl === undefined
        ? existing?.ownerImageUrl || ""
        : String(body.ownerImageUrl || "").trim();
    let ownerImagePublicId = existing?.ownerImagePublicId || "";

    const update = {
      name: String(body.name || "").trim(),
      ownerName: String(body.ownerName || "").trim(),
      phone: String(body.phone || "").trim(),
      email: String(body.email || "").trim(),
      address: String(body.address || "").trim(),
      storeImageUrl,
      storeImagePublicId,
      ownerImageUrl,
      ownerImagePublicId,
      latitude:
        body.latitude === "" || body.latitude == null
          ? null
          : Number(body.latitude),
      longitude:
        body.longitude === "" || body.longitude == null
          ? null
          : Number(body.longitude),
      mapUrl: String(body.mapUrl ?? body.directionsUrl ?? "").trim(),
      mapEmbedUrl: String(body.mapEmbedUrl || "").trim(),
      directionsUrl: String(body.directionsUrl || "").trim(),
      mapQuery: String(body.mapQuery || "").trim(),
      facebookUrl: String(body.facebookUrl || "").trim(),
      messengerUrl: String(body.messengerUrl || "").trim(),
      zaloUrl: String(body.zaloUrl || "").trim(),
      tiktokUrl: String(body.tiktokUrl || "").trim(),
    };
    if (schedule) update.schedule = schedule;

    if (!update.name || !update.phone) {
      return res.status(400).json({
        success: false,
        error: "Tên cửa hàng và số điện thoại là bắt buộc.",
      });
    }
    if (!/^[0-9+().\s-]{8,20}$/.test(update.phone)) {
      return res
        .status(400)
        .json({ success: false, error: "Số điện thoại không hợp lệ." });
    }
    if (!isGoogleMapsUrl(update.mapUrl)) {
      return res.status(400).json({
        success: false,
        error: "Vui lòng nhập liên kết Google Maps hợp lệ.",
      });
    }
    update.directionsUrl = update.mapUrl;

    if (files.storeImage?.[0]) {
      const uploaded = await uploadImage(files.storeImage[0], "glu-cake/store");
      uploadedImages.push(uploaded);
      storeImageUrl = uploaded.secure_url;
      storeImagePublicId = uploaded.public_id;
    }
    if (files.ownerImage?.[0]) {
      const uploaded = await uploadImage(files.ownerImage[0], "glu-cake/store");
      uploadedImages.push(uploaded);
      ownerImageUrl = uploaded.secure_url;
      ownerImagePublicId = uploaded.public_id;
    }
    update.storeImageUrl = storeImageUrl;
    update.storeImagePublicId = storeImagePublicId;
    update.ownerImageUrl = ownerImageUrl;
    update.ownerImagePublicId = ownerImagePublicId;

    const settings = await StoreSettings.findOneAndUpdate(
      existing ? { _id: existing._id } : {},
      update,
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      },
    );
    saved = true;
    const replacedImageIds = [
      files.storeImage?.[0] && existing?.storeImagePublicId,
      files.ownerImage?.[0] && existing?.ownerImagePublicId,
    ].filter(Boolean);
    await Promise.all(
      replacedImageIds.map((publicId) =>
        cloudinary.uploader.destroy(publicId).catch(() => null),
      ),
    );
    res.json({
      success: true,
      message: "Đã lưu thông tin cửa hàng.",
      data: settings,
    });
  } catch (error) {
    if (!saved) {
      await Promise.all(
        uploadedImages.map((image) =>
          cloudinary.uploader.destroy(image.public_id).catch(() => null),
        ),
      );
    }
    next(error);
  }
});

export default router;
