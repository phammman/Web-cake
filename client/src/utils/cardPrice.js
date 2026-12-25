// Giá mặc định giống trang chi tiết: giá gói/giá khởi điểm + lựa chọn đầu tiên của mỗi nhóm
export function cardPriceValue(cake) {
  const size = cake.sizes?.[0];
  const priceOf = (option) =>
    option?.sizePrices?.find((entry) => entry.size === size?.name)?.price ?? (option?.price || 0);
  const start = cake.quantityOptions?.[0]?.price ?? (Number(cake.basePrice) || 0);
  const total = [cake.cakeBases, cake.creamTypes, cake.decorationStyles, cake.heights]
    .reduce((sum, options) => sum + priceOf(options?.[0]), start + (size?.price || 0));
  return total;
}

export function cardPrice(cake) {
  const total = cardPriceValue(cake);
  return total > 0 ? `${total.toLocaleString("vi-VN")}đ` : "";
}
