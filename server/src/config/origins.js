// CLIENT_ORIGIN và ADMIN_ORIGIN nhận nhiều địa chỉ, cách nhau bằng dấu phẩy.
export function getAllowedOrigins() {
  const read = (value, fallback) =>
    String(value || fallback)
      .split(",")
      .map((item) => item.trim().replace(/\/+$/, ""))
      .filter(Boolean);

  return [
    ...new Set([
      ...read(process.env.CLIENT_ORIGIN, "http://localhost:5173"),
      ...read(process.env.ADMIN_ORIGIN, "http://localhost:5174"),
      "http://127.0.0.1:5173",
      "http://127.0.0.1:5174",
    ]),
  ];
}
