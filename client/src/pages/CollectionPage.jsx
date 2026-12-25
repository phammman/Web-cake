import { cardPriceValue } from "../utils/cardPrice";
import CakeCard from "../components/common/CakeCard";
import CategoryBar from "../components/common/CategoryBar";
import { useRealtime } from "../services/realtime";
import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../services/api";

export default function CollectionPage() {
  const [categories, setCategories] = useState(["Tất cả"]);
  const [searchParams, setSearchParams] = useSearchParams();
  const activeCategory = searchParams.get("category") || "all";
  const search = searchParams.get("search") || "";
  const searchRef = useRef(null);
  const latestRequest = useRef(0);
  const [sort, setSort] = useState("default");
  const [cakes, setCakes] = useState([]);
  const [error, setError] = useState("");

  async function loadCakes() {
    const requestId = ++latestRequest.current;
    try {
      setError("");
      const params = {};
      if (activeCategory !== "all") params.category = activeCategory;
      if (search.trim()) params.search = search.trim();
      const response = await api.get("/cakes", { params });
      if (requestId === latestRequest.current) setCakes(response.data.data || []);
    } catch (requestError) {
      if (requestId === latestRequest.current) {
        setError(requestError.response?.data?.error || "Không thể tải danh sách bánh.");
      }
    }
  }

  function updateFilter(key, value, options) {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next, options);
  }

  function loadCategories() {
    api.get("/categories").then((response) => {
      const categoryNames = (response.data.data || [])
        .map((category) => typeof category === "string" ? category : category?.name)
        .filter((category, index, names) => Boolean(category) && names.indexOf(category) === index);
      setCategories(["Tất cả", ...categoryNames]);
    }).catch(() => setCategories(["Tất cả"]));
  }

  useEffect(() => { loadCategories(); }, []);
  useRealtime(["cakes", "categories"], () => { loadCategories(); loadCakes(); });

  // Đổi danh mục thì tải ngay, gõ tìm kiếm thì chờ 250ms
  const previousSearch = useRef(search);
  useEffect(() => {
    const delay = previousSearch.current === search ? 0 : 250;
    previousSearch.current = search;
    const timer = window.setTimeout(loadCakes, delay);
    const input = searchRef.current;
    if (input && document.activeElement !== input) input.value = search;
    return () => window.clearTimeout(timer);
  }, [activeCategory, search]);

  // Bánh chưa set giá luôn nằm cuối khi sắp theo giá
  const byPrice = (direction) => (a, b) => {
    const first = cardPriceValue(a);
    const second = cardPriceValue(b);
    if (!first || !second) return !first - !second;
    return (first - second) * direction;
  };
  const sorters = {
    priceAsc: byPrice(1),
    priceDesc: byPrice(-1),
    name: (a, b) => a.name.localeCompare(b.name, "vi", { numeric: true })
  };
  const sortedCakes = sorters[sort] ? [...cakes].sort(sorters[sort]) : cakes;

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
          <p className="collection-current" role="status">
            Đang xem: <strong>{activeCategory === "all" ? "Tất cả" : activeCategory}</strong>
          </p>
        </div>
      </div>
      <CategoryBar
        categories={categories}
        active={activeCategory === "all" ? "Tất cả" : activeCategory}
        onSelect={(category) => updateFilter("category", category === "Tất cả" ? "" : category)}
      />
      <div className="menu-tools">
      <form className="menu-search-form" role="search" onSubmit={(event) => { event.preventDefault(); loadCakes(); }}>
        <label className="sr-only" htmlFor="cake-search">Tìm loại bánh</label>
        <input id="cake-search" type="search" ref={searchRef} defaultValue={search} onChange={(event) => updateFilter("search", event.target.value, { replace: true })} placeholder="Tìm tên bánh..." />
        <button type="submit" aria-label="Tìm kiếm">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"></circle><path d="m16 16 5 5"></path></svg>
        </button>
      </form>
        <label className="menu-sort">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9m4 0h3M4 12h3m4 0h9M4 17h11m4 0h1M15 5v4M9 10v4M17 15v4" /></svg>
          <span>Sắp xếp:</span>
          <select value={sort} onChange={(event) => setSort(event.target.value)}>
            <option value="default">Mặc định</option>
            <option value="priceAsc">Giá tăng dần</option>
            <option value="priceDesc">Giá giảm dần</option>
            <option value="name">Tên A–Z</option>
          </select>
        </label>
      </div>
      {error && <p className="error-state" role="alert">{error}</p>}
      {!error && cakes.length === 0 && <p className="empty-state" role="status">Chưa tìm thấy chiếc bánh phù hợp. Hãy thử danh mục hoặc từ khóa khác nhé.</p>}
      <div className="menu-gallery">
        {sortedCakes.map((cake) => <CakeCard key={cake._id} cake={cake} />)}
      </div>
    </section>
  );
}
