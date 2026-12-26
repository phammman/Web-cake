// Bộ đếm theo cửa sổ thời gian, lưu trong bộ nhớ (đủ cho một instance server)
export function createLimiter({ limit, windowMs }) {
  const entries = new Map();
  setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of entries) if (now - entry.startedAt >= windowMs) entries.delete(key);
  }, windowMs).unref();

  const current = (key) => {
    const entry = entries.get(key);
    return entry && Date.now() - entry.startedAt < windowMs ? entry : null;
  };

  return {
    isBlocked: (key) => (current(key)?.count || 0) >= limit,
    hit(key) {
      const entry = current(key) || { startedAt: Date.now(), count: 0 };
      entry.count += 1;
      entries.set(key, entry);
      return entry.count <= limit;
    },
  };
}

// Số lớp proxy đứng trước server (Render: thường là 1)
export const proxyHops = () => Number(process.env.TRUST_PROXY ?? 1);

export function socketIp(socket) {
  const hops = proxyHops();
  const forwarded = String(socket.handshake.headers["x-forwarded-for"] || "").split(",").map((part) => part.trim()).filter(Boolean);
  if (hops > 0 && forwarded.length) return forwarded[Math.max(0, forwarded.length - hops)];
  return socket.handshake.address;
}
