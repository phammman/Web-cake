import { useRealtime } from "../services/realtime";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../services/api";
import { storeConfig } from "../config/storeConfig";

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
      ? `Số lượng: ${quantityOption.name} (${quantityOption.quantity} chiếc)`
      : "Số lượng: 1 sản phẩm",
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
    window.location.assign(fanpageUrl);
  }

  return (
    <section className="product-detail-page">
      <nav className="breadcrumb product-breadcrumb" aria-label="Đường dẫn">
        <Link to="/">Trang chủ</Link><span>／</span>
        <Link to="/collection">Thực đơn</Link><span>／</span>
        <span aria-current="page">{product.name}</span>
      </nav>

      <div className="product-detail-grid">
        <div className="product-detail-image">
          <img src={product.imageUrl} alt={product.imageAlt || product.name} />
        </div>
        <div className="product-detail-copy">
          <span className="eyebrow">{product.category}</span>
          <h1>{product.name}</h1>
          <div className="product-detail-rule"></div>
          <p className="product-detail-description">
            {product.ingredients || product.description || "Sản phẩm được chăm chút thủ công bởi Glu Cake."}
          </p>
          <div className="product-configurator">
            {product.quantityOptions?.length > 0 && (
              <div className="configurator-field">
                <label>Số lượng</label>
                <div className="option-chips">
                  {product.quantityOptions.map((option) => (
                    <button type="button" key={option.name} className={selections.quantity === option.name ? "active" : ""} onClick={() => selectField("quantity", option.name)}>
                      <span>{option.name}</span><small>{option.quantity} chiếc</small>
                    </button>
                  ))}
                </div>
              </div>
            )}
            {[
              ["Cốt bánh", "cakeBase", product.cakeBases],
              ["Loại kem", "creamType", product.creamTypes],
              ["Phong cách trang trí", "decorationStyle", product.decorationStyles],
              ["Size bánh", "size", product.sizes],
              ["Chiều cao / tầng", "height", product.heights]
            ].map(([label, field, options]) => options?.length > 0 && (
              <div className="configurator-field" key={field}>
                <label>{label}</label>
                <div className="option-chips">
                  {options.map((option) => (
                    <button type="button" key={option.name} className={selections[field] === option.name ? "active" : ""} onClick={() => selectField(field, option.name)}>
                      <span>{option.name}</span>
                      {priceOf(option) > 0 && <small>+{priceOf(option).toLocaleString("vi-VN")}đ</small>}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            {product.accessories?.length > 0 && (
              <div className="configurator-field">
                <label>Phụ kiện</label>
                <div className="option-chips">
                  {product.accessories.map((option) => (
                    <button type="button" key={option.name} className={selections.accessories.includes(option.name) ? "active" : ""} onClick={() => toggleAccessory(option.name)}>
                      <span>{option.name}</span>
                      {priceOf(option) > 0 && <small>+{priceOf(option).toLocaleString("vi-VN")}đ</small>}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
          <div className="product-detail-price">
            <span>Giá dự kiến</span>
            <strong>{hasPricingData ? `${displayPrice.toLocaleString("vi-VN")}đ` : "Liên hệ để biết giá"}</strong>
          </div>
          <div className="product-detail-actions">
            <button
              type="button"
              className="primary-link order-copy-button"
              onClick={copyOrderAndOpenMessenger}
              disabled={preparingOrder}
              aria-busy={preparingOrder}
              aria-describedby={orderFeedback ? "order-copy-feedback" : undefined}
            >
              {preparingOrder ? "Đang sao chép..." : "Copy đơn và đặt qua Messenger"}
            </button>
            <Link className="text-link" to="/collection">Xem bộ sưu tập</Link>
            {orderFeedback && (
              <p
                id="order-copy-feedback"
                className={`order-copy-feedback ${orderFeedback.type === "error" ? "is-error" : ""}`}
                role={orderFeedback.type === "error" ? "alert" : "status"}
              >
                {orderFeedback.message}
              </p>
            )}
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="related-products" aria-labelledby="related-title">
          <span className="eyebrow">CÓ THỂ BẠN THÍCH</span>
          <h2 id="related-title">Sản phẩm cùng danh mục</h2>
          <div className="related-products-grid">
            {related.map((item) => (
              <Link key={item._id} className="menu-card related-menu-card" to={`/product/${item._id}`}>
                <div className="menu-card-image">
                  <img src={item.imageUrl} alt={item.imageAlt || item.name} loading="lazy" />
                </div>
                <div className="menu-card-copy">
                  <h3>{item.name}</h3>
                  <p>{item.ingredients || item.description || "Thưởng thức chiếc bánh thủ công được làm mới mỗi ngày."}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </section>
  );
}