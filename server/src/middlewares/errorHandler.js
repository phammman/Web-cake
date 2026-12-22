import multer from "multer";

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  console.error("Request failed:", error.message);
  if (error.type === "entity.parse.failed") {
    return res.status(400).json({ success: false, error: "Dữ liệu JSON không hợp lệ." });
  }
  if (error instanceof multer.MulterError) {
    return res.status(error.code === "LIMIT_FILE_SIZE" ? 413 : 400).json({
      success: false,
      error: error.code === "LIMIT_FILE_SIZE" ? "Ảnh không được vượt quá 5 MB." : "Không thể nhận tệp ảnh."
    });
  }
  return res.status(error.statusCode || 500).json({
    success: false,
    error: error.statusCode ? error.message : "Có lỗi máy chủ. Vui lòng thử lại sau."
  });
}
