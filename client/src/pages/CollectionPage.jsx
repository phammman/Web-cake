import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../services/api";

export default function CollectionPage() {
  const [categories, setCategories] = useState(["Tất cả"]);
  const [activeCategory, setActiveCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [cakes, setCakes] = useState([]);
  const [error, setError] = useState("");

  async function loadCakes(category = activeCategory, term = search) {
    try {
      setError("");
      const params = {};
      if (category !== "all") params.category = category;
      if (term.trim()) params.search = term.trim();
      const response = await api.get("/cakes", { params });
      setCakes(response.data.data || []);
    } catch (requestError) {
      setError(requestError.response?.data?.error || "Không thể tải danh sách bánh.");
    }
  }

  useEffect(() => {
    api.get("/categories").then((response) => {
      const categoryNames = (response.data.data || [])
        .map((category) => typeof category === "string" ? category : category?.name)
        .filter((category, index, names) => Boolean(category) && names.indexOf(category) === index);
      setCategories(["Tất cả", ...categoryNames]);
    }).catch(() => setCategories(["Tất cả"]));
  }, []);

  useEffect(() => {
    loadCakes();
  }, [activeCategory]);

  useEffect(() => {
    const timer = window.setTimeout(() => loadCakes(activeCategory, search), 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  return (
    <section className="collection-section" id="bo-suu-tap" aria-labelledby="collection-title">
      <nav className="breadcrumb collection-page-breadcrumb" aria-label="Đường dẫn">
        <Link to="/">Trang chủ</Link>
        <span>/</span>
        <span aria-current="page">Sản phẩm</span>
      </nav>
      <div className="collection-bar">
        <div className="collection-heading">
          <span className="eyebrow">BÁNH THỦ CÔNG · TƯƠI MỚI MỖI NGÀY</span>
          <h1 id="collection-title">Thực đơn cửa hàng</h1>
          <p className="collection-intro">Chọn danh mục để khám phá các dòng bánh kem, bánh ngọt và bánh mì nướng thủ công.</p>
        </div>
      </div>
      <div className="filter-row">
        <div className="filters" role="group" aria-label="Lọc theo danh mục">
          {categories.map((category, index) => (
            <button key={`${category}-${index}`} type="button" className={`filter-button ${category === (activeCategory === "all" ? "Tất cả" : activeCategory) ? "active" : ""}`} aria-pressed={category === (activeCategory === "all" ? "Tất cả" : activeCategory)} onClick={() => setActiveCategory(category === "Tất cả" ? "all" : category)}>
              {String(category)}
            </button>
          ))}
        </div>
      </div>
      <form className="menu-search-form" role="search" onSubmit={(event) => { event.preventDefault(); loadCakes(); }}>
        <label className="sr-only" htmlFor="cake-search">Tìm loại bánh</label>
        <input id="cake-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Tìm tên bánh..." />
        <button type="submit" aria-label="Tìm kiếm">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"></circle><path d="m16 16 5 5"></path></svg>
        </button>
      </form>
      {error && <p className="error-state" role="alert">{error}</p>}
      {!error && cakes.length === 0 && <p className="empty-state" role="status">Chưa tìm thấy chiếc bánh phù hợp. Hãy thử danh mục hoặc từ khóa khác nhé.</p>}
      <div className="menu-gallery">
        {cakes.map((cake) => (
          <Link key={cake._id} className="menu-card" to={`/product/${cake._id}`} aria-label={`${cake.name}, danh mục ${cake.category}`}>
            <div className="menu-card-image">
              <img src={cake.imageUrl} alt={cake.imageAlt || cake.name} loading="lazy" />
            </div>
            <div className="menu-card-copy">
              <span className="menu-card-category">{cake.category}</span>
              <h3>{cake.name}</h3>
              <p>{cake.ingredients || cake.description || "Thưởng thức chiếc bánh thủ công được làm mới mỗi ngày."}</p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
