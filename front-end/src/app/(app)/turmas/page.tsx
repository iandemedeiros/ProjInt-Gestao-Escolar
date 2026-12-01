"use client";

import { useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { CrudPage } from "@/components/CrudPage";
import { Field, FormPanel, Input, Select } from "@/components/ui";
import { listAll, turmasService } from "@/lib/services";
import type { Turma } from "@/lib/types";
import { useForm } from "@/lib/useForm";
import { TurmaDetalhe } from "./TurmaDetalhe";

const TURNOS = ["Manhã", "Tarde", "Noite", "Integral"].map((t) => ({ value: t, label: t }));

export default function TurmasPage() {
  const { user } = useAuth();
  const admin = user!.role === "SUPER_ADMIN";
  const [aberta, setAberta] = useState<Turma | null>(null);
  const [novaTurma, setNovaTurma] = useState(false);

  // Detalhe da turma: disciplinas, professores, matrículas e atalho "Criar avaliação".
  if (aberta) return <TurmaDetalhe turma={aberta} iniciarMatricula={novaTurma} onBack={() => { setAberta(null); setNovaTurma(false); }} />;

  return (
    <CrudPage<Turma>
      addLabel="Adicione turma"
      searchPlaceholder="Pesquise pela turma através do nome"
      emptyTitle="Sem turmas por agora"
      emptyText={admin ? "As turmas irão aparecer quando você adiciona-las" : "As turmas em que você está vinculado aparecerão aqui"}
      load={() => listAll(turmasService.list)}
      rowKey={(t) => t.id}
      searchText={(t) => `${t.nome} ${t.ano_letivo} ${t.turno}`}
      columns={[
        { header: "Nome", render: (t) => t.nome },
        { header: "Ano letivo", render: (t) => t.ano_letivo },
        { header: "Turno", render: (t) => t.turno },
        { header: "Capacidade máxima", render: (t) => t.capacidade_maxima },
      ]}
      rowActions={(t) => (
        <button className="btn-link" onClick={() => setAberta(t)}>
          {admin ? "Disciplinas e matrículas" : "Abrir"}
        </button>
      )}
      canCreate={admin}
      canEdit={admin ? () => true : undefined}
      canDelete={admin ? () => true : undefined}
      deleteLabel={(t) => `a turma ${t.nome}`}
      onDelete={(t) => turmasService.remove(t.id)}
      renderForm={(f) => <TurmaForm {...f} onCreated={(turma) => { setNovaTurma(true); setAberta(turma); }} />}
    />
  );
}

function TurmaForm({ item, done, cancel, onCreated }: { item: Turma | null; done: (m: string) => void; cancel: () => void; onCreated: (turma: Turma) => void }) {
  const form = useForm(
    {
      nome: item?.nome ?? "",
      ano_letivo: item ? String(item.ano_letivo) : String(new Date().getFullYear()),
      turno: item?.turno ?? "",
      capacidade_maxima: item ? String(item.capacidade_maxima) : "",
    },
    (v) => ({
      nome: !v.nome.trim() ? "Informe o nome." : undefined,
      ano_letivo: !/^\d{4}$/.test(v.ano_letivo) ? "Ano inválido." : undefined,
      turno: !v.turno ? "Selecione o turno." : undefined,
      capacidade_maxima: !/^\d+$/.test(v.capacidade_maxima) || Number(v.capacidade_maxima) < 1 ? "Informe um número maior que zero." : undefined,
    }),
  );

  return (
    <FormPanel
      title={item ? "Editar turma" : "Adicione turma"}
      submitLabel={item ? "Salvar alterações" : "Salvar e configurar disciplinas"}
      error={form.error}
      busy={form.busy}
      onCancel={cancel}
      onSubmit={() =>
        form.submit(async (v) => {
          const body = {
            nome: v.nome.trim(),
            ano_letivo: Number(v.ano_letivo),
            turno: v.turno,
            capacidade_maxima: Number(v.capacidade_maxima),
          };
          if (item) {
            await turmasService.update(item.id, body);
            done("Turma atualizada.");
          } else {
            onCreated(await turmasService.create(body));
          }
        })
      }
    >
      <div className="form-col">
        <Field label="Nome da turma" className="w-324" error={form.errors.nome}><Input {...form.bind("nome")} maxLength={255} placeholder="Ex.: 2026.1N" /></Field>
        <Field label="Ano Letivo" className="w-324" error={form.errors.ano_letivo}><Input type="number" {...form.bind("ano_letivo")} /></Field>
        <Field label="Turno" className="w-324" error={form.errors.turno}><Select options={TURNOS} {...form.bind("turno")} /></Field>
        <Field label="Capacidade Máxima" className="w-324" error={form.errors.capacidade_maxima}><Input type="number" min={1} {...form.bind("capacidade_maxima")} /></Field>
      </div>
    </FormPanel>
  );
}
