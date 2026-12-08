require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const fs = require("fs");
const multer = require("multer");
const path = require("path");
const { timingSafeEqual, randomUUID } = require("crypto");

const app = express();
const port = Number(process.env.PORT) || 3000;
const uploadsDirectory = path.join(__dirname, "public", "uploads");
const imageExtensions = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp"
};
const uploadedImagePattern = /^\/uploads\/[a-f0-9-]+\.(?:jpg|png|webp)$/i;

fs.mkdirSync(uploadsDirectory, { recursive: true });

const uploadCakeImage = multer({
  storage: multer.diskStorage({
    destination: uploadsDirectory,
    filename: (req, file, callback) => {
      callback(null, `${randomUUID()}${imageExtensions[file.mimetype]}`);
    }
  }),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
    fields: 4,
    fieldSize: 2048,
    parts: 5
  },
  fileFilter: (req, file, callback) => {
    if (!imageExtensions[file.mimetype]) {
      const error = new Error("Chỉ chấp nhận ảnh JPG, PNG hoặc WebP.");
      error.statusCode = 400;
      callback(error);
      return;
    }
    callback(null, true);
  }
}).single("image");

const cakeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    ingredients: { type: String, default: "", trim: true, maxlength: 1000 },
    description: { type: String, default: "" },
    imageUrl: { type: String, required: true, trim: true, maxlength: 2048 },
    imageAlt: { type: String, default: "" },
    aspect: { type: String, enum: ["landscape", "portrait", "square"], default: "landscape" },
    column: { type: Number, min: 1, max: 3, default: 1 },
    createdAt: { type: Date, default: Date.now }
  },
  { versionKey: false }
);

cakeSchema.index({ category: 1, name: 1 });
const Cake = mongoose.model("Cake", cakeSchema);

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  next();
});
app.use(express.static(path.join(__dirname, "public")));
app.use(express.json({ limit: "16kb" }));

function passwordMatches(candidate) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected || typeof candidate !== "string") return false;

  const actualBuffer = Buffer.from(candidate);
  const expectedBuffer = Buffer.from(expected);
  return actualBuffer.length === expectedBuffer.length
    && timingSafeEqual(actualBuffer, expectedBuffer);
}

function requireAdmin(req, res, next) {
  if (!process.env.ADMIN_PASSWORD) {
    return res.status(503).json({ error: "Chưa cấu hình ADMIN_PASSWORD trong file .env." });
  }

  if (!passwordMatches(req.get("x-admin-password"))) {
    return res.status(401).json({ error: "Mật khẩu quản lý không đúng hoặc đã hết phiên." });
  }

  next();
}

function validateCakeInput(body, imageUrl) {
  const input = body && typeof body === "object" ? body : {};
  const name = typeof input.name === "string" ? input.name.trim() : "";
  const category = typeof input.category === "string" ? input.category.trim() : "";
  const ingredients = typeof input.ingredients === "string" ? input.ingredients.trim() : "";

  if (!name || name.length > 100) {
    return { error: "Tên bánh là bắt buộc và không được dài quá 100 ký tự." };
  }
  if (!category || category.length > 60) {
    return { error: "Danh mục là bắt buộc và không được dài quá 60 ký tự." };
  }
  if (!ingredients || ingredients.length > 1000) {
    return { error: "Thành phần là bắt buộc và không được dài quá 1000 ký tự." };
  }
  if (typeof imageUrl !== "string" || !imageUrl || imageUrl.length > 2048) {
    return { error: "Hãy chọn một ảnh hợp lệ cho sản phẩm." };
  }

  if (!uploadedImagePattern.test(imageUrl)) {
    try {
      if (new URL(imageUrl).protocol !== "https:") {
        return { error: "Ảnh cần được chọn từ thiết bị hoặc có URL HTTPS hợp lệ." };
      }
    } catch {
      return { error: "Ảnh cần được chọn từ thiết bị hoặc có URL HTTPS hợp lệ." };
    }
  }

  return { value: { name, category, ingredients, imageUrl, imageAlt: name } };
}

async function removeStoredImage(imageUrl) {
  if (!uploadedImagePattern.test(imageUrl || "")) return;
  const filename = path.basename(imageUrl);
  try {
    await fs.promises.unlink(path.join(uploadsDirectory, filename));
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

async function discardNewUpload(file) {
  if (file) await removeStoredImage(`/uploads/${file.filename}`);
}

async function cleanupOldImage(imageUrl) {
  try {
    await removeStoredImage(imageUrl);
    return undefined;
  } catch (error) {
    console.error("Could not remove replaced cake image:", error.message);
    return "Sản phẩm đã lưu nhưng ảnh cũ chưa được xóa khỏi ổ đĩa.";
  }
}

function verifyUploadedImage(req, res, next) {
  if (!req.file) return next();

  fs.promises.open(req.file.path, "r")
    .then(async (fileHandle) => {
      const signature = Buffer.alloc(12);
      try {
        await fileHandle.read(signature, 0, signature.length, 0);
      } finally {
        await fileHandle.close();
      }

      const isJpeg = req.file.mimetype === "image/jpeg"
        && signature[0] === 0xff && signature[1] === 0xd8 && signature[2] === 0xff;
      const isPng = req.file.mimetype === "image/png"
        && signature.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
      const isWebp = req.file.mimetype === "image/webp"
        && signature.toString("ascii", 0, 4) === "RIFF"
        && signature.toString("ascii", 8, 12) === "WEBP";

      if (isJpeg || isPng || isWebp) {
        next();
        return;
      }

      await discardNewUpload(req.file);
      res.status(400).json({ error: "Tệp đã chọn không phải ảnh JPG, PNG hoặc WebP hợp lệ." });
    })
    .catch(next);
}

function handleUploadError(error, req, res, next) {
  if (error instanceof multer.MulterError) {
    const status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    const message = error.code === "LIMIT_FILE_SIZE"
      ? "Ảnh không được vượt quá 5 MB."
      : "Không thể nhận tệp ảnh.";
    return res.status(status).json({ error: message });
  }
  next(error);
}

app.post("/api/admin/verify", (req, res) => {
  if (!process.env.ADMIN_PASSWORD) {
    return res.status(503).json({ error: "Chưa cấu hình ADMIN_PASSWORD trong file .env." });
  }
  if (!passwordMatches(req.body && req.body.password)) {
    return res.status(401).json({ error: "Mật khẩu quản lý không đúng." });
  }
  res.json({ ok: true });
});

app.get("/api/categories", async (req, res, next) => {
  try {
    const categories = await Cake.distinct("category");
    res.json({ data: categories.sort((a, b) => a.localeCompare(b, "vi")) });
  } catch (error) {
    next(error);
  }
});

app.get("/api/cakes", async (req, res, next) => {
  try {
    const search = String(req.query.search || "").trim().slice(0, 100);
    const category = String(req.query.category || "").trim().slice(0, 60);
    const filter = {};

    if (category && category !== "all") {
      filter.category = category;
    }

    if (search) {
      const pattern = new RegExp(escapeRegex(search), "i");
      filter.$or = [
        { name: pattern },
        { category: pattern },
        { ingredients: pattern },
        { description: pattern }
      ];
    }

    const cakes = await Cake.find(filter)
      .sort({ createdAt: -1, _id: 1 })
      .limit(60)
      .lean();

    res.json({ data: cakes, count: cakes.length });
  } catch (error) {
    next(error);
  }
});

app.post("/api/cakes", requireAdmin, uploadCakeImage, verifyUploadedImage, async (req, res, next) => {
  const imageUrl = req.file ? `/uploads/${req.file.filename}` : req.body.imageUrl;
  const validated = validateCakeInput(req.body, imageUrl);
  if (validated.error) {
    try {
      await discardNewUpload(req.file);
      return res.status(400).json({ error: validated.error });
    } catch (error) {
      return next(error);
    }
  }

  try {
    const cake = await Cake.create(validated.value);
    res.status(201).json({ data: cake });
  } catch (error) {
    try {
      await discardNewUpload(req.file);
    } catch (cleanupError) {
      console.error("Could not discard failed cake upload:", cleanupError.message);
    }
    next(error);
  }
});

app.put("/api/cakes/:id", requireAdmin, uploadCakeImage, verifyUploadedImage, async (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    try {
      await discardNewUpload(req.file);
      return res.status(400).json({ error: "Mã sản phẩm không hợp lệ." });
    } catch (error) {
      return next(error);
    }
  }

  const imageUrl = req.file ? `/uploads/${req.file.filename}` : req.body.imageUrl;
  const validated = validateCakeInput(req.body, imageUrl);
  if (validated.error) {
    try {
      await discardNewUpload(req.file);
      return res.status(400).json({ error: validated.error });
    } catch (error) {
      return next(error);
    }
  }

  try {
    const existingCake = await Cake.findById(req.params.id).lean();
    if (!existingCake) {
      await discardNewUpload(req.file);
      return res.status(404).json({ error: "Không tìm thấy sản phẩm." });
    }

    const cake = await Cake.findByIdAndUpdate(req.params.id, validated.value, {
      new: true,
      runValidators: true
    });
    const warning = existingCake.imageUrl !== cake.imageUrl
      ? await cleanupOldImage(existingCake.imageUrl)
      : undefined;
    res.json({ data: cake, ...(warning ? { warning } : {}) });
  } catch (error) {
    try {
      await discardNewUpload(req.file);
    } catch (cleanupError) {
      console.error("Could not discard failed cake upload:", cleanupError.message);
    }
    next(error);
  }
});

app.delete("/api/cakes/:id", requireAdmin, async (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: "Mã sản phẩm không hợp lệ." });
  }

  try {
    const cake = await Cake.findByIdAndDelete(req.params.id);
    if (!cake) return res.status(404).json({ error: "Không tìm thấy sản phẩm." });
    const warning = await cleanupOldImage(cake.imageUrl);
    res.json({ ok: true, ...(warning ? { warning } : {}) });
  } catch (error) {
    next(error);
  }
});

app.use((error, req, res, next) => {
  console.error("Request failed:", error.message);
  if (error.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Dữ liệu gửi lên không đúng định dạng JSON." });
  }
  if (error.statusCode === 400) {
    return res.status(400).json({ error: error.message });
  }
  if (error instanceof multer.MulterError) {
    return handleUploadError(error, req, res, next);
  }
  res.status(500).json({ error: "Có lỗi khi xử lý dữ liệu bánh. Vui lòng thử lại sau." });
});

async function start() {
  if (!process.env.MONGODB_URI) {
    throw new Error("Thiếu MONGODB_URI. Hãy tạo file .env theo mẫu .env.example.");
  }

  await mongoose.connect(process.env.MONGODB_URI);
  app.listen(port, () => {
    console.log(`Mộc Bánh đang chạy tại http://localhost:${port}`);
  });
}

start().catch((error) => {
  console.error("Không thể khởi động ứng dụng:", error.message);
  process.exitCode = 1;
});
