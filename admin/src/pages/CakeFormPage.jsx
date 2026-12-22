import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, adminHeaders } from "../services/api";

export default function CakeFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({ name: "", category: "", ingredients: "" });
  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [basePrice, setBasePrice] = useState(0);
  const [cakeBases, setCakeBases] = useState([]);
  const [creamTypes, setCreamTypes] = useState([]);
  const [decorationStyles, setDecorationStyles] = useState([]);
  const [sizes, setSizes] = useState([]);
  const [heights, setHeights] = useState([]);
  const [accessories, setAccessories] = useState([]);
  const [quantityOptions, setQuantityOptions] = useState([]);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const categoryResponse = await api.get("/categories");
        const names = (categoryResponse.data.data || [])
          .map((category) => typeof category === "string" ? category : category?.name)
          .filter(Boolean);
        if (active) setCategories(names);
        if (isEdit) {
          const cakeResponse = await api.get(`/cakes/${id}`);
          if (active) {
            const cake = cakeResponse.data.data;
            setForm({ name: cake.name, category: cake.category, ingredients: cake.ingredients || "" });
            setImagePreview(cake.imageUrl || "");
            setBasePrice(cake.basePrice || 0);
            setCakeBases(cake.cakeBases || []);
            setCreamTypes(cake.creamTypes || []);
            setDecorationStyles(cake.decorationStyles || []);
            setSizes(cake.sizes || []);
            setHeights(cake.heights || []);
            setAccessories(cake.accessories || []);
            setQuantityOptions(cake.quantityOptions || []);
          }
        }
      } catch (requestError) {
        if (active) setError(requestError.response?.data?.error || "Không thể tải dữ liệu sản phẩm.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [id, isEdit]);

  function chooseImage(event) {
    const file = event.target.files?.[0] || null;
    setImage(file);
    if (file) setImagePreview(URL.createObjectURL(file));
  }

  function updateOption(setter, index, field, value) {
    setter((current) => current.map((item, itemIndex) => (
      itemIndex === index ? { ...item, [field]: field === "name" ? value : Number(value) || 0 } : item
    )));
  }

  function addPricedOption(setter) {
    setter((current) => [...current, { name: "", price: 0 }]);
  }

  function removeOption(setter, index) {
    setter((current) => current.filter((_, itemIndex) => itemIndex !== index));
  }

  function addQuantityOption() {
    setQuantityOptions((current) => [...current, { name: "", quantity: 1, price: 0 }]);
  }

  function updateQuantityOption(index, field, value) {
    setQuantityOptions((current) => current.map((item, itemIndex) => (
      itemIndex === index
        ? { ...item, [field]: field === "name" ? value : Number(value) || 0 }
        : item
    )));
  }

  function renderPricedOptions(title, options, setter) {
    return (
      <fieldset className="cake-option-group">
        <legend>{title}</legend>
        {options.map((option, index) => (
          <div className="cake-option-row" key={`${title}-${index}`}>
            <input value={option.name} onChange={(event) => updateOption(setter, index, "name", event.target.value)} placeholder="Tên lựa chọn" />
            <input type="number" min="0" value={option.price} onChange={(event) => updateOption(setter, index, "price", event.target.value)} placeholder="Giá thêm" />
            <button type="button" onClick={() => removeOption(setter, index)} aria-label={`Xóa ${title}`}>×</button>
          </div>
        ))}
        <button type="button" className="add-option-button" onClick={() => addPricedOption(setter)}>+ Thêm lựa chọn</button>
      </fieldset>
    );
  }

  async function save(event) {
    event.preventDefault();
    setError("");
    if (!isEdit && !image) {
      setError("Vui lòng chọn ảnh sản phẩm.");
      return;
    }
    if (image && image.size > 5 * 1024 * 1024) {
      setError("Ảnh không được vượt quá 5 MB.");
      return;
    }
    setSaving(true);
    const formData = new FormData();
    formData.set("name", form.name);
    formData.set("category", form.category);
    formData.set("ingredients", form.ingredients);
    formData.set("basePrice", String(basePrice));
    formData.set("cakeBases", JSON.stringify(cakeBases));
    formData.set("creamTypes", JSON.stringify(creamTypes));
    formData.set("decorationStyles", JSON.stringify(decorationStyles));
    formData.set("sizes", JSON.stringify(sizes));
    formData.set("heights", JSON.stringify(heights));
    formData.set("accessories", JSON.stringify(accessories));
    formData.set("quantityOptions", JSON.stringify(quantityOptions));
    if (image) formData.set("image", image);
    try {
      if (isEdit) {
        await api.put(`/cakes/${id}`, formData, { headers: adminHeaders() });
      } else {
        await api.post("/cakes", formData, { headers: adminHeaders() });
      }
      navigate("/cakes", { replace: true, state: { message: isEdit ? "Đã cập nhật sản phẩm." : "Đã thêm sản phẩm." } });
    } catch (requestError) {
      setError(requestError.response?.data?.error || "Không thể lưu sản phẩm.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p className="admin-loading">Đang tải sản phẩm...</p>;

  return (
    <section className="admin-page">
      <div className="admin-page-heading">
        <div><span className="eyebrow">BỘ SƯU TẬP</span><h1>{isEdit ? "Sửa sản phẩm" : "Thêm sản phẩm"}</h1></div>
        <Link className="admin-secondary-link" to="/cakes">Quay lại danh sách</Link>
      </div>
      {error && <p className="admin-error" role="alert">{error}</p>}
      <form className="admin-cake-form-page" onSubmit={save}>
        <div className="cake-form-fields">
          <label>Tên bánh<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} maxLength="100" placeholder="Nhập tên bánh" required /></label>
          <label>Danh mục
            <select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} required>
              <option value="" disabled>Chọn danh mục</option>
              {categories.map((category) => <option key={category} value={category}>{category}</option>)}
            </select>
          </label>
          <label>Thành phần<textarea value={form.ingredients} onChange={(event) => setForm({ ...form, ingredients: event.target.value })} maxLength="1000" rows="7" placeholder="Ví dụ: bột mì, trứng, kem tươi..." /></label>
          <label>Giá cơ bản (VNĐ)<input type="number" min="0" value={basePrice} onChange={(event) => setBasePrice(Number(event.target.value) || 0)} /></label>
          {renderPricedOptions("Cốt bánh", cakeBases, setCakeBases)}
          {renderPricedOptions("Loại kem", creamTypes, setCreamTypes)}
          {renderPricedOptions("Phong cách trang trí", decorationStyles, setDecorationStyles)}
          {renderPricedOptions("Size bánh", sizes, setSizes)}
          {renderPricedOptions("Chiều cao / tầng bánh", heights, setHeights)}
          {renderPricedOptions("Phụ kiện", accessories, setAccessories)}
          <fieldset className="cake-option-group quantity-options">
            <legend>Số lượng bánh (cho Su Kem, Cupcake)</legend>
            {quantityOptions.map((option, index) => (
              <div className="cake-option-row cake-quantity-row" key={`quantity-${index}`}>
                <input value={option.name} onChange={(event) => updateQuantityOption(index, "name", event.target.value)} placeholder="Tên gói" />
                <input type="number" min="1" value={option.quantity} onChange={(event) => updateQuantityOption(index, "quantity", event.target.value)} placeholder="Số lượng" />
                <input type="number" min="0" value={option.price} onChange={(event) => updateQuantityOption(index, "price", event.target.value)} placeholder="Giá gói" />
                <button type="button" onClick={() => removeOption(setQuantityOptions, index)} aria-label="Xóa gói số lượng">×</button>
              </div>
            ))}
            <button type="button" className="add-option-button" onClick={addQuantityOption}>+ Thêm gói số lượng</button>
          </fieldset>
        </div>
        <div className="cake-form-image">
          <label>Hình ảnh sản phẩm<input type="file" accept="image/jpeg,image/png,image/webp" onChange={chooseImage} required={!isEdit} /></label>
          <small>JPG, PNG hoặc WebP · tối đa 5 MB</small>
          {imagePreview ? <img src={imagePreview} alt="Xem trước sản phẩm" /> : <div className="cake-image-placeholder">Chưa có hình ảnh</div>}
        </div>
        <div className="cake-form-actions">
          <Link to="/cakes">Hủy</Link>
          <button type="submit" disabled={saving}>{saving ? "Đang lưu..." : isEdit ? "Cập nhật sản phẩm" : "Thêm sản phẩm"}</button>
        </div>
      </form>
    </section>
  );
}
