import express from "express";
import { timingSafeEqual } from "crypto";

const router = express.Router();

router.post("/verify", (req, res) => {
  const expected = process.env.ADMIN_PASSWORD;
  const candidate = req.body?.password;
  if (!expected) return res.status(503).json({ success: false, error: "Chưa cấu hình ADMIN_PASSWORD." });
  if (typeof candidate !== "string") return res.status(401).json({ success: false, error: "Mật khẩu quản lý không đúng." });
  const a = Buffer.from(candidate);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return res.status(401).json({ success: false, error: "Mật khẩu quản lý không đúng." });
  }
  res.json({ success: true, ok: true });
});

export default router;
