import type { ReactNode } from "react";
import { Navigate, Route, Routes, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "./auth/AuthContext";
import { Avatar } from "./components/Avatar";
import { LoginPage, RegisterPage } from "./pages/AuthPages";
import { DashboardPage } from "./pages/DashboardPage";
import { MeetingPage } from "./pages/MeetingPage";
import { SettingsPage } from "./pages/SettingsPage";
import { applyDocumentLanguage } from "./i18n";

function Shell({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const { t, i18n } = useTranslation();

  const toggleLanguage = () => {
    const next = i18n.language === "fa" ? "en" : "fa";
    void i18n.changeLanguage(next);
    localStorage.setItem("lm_lang", next);
    applyDocumentLanguage(next);
  };

  const toggleTheme = () => {
    const nextDark = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", nextDark);
    localStorage.setItem("lm_theme", nextDark ? "dark" : "light");
  };

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="border-b border-[var(--color-line)] bg-[var(--color-panel)] p-4 lg:border-b-0 lg:border-e">
        <p className="text-lg font-semibold">{t("appName")}</p>
        <div className="mt-4 flex items-center gap-3">
          <Avatar name={user?.display_name || "?"} />
          <div>
            <p className="text-sm font-medium">{user?.display_name}</p>
            <p className="text-xs text-[var(--color-muted)]">@{user?.username}</p>
          </div>
        </div>
        <nav className="mt-6 flex flex-col gap-2 text-sm">
          <Link to="/">{t("dashboard")}</Link>
          <Link to="/settings">{t("settings")}</Link>
          <button className="text-start" onClick={toggleLanguage}>{t("language")}</button>
          <button className="text-start" onClick={toggleTheme}>{t("theme")}</button>
          <button className="text-start" onClick={() => void logout()}>{t("logout")}</button>
        </nav>
      </aside>
      <main className="p-4 lg:p-8">{children}</main>
    </div>
  );
}

function Private({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="p-8">…</p>;
  if (!user) return <Navigate to="/login" replace />;
  return <Shell>{children}</Shell>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/" element={<Private><DashboardPage /></Private>} />
      <Route path="/settings" element={<Private><SettingsPage /></Private>} />
      <Route path="/meetings/:meetingId" element={<Private><MeetingPage /></Private>} />
    </Routes>
  );
}
