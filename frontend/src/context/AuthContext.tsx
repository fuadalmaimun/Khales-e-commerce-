"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { apiFetch } from "@/lib/api";
import type { User } from "@/lib/types";

interface AuthState {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (data: { name: string; email: string; phone: string; password: string }) => Promise<User>;
  logout: () => void;
  setUser: (u: User) => void;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("khales_user");
      if (saved) setUserState(JSON.parse(saved));
    } catch { /* ignore */ }
    setLoading(false);
    // Refresh from API if a token exists
    if (localStorage.getItem("khales_token")) {
      apiFetch<{ user: User }>("/auth/me")
        .then((d) => { if (d.user) save(d.user); })
        .catch(() => { /* keep saved user */ });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function save(u: User) {
    setUserState(u);
    localStorage.setItem("khales_user", JSON.stringify(u));
  }

  async function login(email: string, password: string) {
    const d = await apiFetch<{ token: string; user: User }>("/auth/login", {
      method: "POST", body: JSON.stringify({ email, password }),
    });
    localStorage.setItem("khales_token", d.token);
    save(d.user);
    return d.user;
  }

  async function register(data: { name: string; email: string; phone: string; password: string }) {
    const d = await apiFetch<{ token: string; user: User }>("/auth/register", {
      method: "POST", body: JSON.stringify(data),
    });
    localStorage.setItem("khales_token", d.token);
    save(d.user);
    return d.user;
  }

  function logout() {
    localStorage.removeItem("khales_token");
    localStorage.removeItem("khales_user");
    setUserState(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, setUser: save }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
