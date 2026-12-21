import { useState, type FormEvent, type ReactNode } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Languages,
  Loader2,
  Lock,
  Moon,
  ShieldCheck,
  Sun,
  Zap,
} from "lucide-react";
import { useAuth } from "../auth/AuthContext";
import { Logo } from "../components/Logo";
import { applyDocumentLanguage } from "../i18n";

function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  const { t, i18n } = useTranslation();
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));

  const toggleTheme = () => {
    const nextDark = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", nextDark);
    localStorage.setItem("lm_theme", nextDark ? "dark" : "light");
    setDark(nextDark);
  };

  const toggleLanguage = () => {
    const next = i18n.language === "fa" ? "en" : "fa";
    void i18n.changeLanguage(next);
    localStorage.setItem("lm_lang", next);
    applyDocumentLanguage(next);
  };

  return (
    <div className="relative grid min-h-dvh bg-[var(--color-canvas)] lg:grid-cols-[1.05fr_1fr]">
      {/* Left Architectural Brand Panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden border-e border-[var(--color-line)] bg-[var(--color-panel)] p-12 lg:flex">
        <div className="bg-dot-grid pointer-events-none absolute inset-0 opacity-60" />
        <div className="studio-glow pointer-events-none absolute inset-0" />

        <div className="relative flex items-center gap-3">
          <Logo size={32} />
          <span className="text-base font-semibold tracking-tight">{t("appName")}</span>
        </div>

        <div className="relative max-w-md space-y-6">
          <h2 className="text-4xl leading-[1.15] font-semibold tracking-tight text-[var(--color-ink)]">
            {t("authHeadline")}
          </h2>
          <p className="text-sm leading-relaxed text-[var(--color-muted)]">
            {t("authSubheadline")}
          </p>
          <div className="flex flex-wrap gap-2 pt-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-line-strong)] bg-[var(--color-elevated)]/80 px-3 py-1.5 text-xs font-medium text-[var(--color-ink-secondary)]">
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--color-accent)]" />
              {t("pillSelfHosted")}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-line-strong)] bg-[var(--color-elevated)]/80 px-3 py-1.5 text-xs font-medium text-[var(--color-ink-secondary)]">
              <Zap className="h-3.5 w-3.5 text-[var(--color-success)]" />
              {t("pillLowLatency")}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-line-strong)] bg-[var(--color-elevated)]/80 px-3 py-1.5 text-xs font-medium text-[var(--color-ink-secondary)]">
              <Lock className="h-3.5 w-3.5 text-[var(--color-ink-secondary)]" />
              {t("pillZeroTracking")}
            </span>
          </div>
        </div>

        <div className="relative flex items-center gap-2 font-mono text-xs text-[var(--color-muted)]">
          <span className="h-2 w-2 rounded-full bg-[var(--color-success)]" />
          <span>{t("tagline")}</span>
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="relative flex flex-col justify-between p-6 sm:p-10">
        <div className="flex items-center justify-between lg:justify-end">
          <div className="flex items-center gap-2.5 lg:hidden">
            <Logo size={28} />
            <span className="text-sm font-semibold tracking-tight">{t("appName")}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-line)] bg-[var(--color-panel)] px-2.5 py-1.5 text-xs font-medium text-[var(--color-ink-secondary)] transition hover:border-[var(--color-line-strong)] hover:text-[var(--color-ink)]"
              aria-label={t("theme")}
            >
              {dark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={toggleLanguage}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-line)] bg-[var(--color-panel)] px-2.5 py-1.5 text-xs font-medium text-[var(--color-ink-secondary)] transition hover:border-[var(--color-line-strong)] hover:text-[var(--color-ink)]"
            >
              <Languages className="h-3.5 w-3.5" />
              <span>{i18n.language === "fa" ? "EN" : "فارسی"}</span>
            </button>
          </div>
        </div>

        <div className="mx-auto my-auto w-full max-w-[380px] py-10">
          <div className="animate-fade-in-up">
            <h1 className="text-2xl font-semibold tracking-tight text-[var(--color-ink)]">
              {title}
            </h1>
            <p className="mt-1.5 text-sm text-[var(--color-muted)]">{subtitle || t("tagline")}</p>
            <div className="mt-7">{children}</div>
          </div>
        </div>

        <div className="h-4" />
      </div>
    </div>
  );
}

function PasswordInput({
  value,
  onChange,
  autoComplete,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  autoComplete?: string;
  placeholder?: string;
}) {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative mt-1.5">
      <input
        type={visible ? "text" : "password"}
        autoComplete={autoComplete}
        placeholder={placeholder}
        className="w-full rounded-xl border border-[var(--color-line-strong)] bg-[var(--color-panel)] py-2.5 ps-3.5 pe-10 text-sm text-[var(--color-ink)] transition placeholder:text-[var(--color-muted)]/70 hover:border-[var(--color-muted)]/50 focus:border-[var(--color-accent)] focus:outline-none"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required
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
  );
}

export function LoginPage() {
  const { t } = useTranslation();
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await login(username, password);
      navigate("/");
    } catch {
      setError(t("loginFailed"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell title={t("login")}>
      <form className="space-y-4" onSubmit={onSubmit}>
        <label className="block text-xs font-medium text-[var(--color-ink-secondary)]">
          {t("username")}
          <input
            autoComplete="username"
            autoFocus
            required
            className="mt-1.5 w-full rounded-xl border border-[var(--color-line-strong)] bg-[var(--color-panel)] px-3.5 py-2.5 text-sm text-[var(--color-ink)] transition placeholder:text-[var(--color-muted)]/70 hover:border-[var(--color-muted)]/50 focus:border-[var(--color-accent)] focus:outline-none"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </label>
        <label className="block text-xs font-medium text-[var(--color-ink-secondary)]">
          {t("password")}
          <PasswordInput
            value={password}
            onChange={setPassword}
            autoComplete="current-password"
          />
        </label>

        {error ? (
          <div className="flex items-center gap-2 rounded-xl border border-[var(--color-danger)]/25 bg-[var(--color-danger-soft)] px-3 py-2.5 text-xs font-medium text-[var(--color-danger)]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}

        <button
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--color-primary)] px-4 py-2.5 text-sm font-semibold text-[var(--color-primary-ink)] transition hover:bg-[var(--color-primary-hover)] active:scale-[0.985] disabled:opacity-50"
          type="submit"
          disabled={submitting}
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <>
              <span>{t("login")}</span>
              <ArrowRight className="h-4 w-4 rtl:rotate-180" />
            </>
          )}
        </button>
      </form>

      <p className="mt-6 text-center text-xs text-[var(--color-muted)]">
        {t("noAccount")}{" "}
        <Link
          to="/register"
          className="font-semibold text-[var(--color-ink)] underline-offset-4 transition hover:text-[var(--color-accent)] hover:underline"
        >
          {t("register")}
        </Link>
      </p>
    </AuthShell>
  );
}

export function RegisterPage() {
  const { t } = useTranslation();
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    username: "",
    display_name: "",
    password: "",
    password_confirm: "",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await register(form);
      navigate("/");
    } catch (err) {
      const detail = err as { detail?: string };
      setError(detail.detail || t("errorGeneric"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell title={t("register")}>
      <form className="space-y-4" onSubmit={onSubmit}>
        <label className="block text-xs font-medium text-[var(--color-ink-secondary)]">
          {t("username")}
          <input
            autoComplete="username"
            autoFocus
            required
            className="mt-1.5 w-full rounded-xl border border-[var(--color-line-strong)] bg-[var(--color-panel)] px-3.5 py-2.5 text-sm text-[var(--color-ink)] transition hover:border-[var(--color-muted)]/50 focus:border-[var(--color-accent)] focus:outline-none"
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
          />
        </label>

        <label className="block text-xs font-medium text-[var(--color-ink-secondary)]">
          {t("displayName")}
          <input
            autoComplete="name"
            required
            className="mt-1.5 w-full rounded-xl border border-[var(--color-line-strong)] bg-[var(--color-panel)] px-3.5 py-2.5 text-sm text-[var(--color-ink)] transition hover:border-[var(--color-muted)]/50 focus:border-[var(--color-accent)] focus:outline-none"
            value={form.display_name}
            onChange={(e) => setForm({ ...form, display_name: e.target.value })}
          />
        </label>

        <label className="block text-xs font-medium text-[var(--color-ink-secondary)]">
          {t("password")}
          <PasswordInput
            value={form.password}
            onChange={(value) => setForm({ ...form, password: value })}
            autoComplete="new-password"
          />
        </label>

        <label className="block text-xs font-medium text-[var(--color-ink-secondary)]">
          {t("passwordConfirm")}
          <PasswordInput
            value={form.password_confirm}
            onChange={(value) => setForm({ ...form, password_confirm: value })}
            autoComplete="new-password"
          />
        </label>

        {error ? (
          <div className="flex items-center gap-2 rounded-xl border border-[var(--color-danger)]/25 bg-[var(--color-danger-soft)] px-3 py-2.5 text-xs font-medium text-[var(--color-danger)]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}

        <button
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--color-primary)] px-4 py-2.5 text-sm font-semibold text-[var(--color-primary-ink)] transition hover:bg-[var(--color-primary-hover)] active:scale-[0.985] disabled:opacity-50"
          type="submit"
          disabled={submitting}
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <>
              <span>{t("register")}</span>
              <ArrowRight className="h-4 w-4 rtl:rotate-180" />
            </>
          )}
        </button>
      </form>

      <p className="mt-6 text-center text-xs text-[var(--color-muted)]">
        {t("hasAccount")}{" "}
        <Link
          to="/login"
          className="font-semibold text-[var(--color-ink)] underline-offset-4 transition hover:text-[var(--color-accent)] hover:underline"
        >
          {t("login")}
        </Link>
      </p>
    </AuthShell>
  );
}
