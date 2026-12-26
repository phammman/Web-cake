const GROUPS = [
  ["cakeBase", "cakeBases"],
  ["creamType", "creamTypes"],
  ["decorationStyle", "decorationStyles"],
  ["size", "sizes"],
  ["height", "heights"],
  ["quantity", "quantityOptions"],
];

// Lựa chọn mặc định giống trang chi tiết: mục đầu tiên của mỗi nhóm, không có phụ kiện
export function defaultSelections(cake) {
  const selections = { accessories: [] };
  for (const [field, list] of GROUPS) selections[field] = cake[list]?.[0]?.name || "";
  return selections;
}

// Lựa chọn khách đã lưu có còn trong sản phẩm không
export function selectionsExist(cake, selections) {
  const has = (list, name) => (cake[list] || []).some((option) => option.name === name);
  return GROUPS.every(([field, list]) => !selections[field] || has(list, selections[field]))
    && selections.accessories.every((name) => has("accessories", name));
}

export function describeSelections(selections) {
  const { cakeBase, creamType, decorationStyle, size, height, quantity, accessories } = selections;
  return [quantity, cakeBase, creamType, decorationStyle, size, height, ...accessories].filter(Boolean).join(" · ");
}

// Giá một phần theo lựa chọn
export function unitPrice(cake, selections) {
  const find = (list, name) => (cake[list] || []).find((option) => option.name === name);
  const priceOf = (option) =>
    option?.sizePrices?.find((entry) => entry.size === selections.size)?.price ?? (option?.price || 0);
  const start = find("quantityOptions", selections.quantity)?.price ?? (Number(cake.basePrice) || 0);
  return [
    ...GROUPS.filter(([field]) => field !== "quantity").map(([field, list]) => find(list, selections[field])),
    ...selections.accessories.map((name) => find("accessories", name)),
  ].reduce((total, option) => total + priceOf(option), start);
}

export const cardPriceValue = (cake) => unitPrice(cake, defaultSelections(cake));

export function cardPrice(cake) {
  const total = cardPriceValue(cake);
  return total > 0 ? `${total.toLocaleString("vi-VN")}đ` : "";
}
