import { useLayoutEffect, useRef } from "react";

export const formatMoney = (value) => Number(value || 0).toLocaleString("vi-VN");

// Hiển thị 1.000.000 nhưng giá trị lưu vẫn là số
export default function MoneyInput({ value, onChange, label }) {
  const ref = useRef(null);
  const caret = useRef(null);
  const text = value ? formatMoney(value) : "";

  useLayoutEffect(() => {
    if (caret.current === null) return;
    let position = 0;
    for (let digits = 0; position < text.length && digits < caret.current; position++) {
      if (/\d/.test(text[position])) digits++;
    }
    ref.current.setSelectionRange(position, position);
    caret.current = null;
  });

  function handleChange(event) {
    const raw = event.target.value;
    caret.current = raw.slice(0, event.target.selectionStart).replace(/\D/g, "").length;
    onChange(Number(raw.replace(/\D/g, "").slice(0, 10)));
  }

  return (
    <span className="money-input">
      <input ref={ref} type="text" inputMode="numeric" value={text} placeholder="0" aria-label={label} onChange={handleChange} />
      <span>đ</span>
    </span>
  );
}
