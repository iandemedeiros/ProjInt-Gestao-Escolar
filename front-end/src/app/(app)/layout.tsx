"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { Sidebar } from "@/components/Sidebar";
import { canAccess } from "@/lib/nav";
import { feriadosDoMes } from "@/lib/format";

/** Área logada: exige sessão e bloqueia páginas que o perfil não pode ver. */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, ready, logout } = useAuth();
  const router = useRouter();
  const path = usePathname();

  const allowed = user ? canAccess(path, user.role) : false;

  useEffect(() => {
    if (!ready) return;
    if (!user) router.replace("/login");
    else if (!allowed) router.replace("/painel");
  }, [ready, user, allowed, router]);

  if (!ready || !user || !allowed) return <div className="center-screen">Carregando...</div>;

  const isPainel = path === "/painel";
  const feriados = feriadosDoMes();

  return (
    <div className="shell">
      <Sidebar role={user.role} />
      <div className="main">
        <header className={`topbar${isPainel ? " banner" : ""}`}>
          {isPainel && (
            <div className="topbar-holidays">
              <strong>Feriados do mês de {feriados.mes}:</strong>
              {feriados.lista.length ? feriados.lista.join(" · ") : "Nenhum feriado nacional neste mês"}
            </div>
          )}
          <button className="btn btn-ghost btn-logout" onClick={() => logout()}>Sair</button>
        </header>
        {children}
      </div>
    </div>
  );
}
