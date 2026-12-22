import "dotenv/config";
import { createServer } from "node:http";
import { Server as SocketServer } from "socket.io";
import { createApp } from "./app.js";
import { connectDatabase } from "./config/database.js";
import { configureCloudinary } from "./config/cloudinary.js";
import ChatConversation from "./models/ChatConversation.js";
import ChatMessage from "./models/ChatMessage.js";

const port = Number(process.env.PORT) || 5000;

configureCloudinary();

connectDatabase().catch((error) => {
  console.error("Không thể kết nối MongoDB:", error.message);
});

const app = createApp();
const httpServer = createServer(app);
const io = new SocketServer(httpServer, {
  cors: {
    origin: [
      process.env.CLIENT_ORIGIN || "http://localhost:5173",
      process.env.ADMIN_ORIGIN || "http://localhost:5174"
    ],
    methods: ["GET", "POST"]
  }
});

io.on("connection", (socket) => {
  socket.on("customer:join", async (payload, callback) => {
    try {
      const conversationId = String(payload?.conversationId || "");
      const chatKey = String(payload?.chatKey || "");
      if (!/^[a-f0-9-]{36}$/i.test(chatKey)) {
        if (callback) callback({ success: false, error: "Phiên trò chuyện không hợp lệ." });
        return;
      }
      const conversation = await ChatConversation.findOne({
        _id: conversationId,
        visitorKey: chatKey
      }).select("+visitorKey");
      if (!conversation) {
        if (callback) callback({ success: false, error: "Không tìm thấy hội thoại." });
        return;
      }
      socket.join(`conversation:${conversation._id}`);
      if (callback) callback({ success: true });
    } catch (error) {
      if (callback) callback({ success: false, error: "Không thể tham gia hội thoại." });
    }
  });

  socket.on("customer:send", async (payload, callback) => {
    try {
      const conversationId = String(payload?.conversationId || "");
      const chatKey = String(payload?.chatKey || "");
      const content = String(payload?.content || "").trim();
      if (!content || content.length > 2000) {
        if (callback) callback({ success: false, error: "Nội dung tin nhắn không hợp lệ." });
        return;
      }
      const conversation = await ChatConversation.findOne({ _id: conversationId, visitorKey: chatKey }).select("+visitorKey");
      if (!conversation) {
        if (callback) callback({ success: false, error: "Không tìm thấy hội thoại." });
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
      io.emit("chat:conversation-updated", { conversationId: conversation._id });
      if (callback) callback({ success: true, data: message });
    } catch (error) {
      if (callback) callback({ success: false, error: "Không thể gửi tin nhắn." });
    }
  });

  socket.on("staff:authenticate", (payload, callback) => {
    if (payload?.password !== process.env.ADMIN_PASSWORD) {
      if (callback) callback({ success: false, error: "Không có quyền truy cập." });
      return;
    }
    socket.data.staff = true;
    socket.join("staff");
    if (callback) callback({ success: true });
  });

  socket.on("staff:join", (payload, callback) => {
    if (!socket.data.staff) {
      if (callback) callback({ success: false, error: "Không có quyền truy cập." });
      return;
    }
    socket.join(`conversation:${payload?.conversationId}`);
    if (callback) callback({ success: true });
  });

  socket.on("staff:send", async (payload, callback) => {
    if (!socket.data.staff) {
      if (callback) callback({ success: false, error: "Không có quyền truy cập." });
      return;
    }
    try {
      const conversationId = String(payload?.conversationId || "");
      const content = String(payload?.content || "").trim();
      if (!content || content.length > 2000) {
        if (callback) callback({ success: false, error: "Nội dung tin nhắn không hợp lệ." });
        return;
      }
      const conversation = await ChatConversation.findById(conversationId);
      if (!conversation) {
        if (callback) callback({ success: false, error: "Không tìm thấy hội thoại." });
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
      io.emit("chat:conversation-updated", { conversationId: conversation._id });
      if (callback) callback({ success: true, data: message });
    } catch (error) {
      if (callback) callback({ success: false, error: "Không thể gửi tin nhắn." });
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
