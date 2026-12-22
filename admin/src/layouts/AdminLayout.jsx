import { NavLink, Outlet, Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function AdminLayout() {
  const { authenticated, logout } = useAuth();
  if (!authenticated) return <Navigate to="/login" replace />;

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <h1>Glu Cake<span>.</span></h1>
        <nav aria-label="Quản trị">
          <NavLink to="/dashboard">Tổng quan</NavLink>
          <NavLink to="/cakes">Quản lý bánh</NavLink>
          <NavLink to="/categories">Quản lý danh mục</NavLink>
          <NavLink to="/contacts">Quản lý liên hệ</NavLink>
          <NavLink to="/chat">Trò chuyện</NavLink>
          <NavLink to="/store">Thông tin cửa hàng</NavLink>
        </nav>
        <button type="button" onClick={logout}>Đăng xuất</button>
      </aside>
      <section className="admin-main">
        <header className="admin-header"><strong>Bảng điều khiển</strong></header>
        <main><Outlet /></main>
      </section>
    </div>
  );
}
