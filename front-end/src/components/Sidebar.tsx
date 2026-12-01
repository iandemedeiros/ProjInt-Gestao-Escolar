"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { NAV, ROLE_LABEL } from "@/lib/nav";
import type { Role } from "@/lib/types";

export function Sidebar({ role }: { role: Role }) {
  const path = usePathname();
  const [logoOk, setLogoOk] = useState(true);

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="sidebar-logo">
          {logoOk ? (
            // Logo do Figma: exporte como public/logo-senac.png
            // eslint-disable-next-line @next/next/no-img-element
            <img src="/logo-senac.png" alt="Senac" onError={() => setLogoOk(false)} />
          ) : (
            "Senac"
          )}
        </div>
        <span className="sidebar-name">Faculdade -Senac RJ</span>
      </div>
      <nav className="sidebar-nav">
        {NAV.filter((n) => n.roles.includes(role)).map((n) => {
          const active = path === n.href || path.startsWith(n.href + "/");
          return (
            <Link key={n.href} href={n.href} className={`sidebar-link${active ? " active" : ""}`} aria-current={active ? "page" : undefined}>
              {n.label}
            </Link>
          );
        })}
      </nav>
      <div className="sidebar-user">Conectado como {ROLE_LABEL[role]}</div>
    </aside>
  );
}
