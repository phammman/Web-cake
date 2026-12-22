import axios from "axios";

export const api = axios.create({ baseURL: "/api" });

export function adminHeaders() {
  return { "x-admin-password": sessionStorage.getItem("adminPassword") || "" };
}
