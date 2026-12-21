import { useEffect, useState, type ReactNode } from "react";
import { Navigate, NavLink, Route, Routes, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  LayoutGrid,
  Settings,
  LogOut,
  Sun,
  Moon,
  Languages,
  Menu,
  X,
} from "lucide-react";
import { useAuth } from "./auth/AuthContext";
import { Avatar } from "./components/Avatar";
import { Logo } from "./components/Logo";
import { LoginPage, RegisterPage } from "./pages/AuthPages";
import { DashboardPage } from "./pages/DashboardPage";
import { MeetingPage } from "./pages/MeetingPage";
import { SettingsPage } from "./pages/SettingsPage";
import { applyDocumentLanguage } from "./i18n";

function useThemeState() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));

  useEffect(() => {
    const observer = new MutationObserver(() => {
      setDark(document.documentElement.classList.contains("dark"));
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  const toggle = () => {
    const nextDark = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", nextDark);
    localStorage.setItem("lm_theme", nextDark ? "dark" : "light");
    setDark(nextDark);
  };

  return { dark, toggle };
}

function Shell({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const { t, i18n } = useTranslation();
  const { dark, toggle: toggleTheme } = useThemeState();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const toggleLanguage = () => {
    const next = i18n.language === "fa" ? "en" : "fa";
    void i18n.changeLanguage(next);
    localStorage.setItem("lm_lang", next);
    applyDocumentLanguage(next);
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `group flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-all duration-150 ${
      isActive
        ? "bg-[var(--color-elevated)] text-[var(--color-ink)] shadow-xs ring-1 ring-[var(--color-line-strong)]"
        : "text-[var(--color-muted)] hover:bg-[var(--color-hover)]/60 hover:text-[var(--color-ink)]"
    }`;

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2.5">
            <Logo size={28} />
            <span className="text-sm font-semibold tracking-tight text-[var(--color-ink)]">
              {t("appName")}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg p-1.5 text-[var(--color-muted)] hover:bg-[var(--color-hover)] hover:text-[var(--color-ink)] lg:hidden"
            aria-label={t("close")}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="mt-7 flex flex-col gap-1" aria-label="Main">
          <NavLink to="/" end className={navLinkClass}>
            <LayoutGrid className="h-4 w-4 shrink-0" />
            <span>{t("dashboard")}</span>
          </NavLink>
          <NavLink to="/settings" className={navLinkClass}>
            <Settings className="h-4 w-4 shrink-0" />
            <span>{t("settings")}</span>
          </NavLink>
        </nav>
      </div>

      <div className="space-y-3 pt-6">
        <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-[var(--color-line)] bg-[var(--color-canvas)]/60 p-1">
          <button
            type="button"
            onClick={toggleTheme}
            className="flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--color-ink-secondary)] transition hover:bg-[var(--color-hover)] hover:text-[var(--color-ink)]"
            title={t("theme")}
          >
            {dark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            <span>{dark ? t("light") : t("dark")}</span>
          </button>
          <button
            type="button"
            onClick={toggleLanguage}
            className="flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--color-ink-secondary)] transition hover:bg-[var(--color-hover)] hover:text-[var(--color-ink)]"
            title={t("language")}
          >
            <Languages className="h-3.5 w-3.5" />
            <span>{i18n.language === "fa" ? "EN" : "فارسی"}</span>
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--color-line)] bg-[var(--color-elevated)]/60 p-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <Avatar name={user?.display_name || "?"} size="sm" />
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[var(--color-ink)]">
                {user?.display_name}
              </p>
              <p className="truncate font-mono text-[11px] text-[var(--color-muted)]">
                @{user?.username}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void logout()}
            className="rounded-lg p-1.5 text-[var(--color-muted)] transition hover:bg-[var(--color-danger-soft)] hover:text-[var(--color-danger)]"
            title={t("logout")}
            aria-label={t("logout")}
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[var(--color-canvas)] lg:grid lg:grid-cols-[248px_1fr]">
      {/* Desktop Sidebar */}
      <aside className="sticky top-0 hidden h-dvh border-e border-[var(--color-line)] bg-[var(--color-panel)]/80 p-4 backdrop-blur-xl lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Topbar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[var(--color-line)] bg-[var(--color-panel)]/85 px-4 py-3 backdrop-blur-xl lg:hidden">
        <div className="flex items-center gap-2.5">
          <Logo size={26} />
          <span className="text-sm font-semibold tracking-tight">{t("appName")}</span>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen((open) => !open)}
          className="rounded-lg border border-[var(--color-line)] bg-[var(--color-elevated)] p-2 text-[var(--color-ink)] transition active:scale-95"
          aria-label={t("openSidebar")}
        >
          {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen ? (
        <div
          className="animate-fade-in fixed inset-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            className="h-full w-72 max-w-[82vw] border-e border-[var(--color-line)] bg-[var(--color-panel)] p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </aside>
        </div>
      ) : null}

      <main className="relative min-w-0">
        <div className="studio-glow pointer-events-none absolute inset-x-0 top-0 h-72" />
        <div className="relative mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-10 lg:py-9">
          {children}
        </div>
      </main>
    </div>
  );
}

function LoadingSplash() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-[var(--color-canvas)]">
      <div className="animate-pulse">
        <Logo size={36} />
      </div>
      <div className="h-1 w-24 overflow-hidden rounded-full bg-[var(--color-elevated)]">
        <div className="h-full w-1/2 animate-pulse rounded-full bg-[var(--color-accent)]" />
      </div>
    </div>
  );
}

function Private({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingSplash />;
  if (!user) return <Navigate to="/login" replace />;
  return <Shell>{children}</Shell>;
}

function PrivateStudio({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingSplash />;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/" element={<Private><DashboardPage /></Private>} />
      <Route path="/settings" element={<Private><SettingsPage /></Private>} />
      <Route path="/meetings/:meetingId" element={<PrivateStudio><MeetingPage /></PrivateStudio>} />
    </Routes>
  );
}
