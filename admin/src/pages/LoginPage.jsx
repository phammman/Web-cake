import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const clientUrl = import.meta.env.VITE_CLIENT_URL || "http://localhost:5173";
  const { authenticated, login } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (authenticated) return <Navigate to="/dashboard" replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(password);
      navigate("/dashboard");
    } catch (requestError) {
      const apiError = requestError.response?.data?.error;
      setError(typeof apiError === "string" ? apiError : apiError?.message || "Đăng nhập thất bại.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="admin-login">
      <form onSubmit={handleSubmit}>
        <span className="eyebrow">KHU VỰC QUẢN LÝ</span>
        <h1>Đăng nhập Glu Cake</h1>
        <label htmlFor="admin-password">Mật khẩu quản lý</label>
        <input id="admin-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} required />
        {error && <p role="alert" className="admin-error">{error}</p>}
        <button type="submit" disabled={loading}>{loading ? "Đang đăng nhập..." : "Đăng nhập"}</button>
      </form>
      <a href={clientUrl}>Quay lại trang chủ</a>
    </div>
  );
}