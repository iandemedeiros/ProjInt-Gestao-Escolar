"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { CrudPage } from "@/components/CrudPage";
import { Field, FormPanel, Input, Select } from "@/components/ui";
import { fmtDate, fmtDateTime, fmtDecimal, isoToLocal, localToIso, toDecimal } from "@/lib/format";
import { avaliacoesService, disciplinasService, listAll, professoresService, turmasService } from "@/lib/services";
import type { Avaliacao, AvaliacaoCreate, AvaliacaoPatch, Disciplina, Professor, Turma } from "@/lib/types";
import { safeList, useAsync } from "@/lib/useAsync";
import { isDate, isDecimal, useForm } from "@/lib/useForm";

interface Ctx { turmas: Turma[]; disciplinas: Disciplina[]; professores: Professor[] }
type Row = Avaliacao & { _ctx: Ctx };

const TIPOS = ["Prova", "Trabalho", "Seminário", "Projeto", "Atividade", "Exercício"].map((t) => ({ value: t, label: t }));

export default function AvaliacoesPage() {
  return (
    <Suspense fallback={<div className="content loading">Carregando...</div>}>
      <Avaliacoes />
    </Suspense>
  );
}

interface Prefill { turma_id?: string; disciplina_id?: string; professor_id?: string }

function Avaliacoes() {
  const { user } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  // Atalho vindo de Turmas › "Criar avaliação": /avaliacoes?nova=1&turma=..&disciplina=..&professor=..
  const prefill: Prefill | null = params.get("nova")
    ? { turma_id: params.get("turma") ?? "", disciplina_id: params.get("disciplina") ?? "", professor_id: params.get("professor") ?? "" }
    : null;
  const limparUrl = () => { if (prefill) router.replace("/avaliacoes"); };
  const role = user!.role;
  const admin = role === "SUPER_ADMIN";

  async function load(): Promise<Row[]> {
    const [avaliacoes, turmas, disciplinas, professores] = await Promise.all([
      listAll(avaliacoesService.list),
      safeList(() => listAll(turmasService.list)),
      safeList(() => listAll(disciplinasService.list)),
      admin ? safeList(() => listAll(professoresService.list)) : Promise.resolve([]),
    ]);
    const ctx = { turmas, disciplinas, professores };
    return avaliacoes.map((a) => ({ ...a, _ctx: ctx }));
  }

  const turmaNome = (a: Row) => a._ctx.turmas.find((t) => t.id === a.turma_id)?.nome ?? `Turma ${a.turma_id}`;
  const discNome = (a: Row) => a._ctx.disciplinas.find((d) => d.id === a.disciplina_id)?.nome ?? "—";
  const canWrite = (a: Row) => admin || (role === "PROFESSOR" && a.professor_id === user!.sub);

  return (
    <CrudPage<Row>
      addLabel="Adicione avaliação"
      searchPlaceholder="Pesquise pela avaliação através do nome"
      emptyTitle="Sem avaliações por agora"
      emptyText={role === "ALUNO" ? "As avaliações das suas turmas aparecerão aqui" : "As avaliações irão aparecer quando você adiciona-las"}
      load={load}
      rowKey={(a) => a.id}
      searchText={(a) => `${a.titulo} ${a.tipo} ${turmaNome(a)} ${discNome(a)}`}
      columns={[
        { header: "Nome", render: (a) => a.titulo },
        { header: "Tipo", render: (a) => a.tipo },
        { header: "Turma", render: turmaNome },
        { header: "Disciplina", render: discNome },
        { header: "Peso", render: (a) => fmtDecimal(a.peso) },
        { header: "Realização", render: (a) => fmtDate(a.data_realizacao) },
        { header: "Entrega final", render: (a) => fmtDateTime(a.data_entrega_final) },
      ]}
      canCreate={role !== "ALUNO"}
      canEdit={role !== "ALUNO" ? canWrite : undefined}
      canDelete={admin ? () => true : undefined}
      deleteLabel={(a) => `a avaliação "${a.titulo}"`}
      onDelete={(a) => avaliacoesService.remove(a.id)}
      startWithForm={!!prefill}
      renderForm={(f) => (
        <AvaliacaoForm
          {...f}
          admin={admin}
          prefill={f.item ? null : prefill}
          done={(m) => { limparUrl(); f.done(m); }}
          cancel={() => { if (prefill) router.push("/turmas"); else f.cancel(); }}
        />
      )}
    />
  );
}

function AvaliacaoForm({
  item, done, cancel, admin, prefill,
}: { item: Row | null; done: (m: string) => void; cancel: () => void; admin: boolean; prefill: Prefill | null }) {
  const editing = !!item;
  const ctx = item?._ctx;
  const form = useForm(
    {
      turma_id: item ? String(item.turma_id) : prefill?.turma_id ?? "",
      disciplina_id: item?.disciplina_id ?? prefill?.disciplina_id ?? "",
      professor_id: item?.professor_id ?? prefill?.professor_id ?? "",
      titulo: item?.titulo ?? "",
      tipo: item?.tipo ?? "",
      peso: item ? fmtDecimal(item.peso) : "1",
      data_realizacao: item?.data_realizacao ?? "",
      data_entrega_final: isoToLocal(item?.data_entrega_final),
      entrega_do_aluno: isoToLocal(item?.entrega_do_aluno),
    },
    (v) => ({
      turma_id: !v.turma_id ? "Selecione a turma." : undefined,
      disciplina_id: !v.disciplina_id ? "Selecione a disciplina." : undefined,
      professor_id: admin && !editing && !v.professor_id ? "Selecione o professor." : undefined,
      titulo: !v.titulo.trim() ? "Informe o título." : undefined,
      tipo: !v.tipo ? "Selecione o tipo." : undefined,
      peso: !isDecimal(v.peso) || Number(toDecimal(v.peso)) <= 0 ? "Peso entre 0,01 e 999,99." : undefined,
      data_realizacao: !isDate(v.data_realizacao) ? "Informe a data." : undefined,
      data_entrega_final: !v.data_entrega_final
        ? "Informe o prazo."
        : v.data_entrega_final.slice(0, 10) < v.data_realizacao
          ? "O prazo não pode ser antes da realização."
          : undefined,
    }),
  );

  // Ao criar, as opções vêm de uma carga própria (o item ainda não existe).
  const { lists, error: listError } = useLists(ctx, admin);

  return (
    <FormPanel
      title={editing ? "Editar avaliação" : "Adicione avaliações"}
      submitLabel={editing ? "Salvar alterações" : "Adicionar"}
      error={form.error ?? listError}
      busy={form.busy}
      onCancel={cancel}
      onSubmit={() =>
        form.submit(async (v) => {
          const common = {
            titulo: v.titulo.trim(),
            tipo: v.tipo,
            peso: toDecimal(v.peso)!,
            data_realizacao: v.data_realizacao,
            data_entrega_final: localToIso(v.data_entrega_final),
            ...(v.entrega_do_aluno ? { entrega_do_aluno: localToIso(v.entrega_do_aluno) } : {}),
          };
          if (editing) {
            // turma/disciplina/professor são imutáveis no backend (409).
            await avaliacoesService.update(item.id, common as AvaliacaoPatch);
            done("Avaliação atualizada.");
          } else {
            const body: AvaliacaoCreate = {
              ...common,
              turma_id: Number(v.turma_id),
              disciplina_id: v.disciplina_id,
              // Professor: o backend usa o próprio JWT. Admin precisa informar.
              ...(admin ? { professor_id: v.professor_id } : {}),
            };
            await avaliacoesService.create(body);
            done("Avaliação cadastrada.");
          }
        })
      }
    >
      <div className="form-cols">
        <div className="form-col">
          <Field label="Título" className="w-324" error={form.errors.titulo}><Input {...form.bind("titulo")} maxLength={255} /></Field>
          <Field label="Tipo" className="w-324" error={form.errors.tipo}>
            <Select options={form.values.tipo && !TIPOS.some((t) => t.value === form.values.tipo) ? [...TIPOS, { value: form.values.tipo, label: form.values.tipo }] : TIPOS} {...form.bind("tipo")} />
          </Field>
          <Field label="Turma" className="w-324" error={form.errors.turma_id} hint={editing ? "Não pode ser alterada" : undefined}>
            <Select disabled={editing} options={lists.turmas.map((t) => ({ value: t.id, label: `${t.nome} (${t.ano_letivo} · ${t.turno})` }))} {...form.bind("turma_id")} />
          </Field>
          <Field label="Disciplina" className="w-324" error={form.errors.disciplina_id} hint={editing ? "Não pode ser alterada" : undefined}>
            <Select disabled={editing} options={lists.disciplinas.map((d) => ({ value: d.id, label: d.nome }))} {...form.bind("disciplina_id")} />
          </Field>
          {admin && (
            <Field label="Professor" className="w-324" error={form.errors.professor_id} hint={editing ? "Não pode ser alterado" : undefined}>
              <Select disabled={editing} options={lists.professores.map((p) => ({ value: p.id, label: p.nome }))} {...form.bind("professor_id")} />
            </Field>
          )}
        </div>
        <div className="form-col">
          <Field label="Peso" className="w-225" error={form.errors.peso}><Input inputMode="decimal" {...form.bind("peso")} /></Field>
          <Field label="Data de realização" className="w-225" error={form.errors.data_realizacao}><Input type="date" {...form.bind("data_realizacao")} /></Field>
          <Field label="Data Entrega Final" className="w-225" error={form.errors.data_entrega_final}><Input type="datetime-local" {...form.bind("data_entrega_final")} /></Field>
          <Field label="Entrega do Aluno" className="w-225" hint="Opcional"><Input type="datetime-local" {...form.bind("entrega_do_aluno")} /></Field>
        </div>
      </div>
    </FormPanel>
  );
}


function useLists(ctx: Ctx | undefined, admin: boolean) {
  const { data, error } = useAsync(async () => {
    if (ctx) return ctx;
    const [turmas, disciplinas, professores] = await Promise.all([
      safeList(() => listAll(turmasService.list)),
      safeList(() => listAll(disciplinasService.list)),
      admin ? safeList(() => listAll(professoresService.list)) : Promise.resolve([]),
    ]);
    return { turmas, disciplinas, professores };
  }, []);
  return { lists: data ?? { turmas: [], disciplinas: [], professores: [] }, error };
}
