import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, adminHeaders } from "../services/api";
import MoneyInput, { formatMoney } from "../components/MoneyInput";

const GROUPS = [
  ["sizes", "Size bánh"],
  ["cakeBases", "Cốt bánh"],
  ["creamTypes", "Loại kem"],
  ["decorationStyles", "Phong cách trang trí"],
  ["heights", "Chiều cao / tầng bánh"],
  ["accessories", "Phụ kiện"],
];

let nextId = 0;
const uid = () => `o${++nextId}`;

// Dữ liệu lưu theo tên size; form theo dõi theo id để đổi tên size không mất giá
function readOptions(cake) {
  const sizes = (cake.sizes || []).map((item) => ({ uid: uid(), name: item.name, price: item.price, bySize: {} }));
  const groups = { sizes };
  const perSize = {};
  GROUPS.slice(1).forEach(([key]) => {
    groups[key] = (cake[key] || []).map((item) => {
      if (item.sizePrices?.length) perSize[key] = true;
      const bySize = Object.fromEntries(sizes.map((size) => [
        size.uid, item.sizePrices?.find((entry) => entry.size === size.name)?.price ?? item.price,
      ]));
      return { uid: uid(), name: item.name, price: item.price, bySize };
    });
  });
  const packages = (cake.quantityOptions || []).map((item) => ({ uid: uid(), name: item.name, quantity: item.quantity, price: item.price }));
  return { groups, perSize, packages };
}

const emptyOptions = () => readOptions({});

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
  const [options, setOptions] = useState(emptyOptions);
  const [byPackage, setByPackage] = useState(false);
  const [otherCakes, setOtherCakes] = useState([]);
  const { groups, perSize, packages } = options;

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const categoryResponse = await api.get("/categories");
        const names = (categoryResponse.data.data || [])
          .map((category) => typeof category === "string" ? category : category?.name)
          .filter(Boolean);
        if (active) setCategories(names);
        api.get("/cakes").then((response) => {
          if (active) setOtherCakes((response.data.data || []).filter((item) => item._id !== id));
        }).catch(() => {});
        if (isEdit) {
          const cakeResponse = await api.get(`/cakes/${id}`);
          if (active) {
            const cake = cakeResponse.data.data;
            setForm({ name: cake.name, category: cake.category, ingredients: cake.ingredients || "" });
            setImagePreview(cake.imageUrl || "");
            setBasePrice(cake.basePrice || 0);
            setOptions(readOptions(cake));
            setByPackage(Boolean(cake.quantityOptions?.length));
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

  const sizes = groups.sizes;
  const setList = (key, change) => setOptions((current) => (
    key === "packages"
      ? { ...current, packages: change(current.packages) }
      : { ...current, groups: { ...current.groups, [key]: change(current.groups[key]) } }
  ));
  const patch = (key, itemId, data) => setList(key, (list) => list.map((item) => item.uid === itemId ? { ...item, ...data } : item));
  const remove = (key, itemId) => setList(key, (list) => list.filter((item) => item.uid !== itemId));
  const add = (key) => setList(key, (list) => [...list, { uid: uid(), name: "", price: 0, quantity: 1, bySize: {} }]);
  const moveUp = (key, index) => setList(key, (list) => {
    const next = [...list];
    [next[index - 1], next[index]] = [next[index], next[index - 1]];
    return next;
  });

  function togglePerSize(key, checked) {
    setOptions((current) => ({
      ...current,
      perSize: { ...current.perSize, [key]: checked },
      // Khi bật, điền sẵn giá chung cho từng size để chỉ cần sửa chỗ khác nhau
      groups: { ...current.groups, [key]: current.groups[key].map((item) => (
        checked
          ? { ...item, bySize: Object.fromEntries(current.groups.sizes.map((size) => [size.uid, item.price])) }
          : item
      )) },
    }));
  }

  function copyFrom(cakeId) {
    const source = otherCakes.find((item) => item._id === cakeId);
    if (!source) return;
    const hasData = packages.length || Object.values(groups).some((list) => list.length);
    if (hasData && !window.confirm(`Thay toàn bộ giá và tùy chọn bằng của "${source.name}"?`)) return;
    setOptions(readOptions(source));
    setBasePrice(source.basePrice || 0);
    setByPackage(Boolean(source.quantityOptions?.length));
  }

  const isBlank = (item) => !item.name.trim() && !item.price && !Object.values(item.bySize || {}).some(Boolean);
  const filled = (list) => list.filter((item) => !isBlank(item));
  const usesSizes = (key) => key !== "sizes" && perSize[key] && filled(sizes).length > 0;

  function findProblem() {
    const lists = [...GROUPS.map(([key, title]) => [title, groups[key]]), ...(byPackage ? [["Gói số lượng", packages]] : [])];
    for (const [title, list] of lists) {
      const names = filled(list).map((item) => item.name.trim().toLowerCase());
      if (names.includes("")) return `${title}: có dòng đã nhập giá nhưng chưa đặt tên.`;
      if (new Set(names).size !== names.length) return `${title}: tên lựa chọn bị trùng.`;
    }
    if (byPackage && filled(packages).length === 0) return "Vui lòng thêm ít nhất một gói số lượng.";
    if (byPackage && filled(packages).some((item) => !item.price)) return "Mỗi gói số lượng cần có giá lớn hơn 0.";
    return "";
  }

  function serialize(key) {
    return filled(groups[key]).map((item) => {
      if (!usesSizes(key)) return { name: item.name, price: item.price };
      const sizePrices = filled(sizes).map((size) => ({ size: size.name.trim(), price: item.bySize[size.uid] || 0 }));
      return { name: item.name, price: sizePrices[0].price, sizePrices };
    });
  }

  // Giá thấp nhất (mặc định khi khách mở trang) và cao nhất, chưa tính phụ kiện cho giá mặc định
  function priceFor(size, pick) {
    return GROUPS.slice(1).reduce((total, [key]) => {
      const prices = filled(groups[key]).map((item) => usesSizes(key) && size ? item.bySize[size.uid] || 0 : item.price);
      if (!prices.length) return total;
      if (pick === "max") return total + (key === "accessories" ? prices.reduce((a, b) => a + b, 0) : Math.max(...prices));
      return total + (key === "accessories" ? 0 : prices[0]);
    }, size?.price || 0);
  }
  const starts = byPackage ? filled(packages).map((item) => item.price) : [basePrice];
  const sizeList = filled(sizes).length ? filled(sizes) : [null];
  const defaultPrice = (starts[0] || 0) + priceFor(sizeList[0], "default");
  const maxPrice = Math.max(0, ...starts) + Math.max(...sizeList.map((size) => priceFor(size, "max")));

  function renderGroup(key, title) {
    const list = groups[key];
    if (!list.length) return null;
    const split = usesSizes(key);
    return (
      <fieldset className="cake-option-group" key={key}>
        <legend>{title}</legend>
        {key !== "sizes" && (
          <label className="po-check">
            <input type="checkbox" checked={Boolean(perSize[key])} disabled={!filled(sizes).length} onChange={(event) => togglePerSize(key, event.target.checked)} />
            Phụ thu khác nhau theo size {!filled(sizes).length && "(cần thêm size trước)"}
          </label>
        )}
        {list.map((item, index) => (
          <div className="po-card" key={item.uid}>
            <div className="po-head">
              <input value={item.name} maxLength="100" aria-label={`Tên ${title}`} placeholder={key === "sizes" ? "Ví dụ: 16 cm" : "Tên lựa chọn"} onChange={(event) => patch(key, item.uid, { name: event.target.value })} />
              {index === 0
                ? (key !== "accessories" && <span className="po-default">Mặc định</span>)
                : <button type="button" onClick={() => moveUp(key, index)} aria-label="Đưa lên">↑</button>}
              <button type="button" className="danger" onClick={() => remove(key, item.uid)} aria-label={`Xóa ${title}`}>×</button>
            </div>
            <div className="po-prices">
              {split
                ? filled(sizes).map((size) => (
                  <label key={size.uid}>Size {size.name || "chưa đặt tên"}
                    <MoneyInput value={item.bySize[size.uid]} onChange={(price) => patch(key, item.uid, { bySize: { ...item.bySize, [size.uid]: price } })} />
                  </label>
                ))
                : <label>Phụ thu<MoneyInput value={item.price} onChange={(price) => patch(key, item.uid, { price })} /></label>}
            </div>
          </div>
        ))}
        <button type="button" className="add-option-button" onClick={() => add(key)}>+ Thêm lựa chọn</button>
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
    const problem = findProblem();
    if (problem) {
      setError(problem);
      window.scrollTo(0, 0);
      return;
    }
    setSaving(true);
    const formData = new FormData();
    formData.set("name", form.name);
    formData.set("category", form.category);
    formData.set("ingredients", form.ingredients);
    formData.set("basePrice", String(byPackage ? 0 : basePrice));
    GROUPS.forEach(([key]) => formData.set(key, JSON.stringify(serialize(key))));
    formData.set("quantityOptions", JSON.stringify(byPackage
      ? filled(packages).map(({ name, quantity, price }) => ({ name, quantity, price }))
      : []));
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
          {otherCakes.length > 0 && (
            <label>Sao chép giá từ bánh khác
              <select value="" onChange={(event) => copyFrom(event.target.value)}>
                <option value="">Chọn bánh...</option>
                {otherCakes.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}
              </select>
            </label>
          )}
          <div className="po-mode" role="group" aria-label="Cách bán">
            {[[false, "Bán theo chiếc"], [true, "Bán theo gói"]].map(([mode, text]) => (
              <button type="button" key={text} aria-pressed={byPackage === mode} onClick={() => { setByPackage(mode); if (mode && !packages.length) add("packages"); }}>{text}</button>
            ))}
          </div>
          {!byPackage ? (
            <label>Giá khởi điểm<MoneyInput value={basePrice} onChange={setBasePrice} /></label>
          ) : (
            <fieldset className="cake-option-group">
              <legend>Gói số lượng (giá trọn gói)</legend>
              {packages.map((item) => (
                <div className="po-card" key={item.uid}>
                  <div className="po-head">
                    <input value={item.name} aria-label="Tên gói" placeholder="Ví dụ: Hộp 6 chiếc" onChange={(event) => patch("packages", item.uid, { name: event.target.value })} />
                    <button type="button" className="danger" onClick={() => remove("packages", item.uid)} aria-label="Xóa gói">×</button>
                  </div>
                  <div className="po-prices">
                    <label>Số chiếc<input type="number" min="1" max="1000" value={item.quantity || ""} onChange={(event) => patch("packages", item.uid, { quantity: Number(event.target.value) })} /></label>
                    <label>Giá gói<MoneyInput value={item.price} onChange={(price) => patch("packages", item.uid, { price })} /></label>
                  </div>
                </div>
              ))}
              <button type="button" className="add-option-button" onClick={() => add("packages")}>+ Thêm gói</button>
            </fieldset>
          )}
          {GROUPS.map(([key, title]) => renderGroup(key, title))}
          <div className="po-add">
            {GROUPS.filter(([key]) => !groups[key].length).map(([key, title]) => (
              <button type="button" className="add-option-button" key={key} onClick={() => add(key)}>+ {title}</button>
            ))}
          </div>
          <p className="po-preview" aria-live="polite">
            Giá mặc định khách thấy: <strong>{formatMoney(defaultPrice)} đ</strong><br />
            Cao nhất (gồm mọi phụ kiện): <strong>{formatMoney(maxPrice)} đ</strong>
          </p>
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
