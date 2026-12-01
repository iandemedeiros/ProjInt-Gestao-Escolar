"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { Alert, Input } from "@/components/ui";
import { ApiError, errorMessage } from "@/lib/api";
import { maskCpf, onlyDigits } from "@/lib/format";

function LoginForm() {
  const { login, user, ready } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const [admin, setAdmin] = useState(false); // aluno/professor entram com CPF; admin com usuário
  const [ident, setIdent] = useState("");
  const [senha, setSenha] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (ready && user) router.replace("/painel");
  }, [ready, user, router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!admin && onlyDigits(ident).length !== 11) return setError("Informe um CPF com 11 dígitos.");
    if (admin && !ident.trim()) return setError("Informe o usuário administrador.");
    if (!senha) return setError("Informe a senha.");
    setBusy(true);
    try {
      await login(admin ? { usuario: ident.trim(), senha } : { cpf: onlyDigits(ident), senha });
      router.replace("/painel");
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) setError("CPF/usuário ou senha inválidos.");
      else setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <h1 className="auth-title">Bem-vindo, entre na sua conta</h1>
      <div className="auth-card">
        <p className="auth-sub">É um grande prazer ter você a bordo!</p>
        {params.get("motivo") === "expirada" && !error && (
          <Alert kind="info">Sua sessão expirou. Entre novamente.</Alert>
        )}
        <Alert>{error}</Alert>
        <form className="auth-form" onSubmit={submit} noValidate>
          <Input
            aria-label={admin ? "Usuário" : "CPF"}
            placeholder={admin ? "Digite seu usuário" : "Digite seu CPF"}
            value={ident}
            inputMode={admin ? "text" : "numeric"}
            autoComplete="username"
            onChange={(e) => setIdent(admin ? e.target.value : maskCpf(e.target.value))}
          />
          <Input
            aria-label="Senha"
            type="password"
            placeholder="Digite sua senha"
            value={senha}
            autoComplete="current-password"
            onChange={(e) => setSenha(e.target.value)}
          />
          <button className="btn btn-primary" disabled={busy}>{busy ? "Entrando..." : "Login"}</button>
        </form>
        <p className="auth-toggle">
          {admin ? "É aluno ou professor? " : "É administrador? "}
          <button type="button" onClick={() => { setAdmin(!admin); setIdent(""); setError(null); }}>
            {admin ? "Entrar com CPF" : "Entrar como admin"}
          </button>
        </p>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="center-screen">Carregando...</div>}>
      <LoginForm />
    </Suspense>
  );
}
