import express from "express";
import cors from "cors";
import { proxyHops } from "./utils/rateLimit.js";
import { getAllowedOrigins } from "./config/origins.js";
import adminRoutes from "./routes/adminRoutes.js";
import cakeRoutes from "./routes/cakeRoutes.js";
import contactRoutes from "./routes/contactRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";
import categoryRoutes from "./routes/categoryRoutes.js";
import storeRoutes from "./routes/storeRoutes.js";
import { notifyChanges } from "./middlewares/notifyChanges.js";
import { errorHandler } from "./middlewares/errorHandler.js";

export function createApp() {
  const app = express();
  app.set("trust proxy", proxyHops());
  const origins = getAllowedOrigins();

  app.use(cors({
    origin(origin, callback) {
      if (!origin || origins.includes(origin)) return callback(null, true);
      callback(new Error("Origin không được phép."));
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "x-admin-password", "x-chat-key"],
  }));
  app.use(express.json({ limit: "16kb" }));
  app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    next();
  });

  app.get("/api/health", (req, res) => {
    res.json({ success: true, status: "ok" });
  });

  app.use("/api/admin", adminRoutes);
  app.use("/api/cakes", notifyChanges("cakes"), cakeRoutes);
  app.use("/api/contacts", notifyChanges("contacts", { staffOnly: true }), contactRoutes);
  app.use("/api/chat", chatRoutes);
  app.use("/api/categories", notifyChanges("categories"), categoryRoutes);
  app.use("/api/store-settings", storeRoutes);

  app.use(errorHandler);
  return app;
}
