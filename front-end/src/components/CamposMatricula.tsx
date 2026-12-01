"use client";

import { Field, Select } from "@/components/ui";
import { alunosService, disciplinasService, listAll, turmasService } from "@/lib/services";
import { useAsync } from "@/lib/useAsync";

export function CamposMatricula({ cadastro, turma, contraparte, onTurma, onContraparte }: {
  cadastro: "aluno" | "disciplina";
  turma: string;
  contraparte: string;
  onTurma: (id: string) => void;
  onContraparte: (id: string) => void;
}) {
  const opcoes = useAsync(async () => {
    const [turmas, itens] = await Promise.all([
      listAll(turmasService.list),
      cadastro === "aluno" ? listAll(disciplinasService.list) : listAll(alunosService.list),
    ]);
    return { turmas, itens };
  }, [cadastro]);
  const label = cadastro === "aluno" ? "Disciplina da matrícula" : "Estudante da matrícula";
  const placeholder = opcoes.loading ? "Carregando..." : "Selecione...";
  return (
    <>
      <Field label="Turma da matrícula" className="w-324" error={opcoes.error} hint="Opcional. Preencha os dois campos para registrar uma matrícula.">
        <Select aria-label="Turma da matrícula" placeholder={placeholder} value={turma} onChange={(event) => onTurma(event.target.value)}
          options={(opcoes.data?.turmas ?? []).map((t) => ({ value: t.id, label: `${t.nome} (${t.ano_letivo} · ${t.turno})` }))} />
      </Field>
      <Field label={label} className="w-324">
        <Select aria-label={label} placeholder={placeholder} value={contraparte} onChange={(event) => onContraparte(event.target.value)}
          options={(opcoes.data?.itens ?? []).map((item) => ({ value: item.id, label: item.nome }))} />
      </Field>
    </>
  );
}
