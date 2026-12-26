import express from "express";
import { checkAdminPassword } from "../middlewares/adminAuth.js";

const router = express.Router();

router.post("/verify", (req, res) => {
  const failure = checkAdminPassword(req.body?.password, req.ip);
  if (!failure) return res.json({ success: true, ok: true });
  const error = failure.status === 401 ? "Mật khẩu quản lý không đúng." : failure.error;
  res.status(failure.status).json({ success: false, error });
});

export default router;
