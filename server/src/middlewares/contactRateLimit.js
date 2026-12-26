import { createLimiter } from "../utils/rateLimit.js";

const contacts = createLimiter({ limit: 5, windowMs: 10 * 60_000 });

export function contactRateLimit(req, res, next) {
  if (!contacts.hit(req.ip || "unknown")) {
    return res.status(429).json({ success: false, error: "Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau." });
  }
  next();
}
