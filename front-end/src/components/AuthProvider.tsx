"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { setUnauthorizedHandler } from "@/lib/api";
import { authService } from "@/lib/services";
import { clearSession, loadSession, saveSession, type Session } from "@/lib/session";
import type { LoginInput, Principal } from "@/lib/types";

interface AuthState {
  user: Principal | null;
  ready: boolean; // terminou de ler a sessão salva
  login: (input: LoginInput) => Promise<Principal>;
  logout: (reason?: "expirada") => void;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);

  const logout = useCallback(
    (reason?: "expirada") => {
      clearSession();
      setSession(null);
      router.replace(reason ? `/login?motivo=${reason}` : "/login");
    },
    [router],
  );

  // Restaura a sessão salva ao abrir a página.
  useEffect(() => {
    // sessionStorage só existe no navegador: ler após montar evita erro de hidratação.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSession(loadSession());
    setReady(true);
  }, []);

  // 401 em qualquer chamada protegida -> volta ao login.
  useEffect(() => {
    setUnauthorizedHandler(() => logout("expirada"));
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  // O JWT expira em 15 min e não há refresh token: encerra a sessão no horário certo.
  useEffect(() => {
    if (!session) return;
    const ms = session.expiresAt - Date.now();
    const t = setTimeout(() => logout("expirada"), Math.max(ms, 0));
    return () => clearTimeout(t);
  }, [session, logout]);

  const login = useCallback(async (input: LoginInput) => {
    const res = await authService.login(input);
    // Confirma a identidade com /auth/me, como recomenda o guia do backend.
    const me = await authService.me(res.access_token);
    const s: Session = {
      token: res.access_token,
      user: me,
      expiresAt: Date.now() + res.expires_in * 1000 - 5_000,
    };
    saveSession(s);
    setSession(s);
    return me;
  }, []);

  const value = useMemo(
    () => ({ user: session?.user ?? null, ready, login, logout }),
    [session, ready, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth precisa estar dentro de <AuthProvider>");
  return ctx;
}
