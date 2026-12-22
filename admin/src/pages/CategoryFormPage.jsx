import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, adminHeaders } from "../services/api";

export default function CategoryFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [sortOrder, setSortOrder] = useState(0);
  const [originalName, setOriginalName] = useState("");
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isEdit) return;
    let active = true;
    api.get("/categories", { headers: adminHeaders() }).then((response) => {
      if (!active) return;
      const category = (response.data.data || []).find((item) => item._id === id);
      if (!category) {
        setError("Không tìm thấy danh mục.");
        return;
      }
      setName(category.name);
      setOriginalName(category.name);
      setSortOrder(category.sortOrder || 0);
    }).catch((requestError) => {
      if (active) setError(requestError.response?.data?.error || "Không thể tải danh mục.");
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [id, isEdit]);

  async function save(event) {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      if (isEdit) {
        await api.put(`/categories/${id}`, { name, sortOrder, originalName }, { headers: adminHeaders() });
      } else {
        await api.post("/categories", { name, sortOrder }, { headers: adminHeaders() });
      }
      navigate("/categories", { replace: true, state: { message: isEdit ? "Đã cập nhật danh mục." : "Đã thêm danh mục." } });
    } catch (requestError) {
      setError(requestError.response?.data?.error || "Không thể lưu danh mục.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p className="admin-loading">Đang tải danh mục...</p>;

  return (
    <section className="admin-page">
      <div className="admin-page-heading">
        <div><span className="eyebrow">PHÂN LOẠI SẢN PHẨM</span><h1>{isEdit ? "Sửa danh mục" : "Thêm danh mục"}</h1></div>
        <Link className="admin-secondary-link" to="/categories">Quay lại danh sách</Link>
      </div>
      {error && <p className="admin-error" role="alert">{error}</p>}
      <form className="category-form-page" onSubmit={save}>
        <label>Tên danh mục<input value={name} onChange={(event) => setName(event.target.value)} maxLength="60" placeholder="Ví dụ: Bánh sinh nhật" required /></label>
        <label>Thứ tự hiển thị<input type="number" min="0" value={sortOrder} onChange={(event) => setSortOrder(event.target.value)} /></label>
        <div className="category-form-actions">
          <Link to="/categories">Hủy</Link>
          <button type="submit" disabled={saving}>{saving ? "Đang lưu..." : isEdit ? "Cập nhật danh mục" : "Thêm danh mục"}</button>
        </div>
      </form>
    </section>
  );
}
