import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { defaultSelections, describeSelections, selectionsExist, unitPrice } from "../utils/cardPrice";

const STORAGE_KEY = "glucake-cart";
const MAX_QUANTITY = 99;
const CartContext = createContext(null);

function readCart() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(saved)) return [];
    return saved
      .filter((item) => item && typeof item.id === "string" && Number.isInteger(item.quantity) && item.quantity > 0)
      .map((item) => ({ ...item, key: item.key || item.id }));
  } catch {
    return [];
  }
}

// Cùng bánh, cùng lựa chọn thì gộp chung một dòng
function lineOf(cake, selections) {
  const chosen = { ...selections, accessories: [...selections.accessories].sort() };
  return {
    key: `${cake._id}:${JSON.stringify([chosen.quantity, chosen.cakeBase, chosen.creamType, chosen.decorationStyle, chosen.size, chosen.height, chosen.accessories])}`,
    id: cake._id,
    name: cake.name,
    imageUrl: cake.imageUrl,
    selections: chosen,
    options: describeSelections(chosen),
    price: unitPrice(cake, chosen),
    unavailable: false,
  };
}

function mergeLines(lines) {
  const merged = new Map();
  for (const line of lines) {
    const existing = merged.get(line.key);
    merged.set(line.key, existing
      ? { ...line, selected: Boolean(existing.selected || line.selected), quantity: Math.min(existing.quantity + line.quantity, MAX_QUANTITY) }
      : line);
  }
  return [...merged.values()];
}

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

  const addItem = useCallback((cake, selections = defaultSelections(cake), quantity = 1) =>
    update((current) => mergeLines([...current, { ...lineOf(cake, selections), quantity }])), [update]);

  const setQuantity = useCallback((key, quantity) => update((current) => current.map((item) =>
    item.key === key ? { ...item, quantity: Math.max(1, Math.min(quantity, MAX_QUANTITY)) } : item)), [update]);

  const removeItem = useCallback((key) => update((current) => current.filter((item) => item.key !== key)), [update]);
  // keys: các dòng cần đổi trạng thái chọn
  const setSelected = useCallback((keys, selected) => update((current) => current.map((item) =>
    keys.includes(item.key) ? { ...item, selected } : item)), [update]);
  const removeItems = useCallback((keys) => update((current) => current.filter((item) => !keys.includes(item.key))), [update]);

  // Cập nhật tên, ảnh, giá theo dữ liệu mới nhất của cửa hàng
  const refreshItems = useCallback((cakes) => update((current) => mergeLines(current.map((item) => {
    const cake = cakes.find((entry) => entry._id === item.id);
    if (!cake) return { ...item, unavailable: true };
    const selections = item.selections || defaultSelections(cake);
    if (!selectionsExist(cake, selections)) return { ...item, unavailable: true };
    return { ...lineOf(cake, selections), quantity: item.quantity, selected: item.selected };
  }))), [update]);

  const value = useMemo(() => {
    const selectable = items.filter((item) => !item.unavailable);
    const selectedItems = selectable.filter((item) => item.selected);
    return {
      items,
      count: items.reduce((sum, item) => sum + item.quantity, 0),
      selectable,
      selectedItems,
      selectedCount: selectedItems.reduce((sum, item) => sum + item.quantity, 0),
      total: selectedItems.reduce((sum, item) => sum + item.price * item.quantity, 0),
      addItem, setQuantity, removeItem, removeItems, setSelected, refreshItems,
    };
  }, [items, addItem, setQuantity, removeItem, removeItems, setSelected, refreshItems]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);
