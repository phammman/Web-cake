
import axios from "axios";

// Lấy địa chỉ Backend từ biến môi trường Vercel.
// Khi chạy local mà chưa khai báo biến này,
// ứng dụng vẫn sử dụng đường dẫn /api như trước.
const API_URL = import.meta.env.VITE_API_URL;

export const api = axios.create({
  baseURL: API_URL ? `${API_URL}/api` : "/api",
  headers: {
    "Content-Type": "application/json"
  }
});
