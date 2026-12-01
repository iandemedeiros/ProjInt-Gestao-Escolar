"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { Alert, ConfirmDialog, Field, Select } from "@/components/ui";
import { errorMessage } from "@/lib/api";
import { shortId } from "@/lib/format";
import {
  alocacoesAlunosService, alocacoesProfessoresService, alunosService, disciplinasService,
  listAll, professoresService,
} from "@/lib/services";
import type { AlocacaoAluno, AlocacaoProfessor, Aluno, Disciplina, Professor, Turma } from "@/lib/types";
import { safeList, useAsync } from "@/lib/useAsync";

/**
 * Detalhe da turma: disciplinas da turma, professor de cada uma e alunos matriculados.
 * É aqui que o admin cria os vínculos que o backend exige para avaliações e notas:
 *  - matrícula  (/alocacoes-alunos):      aluno + turma + disciplina
 *  - alocação   (/alocacoes-professores): professor + disciplina
 * E é daqui que sai o atalho "Criar avaliação" para a turma+disciplina.
 */
export function TurmaDetalhe({ turma, onBack, iniciarMatricula = false }: { turma: Turma; onBack: () => void; iniciarMatricula?: boolean }) {
  const { user } = useAuth();
  const router = useRouter();
  const role = user!.role;
  const admin = role === "SUPER_ADMIN";

  const { data, error, loading, reload } = useAsync(async () => {
    const [matriculas, alocProf, disciplinas, alunos, professores] = await Promise.all([
      listAll(alocacoesAlunosService.list),
      role === "ALUNO" ? Promise.resolve([] as AlocacaoProfessor[]) : safeList(() => listAll(alocacoesProfessoresService.list)),
      safeList(() => listAll(disciplinasService.list)),
      role === "ALUNO" ? Promise.resolve([] as Aluno[]) : safeList(() => listAll(alunosService.list)),
      admin ? safeList(() => listAll(professoresService.list)) : Promise.resolve([] as Professor[]),
    ]);
    return { matriculas: matriculas.filter((m) => m.turma_id === turma.id), alocProf, disciplinas, alunos, professores };
  }, [turma.id]);

  const [msg, setMsg] = useState<{ kind: "success" | "error"; text: string } | null>(
    iniciarMatricula ? { kind: "success", text: "Turma cadastrada. Matricule alunos para adicionar disciplinas à turma." } : null,
  );
  const [adding, setAdding] = useState(iniciarMatricula);
  const [confirm, setConfirm] = useState<{ text: string; run: () => Promise<void> } | null>(null);
  const [busy, setBusy] = useState(false);

  const nomeAluno = (id: string) =>
    id === user!.sub ? "Você" : data?.alunos.find((a) => a.id === id)?.nome ?? shortId(id);
  const nomeProf = (id: string) =>
    id === user!.sub ? "Você" : data?.professores.find((p) => p.id === id)?.nome ?? shortId(id);

  // Agrupa as matrículas por disciplina.
  const grupos = useMemo(() => {
    if (!data) return [];
    const ids = [...new Set(data.matriculas.map((m) => m.disciplina_id))];
    return ids.map((discId) => ({
      disciplina: data.disciplinas.find((d) => d.id === discId) ?? ({ id: discId, nome: shortId(discId), carga_horaria: 0 } as Disciplina),
      matriculas: data.matriculas.filter((m) => m.disciplina_id === discId),
      professores: data.alocProf.filter((a) => a.disciplina_id === discId),
    })).sort((a, b) => a.disciplina.nome.localeCompare(b.disciplina.nome));
  }, [data]);

  const totalAlunos = new Set(data?.matriculas.map((m) => m.aluno_id)).size;

  async function run(action: () => Promise<void>, ok: string) {
    setBusy(true);
    try {
      await action();
      setMsg({ kind: "success", text: ok });
      await reload();
    } catch (e) {
      setMsg({ kind: "error", text: errorMessage(e) });
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  }

  function criarAvaliacao(discId: string, profs: AlocacaoProfessor[]) {
    const q = new URLSearchParams({ nova: "1", turma: String(turma.id), disciplina: discId });
    if (profs.length === 1) q.set("professor", profs[0].professor_id);
    router.push(`/avaliacoes?${q}`);
  }

  return (
    <div className="content">
      <button className="btn-link back-link" onClick={onBack}>‹ Voltar para turmas</button>
      <div className="detail-head">
        <div>
          <h1 className="form-title" style={{ margin: 0 }}>Turma {turma.nome}</h1>
          <p className="detail-sub">
            {turma.ano_letivo} · {turma.turno} · {totalAlunos}/{turma.capacidade_maxima} estudantes
          </p>
        </div>
        {admin && !adding && (
          <button className="btn btn-primary" onClick={() => { setMsg(null); setAdding(true); }}>Matricular estudantes</button>
        )}
      </div>

      {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}

      {adding && data && (
        <MatricularForm
          turma={turma}
          disciplinas={data.disciplinas}
          alunos={data.alunos}
          matriculas={data.matriculas}
          onCancel={() => setAdding(false)}
          onDone={(text, kind) => { setAdding(false); setMsg({ kind, text }); void reload(); }}
        />
      )}

      {loading ? (
        <div className="loading">Carregando...</div>
      ) : error ? (
        <Alert>{error}</Alert>
      ) : grupos.length === 0 ? (
        <div className="empty" style={{ minHeight: 220 }}>
          <h2>Nenhuma disciplina nesta turma</h2>
          <p>{admin ? "Clique em “Matricular estudantes” e escolha a disciplina para começar." : "Ainda não há matrículas visíveis para você nesta turma."}</p>
        </div>
      ) : (
        grupos.map((g) => {
          const souProfDaDisc = g.professores.some((p) => p.professor_id === user!.sub);
          const podeAvaliar = admin || (role === "PROFESSOR" && souProfDaDisc);
          return (
            <section key={g.disciplina.id} className="disc-card">
              <header className="disc-head">
                <div>
                  <h2 className="disc-title">{g.disciplina.nome}</h2>
                  {g.disciplina.carga_horaria > 0 && <span className="detail-sub">{g.disciplina.carga_horaria} h</span>}
                </div>
                {podeAvaliar && (
                  <button
                    className="btn btn-primary"
                    disabled={admin && g.professores.length === 0}
                    title={admin && g.professores.length === 0 ? "Aloque um professor nesta disciplina primeiro" : undefined}
                    onClick={() => criarAvaliacao(g.disciplina.id, g.professores)}
                  >
                    Criar avaliação
                  </button>
                )}
              </header>

              {/* Aluno não pode listar /alocacoes-professores (403), então a linha fica oculta. */}
              {role !== "ALUNO" && <div className="disc-row">
                <strong>Professor:</strong>
                {g.professores.length === 0 ? (
                  <span className="muted-text">nenhum alocado{admin ? " — necessário para criar avaliações" : ""}</span>
                ) : (
                  g.professores.map((p) => (
                    <span key={p.id} className="chip">
                      {nomeProf(p.professor_id)}
                      {admin && (
                        <button className="chip-x" aria-label="Remover professor" onClick={() => setConfirm({
                          text: `Remover ${nomeProf(p.professor_id)} da disciplina ${g.disciplina.nome}? Isso vale para todas as turmas.`,
                          run: () => run(() => alocacoesProfessoresService.remove(p.id), "Professor removido da disciplina."),
                        })}>×</button>
                      )}
                    </span>
                  ))
                )}
                {admin && data && (
                  <AlocarProfessor
                    professores={data.professores.filter((p) => !g.professores.some((a) => a.professor_id === p.id))}
                    busy={busy}
                    onPick={(profId) => run(
                      () => alocacoesProfessoresService.create({ professor_id: profId, disciplina_id: g.disciplina.id }).then(() => undefined),
                      "Professor alocado na disciplina.",
                    )}
                  />
                )}
              </div>}

              <table className="table">
                <thead><tr><th>Estudante</th>{admin && <th aria-label="Ações" />}</tr></thead>
                <tbody>
                  {g.matriculas.map((m: AlocacaoAluno) => (
                    <tr key={m.id}>
                      <td>{nomeAluno(m.aluno_id)}</td>
                      {admin && (
                        <td className="actions">
                          <button className="btn-link danger" onClick={() => setConfirm({
                            text: `Cancelar a matrícula de ${nomeAluno(m.aluno_id)} em ${g.disciplina.nome}?`,
                            run: () => run(() => alocacoesAlunosService.remove(m.id), "Matrícula cancelada."),
                          })}>Remover</button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          );
        })
      )}

      {confirm && (
        <ConfirmDialog
          title="Confirmar"
          text={confirm.text}
          confirmLabel="Remover"
          busy={busy}
          onConfirm={() => void confirm.run()}
          onCancel={() => setConfirm(null)}
        />
      )}
    </div>
  );
}

function AlocarProfessor({ professores, busy, onPick }: { professores: Professor[]; busy: boolean; onPick: (id: string) => void }) {
  const [value, setValue] = useState("");
  if (professores.length === 0) return null;
  return (
    <span className="inline-pick">
      <Select
        aria-label="Alocar professor"
        placeholder="+ Alocar professor"
        value={value}
        disabled={busy}
        options={professores.map((p) => ({ value: p.id, label: p.nome }))}
        onChange={(e) => { setValue(""); if (e.target.value) onPick(e.target.value); }}
      />
    </span>
  );
}

function MatricularForm({
  turma, disciplinas, alunos, matriculas, onCancel, onDone,
}: {
  turma: Turma; disciplinas: Disciplina[]; alunos: Aluno[]; matriculas: AlocacaoAluno[];
  onCancel: () => void; onDone: (text: string, kind: "success" | "error") => void;
}) {
  const [disc, setDisc] = useState("");
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const jaMatriculados = new Set(matriculas.filter((m) => m.disciplina_id === disc).map((m) => m.aluno_id));
  const disponiveis = alunos.filter((a) => !jaMatriculados.has(a.id)).sort((a, b) => a.nome.localeCompare(b.nome));

  function toggle(id: string) {
    const s = new Set(sel);
    if (s.has(id)) s.delete(id); else s.add(id);
    setSel(s);
  }

  async function salvar() {
    if (!disc) return setError("Selecione a disciplina.");
    if (sel.size === 0) return setError("Selecione ao menos um estudante.");
    setBusy(true);
    setError(null);
    let ok = 0;
    const falhas: string[] = [];
    for (const alunoId of sel) {
      try {
        await alocacoesAlunosService.create({ aluno_id: alunoId, turma_id: turma.id, disciplina_id: disc });
        ok++;
      } catch (e) {
        falhas.push(`${alunos.find((a) => a.id === alunoId)?.nome ?? alunoId}: ${errorMessage(e)}`);
      }
    }
    setBusy(false);
    if (falhas.length) onDone(`${ok} matriculado(s). Falharam: ${falhas.join(" · ")}`, "error");
    else onDone(`${ok} estudante(s) matriculado(s).`, "success");
  }

  return (
    <div className="matricular">
      <h2 className="disc-title">Matricular estudantes na turma {turma.nome}</h2>
      <Alert>{error}</Alert>
      <Field label="Disciplina" className="w-324">
        <Select value={disc} onChange={(e) => { setDisc(e.target.value); setSel(new Set()); }}
          options={disciplinas.map((d) => ({ value: d.id, label: d.nome }))} />
      </Field>
      {disc && (
        <div className="check-list">
          {disponiveis.length === 0 ? (
            <span className="muted-text">Todos os estudantes já estão matriculados nesta disciplina.</span>
          ) : (
            disponiveis.map((a) => (
              <label key={a.id} className="check">
                <input type="checkbox" checked={sel.has(a.id)} onChange={() => toggle(a.id)} /> {a.nome}
              </label>
            ))
          )}
        </div>
      )}
      <div className="form-footer" style={{ marginTop: 20 }}>
        <button className="btn btn-secondary" disabled={busy} onClick={() => void salvar()}>
          {busy ? "Salvando..." : `Matricular${sel.size ? ` (${sel.size})` : ""}`}
        </button>
        <button className="btn btn-ghost" disabled={busy} onClick={onCancel}>Cancelar</button>
      </div>
    </div>
  );
}
