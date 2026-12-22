const windows = new Map();

export function contactRateLimit(req, res, next) {
  const key = req.ip || "unknown";
  const now = Date.now();
  const windowMs = 10 * 60 * 1000;
  const limit = 5;
  let entry = windows.get(key);
  if (!entry || now - entry.startedAt >= windowMs) entry = { startedAt: now, count: 0 };
  entry.count += 1;
  windows.set(key, entry);
  if (entry.count > limit) {
    return res.status(429).json({ success: false, error: "Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau." });
  }
  next();
}
