import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL;

export const api = axios.create({ baseURL: API_URL ? `${API_URL}/api` : "/api" });

export function adminHeaders() {
  return { "x-admin-password": sessionStorage.getItem("adminPassword") || "" };
}
