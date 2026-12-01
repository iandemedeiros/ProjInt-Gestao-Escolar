"use client";

import { useMemo } from "react";
import { useAuth } from "@/components/AuthProvider";
import { CrudPage } from "@/components/CrudPage";
import { Field, FormPanel, Input, Select } from "@/components/ui";
import { fmtDecimal, shortId, toDecimal } from "@/lib/format";
import { alocacoesAlunosService, alunosService, avaliacoesService, listAll, notasService } from "@/lib/services";
import type { AlocacaoAluno, Aluno, Avaliacao, Nota } from "@/lib/types";
import { safeList, useAsync } from "@/lib/useAsync";
import { isDecimal, useForm } from "@/lib/useForm";

interface Ctx { avaliacoes: Avaliacao[]; alunos: Aluno[]; alocacoes: AlocacaoAluno[] }
type Row = Nota & { _ctx: Ctx };

async function loadCtx(isAluno: boolean): Promise<Ctx> {
  const [avaliacoes, alunos, alocacoes] = await Promise.all([
    safeList(() => listAll(avaliacoesService.list)),
    isAluno ? Promise.resolve([]) : safeList(() => listAll(alunosService.list)), // aluno não pode listar alunos
    isAluno ? Promise.resolve([]) : safeList(() => listAll(alocacoesAlunosService.list)),
  ]);
  return { avaliacoes, alunos, alocacoes };
}

export default function NotasPage() {
  const { user } = useAuth();
  const role = user!.role;
  const isAluno = role === "ALUNO";

  async function load(): Promise<Row[]> {
    const [notas, ctx] = await Promise.all([listAll(notasService.list), loadCtx(isAluno)]);
    return notas.map((n) => ({ ...n, _ctx: ctx }));
  }

  const avaliacao = (n: Row) => n._ctx.avaliacoes.find((a) => a.id === n.avaliacao_id)?.titulo ?? shortId(n.avaliacao_id);
  const aluno = (n: Row) =>
    isAluno ? "Você" : n._ctx.alunos.find((a) => a.id === n.aluno_id)?.nome ?? shortId(n.aluno_id);

  return (
    <CrudPage<Row>
      addLabel="Adicione notas"
      searchPlaceholder={isAluno ? "Pesquise pela avaliação" : "Pesquise pelo estudante ou avaliação"}
      emptyTitle="Sem notas por agora"
      emptyText={isAluno ? "Suas notas aparecerão aqui quando forem lançadas" : "As notas irão aparecer quando você adiciona-las"}
      load={load}
      rowKey={(n) => n.id}
      searchText={(n) => `${avaliacao(n)} ${aluno(n)}`}
      columns={[
        { header: "Avaliação", render: avaliacao },
        ...(isAluno ? [] : [{ header: "Estudante", render: aluno }]),
        { header: "Valor obtido", render: (n) => fmtDecimal(n.valor_obtido) },
        { header: "Média calculada", render: (n) => fmtDecimal(n.media_calculada) },
      ]}
      canCreate={!isAluno}
      canEdit={!isAluno ? () => true : undefined}
      canDelete={role === "SUPER_ADMIN" ? () => true : undefined}
      deleteLabel={(n) => `a nota de ${aluno(n)} em "${avaliacao(n)}"`}
      onDelete={(n) => notasService.remove(n.id)}
      renderForm={(f) => <NotaForm {...f} />}
    />
  );
}

function NotaForm({ item, done, cancel }: { item: Row | null; done: (m: string) => void; cancel: () => void }) {
  const editing = !!item;
  const { data: ctx, error: contextError } = useAsync(async () => item?._ctx ?? loadCtx(false), []);
  const form = useForm(
    { avaliacao_id: item?.avaliacao_id ?? "", aluno_id: item?.aluno_id ?? "", valor_obtido: item ? fmtDecimal(item.valor_obtido) : "" },
    (v) => ({
      avaliacao_id: !v.avaliacao_id ? "Selecione a avaliação." : undefined,
      aluno_id: !v.aluno_id ? "Selecione o estudante." : undefined,
      valor_obtido: !isDecimal(v.valor_obtido) ? "Valor entre 0 e 999,99 (até 2 casas)." : undefined,
    }),
  );

  // Só mostra estudantes matriculados na turma+disciplina da avaliação escolhida.
  const alunosOpts = useMemo(() => {
    if (!ctx) return [];
    const av = ctx.avaliacoes.find((a) => a.id === form.values.avaliacao_id);
    if (!av && !item) return [];
    const ids = new Set(av ? ctx.alocacoes.filter((m) => m.turma_id === av.turma_id && m.disciplina_id === av.disciplina_id).map((m) => m.aluno_id) : []);
    return ctx.alunos.filter((a) => ids.has(a.id) || a.id === item?.aluno_id).map((a) => ({ value: a.id, label: a.nome }));
  }, [ctx, form.values.avaliacao_id, item]);

  return (
    <FormPanel
      title={editing ? "Editar nota" : "Adicione notas"}
      submitLabel={editing ? "Salvar alterações" : "Adicionar"}
      error={form.error ?? contextError}
      busy={form.busy}
      onCancel={cancel}
      onSubmit={() =>
        form.submit(async (v) => {
          const valor = toDecimal(v.valor_obtido)!;
          if (editing) {
            // Aluno e avaliação de uma nota são imutáveis.
            await notasService.update(item.id, { valor_obtido: valor });
            done("Nota atualizada.");
          } else {
            await notasService.create({ avaliacao_id: v.avaliacao_id, aluno_id: v.aluno_id, valor_obtido: valor });
            done("Nota lançada.");
          }
        })
      }
    >
      <div className="form-col">
        <Field label="Avaliação" className="w-324" error={form.errors.avaliacao_id}>
          <Select
            disabled={editing}
            options={(ctx?.avaliacoes ?? []).map((a) => ({ value: a.id, label: `${a.titulo} (${a.tipo})` }))}
            {...form.bind("avaliacao_id")}
            onChange={(event) => {
              form.set("avaliacao_id", event.target.value);
              form.set("aluno_id", "");
            }}
          />
        </Field>
        <Field label="Aluno" className="w-324" error={form.errors.aluno_id} hint={!editing && !form.values.avaliacao_id ? "Escolha a avaliação primeiro" : undefined}>
          <Select disabled={editing || !form.values.avaliacao_id} options={alunosOpts} {...form.bind("aluno_id")} />
        </Field>
        <Field label="Valor Obtido" className="w-324" error={form.errors.valor_obtido}>
          <Input inputMode="decimal" placeholder="Ex.: 8,5" {...form.bind("valor_obtido")} />
        </Field>
      </div>
    </FormPanel>
  );
}
