import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { api, adminHeaders } from "../services/api";

export default function ChatPage() {
  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [activeConversation, setActiveConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const socketRef = useRef(null);
  const activeRef = useRef(null);
  const messageEndRef = useRef(null);

  async function loadConversations() {
    try {
      const response = await api.get("/chat/admin/conversations", { headers: adminHeaders() });
      setConversations(response.data.data || []);
    } catch (requestError) {
      setError(requestError.response?.data?.error || "Không thể tải danh sách trò chuyện.");
    }
  }

  useEffect(() => {
    activeRef.current = activeId;
  }, [activeId]);

  useEffect(() => {
    loadConversations();
    const password = sessionStorage.getItem("adminPassword");
    const socket = io(import.meta.env.VITE_SERVER_URL || "http://127.0.0.1:5000", { transports: ["websocket", "polling"] });
    socketRef.current = socket;
    // Chạy lại sau mỗi lần kết nối: xác thực, vào lại hội thoại và tải tin bị lỡ
    socket.on("connect", () => {
      socket.emit("staff:authenticate", { password }, (result) => {
        if (!result?.success) return setError("Phiên quản trị không đủ quyền để trò chuyện.");
        loadConversations();
        const id = activeRef.current;
        if (!id) return;
        socket.emit("staff:join", { conversationId: id });
        api.get(`/chat/admin/conversations/${id}/messages`, { headers: adminHeaders() })
          .then((response) => { if (activeRef.current === id) setMessages(response.data.data.messages || []); })
          .catch(() => {});
      });
    });
    socket.on("chat:conversation-updated", loadConversations);
    socket.on("chat:new-message", (message) => {
      if (message.conversation !== activeRef.current) return;
      setMessages((current) => {
        if (current.some((item) => item._id === message._id)) return current;
        return [...current, message];
      });
    });
    return () => socket.disconnect();
  }, []);

  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function openConversation(conversation) {
    setError("");
    setActiveId(conversation._id);
    try {
      const response = await api.get(`/chat/admin/conversations/${conversation._id}/messages`, { headers: adminHeaders() });
      setActiveConversation(response.data.data.conversation);
      setMessages(response.data.data.messages || []);
      socketRef.current?.emit("staff:join", { conversationId: conversation._id });
    } catch (requestError) {
      setError(requestError.response?.data?.error || "Không thể mở cuộc trò chuyện.");
    }
  }

  async function sendReply(event) {
    event.preventDefault();
    const content = draft.trim();
    if (!content || !activeId) return;
    setError("");
    socketRef.current?.emit("staff:send", { conversationId: activeId, content }, (result) => {
      if (!result?.success) setError(result?.error || "Không thể gửi phản hồi.");
      else setDraft("");
    });
  }

  async function resolveConversation() {
    if (!activeId) return;
    try {
      await api.patch(`/chat/admin/conversations/${activeId}/status`, { status: "resolved" }, { headers: adminHeaders() });
      setActiveConversation((current) => ({ ...current, status: "resolved" }));
      await loadConversations();
    } catch (requestError) {
      setError(requestError.response?.data?.error || "Không thể cập nhật trạng thái.");
    }
  }

  return (
    <section className="admin-page chat-admin-page">
      <div className="admin-page-heading">
        <div><span className="eyebrow">HỖ TRỢ TRỰC TUYẾN</span><h1>Quản lý trò chuyện</h1></div>
      </div>
      {error && <p className="admin-error" role="alert">{error}</p>}
      <div className={`chat-admin-layout ${activeConversation ? "has-active" : ""}`}>
        <aside className="chat-conversation-list">
          <div className="chat-conversation-heading"><strong>Cuộc trò chuyện</strong><span>{conversations.length}</span></div>
          {conversations.length === 0 && <p className="admin-empty">Chưa có hội thoại.</p>}
          {conversations.map((conversation) => (
            <button type="button" key={conversation._id} className={activeId === conversation._id ? "active" : ""} onClick={() => openConversation(conversation)}>
              <span className="chat-conversation-avatar">{conversation.customerName?.charAt(0).toUpperCase() || "K"}</span>
              <span className="chat-conversation-copy">
                <strong>{conversation.customerName}</strong>
                <small>{conversation.latestMessage?.content || "Chưa có tin nhắn"}</small>
              </span>
              <span className={`chat-state ${conversation.status}`}>{conversation.status === "resolved" ? "Đã xử lý" : "Mới"}</span>
            </button>
          ))}
        </aside>
        <section className="chat-admin-window">
          {activeConversation ? (
            <>
              <header>
                <button type="button" className="chat-back" aria-label="Quay lại danh sách" onClick={() => { setActiveId(null); setActiveConversation(null); setMessages([]); }}>‹</button>
                <div><strong>{activeConversation.customerName}</strong><span>{activeConversation.status === "resolved" ? "Đã xử lý" : "Đang hỗ trợ"}</span></div>
                {activeConversation.status !== "resolved" && <button type="button" onClick={resolveConversation}>Đánh dấu đã xử lý</button>}
              </header>
              <div className="chat-admin-messages">
                {messages.map((message) => (
                  <div key={message._id} className={`chat-admin-message ${message.senderType}`}>
                    <span>{message.content}</span>
                    <time>{new Date(message.createdAt).toLocaleString("vi-VN")}</time>
                  </div>
                ))}
                <div ref={messageEndRef} />
              </div>
              <form onSubmit={sendReply}>
                <input value={draft} onChange={(event) => setDraft(event.target.value)} maxLength="2000" placeholder="Nhập phản hồi..." />
                <button type="submit" disabled={!draft.trim()}>Gửi</button>
              </form>
            </>
          ) : (
            <div className="chat-admin-empty"><strong>Chọn một cuộc trò chuyện</strong><span>Tin nhắn khách hàng sẽ hiển thị tại đây.</span></div>
          )}
        </section>
      </div>
    </section>
  );
}
