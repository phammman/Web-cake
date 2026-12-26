import { createLimiter } from "./rateLimit.js";

// Dùng chung cho cả REST và socket
export const messagesByKey = createLimiter({ limit: 20, windowMs: 60_000 });
export const messagesByIp = createLimiter({ limit: 60, windowMs: 60_000 });
export const conversationsByIp = createLimiter({ limit: 10, windowMs: 10 * 60_000 });
