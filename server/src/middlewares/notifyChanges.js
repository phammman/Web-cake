// Báo cho các màn hình đang mở sau khi một thao tác ghi thành công.
// Chỉ gửi tên loại dữ liệu, màn hình tự tải lại qua API (vẫn kiểm tra quyền như cũ).
export const notifyChanges = (resource, { staffOnly = false } = {}) => (req, res, next) => {
  if (!["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    res.on("finish", () => {
      const io = req.app.get("io");
      if (!io || res.statusCode >= 300) return;
      (staffOnly ? io.to("staff") : io).emit("data:changed", { resource });
    });
  }
  next();
};
