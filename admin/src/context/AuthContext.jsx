import { createContext, useContext, useState } from "react";
import { api } from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [authenticated, setAuthenticated] = useState(Boolean(sessionStorage.getItem("adminPassword")));

  async function login(password) {
    const response = await api.post("/admin/verify", { password });
    if (!response.data.ok) throw new Error("Đăng nhập thất bại.");
    sessionStorage.setItem("adminPassword", password);
    setAuthenticated(true);
  }

  function logout() {
    sessionStorage.removeItem("adminPassword");
    setAuthenticated(false);
  }

  return <AuthContext.Provider value={{ authenticated, login, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
