import { useEffect, useRef, useState } from "react";

// Danh mục nằm trên một hàng, vuốt hoặc bấm mũi tên để xem thêm
export default function CategoryBar({ categories, active, onSelect }) {
  const listRef = useRef(null);
  const [edges, setEdges] = useState({ left: false, right: false });

  function update() {
    const list = listRef.current;
    if (!list) return;
    setEdges({
      left: list.scrollLeft > 2,
      right: list.scrollLeft + list.clientWidth < list.scrollWidth - 2
    });
  }

  useEffect(() => {
    const observer = new ResizeObserver(update);
    observer.observe(listRef.current);
    update();
    return () => observer.disconnect();
  }, [categories]);

  const move = (direction) => listRef.current.scrollBy({ left: direction * listRef.current.clientWidth * 0.7, behavior: "smooth" });

  return (
    <div className={`category-bar ${edges.left ? "has-left" : ""} ${edges.right ? "has-right" : ""}`}>
      {edges.left && <button type="button" className="category-arrow is-left" aria-label="Xem danh mục trước" onClick={() => move(-1)}>‹</button>}
      <div className="category-scroll" ref={listRef} onScroll={update} role="group" aria-label="Lọc theo danh mục">
        {categories.map((category) => (
          <button key={category} type="button" className={category === active ? "active" : ""} aria-pressed={category === active} onClick={() => onSelect(category)}>
            {category}
          </button>
        ))}
      </div>
      {edges.right && <button type="button" className="category-arrow is-right" aria-label="Xem thêm danh mục" onClick={() => move(1)}>›</button>}
    </div>
  );
}
