"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  register as authRegister,
  login as authLogin,
  clearSession,
  getSessionMeta,
} from "./auth";
import type { Session } from "./types";

interface SessionContextValue {
  session: Session | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<void>;
  register: (username: string, password: string) => Promise<void>;
  logout: () => void;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Session keys live only in memory; on refresh the user must re-login.
    // We clear any stale meta so the UI shows the login page.
    const meta = getSessionMeta();
    if (!meta) {
      setLoading(false);
      return;
    }
    // Meta exists but CryptoKeys do not survive reload — force re-auth.
    clearSession();
    setLoading(false);
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    const s = await authLogin(username, password);
    setSession(s);
  }, []);

  const register = useCallback(async (username: string, password: string) => {
    const s = await authRegister(username, password);
    setSession(s);
  }, []);

  const logout = useCallback(() => {
    clearSession();
    setSession(null);
  }, []);

  return (
    <SessionContext.Provider
      value={{ session, loading, login, register, logout }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useSession(): SessionContextValue {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useSession must be used within SessionProvider");
  return ctx;
}
