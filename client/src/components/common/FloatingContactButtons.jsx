import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { api } from "../../services/api";
import { storeConfig } from "../../config/storeConfig";
import storeLogo from "../../assets/glu-cakes-logo.png";
import messengerIcon from "../../assets/icons/messenger.png";
import zaloIcon from "../../assets/icons/zalo.png";
import phoneIcon from "../../assets/icons/phone.png";

function createChatKey() {
  if (window.crypto?.randomUUID) return window.crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (character) => {
    const random = Math.random() * 16 | 0;
    const value = character === "x" ? random : (random & 0x3 | 0x8);
    return value.toString(16);
  });
}

function HeadsetIcon() {
  return (
    <svg viewBox="0 0.5 24 24" fill="none" aria-hidden="true">
      <path d="M4 13v-2a8 8 0 0 1 16 0v2" />
      <path d="M4 12H3a2 2 0 0 0-2 2v3a2 2 0 0 0 2 2h2v-7Zm16 0h1a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-2v-7Z" />
      <path d="M18 19a6 6 0 0 1-6 3h-1" />
    </svg>
  );
}

function LiveChatIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M21 11.5a8.5 8.5 0 0 1-9 8.5 9.8 9.8 0 0 1-4-.9L3 21l1.7-4.6A8.5 8.5 0 1 1 21 11.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <circle cx="8.5" cy="12" r="1" fill="currentColor" />
      <circle cx="12" cy="12" r="1" fill="currentColor" />
      <circle cx="15.5" cy="12" r="1" fill="currentColor" />
    </svg>
  );
}

export default function FloatingContactButtons() {
  const [chatOpen, setChatOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [contactHovered, setContactHovered] = useState(false);
  const [contactDismissed, setContactDismissed] = useState(false);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [conversation, setConversation] = useState(null);
  const [chatError, setChatError] = useState("");
  const [sending, setSending] = useState(false);
  const socketRef = useRef(null);
  const messageEndRef = useRef(null);
  const isContactOpen = !contactDismissed && (contactOpen || contactHovered);

  useEffect(() => {
    if (!isContactOpen) return undefined;
    function closeOnEscape(event) {
      if (event.key === "Escape") {
        setContactOpen(false);
        setContactHovered(false);
        setContactDismissed(contactHovered);
      }
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [contactHovered, isContactOpen]);

  useEffect(() => {
    if (!chatOpen) return;
    let chatKey = localStorage.getItem("glu-cake-chat-key");
    if (!chatKey) {
      chatKey = createChatKey();
      localStorage.setItem("glu-cake-chat-key", chatKey);
    }

    async function prepareConversation() {
      try {
        const response = await api.post("/chat/conversations", {}, {
          headers: { "x-chat-key": chatKey }
        });
        const conversationData = response.data.data;
        setConversation(conversationData);
        const history = await api.get(`/chat/conversations/${conversationData._id}/messages`, {
          headers: { "x-chat-key": chatKey }
        });
        setMessages(history.data.data.messages || []);

        const socket = io(import.meta.env.VITE_SERVER_URL || "http://127.0.0.1:5000", {
          transports: ["websocket", "polling"]
        });
        socketRef.current = socket;
        socket.on("connect", () => {
          socket.emit("customer:join", { conversationId: conversationData._id, chatKey }, (joinResult) => {
            if (!joinResult?.success) return setChatError(joinResult?.error || "Không thể kết nối cuộc trò chuyện.");
            api.get(`/chat/conversations/${conversationData._id}/messages`, { headers: { "x-chat-key": chatKey } })
              .then((response) => setMessages(response.data.data.messages || []))
              .catch(() => {});
          });
        });
        socket.on("chat:new-message", (message) => {
          setMessages((current) => {
            if (current.some((item) => item._id === message._id)) return current;
            return [...current, message];
          });
        });
      } catch (error) {
        setChatError(error.response?.data?.error || "Không thể mở cuộc trò chuyện. Vui lòng thử lại.");
      }
    }

    prepareConversation();
    return () => {
      socketRef.current?.disconnect();
      socketRef.current = null;
    };
  }, [chatOpen]);

  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function sendMessage(event) {
    event?.preventDefault();
    const content = draft.trim();
    if (!content || !conversation) return;
    setSending(true);
    setChatError("");
    const chatKey = localStorage.getItem("glu-cake-chat-key");
    try {
      if (socketRef.current?.connected) {
        socketRef.current.emit("customer:send", {
          conversationId: conversation._id,
          chatKey,
          content
        }, (result) => {
          if (!result?.success) setChatError(result?.error || "Không thể gửi tin nhắn.");
        });
      } else {
        await api.post(`/chat/conversations/${conversation._id}/messages`, { content }, {
          headers: { "x-chat-key": chatKey }
        });
      }
      setDraft("");
    } catch (error) {
      setChatError(error.response?.data?.error || "Không thể gửi tin nhắn.");
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      {!chatOpen && (
        <>
          <button
            type="button"
            className={`floating-contact-backdrop ${isContactOpen ? "is-visible" : ""} ${contactOpen ? "is-interactive" : ""}`}
            aria-label="Đóng liên hệ nhanh"
            aria-hidden={!contactOpen}
            tabIndex={contactOpen ? 0 : -1}
            onClick={() => {
              setContactOpen(false);
              setContactHovered(false);
              setContactDismissed(false);
            }}
          />
          <aside
            className="floating-contact"
            aria-label="Liên hệ nhanh"
            onMouseEnter={() => {
              if (!contactDismissed) setContactHovered(true);
            }}
            onMouseLeave={() => {
              setContactHovered(false);
              setContactDismissed(false);
            }}
          >
            <div
              id="floating-contact-card"
              className={`floating-contact-card ${isContactOpen ? "is-open" : ""}`}
              aria-hidden={!isContactOpen}
              inert={!isContactOpen}
            >
              {storeConfig.social.messenger && (
                <a className="floating-contact-link" href={storeConfig.social.messenger} target="_blank" rel="noopener noreferrer" aria-label="Liên hệ qua Messenger">
                  <span className="floating-contact-label">Messenger</span>
                  <span className="floating-contact-icon floating-messenger"><img src={messengerIcon} alt="" /></span>
                </a>
              )}
              {storeConfig.social.zalo && (
                <a className="floating-contact-link" href={storeConfig.social.zalo} target="_blank" rel="noopener noreferrer" aria-label="Nhắn Zalo">
                  <span className="floating-contact-label">Zalo</span>
                  <span className="floating-contact-icon floating-zalo"><img src={zaloIcon} alt="" /></span>
                </a>
              )}
              {storeConfig.phone && (
                <a className="floating-contact-link" href={`tel:${storeConfig.phone.replace(/\s/g, "")}`} aria-label={`Gọi Hotline ${storeConfig.phone}`}>
                  <span className="floating-contact-label">Hotline</span>
                  <span className="floating-contact-icon floating-phone"><img src={phoneIcon} alt="" /></span>
                </a>
              )}
              <button
                type="button"
                className="floating-contact-link"
                onClick={() => {
                  setContactOpen(false);
                  setContactHovered(false);
                  setContactDismissed(false);
                  setChatOpen(true);
                }}
                aria-label="Mở trò chuyện trực tiếp"
              >
                <span className="floating-contact-label">Trò chuyện</span>
                <span className="floating-contact-icon floating-livechat"><LiveChatIcon /></span>
              </button>
            </div>
            <button
              type="button"
              className={`floating-button floating-chat ${isContactOpen ? "is-open" : ""}`}
              onClick={() => {
                if (isContactOpen) {
                  setContactOpen(false);
                  setContactHovered(false);
                  setContactDismissed(true);
                } else {
                  setContactOpen(true);
                  setContactDismissed(false);
                }
              }}
              aria-label={isContactOpen ? "Thu gọn liên hệ nhanh" : "Mở liên hệ nhanh"}
              aria-expanded={isContactOpen}
              aria-controls="floating-contact-card"
            >
              {isContactOpen ? <svg className="floating-contact-close" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" /></svg> : <HeadsetIcon />}
            </button>
          </aside>
        </>
      )}

      {chatOpen && (
        <section className="chat-widget" aria-label="Trò chuyện với cửa hàng">
          <header className="chat-widget-header">
            <div className="chat-store-avatar"><img src={storeLogo} alt="" /></div>
            <div><strong>{storeConfig.name}</strong><span>Hỗ trợ khách hàng</span></div>
            <button type="button" onClick={() => setChatOpen(false)} aria-label="Thu nhỏ hoặc đóng chat">×</button>
          </header>
          <div className="chat-messages" aria-live="polite">
            {messages.length === 0 && (
              <div className="chat-empty">
                <strong>Chào bạn!</strong>
                <span>Hãy nhập câu hỏi, cửa hàng sẽ phản hồi khi nhân viên tiếp nhận.</span>
              </div>
            )}
            {messages.map((message) => (
              <div key={message._id} className={`chat-message ${message.senderType}`}>
                <span>{message.content}</span>
                <time>{new Date(message.createdAt).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}</time>
              </div>
            ))}
            <div ref={messageEndRef} />
          </div>
          {chatError && <p className="chat-error" role="alert">{chatError}</p>}
          <form className="chat-compose" onSubmit={sendMessage}>
            <input value={draft} onChange={(event) => setDraft(event.target.value)} maxLength="2000" placeholder="Nhập tin nhắn..." aria-label="Nội dung tin nhắn" />
            <button type="submit" disabled={!draft.trim() || sending || !conversation} aria-label="Gửi tin nhắn">➤</button>
          </form>
        </section>
      )}
    </>
  );
}
