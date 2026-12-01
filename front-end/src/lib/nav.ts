import type { Role } from "./types";

export interface NavItem {
  href: string;
  label: string;
  roles: Role[];
}

const ALL: Role[] = ["SUPER_ADMIN", "PROFESSOR", "ALUNO"];

// Menu lateral (ordem do Figma). Cada perfil vê só o que o backend permite.
export const NAV: NavItem[] = [
  { href: "/painel", label: "Painel principal", roles: ALL },
  { href: "/professores", label: "Professores", roles: ["SUPER_ADMIN"] },
  { href: "/turmas", label: "Turmas", roles: ALL },
  { href: "/estudantes", label: "Estudantes", roles: ["SUPER_ADMIN", "PROFESSOR"] },
  { href: "/disciplinas", label: "Disciplinas", roles: ALL },
  { href: "/avaliacoes", label: "Avaliações", roles: ALL },
  { href: "/notas", label: "Notas", roles: ALL },
  { href: "/comunicacao", label: "Comunicação", roles: ALL },
  { href: "/conta", label: "Minha conta", roles: ["PROFESSOR", "ALUNO"] },
];

export function canAccess(path: string, role: Role) {
  const item = NAV.find((n) => path === n.href || path.startsWith(n.href + "/"));
  return !item || item.roles.includes(role);
}

export const ROLE_LABEL: Record<Role, string> = {
  SUPER_ADMIN: "Administrador",
  PROFESSOR: "Professor",
  ALUNO: "Aluno",
};
