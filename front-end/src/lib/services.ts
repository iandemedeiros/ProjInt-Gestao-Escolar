import { request } from "./api";
import type * as T from "./types";

// ---------- Autenticação ----------
export const authService = {
  login: (input: T.LoginInput) =>
    request<T.LoginResponse>("/auth/login", { method: "POST", body: input, auth: false }),
  me: (token?: string) => request<T.Principal>("/auth/me", { token }),
  changePassword: (input: T.ChangePasswordInput) =>
    request<{ message: string }>("/auth/change-password", { method: "POST", body: input, noRedirectOn401: true }),
  health: () => request<{ service: string; status: string }>("/health", { auth: false }),
};

// ---------- CRUD genérico (GET lista, GET id, POST, PATCH, DELETE) ----------
function crud<Item, Create, Patch = Partial<Create>, Id extends string | number = string>(path: string) {
  return {
    list: (p: T.PageParams = {}) =>
      request<T.Page<Item>>(path, { query: { page: p.page, limit: p.limit } }),
    get: (id: Id) => request<Item>(`${path}/${encodeURIComponent(String(id))}`),
    create: (body: Create) => request<Item>(path, { method: "POST", body }),
    update: (id: Id, body: Patch) =>
      request<Item>(`${path}/${encodeURIComponent(String(id))}`, { method: "PATCH", body }),
    remove: (id: Id) =>
      request<void>(`${path}/${encodeURIComponent(String(id))}`, { method: "DELETE" }),
  };
}

/** Busca todas as páginas (limit 100) — útil para preencher selects. */
export async function listAll<Item>(
  list: (p: T.PageParams) => Promise<T.Page<Item>>,
  maxPages = 20,
): Promise<Item[]> {
  const items: Item[] = [];
  for (let page = 1; page <= maxPages; page++) {
    const r = await list({ page, limit: 100 });
    items.push(...r.data);
    if (items.length >= r.total || r.data.length === 0) break;
  }
  return items;
}

export const alunosService = {
  ...crud<T.Aluno, T.AlunoCreate, T.AlunoPatch>("/alunos"),
  contatos: {
    list: (alunoId: string, p: T.PageParams = {}) =>
      request<T.Page<T.ContatoAluno>>(`/alunos/${alunoId}/contatos`, {
        query: { page: p.page, limit: p.limit },
      }),
    create: (alunoId: string, body: T.ContatoAlunoInput) =>
      request<T.ContatoAluno>(`/alunos/${alunoId}/contatos`, { method: "POST", body }),
    update: (alunoId: string, contatoId: string, body: T.ContatoAlunoInput) =>
      request<T.ContatoAluno>(`/alunos/${alunoId}/contatos/${contatoId}`, { method: "PATCH", body }),
    remove: (alunoId: string, contatoId: string) =>
      request<void>(`/alunos/${alunoId}/contatos/${contatoId}`, { method: "DELETE" }),
  },
};

export const professoresService = crud<T.Professor, T.ProfessorCreate, T.ProfessorPatch>("/professores");
export const contatosProfessoresService = crud<T.ContatoProfessor, T.ContatoProfessorCreate>("/contatos-professores");
export const disponibilidadesService = crud<T.Disponibilidade, T.DisponibilidadeCreate>("/disponibilidades-professores");
export const turmasService = crud<T.Turma, T.TurmaCreate, Partial<T.TurmaCreate>, number>("/turmas");
export const disciplinasService = crud<T.Disciplina, T.DisciplinaCreate>("/disciplinas");
export const alocacoesAlunosService = crud<T.AlocacaoAluno, T.AlocacaoAlunoCreate>("/alocacoes-alunos");
export const alocacoesProfessoresService = crud<T.AlocacaoProfessor, T.AlocacaoProfessorCreate>("/alocacoes-professores");
export const avaliacoesService = crud<T.Avaliacao, T.AvaliacaoCreate, T.AvaliacaoPatch>("/avaliacoes");
export const notasService = crud<T.Nota, T.NotaCreate, T.NotaPatch>("/notas");
export const tiposMensagemService = crud<T.TipoMensagem, T.TipoMensagemCreate>("/tipos-mensagem");
export const comunicadosService = {
  list: () => request<T.Comunicado[]>("/comunicados"),
  publish: (body: Pick<T.Comunicado, "titulo" | "conteudo">) =>
    request<T.Comunicado>("/comunicados", { method: "POST", body }),
};
// /mensagens está bloqueado no backend (403 para todos) — não há serviço de mensagens.
