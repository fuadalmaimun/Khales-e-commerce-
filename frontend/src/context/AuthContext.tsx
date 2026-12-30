"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { apiFetch } from "@/lib/api";
import {
  authClient,
  authErrorMessage,
  clearAuthStorage,
  getStoredToken,
  USER_KEY,
} from "@/lib/auth-client";
import type { User } from "@/lib/types";

// Auth is handled by Better Auth (see src/lib/auth-client.ts):
// sign-in / sign-up / sign-out / session go through the auth client and the
// bearer token is kept in localStorage (`khales_token`) so apiFetch can send
// it to the rest of the backend API. The saved address/profile still comes
// from the existing backend endpoints (`GET /auth/me`, `PUT /auth/profile`).

interface AuthState {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (data: { name: string; email: string; phone: string; password: string }) => Promise<User>;
  logout: () => void;
  setUser: (u: User) => void;
}

const AuthContext = createContext<AuthState | null>(null);

type RawUser = {
  id?: string;
  _id?: string;
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  role?: string | null;
  isBlocked?: boolean | null;
  createdAt?: string | Date | null;
  address?: User["address"];
};

/** Normalise a Better Auth / backend user into the app's User shape. */
function normalizeUser(raw: RawUser, prev?: User | null): User {
  return {
    id: raw.id || raw._id || prev?.id,
    _id: raw._id || raw.id || prev?._id,
    name: raw.name || prev?.name || "",
    email: raw.email || prev?.email || "",
    phone: raw.phone ?? prev?.phone,
    role: raw.role ?? prev?.role ?? "customer",
    isBlocked: raw.isBlocked ?? prev?.isBlocked,
    createdAt:
      raw.createdAt instanceof Date
        ? raw.createdAt.toISOString()
        : raw.createdAt ?? prev?.createdAt,
    address: raw.address ?? prev?.address,
  };
}

/**
 * Merge in the saved profile/address from the existing backend endpoint.
 * If it is unavailable, the Better Auth user alone is enough to continue.
 */
async function withProfile(user: User): Promise<User> {
  try {
    const d = await apiFetch<{ user: RawUser }>("/auth/me");
    if (d.user) return normalizeUser(d.user, user);
  } catch {
    /* keep the Better Auth user */
  }
  return user;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const { t } = useLanguage();
  const [user, setUserState] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  function save(u: User) {
    setUserState(u);
    try {
      localStorage.setItem(USER_KEY, JSON.stringify(u));
    } catch {
      /* ignore */
    }
  }

  // Restore the session on first load.
  useEffect(() => {
    let cancelled = false;

    (async () => {
      let saved: User | null = null;
      try {
        const raw = localStorage.getItem(USER_KEY);
        if (raw) saved = JSON.parse(raw) as User;
      } catch {
        /* ignore */
      }
      if (saved && !cancelled) setUserState(saved);

      // No bearer token yet can still mean a session cookie
      // session on the backend — getSession below checks both and
      // the bearer plugin issues a token we then store.

      try {
        const { data, error } = await authClient.getSession();
        if (cancelled) return;
        if (data?.user) {
          const merged = await withProfile(normalizeUser(data.user, saved));
          if (!cancelled) save(merged);
        } else if (!error || error.status === 401 || error.status === 403) {
          // Session is gone/expired — sign out locally.
          clearAuthStorage();
          if (!cancelled) setUserState(null);
        }
        // Any other error (network/server): keep the saved user for now.
      } catch {
        /* keep the saved user */
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function login(email: string, password: string): Promise<User> {
    const { data, error } = await authClient.signIn.email({ email, password });
    if (error) {
      throw new Error(
        authErrorMessage(error, t("auth.loginFailedDetail")),
      );
    }
    if (!data?.user) {
      throw new Error(t("auth.loginFailed"));
    }
    const merged = await withProfile(normalizeUser(data.user));
    save(merged);
    return merged;
  }

  async function register(data: {
    name: string;
    email: string;
    phone: string;
    password: string;
  }): Promise<User> {
    const { data: result, error } = await authClient.signUp.email({
      name: data.name,
      email: data.email,
      password: data.password,
      phone: data.phone,
    });
    if (error) {
      throw new Error(
        authErrorMessage(error, t("auth.registerFailedDetail")),
      );
    }
    if (!result?.user) {
      throw new Error(t("auth.registerFailed"));
    }
    const merged = await withProfile(normalizeUser(result.user));
    save(merged);
    return merged;
  }

  function logout() {
    const tokenAtLogout = getStoredToken();
    setUserState(null);
    // Tell the server to end the session (needs the token, so clear storage
    // only after the request settles), but never block the UI on it.
    void (async () => {
      try {
        await authClient.signOut();
      } catch {
        /* local sign-out below still applies */
      } finally {
        // Do not wipe a newer login that happened in the meantime.
        if (getStoredToken() === tokenAtLogout) clearAuthStorage();
      }
    })();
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
