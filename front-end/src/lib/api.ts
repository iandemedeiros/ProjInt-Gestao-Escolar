import { loadSession } from "./session";

// Todas as chamadas passam por /api (proxy do Next -> API Gateway).
const BASE = "/api";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public serverMessage?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

// Mensagens amigáveis por código (o guia do back pede para não depender do texto do servidor).
const FRIENDLY: Record<number, string> = {
  400: "Dados inválidos. Revise os campos e tente novamente.",
  401: "Sua sessão expirou ou as credenciais são inválidas. Entre novamente.",
  403: "Acesso não permitido para o seu perfil.",
  404: "Registro não encontrado.",
  409: "Conflito: o registro já existe, está em uso ou não pode ser alterado.",
  429: "Muitas tentativas. Aguarde um minuto e tente de novo.",
  500: "Erro interno no servidor. Tente novamente mais tarde.",
  502: "Serviço temporariamente indisponível. Tente novamente em instantes.",
  503: "Serviço temporariamente indisponível. Tente novamente em instantes.",
};

let onUnauthorized: (() => void) | null = null;
/** Registrado pelo AuthContext: chamado quando uma rota protegida devolve 401. */
export function setUnauthorizedHandler(fn: (() => void) | null) {
  onUnauthorized = fn;
}

type Query = Record<string, string | number | undefined>;

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  query?: Query;
  auth?: boolean; // padrão true
  token?: string; // força um token específico
  noRedirectOn401?: boolean; // ex.: troca de senha (401 = senha atual errada)
}

export async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, query, auth = true } = opts;

  let url = BASE + path;
  if (query) {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) if (v !== undefined) qs.set(k, String(v));
    const s = qs.toString();
    if (s) url += `?${s}`;
  }

  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (auth) {
    const token = opts.token ?? loadSession()?.token;
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
  } catch {
    throw new ApiError(0, "Não foi possível conectar ao servidor. Verifique se o backend está rodando.");
  }

  if (res.status === 204) return undefined as T;

  const text = await res.text();
  let data: unknown = undefined;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!res.ok) {
    const serverMessage =
      data && typeof data === "object" && "message" in data
        ? String((data as { message: unknown }).message)
        : undefined;
    if (res.status === 503 && data && typeof data === "object" &&
        "code" in data && data.code === "DATABASE_UNAVAILABLE") {
      throw new ApiError(503, "Não foi possível concluir a operação no banco de dados.", serverMessage);
    }
    // Gateway fora do ar: o proxy do Next devolve 500 sem JSON.
    if (res.status >= 500 && serverMessage === undefined) {
      throw new ApiError(res.status, "Não foi possível conectar ao servidor. Verifique se o backend está rodando.");
    }
    if (res.status === 401 && auth && !opts.noRedirectOn401 && onUnauthorized) onUnauthorized();
    throw new ApiError(res.status, FRIENDLY[res.status] ?? `Erro inesperado (${res.status}).`, serverMessage);
  }

  return data as T;
}

/** Converte qualquer erro em texto para exibir ao usuário. */
export function errorMessage(e: unknown): string {
  if (e instanceof ApiError) return e.message;
  return "Ocorreu um erro inesperado.";
}
