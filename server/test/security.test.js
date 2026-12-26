import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { createApp } from "../src/app.js";

process.env.ADMIN_PASSWORD = "mat-khau-thu";
mongoose.set("bufferCommands", false); // không cần MongoDB: truy vấn sẽ lỗi ngay

let server;
let base;
before(async () => {
  server = createApp().listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  base = `http://127.0.0.1:${server.address().port}/api`;
});
after(() => server.close());

const verify = (password, ip) => fetch(`${base}/admin/verify`, {
  method: "POST",
  headers: { "Content-Type": "application/json", "X-Forwarded-For": ip },
  body: JSON.stringify({ password }),
});

test("khóa sau 10 lần sai mật khẩu, IP khác không bị ảnh hưởng", async () => {
  for (let i = 0; i < 10; i += 1) assert.equal((await verify("sai", "10.0.0.1")).status, 401);
  assert.equal((await verify("mat-khau-thu", "10.0.0.1")).status, 429);
  assert.equal((await verify("mat-khau-thu", "10.0.0.2")).status, 200);
});

test("API quản trị từ chối khi không có mật khẩu", async () => {
  assert.equal((await fetch(`${base}/contacts`)).status, 401);
});

test("lỗi database trả về 500, server vẫn chạy", async () => {
  const response = await fetch(`${base}/chat/conversations`, {
    method: "POST",
    headers: { "x-chat-key": "12345678-1234-1234-1234-123456789012" },
  });
  assert.equal(response.status, 500);
  assert.equal((await fetch(`${base}/health`)).status, 200);
});

test("giới hạn gửi liên hệ tính riêng theo từng khách", async () => {
  const send = (ip) => fetch(`${base}/contacts`, { method: "POST", headers: { "X-Forwarded-For": ip } });
  for (let i = 0; i < 5; i += 1) assert.equal((await send("10.0.1.1")).status, 400);
  assert.equal((await send("10.0.1.1")).status, 429);
  assert.equal((await send("10.0.1.2")).status, 400);
});
