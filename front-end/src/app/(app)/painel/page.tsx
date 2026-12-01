"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useAuth } from "@/components/AuthProvider";
import { BankIcon, BookIcon, ChartIcon, ProfileAddIcon, TaskIcon, TeacherIcon } from "@/components/icons";
import { alunosService, professoresService } from "@/lib/services";
import { useAsync } from "@/lib/useAsync";

interface Card { href: string; icon: ReactNode; title: string; text: string }

const ADMIN: Card[] = [
  { href: "/professores", icon: <ProfileAddIcon />, title: "Adicione professores", text: "Cadastre os professores do seu sistema de gerenciamento acadêmico." },
  { href: "/turmas", icon: <BankIcon />, title: "Adicione turmas", text: "Adicione novas turmas para suas matérias." },
  { href: "/estudantes", icon: <TeacherIcon />, title: "Adicione estudantes", text: "Adicione estudantes para suas turmas." },
];

const PROFESSOR: Card[] = [
  { href: "/avaliacoes", icon: <TaskIcon />, title: "Avaliações", text: "Crie e acompanhe as avaliações das suas disciplinas." },
  { href: "/notas", icon: <ChartIcon />, title: "Lançar notas", text: "Registre as notas dos estudantes matriculados." },
  { href: "/estudantes", icon: <TeacherIcon />, title: "Meus estudantes", text: "Veja os estudantes das turmas em que você leciona." },
];

const ALUNO: Card[] = [
  { href: "/notas", icon: <ChartIcon />, title: "Minhas notas", text: "Acompanhe suas notas em cada avaliação." },
  { href: "/avaliacoes", icon: <TaskIcon />, title: "Avaliações", text: "Veja as datas das próximas avaliações e entregas." },
  { href: "/disciplinas", icon: <BookIcon />, title: "Minhas disciplinas", text: "Consulte as disciplinas e turmas em que você está matriculado." },
];

export default function PainelPage() {
  const { user } = useAuth();
  const role = user!.role;

  // Nome para a saudação: admin = "Senac RJ"; professor/aluno = cadastro próprio.
  const { data: nome } = useAsync(async () => {
    if (role === "PROFESSOR") return (await professoresService.get(user!.sub)).nome;
    if (role === "ALUNO") return (await alunosService.get(user!.sub)).nome;
    return "Senac RJ";
  }, [user?.sub]);

  const cards = role === "SUPER_ADMIN" ? ADMIN : role === "PROFESSOR" ? PROFESSOR : ALUNO;

  return (
    <div>
      <h1 className="welcome">
        {role === "SUPER_ADMIN" ? "Bem-vindo ao painel de controle, " : "Bem-vindo, "}
        {nome ?? (role === "SUPER_ADMIN" ? "Senac RJ" : "")}
      </h1>
      <div className="cards">
        {cards.map((c) => (
          <Link key={c.href} href={c.href} className="card-row">
            <span className="card-icon">{c.icon}</span>
            <span>
              <p className="card-title">{c.title}</p>
              <p className="card-text">{c.text}</p>
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
