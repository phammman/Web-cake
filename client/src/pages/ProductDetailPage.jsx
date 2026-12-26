import { useRealtime } from "../services/realtime";
import { useEffect, useState, useRef } from "react";
import CakeCard from "../components/common/CakeCard";
import { Link, useParams } from "react-router-dom";
import { api } from "../services/api";
import { storeConfig } from "../config/storeConfig";
import { useCart } from "../context/CartContext";

async function copyToClipboard(text) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      // Fall back to the selection-based copy for browsers that reject clipboard access.
    }
  }

  const textArea = document.createElement("textarea");
  textArea.value = text;
  textArea.setAttribute("readonly", "");
  textArea.style.position = "fixed";
  textArea.style.opacity = "0";
  document.body.appendChild(textArea);
  textArea.select();
  let copied = false;
  try {
    copied = typeof document.execCommand === "function" && document.execCommand("copy");
  } finally {
    textArea.remove();
  }
  if (!copied) throw new Error("Clipboard access was denied.");
}

export default function ProductDetailPage() {
  const { id } = useParams();
  const [count, setCount] = useState(1);
  const { addItem } = useCart();
  const [addedToCart, setAddedToCart] = useState(false);
  useEffect(() => {
    if (!addedToCart) return undefined;
    const timer = window.setTimeout(() => setAddedToCart(false), 1500);
    return () => window.clearTimeout(timer);
  }, [addedToCart]);
  const zoomRef = useRef(null);
  const copiedRef = useRef(null);
  const [chatUrl, setChatUrl] = useState("");
  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [orderFeedback, setOrderFeedback] = useState(null);
  const [preparingOrder, setPreparingOrder] = useState(false);
  const [selections, setSelections] = useState({
    cakeBase: "",
    creamType: "",
    decorationStyle: "",
    size: "",
    height: "",
    accessories: [],
    quantity: ""
  });

  useEffect(() => {
    let active = true;
    async function loadProduct() {
      setLoading(true);
      setCount(1);
      setError("");
      try {
        const response = await api.get(`/cakes/${id}`);
        if (!active) return;
        setProduct(response.data.data);
        const cake = response.data.data;
        setSelections({
          cakeBase: cake.cakeBases?.[0]?.name || "",
          creamType: cake.creamTypes?.[0]?.name || "",
          decorationStyle: cake.decorationStyles?.[0]?.name || "",
          size: cake.sizes?.[0]?.name || "",
          height: cake.heights?.[0]?.name || "",
          accessories: [],
          quantity: cake.quantityOptions?.[0]?.name || ""
        });
        const relatedResponse = await api.get("/cakes", {
          params: { category: response.data.data.category }
        });
        if (active) {
          setRelated((relatedResponse.data.data || []).filter((item) => item._id !== id).slice(0, 4));
        }
      } catch (requestError) {
        if (active) {
          setError(requestError.response?.data?.error || "Không thể tải thông tin sản phẩm.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadProduct();
    return () => { active = false; };
  }, [id]);

  // Cập nhật giá ngay, giữ nguyên lựa chọn của khách nếu lựa chọn đó còn
  useRealtime(["cakes"], async () => {
    try {
      const cake = (await api.get(`/cakes/${id}`)).data.data;
      if (cake._id !== id) return;
      const keep = (options, name) =>
        options?.some((option) => option.name === name) ? name : options?.[0]?.name || "";
      setProduct(cake);
      setError("");
      setSelections((current) => ({
        cakeBase: keep(cake.cakeBases, current.cakeBase),
        creamType: keep(cake.creamTypes, current.creamType),
        decorationStyle: keep(cake.decorationStyles, current.decorationStyle),
        size: keep(cake.sizes, current.size),
        height: keep(cake.heights, current.height),
        accessories: current.accessories.filter((name) => cake.accessories?.some((option) => option.name === name)),
        quantity: keep(cake.quantityOptions, current.quantity)
      }));
    } catch (requestError) {
      if (requestError.response?.status === 404) setError("Sản phẩm này không còn được bán.");
    }
  });

  if (loading) return <p className="detail-loading">Đang tải sản phẩm...</p>;
  if (error) return <div className="detail-error"><p>{error}</p><Link to="/collection">Quay lại bộ sưu tập</Link></div>;
  if (!product) return null;

  function findOption(options, name) {
    return (options || []).find((option) => option.name === name);
  }

  // Phụ thu theo size đang chọn, nếu không có thì dùng giá chung
  const priceOf = (option) =>
    option?.sizePrices?.find((entry) => entry.size === selections.size)?.price ?? (option?.price || 0);

  const quantityOption = findOption(product.quantityOptions, selections.quantity);
  let displayPrice = quantityOption?.price ?? (Number(product.basePrice) || 0);
  const selectedOptions = [
    findOption(product.cakeBases, selections.cakeBase),
    findOption(product.creamTypes, selections.creamType),
    findOption(product.decorationStyles, selections.decorationStyle),
    findOption(product.sizes, selections.size),
    findOption(product.heights, selections.height),
    ...selections.accessories.map((name) => findOption(product.accessories, name))
  ];
  displayPrice += selectedOptions.reduce((total, option) => total + priceOf(option), 0);
  displayPrice *= count;
  const selectedOptionDetails = [
    ["Cốt bánh", findOption(product.cakeBases, selections.cakeBase)],
    ["Loại kem", findOption(product.creamTypes, selections.creamType)],
    ["Phong cách trang trí", findOption(product.decorationStyles, selections.decorationStyle)],
    ["Size bánh", findOption(product.sizes, selections.size)],
    ["Chiều cao / tầng", findOption(product.heights, selections.height)]
  ];
  const hasPricingData = Number(product.basePrice) > 0 ||
    (product.quantityOptions || []).some((option) => Number(option.price) > 0) ||
    [product.cakeBases, product.creamTypes, product.decorationStyles, product.sizes, product.heights, product.accessories]
      .some((options) => (options || []).some((option) => Number(option.price) > 0 || option.sizePrices?.some((entry) => entry.price > 0)));

  const formatPrice = (value) => `${value.toLocaleString("vi-VN")}đ`;
  const withPrice = (option) =>
    priceOf(option) > 0 ? `${option.name} (+${formatPrice(priceOf(option))})` : option.name;
  const accessoryText = selections.accessories
    .map((name) => findOption(product.accessories, name))
    .filter(Boolean)
    .map(withPrice)
    .join(", ");

  const orderSummary = [
    `Xin chào ${storeConfig.name}, tôi muốn đặt bánh với thông tin như sau:`,
    `Sản phẩm: ${product.name}`,
    product.category && `Danh mục: ${product.category}`,
    product.ingredients && `Thành phần: ${product.ingredients}`,
    product.description && product.description !== product.ingredients && `Mô tả: ${product.description}`,
    quantityOption
      ? `Số lượng: ${count} × ${quantityOption.name} (${quantityOption.quantity} chiếc)`
      : `Số lượng: ${count} sản phẩm`,
    ...selectedOptionDetails.map(([label, option]) => option && `${label}: ${withPrice(option)}`),
    accessoryText && `Phụ kiện: ${accessoryText}`,
    hasPricingData
      ? `Giá dự kiến: ${formatPrice(displayPrice)}`
      : "Giá: Liên hệ để biết giá",
    "Nhờ shop tư vấn và xác nhận đơn giúp tôi. Cảm ơn shop!"
  ].filter(Boolean).join("\n");

  function selectField(field, value) {
    setSelections((current) => ({ ...current, [field]: value }));
  }

  function toggleAccessory(name) {
    setSelections((current) => ({
      ...current,
      accessories: current.accessories.includes(name)
        ? current.accessories.filter((item) => item !== name)
        : [...current.accessories, name]
    }));
  }

  async function copyOrderAndOpenMessenger() {
    setPreparingOrder(true);
    setOrderFeedback(null);
    try {
      await copyToClipboard(orderSummary);
    } catch {
      setOrderFeedback({
        type: "error",
        message: "Không thể sao chép đơn hàng. Hãy kiểm tra quyền clipboard của trình duyệt rồi thử lại."
      });
      setPreparingOrder(false);
      return;
    }

    const fanpageUrl = storeConfig.social.messenger || storeConfig.social.facebook;
    if (!fanpageUrl) {
      setOrderFeedback({
        type: "error",
        message: "Đơn hàng đã được sao chép nhưng cửa hàng chưa cấu hình liên kết Messenger hoặc fanpage."
      });
      setPreparingOrder(false);
      return;
    }

    setPreparingOrder(false);
    setChatUrl(fanpageUrl);
    copiedRef.current.showModal();
  }

  const optionGroups = [
    ["Cốt bánh", "cakeBase", product.cakeBases],
    ["Loại kem", "creamType", product.creamTypes],
    ["Phong cách trang trí", "decorationStyle", product.decorationStyles],
    ["Size bánh", "size", product.sizes],
    ["Chiều cao / tầng", "height", product.heights]
  ];
  const chip = (option, active, onClick, note) => (
    <button type="button" key={option.name} className={active ? "active" : ""} aria-pressed={active} onClick={onClick}>
      <span>{option.name}</span>
      {note || (priceOf(option) > 0 && <small>+{formatPrice(priceOf(option))}</small>)}
    </button>
  );
  const icon = (path) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={path} /></svg>;

  return (
    <section className="pd-page">
      <nav className="pd-breadcrumb" aria-label="Đường dẫn">
        <Link to="/">Trang chủ</Link><span>/</span>
        <Link to="/collection">Sản phẩm</Link><span>/</span>
        <span aria-current="page">{product.name}</span>
      </nav>

      <div className="pd-grid">
        <div className="pd-image">
          <img src={product.imageUrl} alt={product.imageAlt || product.name} />
          <button type="button" aria-label="Phóng to ảnh" onClick={() => zoomRef.current.showModal()}>
            {icon("M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm5 12 5 5M8 11h6M11 8v6")}
          </button>
        </div>
        <dialog ref={zoomRef} className="pd-zoom" aria-label="Ảnh phóng to" onClick={() => zoomRef.current.close()}>
          <img src={product.imageUrl} alt={product.imageAlt || product.name} />
          <button type="button" aria-label="Đóng">×</button>
        </dialog>

        <dialog ref={copiedRef} className="pd-copied" aria-labelledby="copied-title">
          <span className="pd-copied-icon" aria-hidden="true">✓</span>
          <h2 id="copied-title">Đã copy thông tin bánh!</h2>
          <p>Hãy dán vào thanh chat với shop nhé.</p>
          <button type="button" className="pd-order" onClick={() => { copiedRef.current.close(); window.location.assign(chatUrl); }}>
            Mở Messenger
          </button>
          <button type="button" className="pd-copied-close" onClick={() => copiedRef.current.close()}>Để sau</button>
        </dialog>

        <div className="pd-info">
          <span className="pd-badge">{product.category}</span>
          <h1>{product.name}</h1>
          <p className={`pd-price ${hasPricingData ? "" : "is-empty"}`} aria-live="polite">
            {hasPricingData ? formatPrice(displayPrice) : "Chưa set giá"}
          </p>
          <p className="pd-description">
            {product.ingredients || product.description || "Sản phẩm được chăm chút thủ công bởi Glu Cake."}
          </p>

          {product.quantityOptions?.length > 0 && (
            <fieldset className="pd-chips">
              <legend>Gói số lượng</legend>
              {product.quantityOptions.map((option) => chip(option, selections.quantity === option.name, () => selectField("quantity", option.name), <small>{option.quantity} chiếc</small>))}
            </fieldset>
          )}
          {optionGroups.map(([label, field, options]) => options?.length > 0 && (
            <fieldset className="pd-chips" key={field}>
              <legend>{label}</legend>
              {options.map((option) => chip(option, selections[field] === option.name, () => selectField(field, option.name)))}
            </fieldset>
          ))}
          {product.accessories?.length > 0 && (
            <fieldset className="pd-chips">
              <legend>Phụ kiện</legend>
              {product.accessories.map((option) => chip(option, selections.accessories.includes(option.name), () => toggleAccessory(option.name)))}
            </fieldset>
          )}

          <div className="pd-actions">
            <div className="pd-stepper" role="group" aria-label="Số lượng">
              <button type="button" aria-label="Giảm số lượng" disabled={count <= 1} onClick={() => setCount(count - 1)}>−</button>
              <output>{count}</output>
              <button type="button" aria-label="Tăng số lượng" disabled={count >= 99} onClick={() => setCount(count + 1)}>+</button>
            </div>
            <button type="button" className="pd-add-cart" onClick={() => { addItem(product, selections, count); setAddedToCart(true); }}>
              {icon("M3 4h2l2.5 11h10L20 7H6M9 20h.01M17 20h.01")}
              <span aria-live="polite">{addedToCart ? "✓ Đã thêm vào giỏ" : "Thêm vào giỏ hàng"}</span>
            </button>
            <button type="button" className="pd-order" onClick={copyOrderAndOpenMessenger} disabled={preparingOrder} aria-busy={preparingOrder}>
              {icon("M3 4h2l2.5 11h10L20 7H6M9 20h.01M17 20h.01")}
              {preparingOrder ? "Đang sao chép..." : "Đặt bánh qua Messenger"}
            </button>
          </div>
          {orderFeedback && (
            <p className={`pd-feedback ${orderFeedback.type === "error" ? "is-error" : ""}`} role={orderFeedback.type === "error" ? "alert" : "status"}>
              {orderFeedback.message}
            </p>
          )}

          <ul className="pd-promises">
            <li>{icon("M12 3a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM8.5 14 7 21l5-3 5 3-1.5-7")}<span>Cam kết<br />Chất lượng</span></li>
            <li>{icon("M3 6h11v10H3zM14 10h4l3 3v3h-7M7 19h.01M17 19h.01")}<span>Bánh thủ công<br />Làm mới mỗi ngày</span></li>
            <li>{icon("M4 14v-2a8 8 0 0 1 16 0v2M4 13h3v6H4zM17 13h3v6h-3z")}<span>Tư vấn<br />qua Messenger</span></li>
          </ul>
        </div>
      </div>

      {related.length > 0 && (
        <section className="related-gallery" aria-labelledby="related-title">
          <h2 id="related-title">Sản phẩm cùng danh mục</h2>
          <div className="menu-gallery">
            {related.map((item) => <CakeCard key={item._id} cake={item} />)}
          </div>
        </section>
      )}
    </section>
  );
}