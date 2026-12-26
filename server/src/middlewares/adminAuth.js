import { timingSafeEqual } from "crypto";
import { createLimiter } from "../utils/rateLimit.js";

// Sai mật khẩu 10 lần thì khóa địa chỉ IP đó 15 phút
const failures = createLimiter({ limit: 10, windowMs: 15 * 60_000 });

export function checkAdminPassword(candidate, ip) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return { status: 503, error: "Chưa cấu hình quyền quản trị." };
  if (failures.isBlocked(ip)) return { status: 429, error: "Nhập sai quá nhiều lần. Vui lòng thử lại sau 15 phút." };
  const a = Buffer.from(typeof candidate === "string" ? candidate : "");
  const b = Buffer.from(expected);
  if (a.length === b.length && timingSafeEqual(a, b)) return null;
  if (a.length) failures.hit(ip);
  return { status: 401, error: "Bạn không có quyền truy cập." };
}

export function requireAdmin(req, res, next) {
  const failure = checkAdminPassword(req.get("x-admin-password"), req.ip);
  if (failure) return res.status(failure.status).json({ success: false, error: failure.error });
  next();
}
