import express from "express";
import cors from "cors";
import adminRoutes from "./routes/adminRoutes.js";
import cakeRoutes from "./routes/cakeRoutes.js";
import contactRoutes from "./routes/contactRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";
import categoryRoutes from "./routes/categoryRoutes.js";
import storeRoutes from "./routes/storeRoutes.js";
import { errorHandler } from "./middlewares/errorHandler.js";

export function createApp() {
  const app = express();
  const origins = [
    process.env.CLIENT_ORIGIN || "http://localhost:5173",
    process.env.ADMIN_ORIGIN || "http://localhost:5174",
    "http://127.0.0.1:5173",
    "http://127.0.0.1:5174"
  ];

  app.use(cors({
    origin(origin, callback) {
      if (!origin || origins.includes(origin)) return callback(null, true);
      callback(new Error("Origin không được phép."));
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    // allowedHeaders: ["Content-Type", "x-admin-password"]
    allowedHeaders: ["Content-Type", "x-admin-password", "x-chat-key"]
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
  app.use("/api/cakes", cakeRoutes);
  app.use("/api/contacts", contactRoutes);
  app.use("/api/chat", chatRoutes);
  app.use("/api/categories", categoryRoutes);
  app.use("/api/store-settings", storeRoutes);

  app.use(errorHandler);
  return app;
}
