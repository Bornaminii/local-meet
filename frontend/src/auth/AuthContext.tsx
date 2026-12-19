import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api, ensureCsrf } from "../lib/api";
import type { User } from "../lib/types";

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<void>;
  register: (payload: {
    username: string;
    display_name: string;
    password: string;
    password_confirm: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = async () => {
    try {
      const me = await api<User>("/api/auth/me/");
      setUser(me);
    } catch {
      setUser(null);
    }
  };

  useEffect(() => {
    void ensureCsrf().finally(() => {
      void refresh().finally(() => setLoading(false));
    });
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      refresh,
      login: async (username, password) => {
        const me = await api<User>("/api/auth/login/", {
          method: "POST",
          body: JSON.stringify({ username, password }),
        });
        setUser(me);
      },
      register: async (payload) => {
        const me = await api<User>("/api/auth/register/", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setUser(me);
      },
      logout: async () => {
        await api("/api/auth/logout/", { method: "POST" });
        setUser(null);
      },
    }),
    [user, loading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
