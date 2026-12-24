import { useEffect, useRef } from "react";
import { Link, NavLink, Outlet, Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import logo from "../assets/glu-cakes-logo.png";
import { useAuth } from "../context/AuthContext";

const navItems = [
  ["/dashboard", "Tổng quan"],
  ["/cakes", "Quản lý bánh"],
  ["/categories", "Quản lý danh mục"],
  ["/contacts", "Quản lý liên hệ"],
  ["/chat", "Trò chuyện"],
  ["/store", "Thông tin cửa hàng"],
];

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
            {navItems.map(([to, label]) => <NavLink key={to} to={to} onClick={closeMenu}>{label}</NavLink>)}
          </nav>
          <button type="button" className="mobile-logout" onClick={logout}>Đăng xuất</button>
        </div>
      </dialog>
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
