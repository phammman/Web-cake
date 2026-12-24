import { useRealtime } from "../services/realtime";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api, adminHeaders } from "../services/api";

export default function CakesPage() {
  const [cakes, setCakes] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get("search") || "";
  const setSearch = (value) => setSearchParams(value ? { search: value } : {}, { replace: true });
  const [deleteTarget, setDeleteTarget] = useState(null);

  async function load(silent) {
    if (!silent) setLoading(true);
    setError("");
    try {
      const [cakeResponse, categoryResponse] = await Promise.all([
        api.get("/cakes"),
        api.get("/categories")
      ]);
      setCakes(cakeResponse.data.data || []);
      setCategories((categoryResponse.data.data || [])
        .map((category) => typeof category === "string" ? category : category?.name)
        .filter(Boolean));
    } catch (requestError) {
      setError(requestError.response?.data?.error || "Không thể tải danh sách bánh.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);
  useRealtime(["cakes", "categories"], () => load(true));

  async function removeCake() {
    if (!deleteTarget) return;
    try {
      await api.delete(`/cakes/${deleteTarget._id}`, { headers: adminHeaders() });
      setDeleteTarget(null);
      setMessage("Đã xóa bánh.");
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.error || "Không thể xóa bánh.");
    }
  }

  const visibleCakes = cakes
    .filter((cake) => categoryFilter === "all" || cake.category === categoryFilter)
    .filter((cake) => {
      const term = search.trim().toLowerCase();
      return !term || `${cake.name} ${cake.category} ${cake.ingredients || ""} ${cake.description || ""}`.toLowerCase().includes(term);
    });

  return (
    <section className="admin-page">
      <div className="admin-page-heading">
        <div><span className="eyebrow">BỘ SƯU TẬP</span><h1>Quản lý bánh</h1></div>
        <Link className="admin-primary-link" to="/cakes/new">+ Thêm bánh</Link>
      </div>
      {message && <p className="admin-message" role="status">{message}</p>}
      {error && <p className="admin-error" role="alert">{error}</p>}
      <div className="cake-management-toolbar">
        <label className="toolbar-search">Tìm sản phẩm<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Tên hoặc thành phần..." /></label>
        <label>Danh mục<select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
          <option value="all">Tất cả danh mục</option>
          {categories.map((category) => <option key={category} value={category}>{category}</option>)}
        </select></label>
      </div>
      {loading ? (
        <p className="admin-loading">Đang tải...</p>
      ) : visibleCakes.length === 0 ? (
        <p className="admin-empty">Không có sản phẩm phù hợp với bộ lọc.</p>
      ) : (
        <div className="admin-cake-grid">
          {visibleCakes.map((cake) => (
            <article key={cake._id}>
              <img src={cake.imageUrl} alt={cake.imageAlt || cake.name} />
              <div>
                <small>{cake.category}</small>
                <h2>{cake.name}</h2>
                <p>{cake.ingredients}</p>
                <div>
                  <Link className="admin-card-action" to={`/cakes/${cake._id}/edit`}>Sửa</Link>
                  <button type="button" className="danger" onClick={() => setDeleteTarget(cake)}>Xóa</button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
      {deleteTarget && (
        <div className="admin-modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setDeleteTarget(null)}>
          <section className="admin-confirm" role="dialog" aria-modal="true" aria-labelledby="delete-cake-title">
            <span className="eyebrow">XÁC NHẬN</span>
            <h2 id="delete-cake-title">Xóa "{deleteTarget.name}"?</h2>
            <p>Sản phẩm và ảnh liên quan sẽ được xóa khỏi hệ thống.</p>
            <div><button type="button" onClick={() => setDeleteTarget(null)}>Hủy</button><button type="button" className="danger" onClick={removeCake}>Xóa bánh</button></div>
          </section>
        </div>
      )}
    </section>
  );
}
