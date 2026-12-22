import { Outlet } from "react-router-dom";
import Header from "../components/header/Header";
import Footer from "../components/footer/Footer";
import FloatingContactButtons from "../components/common/FloatingContactButtons";
import { useEffect, useState } from "react";
import { loadStoreSettings } from "../config/storeConfig";

export default function MainLayout() {
  const [, setRevision] = useState(0);
  useEffect(() => {
    let active = true;
    const refreshSettings = () => {
      loadStoreSettings().then(() => {
        if (active) setRevision((value) => value + 1);
      });
    };
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") refreshSettings();
    };

    refreshSettings();
    window.addEventListener("focus", refreshSettings);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => {
      active = false;
      window.removeEventListener("focus", refreshSettings);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, []);
  return (
    <>
      <Header />
      <main>
        <Outlet />
        <Footer />
      </main>
      <FloatingContactButtons />
    </>
  );
}
