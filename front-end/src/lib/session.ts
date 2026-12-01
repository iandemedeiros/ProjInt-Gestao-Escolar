import type { Principal } from "./types";

// Sessão guardada no sessionStorage: some ao fechar a aba.
// O backend não tem refresh token; o JWT vale 15 minutos.

export interface Session {
  token: string;
  user: Principal;
  expiresAt: number; // epoch ms
}

const KEY = "gestao-escolar:sessao";

export function loadSession(): Session | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Session;
    if (!s.token || !s.user || Date.now() >= s.expiresAt) {
      clearSession();
      return null;
    }
    return s;
  } catch {
    return null;
  }
}

export function saveSession(s: Session) {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* armazenamento indisponível: a sessão fica só em memória */
  }
}

export function clearSession() {
  try {
    window.sessionStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
