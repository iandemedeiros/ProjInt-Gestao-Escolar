"use client";

import { useAuth } from "@/components/AuthProvider";
import { CrudPage } from "@/components/CrudPage";
import { CamposMatricula } from "@/components/CamposMatricula";
import { errorMessage } from "@/lib/api";
import { Field, FormPanel, Input } from "@/components/ui";
import { alocacoesAlunosService, disciplinasService, listAll } from "@/lib/services";
import type { Disciplina } from "@/lib/types";
import { useForm } from "@/lib/useForm";

export default function DisciplinasPage() {
  const { user } = useAuth();
  const admin = user!.role === "SUPER_ADMIN";

  return (
    <CrudPage<Disciplina>
      addLabel="Adicione disciplina"
      searchPlaceholder="Pesquise pela disciplina através do nome"
      emptyTitle="Sem disciplinas por agora"
      emptyText={admin ? "As disciplinas irão aparecer quando você adiciona-las" : "As disciplinas em que você está vinculado aparecerão aqui"}
      load={() => listAll(disciplinasService.list)}
      rowKey={(d) => d.id}
      searchText={(d) => d.nome}
      columns={[
        { header: "Nome", render: (d) => d.nome },
        { header: "Carga horária", render: (d) => `${d.carga_horaria} h` },
      ]}
      canCreate={admin}
      canEdit={admin ? () => true : undefined}
      canDelete={admin ? () => true : undefined}
      deleteLabel={(d) => `a disciplina ${d.nome}`}
      onDelete={(d) => disciplinasService.remove(d.id)}
      renderForm={(f) => <DisciplinaForm {...f} />}
    />
  );
}

function DisciplinaForm({ item, done, cancel }: { item: Disciplina | null; done: (m: string) => void; cancel: () => void }) {
  const form = useForm(
    { nome: item?.nome ?? "", carga_horaria: item ? String(item.carga_horaria) : "", turma_id: "", aluno_id: "" },
    (v) => ({
      nome: !v.nome.trim() ? "Informe o nome." : undefined,
      carga_horaria: !/^\d+$/.test(v.carga_horaria) || Number(v.carga_horaria) < 1 ? "Informe as horas (número inteiro)." : undefined,
      turma_id: Boolean(v.turma_id) !== Boolean(v.aluno_id) ? "Selecione a turma e o estudante para matricular." : undefined,
    }),
  );

  return (
    <FormPanel
      title={item ? "Editar disciplina" : "Adicione disciplinas"}
      submitLabel={item ? "Salvar alterações" : "Adicionar"}
      error={form.errors.turma_id ?? form.error}
      busy={form.busy}
      onCancel={cancel}
      onSubmit={() =>
        form.submit(async (v) => {
          const body = { nome: v.nome.trim(), carga_horaria: Number(v.carga_horaria) };
          const disciplina = item ? await disciplinasService.update(item.id, body) : await disciplinasService.create(body);
          const mensagem = item ? "Disciplina atualizada." : "Disciplina cadastrada.";
          if (v.turma_id && v.aluno_id) {
            try {
              await alocacoesAlunosService.create({ disciplina_id: disciplina.id, turma_id: Number(v.turma_id), aluno_id: v.aluno_id });
            } catch (e) {
              done(`${mensagem} Matrícula não concluída. ${errorMessage(e)} Tente novamente em Editar disciplina.`);
              return;
            }
          }
          done(v.turma_id ? `${mensagem} Matrícula concluída.` : mensagem);
        })
      }
    >
      <div className="form-col">
        <Field label="Nome da disciplina" className="w-324" error={form.errors.nome}><Input {...form.bind("nome")} maxLength={255} /></Field>
        <Field label="Carga horária" className="w-324" error={form.errors.carga_horaria} hint="Em horas"><Input type="number" min={1} {...form.bind("carga_horaria")} /></Field>
        <CamposMatricula cadastro="disciplina" turma={form.values.turma_id} contraparte={form.values.aluno_id}
          onTurma={(id) => form.set("turma_id", id)} onContraparte={(id) => form.set("aluno_id", id)} />
      </div>
    </FormPanel>
  );
}
