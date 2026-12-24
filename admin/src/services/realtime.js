import { useEffect, useRef } from "react";
import { io } from "socket.io-client";

const SERVER_URL = import.meta.env.VITE_SERVER_URL || "http://127.0.0.1:5000";
let socket = null;
let users = 0;

function connect() {
  socket = io(SERVER_URL, { transports: ["websocket", "polling"] });
  // Vào lại phòng nhân viên sau mỗi lần kết nối
  socket.on("connect", () => {
    socket.emit("staff:authenticate", { password: sessionStorage.getItem("adminPassword") });
  });
}

// Gọi refresh khi dữ liệu trên server thay đổi, hoặc sau khi mất mạng rồi kết nối lại
export function useRealtime(resources, refresh) {
  const latest = useRef({ resources, refresh });
  latest.current = { resources, refresh };

  useEffect(() => {
    if (!socket) connect();
    users += 1;
    const current = socket;
    let timer;
    const schedule = () => {
      clearTimeout(timer);
      timer = setTimeout(() => latest.current.refresh(), 300);
    };
    const onChange = ({ resource }) => latest.current.resources.includes(resource) && schedule();
    current.on("data:changed", onChange);
    current.io.on("reconnect", schedule);
    return () => {
      clearTimeout(timer);
      current.off("data:changed", onChange);
      current.io.off("reconnect", schedule);
      users -= 1;
      if (users === 0) {
        current.disconnect();
        socket = null;
      }
    };
  }, []);
}
