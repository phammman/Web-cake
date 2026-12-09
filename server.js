
require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const multer = require("multer");
const path = require("path");
const { timingSafeEqual, randomUUID } = require("crypto");
const cloudinary = require("cloudinary").v2;

const app = express();
const port = Number(process.env.PORT) || 3000;

// ======================================================
// 1. CẤU HÌNH CLOUDINARY
// ======================================================

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

const imageExtensions = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp"
};

// Chỉ nhận ảnh được upload bởi hệ thống cũ.
// Giữ lại để tương thích với dữ liệu cũ.
const uploadedImagePattern =
  /^\/uploads\/[a-f0-9-]+\.(?:jpg|png|webp)$/i;

// ======================================================
// 2. KẾT NỐI MONGODB
// ======================================================

// Tái sử dụng kết nối MongoDB giữa các lần gọi Function.
let cachedConnection = null;

async function connectDB() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!process.env.MONGODB_URI) {
    throw new Error("Thiếu MONGODB_URI trong Environment Variables.");
  }

  if (!cachedConnection) {
    cachedConnection = mongoose.connect(process.env.MONGODB_URI)
      .catch((error) => {
        cachedConnection = null;
        throw error;
      });
  }

  try {
    await cachedConnection;
    return mongoose.connection;
  } catch (error) {
    cachedConnection = null;
    throw error;
  }
}

// ======================================================
// 3. CẤU HÌNH MULTER
// ======================================================

// Lưu ảnh tạm trong RAM, không ghi vào ổ đĩa.
// Sau đó Backend sẽ chuyển ảnh lên Cloudinary.
const uploadCakeImage = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
    fields: 4,
    fieldSize: 2048,
    parts: 5
  },

  fileFilter: (req, file, callback) => {
    if (!imageExtensions[file.mimetype]) {
      const error = new Error(
        "Chỉ chấp nhận ảnh JPG, PNG hoặc WebP."
      );

      error.statusCode = 400;
      return callback(error);
    }

    callback(null, true);
  }
}).single("image");

// ======================================================
// 4. MODEL CAKE
// ======================================================

const cakeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },

    category: {
      type: String,
      required: true,
      trim: true
    },

    ingredients: {
      type: String,
      default: "",
      trim: true,
      maxlength: 1000
    },

    description: {
      type: String,
      default: ""
    },

    imageUrl: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2048
    },

    // Lưu mã ảnh trên Cloudinary để xóa ảnh khi cần.
    imagePublicId: {
      type: String,
      default: ""
    },

    imageAlt: {
      type: String,
      default: ""
    },

    aspect: {
      type: String,
      enum: ["landscape", "portrait", "square"],
      default: "landscape"
    },

    column: {
      type: Number,
      min: 1,
      max: 3,
      default: 1
    },

    createdAt: {
      type: Date,
      default: Date.now
    }
  },
  { versionKey: false }
);

cakeSchema.index({ category: 1, name: 1 });

const Cake = mongoose.model("Cake", cakeSchema);

// ======================================================
// 5. MIDDLEWARE
// ======================================================

app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  next();
});

// Localhost sử dụng express.static.
// Trên Vercel, file trong public/ được Vercel phục vụ qua CDN.
// if (!process.env.VERCEL) {
//   app.use(express.static(path.join(__dirname, "public")));
// }
app.use(express.static(path.join(__dirname, "public")));

app.use(express.json({ limit: "16kb" }));

// ======================================================
// 6. XÁC THỰC QUẢN TRỊ
// ======================================================

function passwordMatches(candidate) {
  const expected = process.env.ADMIN_PASSWORD;

  if (!expected || typeof candidate !== "string") {
    return false;
  }

  const actualBuffer = Buffer.from(candidate);
  const expectedBuffer = Buffer.from(expected);

  return actualBuffer.length === expectedBuffer.length
    && timingSafeEqual(actualBuffer, expectedBuffer);
}

function requireAdmin(req, res, next) {
  if (!process.env.ADMIN_PASSWORD) {
    return res.status(503).json({
      error: "Chưa cấu hình ADMIN_PASSWORD."
    });
  }

  if (!passwordMatches(req.get("x-admin-password"))) {
    return res.status(401).json({
      error: "Mật khẩu quản lý không đúng hoặc đã hết phiên."
    });
  }

  next();
}

// ======================================================
// 7. KIỂM TRA DỮ LIỆU ĐẦU VÀO
// ======================================================

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function validateCakeInput(body, imageUrl, imagePublicId = "") {
  const input = body && typeof body === "object" ? body : {};

  const name = typeof input.name === "string"
    ? input.name.trim()
    : "";

  const category = typeof input.category === "string"
    ? input.category.trim()
    : "";

  const ingredients = typeof input.ingredients === "string"
    ? input.ingredients.trim()
    : "";

  if (!name || name.length > 100) {
    return {
      error: "Tên bánh là bắt buộc và không được dài quá 100 ký tự."
    };
  }

  if (!category || category.length > 60) {
    return {
      error: "Danh mục là bắt buộc và không được dài quá 60 ký tự."
    };
  }

  if (!ingredients || ingredients.length > 1000) {
    return {
      error: "Thành phần là bắt buộc và không được dài quá 1000 ký tự."
    };
  }

  if (
    typeof imageUrl !== "string"
    || !imageUrl
    || imageUrl.length > 2048
  ) {
    return {
      error: "Hãy chọn một ảnh hợp lệ cho sản phẩm."
    };
  }

  // Ảnh Cloudinary và URL ảnh HTTPS đều được chấp nhận.
  if (!uploadedImagePattern.test(imageUrl)) {
    try {
      const parsedUrl = new URL(imageUrl);

      if (
        parsedUrl.protocol !== "https:"
        || parsedUrl.username
        || parsedUrl.password
      ) {
        return {
          error: "Ảnh cần có URL HTTPS hợp lệ."
        };
      }
    } catch {
      return {
        error: "Ảnh cần có URL HTTPS hợp lệ."
      };
    }
  }

  return {
    value: {
      name,
      category,
      ingredients,
      imageUrl,
      imagePublicId,
      imageAlt: name
    }
  };
}

// ======================================================
// 8. KIỂM TRA NỘI DUNG ẢNH
// ======================================================

function verifyImageSignature(buffer, mimetype) {
  if (!buffer || buffer.length < 12) {
    return false;
  }

  const isJpeg = mimetype === "image/jpeg"
    && buffer[0] === 0xff
    && buffer[1] === 0xd8
    && buffer[2] === 0xff;

  const isPng = mimetype === "image/png"
    && buffer.subarray(0, 8).equals(
      Buffer.from([
        0x89, 0x50, 0x4e, 0x47,
        0x0d, 0x0a, 0x1a, 0x0a
      ])
    );

  const isWebp = mimetype === "image/webp"
    && buffer.toString("ascii", 0, 4) === "RIFF"
    && buffer.toString("ascii", 8, 12) === "WEBP";

  return isJpeg || isPng || isWebp;
}

function verifyUploadedImage(req, res, next) {
  if (!req.file) {
    return next();
  }

  if (!verifyImageSignature(req.file.buffer, req.file.mimetype)) {
    return res.status(400).json({
      error: "Tệp đã chọn không phải ảnh JPG, PNG hoặc WebP hợp lệ."
    });
  }

  next();
}

// ======================================================
// 9. UPLOAD ẢNH LÊN CLOUDINARY
// ======================================================

function uploadToCloudinary(file) {
  return new Promise((resolve, reject) => {
    if (
      !process.env.CLOUDINARY_CLOUD_NAME
      || !process.env.CLOUDINARY_API_KEY
      || !process.env.CLOUDINARY_API_SECRET
    ) {
      return reject(
        new Error("Chưa cấu hình đầy đủ thông tin Cloudinary.")
      );
    }

    const publicId = `glucake/cakes/${randomUUID()}`;

    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "glucake/cakes",
        public_id: publicId.split("/").pop(),
        resource_type: "image",
        overwrite: false
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }

        resolve({
          imageUrl: result.secure_url,
          imagePublicId: result.public_id
        });
      }
    );

    stream.end(file.buffer);
  });
}

// ======================================================
// 10. XÓA ẢNH
// ======================================================

async function removeStoredImage(imageUrl, imagePublicId = "") {
  // Ảnh do Cloudinary quản lý.
  if (imagePublicId) {
    const result = await cloudinary.uploader.destroy(imagePublicId, {
      resource_type: "image",
      invalidate: true
    });

    if (result.result !== "ok" && result.result !== "not found") {
      throw new Error("Không thể xóa ảnh trên Cloudinary.");
    }

    return;
  }

  // Tương thích dữ liệu ảnh cũ lưu ở /uploads.
  // Chỉ xóa trên localhost, không thao tác ổ đĩa Vercel.
  if (
    !process.env.VERCEL
    && uploadedImagePattern.test(imageUrl || "")
  ) {
    const fs = require("fs");
    const filename = path.basename(imageUrl);
    const oldPath = path.join(__dirname, "public", "uploads", filename);

    try {
      await fs.promises.unlink(oldPath);
    } catch (error) {
      if (error.code !== "ENOENT") {
        throw error;
      }
    }
  }
}

async function cleanupOldImage(imageUrl, imagePublicId = "") {
  try {
    await removeStoredImage(imageUrl, imagePublicId);
    return undefined;
  } catch (error) {
    console.error("Could not remove old image:", error.message);

    return "Sản phẩm đã lưu nhưng ảnh cũ chưa được xóa.";
  }
}

// ======================================================
// 11. API KIỂM TRA QUẢN TRỊ
// ======================================================

app.post("/api/admin/verify", (req, res) => {
  if (!process.env.ADMIN_PASSWORD) {
    return res.status(503).json({
      error: "Chưa cấu hình ADMIN_PASSWORD."
    });
  }

  if (!passwordMatches(req.body && req.body.password)) {
    return res.status(401).json({
      error: "Mật khẩu quản lý không đúng."
    });
  }

  res.json({ ok: true });
});

// Các API dữ liệu cần MongoDB.
// Kết nối trước khi xử lý request.
app.use("/api", async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (error) {
    next(error);
  }
});

// ======================================================
// 12. API LẤY DANH MỤC
// ======================================================

app.get("/api/categories", async (req, res, next) => {
  try {
    const categories = await Cake.distinct("category");

    res.json({
      data: categories.sort((a, b) => a.localeCompare(b, "vi"))
    });
  } catch (error) {
    next(error);
  }
});

// ======================================================
// 13. API LẤY DANH SÁCH BÁNH + TÌM KIẾM
// ======================================================

app.get("/api/cakes", async (req, res, next) => {
  try {
    const search = String(req.query.search || "")
      .trim()
      .slice(0, 100);

    const category = String(req.query.category || "")
      .trim()
      .slice(0, 60);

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

    res.json({
      data: cakes,
      count: cakes.length
    });
  } catch (error) {
    next(error);
  }
});

// ======================================================
// 14. API THÊM BÁNH
// ======================================================

app.post(
  "/api/cakes",
  requireAdmin,
  uploadCakeImage,
  verifyUploadedImage,
  async (req, res, next) => {
    let uploadedImage = null;

    try {
      let imageUrl = req.body.imageUrl;
      let imagePublicId = "";

      // Nếu có file upload từ thiết bị:
      // Đẩy file lên Cloudinary.
      if (req.file) {
        uploadedImage = await uploadToCloudinary(req.file);

        imageUrl = uploadedImage.imageUrl;
        imagePublicId = uploadedImage.imagePublicId;
      }

      const validated = validateCakeInput(
        req.body,
        imageUrl,
        imagePublicId
      );

      if (validated.error) {
        if (uploadedImage) {
          await removeStoredImage(
            uploadedImage.imageUrl,
            uploadedImage.imagePublicId
          );
        }

        return res.status(400).json({
          error: validated.error
        });
      }

      const cake = await Cake.create(validated.value);

      res.status(201).json({
        data: cake
      });
    } catch (error) {
      // Nếu lưu MongoDB thất bại, xóa ảnh vừa upload
      // để tránh ảnh thừa trên Cloudinary.
      if (uploadedImage) {
        try {
          await removeStoredImage(
            uploadedImage.imageUrl,
            uploadedImage.imagePublicId
          );
        } catch (cleanupError) {
          console.error("Could not discard uploaded image:", cleanupError.message);
        }
      }

      next(error);
    }
  }
);

// ======================================================
// 15. API SỬA BÁNH
// ======================================================

app.put(
  "/api/cakes/:id",
  requireAdmin,
  uploadCakeImage,
  verifyUploadedImage,
  async (req, res, next) => {
    let uploadedImage = null;

    try {
      if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({
          error: "Mã sản phẩm không hợp lệ."
        });
      }

      const existingCake = await Cake.findById(req.params.id).lean();

      if (!existingCake) {
        return res.status(404).json({
          error: "Không tìm thấy sản phẩm."
        });
      }

      let imageUrl = req.body.imageUrl;
      let imagePublicId = "";

      // Nếu người dùng chọn ảnh mới,
      // upload ảnh mới trước khi cập nhật MongoDB.
      if (req.file) {
        uploadedImage = await uploadToCloudinary(req.file);

        imageUrl = uploadedImage.imageUrl;
        imagePublicId = uploadedImage.imagePublicId;
      } else {
        // Không chọn ảnh mới thì giữ nguyên ảnh hiện tại.
        imageUrl = existingCake.imageUrl;
        imagePublicId = existingCake.imagePublicId || "";
      }

      const validated = validateCakeInput(
        req.body,
        imageUrl,
        imagePublicId
      );

      if (validated.error) {
        if (uploadedImage) {
          await removeStoredImage(
            uploadedImage.imageUrl,
            uploadedImage.imagePublicId
          );
        }

        return res.status(400).json({
          error: validated.error
        });
      }

      const cake = await Cake.findByIdAndUpdate(
        req.params.id,
        validated.value,
        {
          new: true,
          runValidators: true
        }
      );

      // Chỉ xóa ảnh cũ sau khi cập nhật MongoDB thành công.
      const imageChanged = existingCake.imageUrl !== cake.imageUrl;

      const warning = imageChanged
        ? await cleanupOldImage(
            existingCake.imageUrl,
            existingCake.imagePublicId || ""
          )
        : undefined;

      res.json({
        data: cake,
        ...(warning ? { warning } : {})
      });
    } catch (error) {
      // Nếu sửa thất bại, dọn ảnh mới đã upload.
      if (uploadedImage) {
        try {
          await removeStoredImage(
            uploadedImage.imageUrl,
            uploadedImage.imagePublicId
          );
        } catch (cleanupError) {
          console.error("Could not discard uploaded image:", cleanupError.message);
        }
      }

      next(error);
    }
  }
);

// ======================================================
// 16. API XÓA BÁNH
// ======================================================

app.delete("/api/cakes/:id", requireAdmin, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        error: "Mã sản phẩm không hợp lệ."
      });
    }

    const cake = await Cake.findByIdAndDelete(req.params.id);

    if (!cake) {
      return res.status(404).json({
        error: "Không tìm thấy sản phẩm."
      });
    }

    const warning = await cleanupOldImage(
      cake.imageUrl,
      cake.imagePublicId || ""
    );

    res.json({
      ok: true,
      ...(warning ? { warning } : {})
    });
  } catch (error) {
    next(error);
  }
});

// ======================================================
// 17. XỬ LÝ LỖI
// ======================================================

app.use((error, req, res, next) => {
  console.error("Request failed:", error.message);

  if (res.headersSent) {
    return next(error);
  }

  if (error.type === "entity.parse.failed") {
    return res.status(400).json({
      error: "Dữ liệu gửi lên không đúng định dạng JSON."
    });
  }

  if (error instanceof multer.MulterError) {
    const status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;

    return res.status(status).json({
      error: error.code === "LIMIT_FILE_SIZE"
        ? "Ảnh không được vượt quá 5 MB."
        : "Không thể nhận tệp ảnh."
    });
  }

  if (error.statusCode === 400) {
    return res.status(400).json({
      error: error.message
    });
  }

  res.status(500).json({
    error: "Có lỗi khi xử lý dữ liệu bánh. Vui lòng thử lại sau."
  });
});

// ======================================================
// 18. KHỞI CHẠY LOCALHOST VÀ EXPORT CHO VERCEL
// ======================================================

// Khi chạy node server.js:
// Kết nối MongoDB rồi mở server localhost.
//
// Khi Vercel import file server.js:
// Chỉ export Express app để Vercel xử lý request.

if (require.main === module) {
  connectDB()
    .then(() => {
      app.listen(port, () => {
        console.log(`Mộc Bánh đang chạy tại http://localhost:${port}`);
      });
    })
    .catch((error) => {
      console.error("Không thể khởi động ứng dụng:", error.message);
      process.exitCode = 1;
    });
}

module.exports = app;
