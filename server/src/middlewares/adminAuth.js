import { timingSafeEqual } from "crypto";

export function requireAdmin(req, res, next) {
  const expected = process.env.ADMIN_PASSWORD;
  const candidate = req.get("x-admin-password");
  if (!expected) return res.status(503).json({ success: false, error: "Chưa cấu hình quyền quản trị." });
  if (typeof candidate !== "string") return res.status(401).json({ success: false, error: "Bạn không có quyền truy cập." });

  const a = Buffer.from(candidate);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return res.status(401).json({ success: false, error: "Bạn không có quyền truy cập." });
  }
  next();
}
