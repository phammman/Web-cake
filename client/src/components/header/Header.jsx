import { useRealtime } from "../../services/realtime";
import { useCart } from "../../context/CartContext";
import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../../services/api";
import { storeConfig } from "../../config/storeConfig";
import storeLogo from "../../assets/glu-cakes-logo.png";

const navItems = [
  { to: "/", label: "TRANG CHỦ", end: true },
  { to: "/collection", label: "SẢN PHẨM" },
  { to: "/about", label: "GIỚI THIỆU" },
  { to: "/contact", label: "LIÊN HỆ" },
];

export default function Header() {
  const menuRef = useRef(null);
  const { count } = useCart();
  const searchRef = useRef(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const onCollection = pathname === "/collection";
  const activeCategory = (onCollection && searchParams.get("category")) || "all";
  const urlSearch = (onCollection && searchParams.get("search")) || "";
  const openMenu = () => menuRef.current?.showModal();
  const closeMenu = () => menuRef.current?.close();

  // Đóng menu khi rời trang sản phẩm (ví dụ bấm nút quay lại của trình duyệt)
  useEffect(() => {
    if (!onCollection) closeMenu();
  }, [pathname]);

  // Đồng bộ ô tìm kiếm với địa chỉ trang, không ghi đè khi đang gõ
  useEffect(() => {
    const input = searchRef.current;
    if (input && document.activeElement !== input) input.value = urlSearch;
  }, [urlSearch]);

  function loadCategories() {
    if (!onCollection) return;
    api.get("/categories").then((response) => {
      const names = (response.data.data || [])
        .map((item) => (typeof item === "string" ? item : item?.name))
        .filter(Boolean);
      setCategories([...new Set(names)]);
    }).catch(() => setCategories([]));
  }

  useEffect(() => { loadCategories(); }, [onCollection]);
  useRealtime(["cakes", "categories"], loadCategories);

  const handleSearchChange = (event) => {
    if (!onCollection) return;
    const next = new URLSearchParams(searchParams);
    if (event.target.value) next.set("search", event.target.value);
    else next.delete("search");
    setSearchParams(next, { replace: true });
  };

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    const term = searchRef.current.value.trim();
    searchRef.current.blur();
    if (!onCollection) navigate(term ? `/collection?search=${encodeURIComponent(term)}` : "/collection");
    window.scrollTo(0, 0);
  };

  const selectCategory = (category) => {
    const next = new URLSearchParams();
    if (category !== "all") next.set("category", category);
    setSearchParams(next);
    closeMenu();
    window.scrollTo(0, 0);
  };
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 761px)");
    const handleChange = (event) => event.matches && closeMenu();
    desktop.addEventListener("change", handleChange);
    return () => desktop.removeEventListener("change", handleChange);
  }, []);
  const adminUrl = import.meta.env.VITE_ADMIN_URL || "http://localhost:5174/login";

  return (
    <>
      <header className="site-header">
        <button
          type="button"
          className="menu-toggle"
          onClick={openMenu}
          aria-label="Mở menu"
          aria-haspopup="dialog"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 6h18M3 12h18M3 18h18"></path>
          </svg>
        </button>
        <Link className="brand" to="/" aria-label={`${storeConfig.name} - trang chủ`}>
          <img className="brand-logo" src={storeLogo} alt="" aria-hidden="true" />
          <span className="brand-copy">
            <span className="brand-name">{storeConfig.name}</span>
            <span className="brand-tagline">ARTISANAL PATISSERIE</span>
          </span>
        </Link>
        <nav className="main-nav" aria-label="Điều hướng chính">
          {navItems.map(({ to, label, end }) => (
            <NavLink key={to} to={to} end={end}>{label}</NavLink>
          ))}
        </nav>
        <form className="header-search" role="search" onSubmit={handleSearchSubmit}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="10.8" cy="10.8" r="6.8"></circle>
            <path d="m16 16 5 5"></path>
          </svg>
          <input
            ref={searchRef}
            type="search"
            enterKeyHint="search"
            defaultValue={urlSearch}
            onChange={handleSearchChange}
            aria-label="Tìm kiếm sản phẩm"
            placeholder="Tìm bánh..."
          />
        </form>
        <div className="header-actions">
          <Link className="header-note" to="/contact">
            <span>GIỜ MỞ CỬA</span>
            <small>{storeConfig.hours?.[0]?.time || "Liên hệ để biết giờ mở cửa"}</small>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="3" y="5" width="18" height="16" rx="1"></rect>
              <path d="M7 3v4M17 3v4M3 9h18"></path>
            </svg>
          </Link>
          <Link className="cart-icon" to="/cart" aria-label={`Giỏ hàng, ${count} sản phẩm`} title="Giỏ hàng">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3 4h2.2l2.3 11h10.2L20 7.5H6M9.5 20h.01M17 20h.01"></path>
            </svg>
            {count > 0 && <span className="cart-badge" aria-hidden="true">{count > 99 ? "99+" : count}</span>}
          </Link>
          <a
            className="admin-login-icon"
            href={adminUrl}
            aria-label="Đăng nhập trang quản trị"
            title="Đăng nhập quản trị"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="8" r="4"></circle>
              <path d="M4.5 21a7.5 7.5 0 0 1 15 0"></path>
            </svg>
          </a>
        </div>
      </header>
      {/* Đặt ngoài <header> để menu không bị giới hạn bởi hiệu ứng blur của header */}
      <dialog
        ref={menuRef}
        className="mobile-menu"
        aria-label="Menu"
        onClick={(event) => event.target === event.currentTarget && closeMenu()}
      >
        <div className="mobile-menu-panel">
          <div className="mobile-menu-top">
            <span className="brand-name">{storeConfig.name}</span>
            <button type="button" className="mobile-menu-close" onClick={closeMenu} aria-label="Đóng menu">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 5l14 14M19 5L5 19"></path>
              </svg>
            </button>
          </div>
          <nav aria-label="Điều hướng chính">
            {navItems.map(({ to, label, end }) => (
              <div key={to}>
                {/* Bấm SẢN PHẨM thì giữ menu mở để chọn danh mục */}
                <NavLink to={to} end={end} onClick={to === "/collection" ? undefined : closeMenu}>
                  {label}
                </NavLink>
                {to === "/collection" && onCollection && (
                  <div className="mobile-menu-categories" role="group" aria-label="Danh mục sản phẩm">
                    {["all", ...categories].map((category) => (
                      <button
                        key={category}
                        type="button"
                        className={category === activeCategory ? "active" : ""}
                        aria-pressed={category === activeCategory}
                        onClick={() => selectCategory(category)}
                      >
                        {category === "all" ? "Tất cả" : category}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </nav>
        </div>
      </dialog>
    </>
  );
}
