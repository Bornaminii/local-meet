import { useState, type FormEvent, type ReactNode } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../auth/AuthContext";

function AuthShell({ title, children }: { title: string; children: ReactNode }) {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md rounded-3xl border border-[var(--color-line)] bg-[var(--color-panel)] p-8 shadow-sm">
        <p className="text-sm font-medium text-[var(--color-accent)]">{t("appName")}</p>
        <h1 className="mt-2 text-2xl font-semibold">{title}</h1>
        <p className="mt-1 text-sm text-[var(--color-muted)]">{t("tagline")}</p>
        <div className="mt-6">{children}</div>
      </div>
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

  if (user) return <Navigate to="/" replace />;

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    try {
      await login(username, password);
      navigate("/");
    } catch {
      setError(t("loginFailed"));
    }
  };

  return (
    <AuthShell title={t("login")}>
      <form className="space-y-4" onSubmit={onSubmit}>
        <label className="block text-sm">
          {t("username")}
          <input className="mt-1 w-full rounded-xl border border-[var(--color-line)] bg-transparent px-3 py-2" value={username} onChange={(e) => setUsername(e.target.value)} />
        </label>
        <label className="block text-sm">
          {t("password")}
          <input type="password" className="mt-1 w-full rounded-xl border border-[var(--color-line)] bg-transparent px-3 py-2" value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error ? <p className="text-sm text-[var(--color-danger)]">{error}</p> : null}
        <button className="w-full rounded-xl bg-[var(--color-accent)] px-4 py-2 font-medium text-white" type="submit">
          {t("login")}
        </button>
      </form>
      <p className="mt-4 text-sm text-[var(--color-muted)]">
        {t("noAccount")} <Link to="/register">{t("register")}</Link>
      </p>
    </AuthShell>
  );
}

export function RegisterPage() {
  const { t } = useTranslation();
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: "", display_name: "", password: "", password_confirm: "" });
  const [error, setError] = useState("");

  if (user) return <Navigate to="/" replace />;

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    try {
      await register(form);
      navigate("/");
    } catch (err) {
      const detail = err as { detail?: string };
      setError(detail.detail || t("errorGeneric"));
    }
  };

  return (
    <AuthShell title={t("register")}>
      <form className="space-y-4" onSubmit={onSubmit}>
        {(["username", "display_name", "password", "password_confirm"] as const).map((field) => (
          <label key={field} className="block text-sm">
            {field === "display_name" ? t("displayName") : field === "password_confirm" ? t("passwordConfirm") : t(field)}
            <input
              type={field.includes("password") ? "password" : "text"}
              className="mt-1 w-full rounded-xl border border-[var(--color-line)] bg-transparent px-3 py-2"
              value={form[field]}
              onChange={(e) => setForm({ ...form, [field]: e.target.value })}
            />
          </label>
        ))}
        {error ? <p className="text-sm text-[var(--color-danger)]">{error}</p> : null}
        <button className="w-full rounded-xl bg-[var(--color-accent)] px-4 py-2 font-medium text-white" type="submit">
          {t("register")}
        </button>
      </form>
      <p className="mt-4 text-sm text-[var(--color-muted)]">
        {t("hasAccount")} <Link to="/login">{t("login")}</Link>
      </p>
    </AuthShell>
  );
}
