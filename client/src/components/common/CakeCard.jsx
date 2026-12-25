import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useCart } from "../../context/CartContext";
import { cardPrice } from "../../utils/cardPrice";

export default function CakeCard({ cake }) {
  const price = cardPrice(cake);
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  function handleAdd() {
    addItem(cake);
    setAdded(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setAdded(false), 1200);
  }

  return (
    <article className="menu-card">
      {/* Liên kết phủ cả thẻ: bấm vào đâu (trừ nút giỏ hàng) cũng mở trang chi tiết */}
      <Link className="menu-card-link" to={`/product/${cake._id}`} aria-label={`${cake.name}, danh mục ${cake.category}`} />
      <div className="menu-card-image">
        <img src={cake.imageUrl} alt={cake.imageAlt || cake.name} loading="lazy" />
        <span className="menu-card-category">{cake.category}</span>
      </div>
      <div className="menu-card-copy">
        <h3>{cake.name}</h3>
        <p>{cake.ingredients || cake.description || "Thưởng thức chiếc bánh thủ công được làm mới mỗi ngày."}</p>
        <div className="menu-card-footer">
          {price
            ? <strong className="menu-card-amount">{price}</strong>
            : <span className="menu-card-amount is-empty">Chưa set giá</span>}
          <button type="button" className="menu-card-add" onClick={handleAdd} aria-label={`Thêm ${cake.name} vào giỏ hàng`}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3 4h2.2l2.3 11h10.2L20 7.5H6M9.5 20h.01M17 20h.01" />
            </svg>
            <span aria-live="polite">{added ? "✓ Đã thêm" : "Thêm giỏ hàng"}</span>
          </button>
        </div>
      </div>
    </article>
  );
}