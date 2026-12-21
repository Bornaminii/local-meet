import { useEffect, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import {
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Languages,
  Loader2,
  Moon,
  Sliders,
  Sun,
  User as UserIcon,
} from "lucide-react";
import { useAuth } from "../auth/AuthContext";
import { Avatar } from "../components/Avatar";
import { useToast } from "../components/Toast";
import { api } from "../lib/api";
import { applyDocumentLanguage } from "../i18n";

function PasswordField({
  label,
  value,
  onChange,
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete?: string;
}) {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);

  return (
    <label className="block text-xs font-medium text-[var(--color-ink-secondary)]">
      {label}
      <div className="relative mt-1.5">
        <input
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          required
          className="w-full rounded-xl border border-[var(--color-line-strong)] bg-[var(--color-canvas)]/70 py-2.5 ps-3.5 pe-10 text-sm text-[var(--color-ink)] transition focus:border-[var(--color-accent)] focus:bg-[var(--color-panel)] focus:outline-none"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          className="absolute end-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[var(--color-muted)] transition hover:text-[var(--color-ink)]"
          aria-label={visible ? t("hidePassword") : t("showPassword")}
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    </label>
  );
}

export function SettingsPage() {
  const { t, i18n } = useTranslation();
  const { user, refresh } = useAuth();
  const { toast } = useToast();

  const [displayName, setDisplayName] = useState(user?.display_name || "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [passwords, setPasswords] = useState({
    current_password: "",
    new_password: "",
    new_password_confirm: "",
  });
  const [savingPassword, setSavingPassword] = useState(false);
  const [theme, setThemeState] = useState<"light" | "dark">(() =>
    document.documentElement.classList.contains("dark") ? "dark" : "light",
  );

  useEffect(() => {
    const observer = new MutationObserver(() => {
      setThemeState(document.documentElement.classList.contains("dark") ? "dark" : "light");
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  const saveProfile = async (event: FormEvent) => {
    event.preventDefault();
    setSavingProfile(true);
    try {
      await api("/api/auth/me/", {
        method: "PATCH",
        body: JSON.stringify({ display_name: displayName }),
      });
      await refresh();
      toast(t("profileSaved"), "success");
    } catch (err) {
      const detail = err as { detail?: string };
      toast(detail.detail || t("errorGeneric"), "error");
    } finally {
      setSavingProfile(false);
    }
  };

  const savePassword = async (event: FormEvent) => {
    event.preventDefault();
    setSavingPassword(true);
    try {
      await api("/api/auth/password/", {
        method: "POST",
        body: JSON.stringify(passwords),
      });
      setPasswords({ current_password: "", new_password: "", new_password_confirm: "" });
      toast(t("passwordUpdated"), "success");
    } catch (err) {
      const detail = err as { detail?: string };
      toast(detail.detail || t("errorGeneric"), "error");
    } finally {
      setSavingPassword(false);
    }
  };

  const setLanguage = (language: "en" | "fa") => {
    void i18n.changeLanguage(language);
    localStorage.setItem("lm_lang", language);
    applyDocumentLanguage(language);
  };

  const setTheme = (next: "light" | "dark") => {
    document.documentElement.classList.toggle("dark", next === "dark");
    localStorage.setItem("lm_theme", next);
    setThemeState(next);
  };

  return (
    <div className="animate-fade-in-up mx-auto max-w-2xl space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--color-ink)] sm:text-3xl">
          {t("settings")}
        </h1>
      </header>

      {/* Profile Section */}
      <section className="rounded-2xl border border-[var(--color-line)] bg-[var(--color-panel)] p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--color-elevated)] text-[var(--color-ink)]">
            <UserIcon className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-[var(--color-ink)]">{t("profileSection")}</h2>
            <p className="mt-0.5 text-xs text-[var(--color-muted)]">{t("profileSectionDesc")}</p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-4 rounded-xl border border-[var(--color-line)] bg-[var(--color-canvas)]/60 p-4">
          <Avatar name={displayName || user?.username || "?"} size="lg" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-base font-semibold text-[var(--color-ink)]">
              {displayName || user?.display_name}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--color-muted)]">
              <span className="font-mono">@{user?.username}</span>
              <span>·</span>
              <span>
                {t("createdAt")}{" "}
                <span className="font-mono tabular-nums">
                  {user ? new Date(user.created_at).toLocaleDateString() : ""}
                </span>
              </span>
            </div>
          </div>
        </div>

        <form className="mt-5 space-y-4" onSubmit={saveProfile}>
          <label className="block text-xs font-medium text-[var(--color-ink-secondary)]">
            {t("displayName")}
            <input
              required
              className="mt-1.5 w-full rounded-xl border border-[var(--color-line-strong)] bg-[var(--color-canvas)]/70 px-3.5 py-2.5 text-sm text-[var(--color-ink)] transition focus:border-[var(--color-accent)] focus:bg-[var(--color-panel)] focus:outline-none"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
          </label>
          <div className="flex justify-end">
            <button
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-4 py-2 text-xs font-semibold text-[var(--color-primary-ink)] transition hover:bg-[var(--color-primary-hover)] active:scale-[0.98] disabled:opacity-50"
              type="submit"
              disabled={savingProfile}
            >
              {savingProfile ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Check className="h-3.5 w-3.5" />
              )}
              <span>{t("save")}</span>
            </button>
          </div>
        </form>
      </section>

      {/* Security Section */}
      <section className="rounded-2xl border border-[var(--color-line)] bg-[var(--color-panel)] p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--color-elevated)] text-[var(--color-ink)]">
            <KeyRound className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-[var(--color-ink)]">{t("securitySection")}</h2>
            <p className="mt-0.5 text-xs text-[var(--color-muted)]">{t("securitySectionDesc")}</p>
          </div>
        </div>

        <form className="mt-5 space-y-3.5" onSubmit={savePassword}>
          <PasswordField
            label={t("currentPassword")}
            value={passwords.current_password}
            onChange={(value) => setPasswords({ ...passwords, current_password: value })}
            autoComplete="current-password"
          />
          <div className="grid gap-3.5 sm:grid-cols-2">
            <PasswordField
              label={t("newPassword")}
              value={passwords.new_password}
              onChange={(value) => setPasswords({ ...passwords, new_password: value })}
              autoComplete="new-password"
            />
            <PasswordField
              label={t("passwordConfirm")}
              value={passwords.new_password_confirm}
              onChange={(value) => setPasswords({ ...passwords, new_password_confirm: value })}
              autoComplete="new-password"
            />
          </div>
          <div className="flex justify-end pt-1">
            <button
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--color-line-strong)] bg-[var(--color-elevated)] px-4 py-2 text-xs font-semibold text-[var(--color-ink)] transition hover:bg-[var(--color-hover)] active:scale-[0.98] disabled:opacity-50"
              type="submit"
              disabled={savingPassword}
            >
              {savingPassword ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              <span>{t("changePassword")}</span>
            </button>
          </div>
        </form>
      </section>

      {/* Preferences Section */}
      <section className="rounded-2xl border border-[var(--color-line)] bg-[var(--color-panel)] p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--color-elevated)] text-[var(--color-ink)]">
            <Sliders className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-[var(--color-ink)]">
              {t("preferencesSection")}
            </h2>
            <p className="mt-0.5 text-xs text-[var(--color-muted)]">
              {t("preferencesSectionDesc")}
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <span className="flex items-center gap-1.5 text-xs font-medium text-[var(--color-ink-secondary)]">
              <Languages className="h-3.5 w-3.5 text-[var(--color-muted)]" />
              {t("language")}
            </span>
            <div className="grid grid-cols-2 gap-1 rounded-xl border border-[var(--color-line)] bg-[var(--color-canvas)]/70 p-1">
              <button
                type="button"
                onClick={() => setLanguage("en")}
                className={`rounded-lg px-3 py-2 text-xs font-medium transition ${
                  i18n.language === "en"
                    ? "bg-[var(--color-panel)] text-[var(--color-ink)] shadow-xs ring-1 ring-[var(--color-line-strong)]"
                    : "text-[var(--color-muted)] hover:text-[var(--color-ink)]"
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLanguage("fa")}
                className={`rounded-lg px-3 py-2 text-xs font-medium transition ${
                  i18n.language === "fa"
                    ? "bg-[var(--color-panel)] text-[var(--color-ink)] shadow-xs ring-1 ring-[var(--color-line-strong)]"
                    : "text-[var(--color-muted)] hover:text-[var(--color-ink)]"
                }`}
              >
                فارسی
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <span className="flex items-center gap-1.5 text-xs font-medium text-[var(--color-ink-secondary)]">
              {theme === "dark" ? (
                <Moon className="h-3.5 w-3.5 text-[var(--color-muted)]" />
              ) : (
                <Sun className="h-3.5 w-3.5 text-[var(--color-muted)]" />
              )}
              {t("theme")}
            </span>
            <div className="grid grid-cols-2 gap-1 rounded-xl border border-[var(--color-line)] bg-[var(--color-canvas)]/70 p-1">
              <button
                type="button"
                onClick={() => setTheme("light")}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition ${
                  theme === "light"
                    ? "bg-[var(--color-panel)] text-[var(--color-ink)] shadow-xs ring-1 ring-[var(--color-line-strong)]"
                    : "text-[var(--color-muted)] hover:text-[var(--color-ink)]"
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
                <span>{t("light")}</span>
              </button>
              <button
                type="button"
                onClick={() => setTheme("dark")}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition ${
                  theme === "dark"
                    ? "bg-[var(--color-panel)] text-[var(--color-ink)] shadow-xs ring-1 ring-[var(--color-line-strong)]"
                    : "text-[var(--color-muted)] hover:text-[var(--color-ink)]"
                }`}
              >
                <Moon className="h-3.5 w-3.5" />
                <span>{t("dark")}</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
