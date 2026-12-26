import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useRealtime } from "../services/realtime";
import { api } from "../services/api";
import { storeConfig } from "../config/storeConfig";
import { copyText } from "../utils/copyText";

const formatPrice = (value) => (value > 0 ? `${value.toLocaleString("vi-VN")}đ` : "Liên hệ");

export default function CartPage() {
  const { items, selectable, selectedItems, selectedCount, total, setQuantity, removeItem, removeItems, setSelected, refreshItems } = useCart();
  const [feedback, setFeedback] = useState("");
  const copiedRef = useRef(null);
  const selectAllRef = useRef(null);
  const hasUnpriced = selectedItems.some((item) => !item.price);
  const allSelected = selectable.length > 0 && selectedItems.length === selectable.length;
  const messengerUrl = storeConfig.social.messenger || storeConfig.social.facebook;

  const refresh = () => {
    api.get("/cakes").then((response) => {
      if (Array.isArray(response.data.data)) refreshItems(response.data.data);
    }).catch(() => {});
  };
  useEffect(refresh, []);
  // Chọn một phần thì ô "Chọn tất cả" hiện dấu gạch ngang
  useEffect(() => {
    if (selectAllRef.current) selectAllRef.current.indeterminate = selectedItems.length > 0 && !allSelected;
  });
  useEffect(() => setFeedback(""), [items]);
  useRealtime(["cakes"], refresh);

  async function order() {
    const summary = [
      `Xin chào ${storeConfig.name}, tôi muốn đặt các bánh sau:`,
      ...selectedItems.map((item, index) => `${index + 1}. ${item.name}${item.options ? ` (${item.options})` : ""} × ${item.quantity} - ${formatPrice(item.price * item.quantity)}`),
      total > 0 && `Tạm tính: ${formatPrice(total)}${hasUnpriced ? " (chưa gồm món cần báo giá)" : ""}`,
      "Nhờ shop tư vấn và xác nhận đơn giúp tôi. Cảm ơn shop!",
    ].filter(Boolean).join("\n");
    try {
      await copyText(summary);
    } catch {
      setFeedback("Không thể sao chép đơn hàng. Hãy kiểm tra quyền clipboard của trình duyệt rồi thử lại.");
      return;
    }
    if (!messengerUrl) {
      setFeedback("Đơn hàng đã được sao chép nhưng cửa hàng chưa cấu hình liên kết Messenger hoặc fanpage.");
      return;
    }
    setFeedback("");
    copiedRef.current.showModal();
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
      <div className="cart-toolbar">
        <label>
          <input ref={selectAllRef} type="checkbox" checked={allSelected} disabled={!selectable.length} onChange={(event) => setSelected(selectable.map((item) => item.key), event.target.checked)} />
          Chọn tất cả ({selectable.length})
        </label>
        <button type="button" className="cart-remove" disabled={!selectedItems.length} onClick={() => window.confirm(`Xóa ${selectedItems.length} sản phẩm đã chọn?`) && removeItems(selectedItems.map((item) => item.key))}>Xóa mục đã chọn</button>
      </div>
      <ul className="cart-list">
        {items.map((item) => (
          <li key={item.key} className={item.unavailable ? "is-unavailable" : ""}>
            <label className="cart-check">
              <input type="checkbox" aria-label={`Chọn ${item.name}`} checked={Boolean(item.selected) && !item.unavailable} disabled={item.unavailable} onChange={(event) => setSelected([item.key], event.target.checked)} />
            </label>
            <Link to={`/product/${item.id}`} className="cart-thumb"><img src={item.imageUrl} alt="" /></Link>
            <div className="cart-info">
              <Link to={`/product/${item.id}`}>{item.name}</Link>
              {item.options && <small>{item.options}</small>}
              <span>{item.unavailable ? "Sản phẩm hoặc lựa chọn không còn bán" : formatPrice(item.price)}</span>
              <div className="cart-controls">
                <div className="cart-stepper" role="group" aria-label={`Số lượng ${item.name}`}>
                  <button type="button" aria-label="Giảm số lượng" disabled={item.quantity <= 1} onClick={() => setQuantity(item.key, item.quantity - 1)}>−</button>
                  <output>{item.quantity}</output>
                  <button type="button" aria-label="Tăng số lượng" disabled={item.quantity >= 99} onClick={() => setQuantity(item.key, item.quantity + 1)}>+</button>
                </div>
                <button type="button" className="cart-remove" onClick={() => removeItem(item.key)}>Xóa</button>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <div className="cart-summary">
        <p><span>Đã chọn</span><span>{selectedItems.length} sản phẩm · {selectedCount} phần</span></p>
        <p className="cart-total"><span>Tạm tính</span><strong>{total > 0 ? formatPrice(total) : hasUnpriced ? "Liên hệ" : "0đ"}</strong></p>
        <small>{selectedItems.length === 0 ? "Chọn ít nhất một sản phẩm để đặt bánh." : `Giá tạm tính${hasUnpriced ? ", chưa gồm món cần báo giá" : ""}. Shop sẽ xác nhận lại đơn.`}</small>
        <button type="button" className="cart-order" onClick={order} disabled={selectedItems.length === 0}>Đặt bánh qua Messenger ({selectedItems.length})</button>
        {feedback && <p className="cart-feedback" role="alert">{feedback}</p>}
      </div>
      <dialog ref={copiedRef} className="pd-copied" aria-labelledby="cart-copied-title">
        <span className="pd-copied-icon" aria-hidden="true">✓</span>
        <h2 id="cart-copied-title">Đã copy thông tin bánh!</h2>
        <p>Hãy dán vào thanh chat với shop nhé.</p>
        <button type="button" className="pd-order" onClick={() => { copiedRef.current.close(); window.location.assign(messengerUrl); }}>Mở Messenger</button>
        <button type="button" className="pd-copied-close" onClick={() => copiedRef.current.close()}>Để sau</button>
      </dialog>
    </section>
  );
}
