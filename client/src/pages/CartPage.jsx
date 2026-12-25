import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useRealtime } from "../services/realtime";
import { api } from "../services/api";
import { storeConfig } from "../config/storeConfig";
import { copyText } from "../utils/copyText";

const formatPrice = (value) => (value > 0 ? `${value.toLocaleString("vi-VN")}đ` : "Liên hệ");

export default function CartPage() {
  const { items, total, setQuantity, removeItem, clearCart, refreshItems } = useCart();
  const [feedback, setFeedback] = useState("");
  const orderItems = items.filter((item) => !item.unavailable);
  const hasUnpriced = orderItems.some((item) => !item.price);
  const messengerUrl = storeConfig.social.messenger || storeConfig.social.facebook;

  const refresh = () => {
    api.get("/cakes").then((response) => {
      if (Array.isArray(response.data.data)) refreshItems(response.data.data);
    }).catch(() => {});
  };
  useEffect(refresh, []);
  useRealtime(["cakes"], refresh);

  async function order() {
    const summary = [
      `Xin chào ${storeConfig.name}, tôi muốn đặt các bánh sau:`,
      ...orderItems.map((item, index) => `${index + 1}. ${item.name} × ${item.quantity} - ${formatPrice(item.price * item.quantity)}`),
      total > 0 && `Tạm tính: ${formatPrice(total)}${hasUnpriced ? " (chưa gồm món cần báo giá)" : ""}`,
      "Nhờ shop tư vấn và xác nhận đơn giúp tôi. Cảm ơn shop!",
    ].filter(Boolean).join("\n");
    try {
      await copyText(summary);
      setFeedback("copied");
    } catch {
      setFeedback("error");
    }
  }

  if (items.length === 0) {
    return (
      <section className="cart-page cart-empty">
        <h1>Giỏ hàng của bạn</h1>
        <p>Giỏ hàng đang trống.</p>
        <Link className="cart-order" to="/collection">Xem thực đơn</Link>
      </section>
    );
  }

  return (
    <section className="cart-page">
      <h1>Giỏ hàng của bạn</h1>
      <ul className="cart-list">
        {items.map((item) => (
          <li key={item.id} className={item.unavailable ? "is-unavailable" : ""}>
            <Link to={`/product/${item.id}`} className="cart-thumb"><img src={item.imageUrl} alt="" /></Link>
            <div className="cart-info">
              <Link to={`/product/${item.id}`}>{item.name}</Link>
              <span>{item.unavailable ? "Sản phẩm không còn bán" : formatPrice(item.price)}</span>
              <div className="cart-controls">
                <div className="cart-stepper" role="group" aria-label={`Số lượng ${item.name}`}>
                  <button type="button" aria-label="Giảm số lượng" disabled={item.quantity <= 1} onClick={() => setQuantity(item.id, item.quantity - 1)}>−</button>
                  <output>{item.quantity}</output>
                  <button type="button" aria-label="Tăng số lượng" disabled={item.quantity >= 99} onClick={() => setQuantity(item.id, item.quantity + 1)}>+</button>
                </div>
                <button type="button" className="cart-remove" onClick={() => removeItem(item.id)}>Xóa</button>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <div className="cart-summary">
        <p><span>Tạm tính</span><strong>{formatPrice(total)}</strong></p>
        <small>Giá theo lựa chọn mặc định{hasUnpriced ? ", chưa gồm món cần báo giá" : ""}. Shop sẽ xác nhận lại đơn.</small>
        <button type="button" className="cart-order" onClick={order} disabled={orderItems.length === 0}>Đặt bánh qua Messenger</button>
        {feedback === "copied" && (
          <p className="cart-feedback" role="status">
            Đã sao chép đơn hàng. {messengerUrl
              ? <><a href={messengerUrl} target="_blank" rel="noreferrer">Mở Messenger</a> rồi dán vào khung chat.</>
              : "Cửa hàng chưa cấu hình liên kết Messenger."}
          </p>
        )}
        {feedback === "error" && <p className="cart-feedback" role="alert">Không thể sao chép đơn hàng. Hãy thử lại.</p>}
        <button type="button" className="cart-remove" onClick={() => window.confirm("Xóa toàn bộ giỏ hàng?") && clearCart()}>Xóa toàn bộ</button>
      </div>
    </section>
  );
}
