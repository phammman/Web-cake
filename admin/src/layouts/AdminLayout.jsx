import { useEffect, useRef } from "react";
import { Link, NavLink, Outlet, Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import logo from "../assets/glu-cakes-logo.png";
import { useAuth } from "../context/AuthContext";

const navItems = [
  ["/dashboard", "Tổng quan", "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"],
  ["/cakes", "Quản lý bánh", "M4 20h16M5 20v-8h14v8M5 15c3 2 4-1 7 0s4 2 7 0M12 8v4M12 4v1"],
  ["/categories", "Quản lý danh mục", "M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"],
  ["/contacts", "Quản lý liên hệ", "M4 6h16v12H4zM4 7l8 6 8-6"],
  ["/chat", "Trò chuyện", "M4 5h16v11H9l-5 4z"],
  ["/store", "Thông tin cửa hàng", "M4 10l2-5h12l2 5M5 10v10h14V10M10 20v-5h4v5M4 10h16"],
];

const navLinks = (onClick) => navItems.map(([to, label, path]) => (
  <NavLink key={to} to={to} onClick={onClick}>
    <svg className="nav-icon" viewBox="0 0 24 24" aria-hidden="true"><path d={path} /></svg>
    {label}
  </NavLink>
));

export default function AdminLayout() {
  const { authenticated, logout } = useAuth();
  const menuRef = useRef(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [searchParams] = useSearchParams();
  const search = pathname === "/cakes" ? searchParams.get("search") || "" : "";
  const closeMenu = () => menuRef.current?.close();

  useEffect(() => { closeMenu(); }, [pathname]);
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 761px)");
    const handleChange = (event) => event.matches && closeMenu();
    desktop.addEventListener("change", handleChange);
    return () => desktop.removeEventListener("change", handleChange);
  }, []);

  const handleSearch = (event) => {
    const term = event.target.value;
    navigate(term ? `/cakes?search=${encodeURIComponent(term)}` : "/cakes", { replace: pathname === "/cakes" });
  };

  if (!authenticated) return <Navigate to="/login" replace />;

  return (
    <div className="admin-shell">
      <header className="mobile-header">
        <Link className="mobile-brand" to="/dashboard">
          <img src={logo} alt="" />
          <span><strong>Glu Cake</strong><small>TRANG QUẢN TRỊ</small></span>
        </Link>
        <button type="button" className="mobile-icon" aria-label="Mở menu" aria-haspopup="dialog" onClick={() => menuRef.current?.showModal()}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18" /></svg>
        </button>
        <form className="mobile-search" role="search" onSubmit={(event) => { event.preventDefault(); document.activeElement?.blur(); }}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 5 5" /></svg>
          <input type="search" enterKeyHint="search" aria-label="Tìm bánh" placeholder="Tìm kiếm sản phẩm..." value={search} onChange={handleSearch} />
        </form>
        <Link className="mobile-icon mobile-add" to="/cakes/new" aria-label="Thêm bánh">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
        </Link>
      </header>
      <dialog ref={menuRef} className="mobile-menu" aria-label="Menu" onClick={(event) => event.target === event.currentTarget && closeMenu()}>
        <div className="mobile-menu-panel">
          <div className="mobile-menu-top">
            <strong>Glu Cake</strong>
            <button type="button" className="mobile-icon" aria-label="Đóng menu" onClick={closeMenu}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" /></svg>
            </button>
          </div>
          <nav aria-label="Quản trị">
            {navLinks(closeMenu)}
          </nav>
          <button type="button" className="mobile-logout" onClick={logout}>Đăng xuất</button>
        </div>
      </dialog>
      <aside className="admin-sidebar">
        <h1><img src={logo} alt="" />Glu Cake</h1>
        <nav aria-label="Quản trị">
          {navLinks()}
        </nav>
        <button type="button" onClick={logout}>Đăng xuất</button>
      </aside>
      <section className="admin-main">
        <header className="admin-header"><strong>{navItems.find(([to]) => pathname.startsWith(to))?.[1] || "Quản trị"}</strong></header>
        <main><Outlet /></main>
      </section>
    </div>
  );
}
