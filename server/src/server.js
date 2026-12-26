import "dotenv/config";
import { createServer } from "node:http";
import { Server as SocketServer } from "socket.io";
import { createApp } from "./app.js";
import { getAllowedOrigins } from "./config/origins.js";
import { connectDatabase } from "./config/database.js";
import { configureCloudinary } from "./config/cloudinary.js";
import ChatConversation from "./models/ChatConversation.js";
import ChatMessage from "./models/ChatMessage.js";
import { checkAdminPassword } from "./middlewares/adminAuth.js";
import { socketIp } from "./utils/rateLimit.js";
import { messagesByIp, messagesByKey } from "./utils/chatLimits.js";

const port = Number(process.env.PORT) || 5000;

configureCloudinary();

connectDatabase().catch((error) => {
  console.error("Không thể kết nối MongoDB:", error.message);
});

const app = createApp();
const httpServer = createServer(app);
const io = new SocketServer(httpServer, {
  cors: {
    origin: getAllowedOrigins(),
    methods: ["GET", "POST"]
  }
});

app.set("io", io);

io.on("connection", (socket) => {
  const ip = socketIp(socket);
  // Client có thể gửi callback không phải hàm: bỏ qua để server không bị lỗi
  const safe = (callback) => (typeof callback === "function" ? callback : () => {});

  socket.on("customer:join", async (payload, callback) => {
    callback = safe(callback);
    try {
      const conversationId = String(payload?.conversationId || "");
      const chatKey = String(payload?.chatKey || "");
      if (!/^[a-f0-9-]{36}$/i.test(chatKey)) {
        callback({ success: false, error: "Phiên trò chuyện không hợp lệ." });
        return;
      }
      const conversation = await ChatConversation.findOne({
        _id: conversationId,
        visitorKey: chatKey
      }).select("+visitorKey");
      if (!conversation) {
        callback({ success: false, error: "Không tìm thấy hội thoại." });
        return;
      }
      socket.join(`conversation:${conversation._id}`);
      callback({ success: true });
    } catch (error) {
      callback({ success: false, error: "Không thể tham gia hội thoại." });
    }
  });

  socket.on("customer:send", async (payload, callback) => {
    callback = safe(callback);
    try {
      const conversationId = String(payload?.conversationId || "");
      const chatKey = String(payload?.chatKey || "");
      const content = String(payload?.content || "").trim();
      if (!content || content.length > 2000) {
        callback({ success: false, error: "Nội dung tin nhắn không hợp lệ." });
        return;
      }
      if (!messagesByIp.hit(ip) || !messagesByKey.hit(chatKey)) {
        callback({ success: false, error: "Bạn gửi tin nhắn quá nhanh. Vui lòng thử lại sau." });
        return;
      }
      const conversation = await ChatConversation.findOne({ _id: conversationId, visitorKey: chatKey }).select("+visitorKey");
      if (!conversation) {
        callback({ success: false, error: "Không tìm thấy hội thoại." });
        return;
      }
      const message = await ChatMessage.create({
        conversation: conversation._id,
        senderType: "customer",
        senderName: conversation.customerName,
        content
      });
      conversation.lastMessageAt = message.createdAt;
      await conversation.save();
      io.to(`conversation:${conversation._id}`).emit("chat:new-message", message);
      io.to("staff").emit("chat:conversation-updated", { conversationId: conversation._id });
      callback({ success: true, data: message });
    } catch (error) {
      callback({ success: false, error: "Không thể gửi tin nhắn." });
    }
  });

  socket.on("staff:authenticate", (payload, callback) => {
    callback = safe(callback);
    const failure = checkAdminPassword(payload?.password, ip);
    if (failure) {
      callback({ success: false, error: failure.error });
      return;
    }
    socket.data.staff = true;
    socket.join("staff");
    callback({ success: true });
  });

  socket.on("staff:join", (payload, callback) => {
    callback = safe(callback);
    if (!socket.data.staff) {
      callback({ success: false, error: "Không có quyền truy cập." });
      return;
    }
    socket.join(`conversation:${payload?.conversationId}`);
    callback({ success: true });
  });

  socket.on("staff:send", async (payload, callback) => {
    callback = safe(callback);
    if (!socket.data.staff) {
      callback({ success: false, error: "Không có quyền truy cập." });
      return;
    }
    try {
      const conversationId = String(payload?.conversationId || "");
      const content = String(payload?.content || "").trim();
      if (!content || content.length > 2000) {
        callback({ success: false, error: "Nội dung tin nhắn không hợp lệ." });
        return;
      }
      const conversation = await ChatConversation.findById(conversationId);
      if (!conversation) {
        callback({ success: false, error: "Không tìm thấy hội thoại." });
        return;
      }
      const message = await ChatMessage.create({
        conversation: conversation._id,
        senderType: "staff",
        senderName: "Nhân viên Glu Cake",
        content
      });
      conversation.lastMessageAt = message.createdAt;
      await conversation.save();
      io.to(`conversation:${conversation._id}`).emit("chat:new-message", message);
      io.to("staff").emit("chat:conversation-updated", { conversationId: conversation._id });
      callback({ success: true, data: message });
    } catch (error) {
      callback({ success: false, error: "Không thể gửi tin nhắn." });
    }
  });
});

const server = httpServer.listen(port,"0.0.0.0", () => {
  console.log(`Glu Cake server đang chạy tại http://localhost:${port}`);
});

server.on("error", (error) => {
  if (error.code === "EADDRINUSE") {
    console.error(`Cổng ${port} đang được ứng dụng khác sử dụng. Đổi PORT trong server/.env.`);
  } else {
    console.error("Không thể khởi động server:", error.message);
  }
  process.exitCode = 1;
});
