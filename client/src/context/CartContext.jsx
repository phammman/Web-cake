import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { cardPriceValue } from "../utils/cardPrice";

const STORAGE_KEY = "glucake-cart";
const MAX_QUANTITY = 99;
const CartContext = createContext(null);

function readCart() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(saved)) return [];
    return saved.filter((item) => item && typeof item.id === "string" && Number.isInteger(item.quantity) && item.quantity > 0);
  } catch {
    return [];
  }
}

const snapshot = (cake) => ({
  id: cake._id,
  name: cake.name,
  imageUrl: cake.imageUrl,
  price: cardPriceValue(cake),
  unavailable: false,
});

export function CartProvider({ children }) {
  const [items, setItems] = useState(readCart);

  // Lưu vào LocalStorage mỗi khi giỏ hàng đổi
  const update = useCallback((change) => {
    setItems((current) => {
      const next = change(current);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Trình duyệt chặn lưu trữ: giỏ hàng vẫn dùng được cho tới khi tải lại trang
      }
      return next;
    });
  }, []);

  // Đồng bộ khi khách mở nhiều tab
  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key === STORAGE_KEY || event.key === null) setItems(readCart());
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const addItem = useCallback((cake) => update((current) => {
    const existing = current.find((item) => item.id === cake._id);
    if (!existing) return [...current, { ...snapshot(cake), quantity: 1 }];
    return current.map((item) => item.id === cake._id
      ? { ...item, ...snapshot(cake), quantity: Math.min(item.quantity + 1, MAX_QUANTITY) }
      : item);
  }), [update]);

  const setQuantity = useCallback((id, quantity) => update((current) => current.map((item) =>
    item.id === id ? { ...item, quantity: Math.max(1, Math.min(quantity, MAX_QUANTITY)) } : item)), [update]);

  const removeItem = useCallback((id) => update((current) => current.filter((item) => item.id !== id)), [update]);
  const clearCart = useCallback(() => update(() => []), [update]);

  // Cập nhật tên, ảnh, giá theo dữ liệu mới nhất của cửa hàng
  const refreshItems = useCallback((cakes) => update((current) => current.map((item) => {
    const cake = cakes.find((entry) => entry._id === item.id);
    return cake ? { ...item, ...snapshot(cake) } : { ...item, unavailable: true };
  })), [update]);

  const value = useMemo(() => {
    const available = items.filter((item) => !item.unavailable);
    return {
      items,
      count: items.reduce((sum, item) => sum + item.quantity, 0),
      total: available.reduce((sum, item) => sum + item.price * item.quantity, 0),
      addItem, setQuantity, removeItem, clearCart, refreshItems,
    };
  }, [items, addItem, setQuantity, removeItem, clearCart, refreshItems]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);
