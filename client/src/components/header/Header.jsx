import { Link, NavLink } from "react-router-dom";
import { storeConfig } from "../../config/storeConfig";
import storeLogo from "../../assets/glu-cakes-logo.png";

export default function Header() {
  const adminBase = import.meta.env.VITE_ADMIN_URL || "http://localhost:5174";
  const adminUrl = `${adminBase.replace(/\/+$/, "")}/login`;

  return (
    <header className="site-header">
      <Link className="brand" to="/" aria-label={`${storeConfig.name} - trang chủ`}>
        <img className="brand-logo" src={storeLogo} alt="" aria-hidden="true" />
        <span className="brand-copy">
          <span className="brand-name">{storeConfig.name}</span>
          <span className="brand-tagline">ARTISANAL PATISSERIE</span>
        </span>
      </Link>
      <nav className="main-nav" aria-label="Điều hướng chính">
        <NavLink end to="/">TRANG CHỦ</NavLink>
        <NavLink to="/collection">SẢN PHẨM</NavLink>
        <NavLink to="/about">GIỚI THIỆU</NavLink>
        <NavLink to="/contact">LIÊN HỆ</NavLink>
      </nav>
      <div className="header-actions">
        <Link className="header-note" to="/contact">
          <span>GIỜ MỞ CỬA</span>
          <small>{storeConfig.hours?.[0]?.time || "Liên hệ để biết giờ mở cửa"}</small>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="3" y="5" width="18" height="16" rx="1"></rect>
            <path d="M7 3v4M17 3v4M3 9h18"></path>
          </svg>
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
  );
}