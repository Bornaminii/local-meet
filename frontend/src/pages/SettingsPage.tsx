import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../auth/AuthContext";
import { api } from "../lib/api";
import { applyDocumentLanguage } from "../i18n";

export function SettingsPage() {
  const { t, i18n } = useTranslation();
  const { user, refresh } = useAuth();
  const [displayName, setDisplayName] = useState(user?.display_name || "");
  const [passwords, setPasswords] = useState({
    current_password: "",
    new_password: "",
    new_password_confirm: "",
  });
  const [message, setMessage] = useState("");

  const saveProfile = async (event: FormEvent) => {
    event.preventDefault();
    await api("/api/auth/me/", { method: "PATCH", body: JSON.stringify({ display_name: displayName }) });
    await refresh();
    setMessage(t("save"));
  };

  const savePassword = async (event: FormEvent) => {
    event.preventDefault();
    await api("/api/auth/password/", { method: "POST", body: JSON.stringify(passwords) });
    setPasswords({ current_password: "", new_password: "", new_password_confirm: "" });
    setMessage(t("changePassword"));
  };

  const setLanguage = (language: string) => {
    void i18n.changeLanguage(language);
    localStorage.setItem("lm_lang", language);
    applyDocumentLanguage(language);
  };

  const setTheme = (theme: "light" | "dark") => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    localStorage.setItem("lm_theme", theme);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold">{t("settings")}</h1>
      <section className="rounded-2xl border border-[var(--color-line)] bg-[var(--color-panel)] p-5">
        <p className="text-sm text-[var(--color-muted)]">{t("username")}</p>
        <p className="font-medium">{user?.username}</p>
        <p className="mt-3 text-sm text-[var(--color-muted)]">{t("createdAt")}</p>
        <p>{user ? new Date(user.created_at).toLocaleString() : ""}</p>
        <form className="mt-4 space-y-3" onSubmit={saveProfile}>
          <label className="block text-sm">
            {t("displayName")}
            <input className="mt-1 w-full rounded-xl border border-[var(--color-line)] bg-transparent px-3 py-2" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
          </label>
          <button className="rounded-xl bg-[var(--color-accent)] px-4 py-2 text-white" type="submit">
            {t("save")}
          </button>
        </form>
      </section>
      <section className="rounded-2xl border border-[var(--color-line)] bg-[var(--color-panel)] p-5">
        <form className="space-y-3" onSubmit={savePassword}>
          <h2 className="font-medium">{t("changePassword")}</h2>
          <input type="password" placeholder={t("currentPassword")} className="w-full rounded-xl border border-[var(--color-line)] bg-transparent px-3 py-2" value={passwords.current_password} onChange={(e) => setPasswords({ ...passwords, current_password: e.target.value })} />
          <input type="password" placeholder={t("newPassword")} className="w-full rounded-xl border border-[var(--color-line)] bg-transparent px-3 py-2" value={passwords.new_password} onChange={(e) => setPasswords({ ...passwords, new_password: e.target.value })} />
          <input type="password" placeholder={t("passwordConfirm")} className="w-full rounded-xl border border-[var(--color-line)] bg-transparent px-3 py-2" value={passwords.new_password_confirm} onChange={(e) => setPasswords({ ...passwords, new_password_confirm: e.target.value })} />
          <button className="rounded-xl border border-[var(--color-line)] px-4 py-2" type="submit">
            {t("changePassword")}
          </button>
        </form>
      </section>
      <section className="flex flex-wrap gap-3 rounded-2xl border border-[var(--color-line)] bg-[var(--color-panel)] p-5">
        <button className="rounded-xl border border-[var(--color-line)] px-3 py-2" onClick={() => setLanguage("en")}>English</button>
        <button className="rounded-xl border border-[var(--color-line)] px-3 py-2" onClick={() => setLanguage("fa")}>فارسی</button>
        <button className="rounded-xl border border-[var(--color-line)] px-3 py-2" onClick={() => setTheme("light")}>{t("light")}</button>
        <button className="rounded-xl border border-[var(--color-line)] px-3 py-2" onClick={() => setTheme("dark")}>{t("dark")}</button>
      </section>
      {message ? <p className="text-sm text-[var(--color-muted)]">{message}</p> : null}
    </div>
  );
}
