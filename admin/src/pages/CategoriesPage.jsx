import { useRealtime } from "../services/realtime";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, adminHeaders } from "../services/api";

export default function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);

  async function load() {
    setError("");
    try {
      const response = await api.get("/categories", { headers: adminHeaders() });
      setCategories(response.data.data || []);
    } catch (requestError) {
      setError(requestError.response?.data?.error || "Không thể tải danh mục.");
    }
  }

  useEffect(() => { load(); }, []);
  useRealtime(["cakes", "categories"], load);

  async function removeCategory() {
    if (!deleteTarget) return;
    try {
      await api.delete(`/categories/${deleteTarget._id}`, { headers: adminHeaders() });
      setDeleteTarget(null);
      setMessage("Đã xóa danh mục.");
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.error || "Không thể xóa danh mục.");
    }
  }

  return (
    <section className="admin-page">
      <div className="admin-page-heading">
        <div><span className="eyebrow">PHÂN LOẠI SẢN PHẨM</span><h1>Quản lý danh mục</h1></div>
        <Link className="admin-primary-link" to="/categories/new">+ Thêm danh mục</Link>
      </div>
      {message && <p className="admin-message" role="status">{message}</p>}
      {error && <p className="admin-error" role="alert">{error}</p>}
      <div className="category-table">
        {categories.length === 0 ? (
          <p className="admin-empty">Chưa có danh mục sản phẩm.</p>
        ) : categories.map((category, index) => (
          <article key={category._id}>
            <span className="category-index">{index + 1}</span>
            <strong>{category.name}</strong>
            <span className="category-order">Thứ tự {category.sortOrder || 0}</span>
            <div>
              <Link className="admin-card-action" to={`/categories/${category._id}/edit`}>Sửa</Link>
              <button type="button" className="danger" onClick={() => setDeleteTarget(category)}>Xóa</button>
            </div>
          </article>
        ))}
      </div>
      {deleteTarget && (
        <div className="admin-modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setDeleteTarget(null)}>
          <section className="admin-confirm" role="dialog" aria-modal="true">
            <span className="eyebrow">XÁC NHẬN</span>
            <h2>Xóa danh mục?</h2>
            <p>Danh mục chỉ có thể xóa khi không còn bánh thuộc danh mục này.</p>
            <div><button type="button" onClick={() => setDeleteTarget(null)}>Hủy</button><button type="button" className="danger" onClick={removeCategory}>Xóa danh mục</button></div>
          </section>
        </div>
      )}
    </section>
  );
}
