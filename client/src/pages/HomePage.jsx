import { useRealtime } from "../services/realtime";
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { storeConfig } from "../config/storeConfig";
import { api } from "../services/api";

function BenefitIcon({ name }) {
  const paths = {
    fresh: (
      <>
        <path d="M7 8h10l1 12H6L7 8Z" />
        <path d="M9 8a3 3 0 0 1 6 0M9 13h.01M12 13h.01M15 13h.01M10 17h4" />
      </>
    ),
    quality: (
      <>
        <path d="m12 3 2.4 2 3.1-.1.8 3 2.5 1.8-1 2.9 1 2.9-2.5 1.8-.8 3-3.1-.1-2.4 2-2.4-2-3.1.1-.8-3-2.5-1.8 1-2.9-1-2.9 2.5-1.8.8-3 3.1.1L12 3Z" />
        <path d="m9 12 2 2 4-4" />
      </>
    ),
    delivery: (
      <>
        <path d="M3 6h11v11H3zM14 10h4l3 3v4h-7z" />
        <circle cx="7.5" cy="18" r="1.5" />
        <circle cx="18" cy="18" r="1.5" />
        <path d="M16 10v4h5" />
      </>
    ),
    support: (
      <>
        <path d="M4 13v-2a8 8 0 0 1 16 0v2" />
        <path d="M4 12H3a2 2 0 0 0-2 2v3a2 2 0 0 0 2 2h2v-7Zm16 0h1a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-2v-7Z" />
        <path d="M18 19a6 6 0 0 1-6 3h-1" />
      </>
    )
  };

  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>
  );
}

export default function HomePage() {
  const location = useLocation();
  const [cakes, setCakes] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState("");

  useEffect(() => {
    if (location.hash === "#gioi-thieu") {
      document.getElementById("gioi-thieu")?.scrollIntoView({ behavior: "smooth" });
    }
  }, [location.hash]);

  useRealtime(["cakes"], () => {
    api.get("/cakes").then((response) => {
      setCakes((response.data.data || []).slice(0, 8));
      setProductsError("");
    }).catch(() => {});
  });

  useEffect(() => {
    let active = true;
    async function loadProducts() {
      try {
        setProductsLoading(true);
        setProductsError("");
        const response = await api.get("/cakes");
        if (active) setCakes((response.data.data || []).slice(0, 8));
      } catch (requestError) {
        if (active) {
          setProductsError(requestError.response?.data?.error || "Không thể tải danh sách sản phẩm.");
        }
      } finally {
        if (active) setProductsLoading(false);
      }
    }
    loadProducts();
    return () => { active = false; };
  }, []);

  return (
    <div className="home-page">
      <section className="home-hero" id="trang-chu" aria-labelledby="home-title">
        <img
          className="home-hero-image"
          src="https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=1800&q=88"
          alt="Bánh mì thủ công vừa nướng, phủ lớp bột mì mỏng"
        />
        <div className="home-copy">
          <span className="eyebrow">BÁNH NGỌT THỦ CÔNG · NGỌT NGÀO MỖI NGÀY</span>
          <h1 id="home-title">Vị ngọt thanh,<br /><em>nướng mới</em></h1>
          <p>Tại {storeConfig.name}, mỗi chiếc bánh được chăm chút thủ công từ nguyên liệu tinh tuyển và bột mì tự nhiên.</p>
          <div className="home-actions">
            <Link className="primary-link" to="/collection">Khám phá thực đơn <span aria-hidden="true"><svg className="link-arrow" viewBox="0 0 24 24"><path d="M4 12h16M14 6l6 6-6 6" /></svg></span></Link>
            <Link className="text-link" to="/contact">Về cửa hàng</Link>
          </div>
        </div>
      </section>

      <section className="home-benefits" id="gioi-thieu" aria-label="Cam kết của Glu Cake">
        {[
          ["fresh", "Bánh tươi mỗi ngày", "Cam kết chất lượng"],
          ["quality", "Nguyên liệu tuyển chọn", "An toàn và lành mạnh"],
          ["delivery", "Giao hàng nhanh chóng", "Trong nội thành"],
          ["support", "Hỗ trợ tận tâm", "Luôn đồng hành cùng bạn"]
        ].map(([icon, title, description]) => (
          <article className="home-benefit" key={icon}>
            <BenefitIcon name={icon} />
            <div>
              <h2>{title}</h2>
              <p>{description}</p>
            </div>
          </article>
        ))}
      </section>

      <section className="home-products" aria-labelledby="home-products-title">
        <div className="home-products-heading">
          <div>
            <span className="eyebrow">SẢN PHẨM NỔI BẬT</span>
            <h2 id="home-products-title">Bánh dành cho bạn</h2>
          </div>
          <Link className="home-products-all" to="/collection">
            Xem tất cả <span aria-hidden="true">→</span>
          </Link>
        </div>

        {productsLoading && <p className="home-products-state" role="status">Đang tải sản phẩm...</p>}
        {!productsLoading && productsError && <p className="home-products-state home-products-error" role="alert">{productsError}</p>}
        {!productsLoading && !productsError && cakes.length === 0 && (
          <p className="home-products-state" role="status">Chưa có sản phẩm nào.</p>
        )}

        {!productsLoading && !productsError && cakes.length > 0 && (
          <div className="home-products-grid">
            {cakes.map((cake) => (
              <Link
                key={cake._id}
                className="menu-card home-product-card"
                to={`/product/${cake._id}`}
                aria-label={`${cake.name}, danh mục ${cake.category}`}
              >
                <div className="menu-card-image home-product-image">
                  <img src={cake.imageUrl} alt={cake.imageAlt || cake.name} loading="lazy" />
                </div>
                <div className="menu-card-copy home-product-copy">
                  <span className="home-product-category">{cake.category}</span>
                  <h3>{cake.name}</h3>
                  <p>{cake.ingredients || cake.description || "Thưởng thức chiếc bánh thủ công được làm mới mỗi ngày."}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
