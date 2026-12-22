import { Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import AdminLayout from "./layouts/AdminLayout";
import LoginPage from "./pages/LoginPage";
import CakesPage from "./pages/CakesPage";
import ContactsPage from "./pages/ContactsPage";
import DashboardPage from "./pages/DashboardPage";
import ChatPage from "./pages/ChatPage";
import CategoriesPage from "./pages/CategoriesPage";
import StoreSettingsPage from "./pages/StoreSettingsPage";
import CakeFormPage from "./pages/CakeFormPage";
import CategoryFormPage from "./pages/CategoryFormPage";

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<AdminLayout />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/cakes" element={<CakesPage />} />
          <Route path="/cakes/new" element={<CakeFormPage />} />
          <Route path="/cakes/:id/edit" element={<CakeFormPage />} />
          <Route path="/contacts" element={<ContactsPage />} />
          <Route path="/chat" element={<ChatPage />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/categories/new" element={<CategoryFormPage />} />
          <Route path="/categories/:id/edit" element={<CategoryFormPage />} />
          <Route path="/store" element={<StoreSettingsPage />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Routes>
    </AuthProvider>
  );
}
