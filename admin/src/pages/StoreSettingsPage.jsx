import { useEffect, useState } from "react";
import { api, adminHeaders } from "../services/api";

const defaultSchedule = [
  "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "Chủ nhật"
].map((label) => ({ label, openTime: "06:00", closeTime: "22:30", isClosed: false }));

function getMapEmbedUrl(mapUrl, address) {
  const value = String(mapUrl || "").trim();
  if (!value) return "";

  try {
    const url = new URL(value);
    if (url.pathname.includes("/maps/embed")) return url.toString();

    const coordinates = url.pathname.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
    const place = url.pathname.match(/\/place\/([^/]+)/);
    const location =
      url.searchParams.get("query") ||
      url.searchParams.get("q") ||
      url.searchParams.get("destination") ||
      (coordinates ? `${coordinates[1]},${coordinates[2]}` : "") ||
      (place ? decodeURIComponent(place[1].replace(/\+/g, " ")) : "") ||
      String(address || "").trim() ||
      value;

    return `https://www.google.com/maps?q=${encodeURIComponent(location)}&z=17&output=embed`;
  } catch {
    return "";
  }
}

export default function StoreSettingsPage() {
  const [form, setForm] = useState({
    name: "Glu Cake",
    ownerName: "",
    phone: "",
    email: "",
    address: "",
    storeImageUrl: "",
    ownerImageUrl: "",
    mapUrl: "",
    mapEmbedUrl: "",
    directionsUrl: "",
    mapQuery: "",
    facebookUrl: "",
    messengerUrl: "",
    zaloUrl: "",
    tiktokUrl: "",
    schedule: defaultSchedule
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [images, setImages] = useState({ storeImage: null, ownerImage: null });
  const [imagePreviews, setImagePreviews] = useState({ storeImage: "", ownerImage: "" });
  const [imageInputKey, setImageInputKey] = useState(0);

  useEffect(() => {
    const previews = {
      storeImage: images.storeImage ? URL.createObjectURL(images.storeImage) : "",
      ownerImage: images.ownerImage ? URL.createObjectURL(images.ownerImage) : ""
    };
    setImagePreviews(previews);
    return () => {
      Object.values(previews).forEach((url) => {
        if (url) URL.revokeObjectURL(url);
      });
    };
  }, [images]);

  useEffect(() => {
    api.get("/store-settings").then((response) => {
      if (response.data.data) {
        setForm((current) => ({
          ...current,
          ...response.data.data,
          mapUrl: response.data.data.mapUrl || response.data.data.directionsUrl || "",
          schedule: response.data.data.schedule?.length ? response.data.data.schedule : defaultSchedule
        }));
      }
    }).catch((requestError) => {
      setError(requestError.response?.data?.error || "Không thể tải thông tin cửa hàng.");
    });
  }, []);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function chooseImage(field, event) {
    const file = event.target.files?.[0] || null;
    if (file && file.size > 5 * 1024 * 1024) {
      setError("Mỗi ảnh không được vượt quá 5 MB.");
      event.target.value = "";
      setImages((current) => ({ ...current, [field]: null }));
      return;
    }
    setError("");
    setImages((current) => ({ ...current, [field]: file }));
  }

  function updateSchedule(index, field, value) {
    setForm((current) => ({
      ...current,
      schedule: current.schedule.map((item, itemIndex) => itemIndex === index ? { ...item, [field]: value } : item)
    }));
  }

  function updateMapUrl(value) {
    setForm((current) => ({
      ...current,
      mapUrl: value,
      directionsUrl: value,
      mapEmbedUrl: getMapEmbedUrl(value, current.address)
    }));
  }

  function updateAddress(value) {
    setForm((current) => ({
      ...current,
      address: value,
      mapEmbedUrl: getMapEmbedUrl(current.mapUrl, value)
    }));
  }

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");
    try {
      const formData = new FormData();
      [
        "name", "ownerName", "phone", "email", "address", "mapUrl", "mapEmbedUrl",
        "directionsUrl", "mapQuery", "facebookUrl", "messengerUrl", "zaloUrl", "tiktokUrl"
      ].forEach((field) => formData.set(field, form[field] || ""));
      formData.set("schedule", JSON.stringify(form.schedule));
      if (images.storeImage) formData.set("storeImage", images.storeImage);
      if (images.ownerImage) formData.set("ownerImage", images.ownerImage);

      const response = await api.put("/store-settings", formData, { headers: adminHeaders() });
      if (response.data.data) setForm((current) => ({ ...current, ...response.data.data }));
      setImages({ storeImage: null, ownerImage: null });
      setImageInputKey((current) => current + 1);
      setMessage(response.data.message || "Đã lưu thông tin cửa hàng.");
    } catch (requestError) {
      setError(requestError.response?.data?.error || "Không thể lưu thông tin cửa hàng.");
    } finally {
      setSaving(false);
    }
  }

  const previewUrl = form.mapEmbedUrl || getMapEmbedUrl(form.mapUrl, form.address);

  return (
    <section className="admin-page">
      <div className="admin-page-heading">
        <div><span className="eyebrow">THÔNG TIN CỬA HÀNG</span><h1>Quản lý liên hệ cửa hàng</h1></div>
      </div>
      {message && <p className="admin-message" role="status">{message}</p>}
      {error && <p className="admin-error" role="alert">{error}</p>}
      <form className="store-settings-form" onSubmit={save}>
        <div className="store-settings-grid">
          <label>Tên cửa hàng<input value={form.name} onChange={(event) => update("name", event.target.value)} maxLength="100" required /></label>
          <label>Tên chủ cửa hàng<input value={form.ownerName} onChange={(event) => update("ownerName", event.target.value)} maxLength="100" placeholder="Không bắt buộc" /></label>
          <label>Số điện thoại<input value={form.phone} onChange={(event) => update("phone", event.target.value)} maxLength="20" required /></label>
          <label>Email<input type="email" value={form.email} onChange={(event) => update("email", event.target.value)} maxLength="254" /></label>
          <label>Facebook<input type="url" value={form.facebookUrl} onChange={(event) => update("facebookUrl", event.target.value)} placeholder="https://facebook.com/..." /></label>
          <label>Messenger<input type="url" value={form.messengerUrl} onChange={(event) => update("messengerUrl", event.target.value)} placeholder="https://m.me/..." /></label>
          <label>Zalo<input type="url" value={form.zaloUrl} onChange={(event) => update("zaloUrl", event.target.value)} placeholder="https://zalo.me/..." /></label>
          <label>tiktok<input type="url" value={form.tiktokUrl} onChange={(event) => update("tiktokUrl", event.target.value)} placeholder="https://tiktok.com/..." /></label>
        </div>

        <fieldset className="store-about-fieldset">
          <legend>Hình ảnh trang giới thiệu</legend>
          <div className="store-settings-grid">
            <div className="store-image-field">
              <label htmlFor="store-image">Ảnh cửa hàng</label>
              <input key={`store-image-${imageInputKey}`} id="store-image" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => chooseImage("storeImage", event)} />
              {(imagePreviews.storeImage || form.storeImageUrl) && <img className="store-image-preview" src={imagePreviews.storeImage || form.storeImageUrl} alt="Xem trước ảnh cửa hàng" />}
            </div>
            <div className="store-image-field">
              <label htmlFor="owner-image">Ảnh chủ cửa hàng</label>
              <input key={`owner-image-${imageInputKey}`} id="owner-image" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => chooseImage("ownerImage", event)} />
              {(imagePreviews.ownerImage || form.ownerImageUrl) && <img className="store-image-preview" src={imagePreviews.ownerImage || form.ownerImageUrl} alt="Xem trước ảnh chủ cửa hàng" />}
            </div>
          </div>
          <p className="store-about-hint">Chọn ảnh JPG, PNG hoặc WebP, tối đa 5 MB mỗi ảnh. Ảnh sẽ hiển thị trên trang giới thiệu sau khi lưu.</p>
        </fieldset>

        <fieldset className="store-address-fieldset">
          <legend>Địa chỉ và bản đồ</legend>
          <label className="store-map-url-label">
            Liên kết Google Maps
            <input
              type="url"
              value={form.mapUrl}
              onChange={(event) => updateMapUrl(event.target.value)}
              placeholder="https://maps.app.goo.gl/... hoặc liên kết Google Maps"
              maxLength="2048"
            />
            <small>Dán liên kết chia sẻ vị trí cửa hàng từ Google Maps.</small>
          </label>
          <label className="store-address-label">Địa chỉ cửa hàng<textarea value={form.address} onChange={(event) => updateAddress(event.target.value)} rows="2" maxLength="255" /></label>
          <div className="map-preview">
            {previewUrl ? <iframe src={previewUrl} title="Xem trước vị trí cửa hàng" loading="lazy" /> : <div>Nhập liên kết Google Maps để xem trước bản đồ.</div>}
          </div>
        </fieldset>

        <fieldset className="store-hours-fieldset">
          <legend>Giờ mở cửa</legend>
          <div className="store-hours-list">
            {form.schedule.map((item, index) => (
              <article key={item.label}>
                <strong>{item.label}</strong>
                <label>Mở<input type="time" value={item.openTime} disabled={item.isClosed} onChange={(event) => updateSchedule(index, "openTime", event.target.value)} /></label>
                <label>Đóng<input type="time" value={item.closeTime} disabled={item.isClosed} onChange={(event) => updateSchedule(index, "closeTime", event.target.value)} /></label>
                <label className="closed-toggle"><input type="checkbox" checked={item.isClosed} onChange={(event) => updateSchedule(index, "isClosed", event.target.checked)} /> Đóng cửa</label>
              </article>
            ))}
          </div>
        </fieldset>

        <button className="store-save-button" type="submit" disabled={saving}>{saving ? "Đang lưu..." : "Lưu thông tin cửa hàng"}</button>
      </form>
    </section>
  );
}
