// Tipos espelhando o contrato OpenAPI do backend (docs/openapi.json).

export type Role = "SUPER_ADMIN" | "PROFESSOR" | "ALUNO";

export interface Principal {
  sub: string; // UUID do cadastro ou "super-admin"
  role: Role;
}

export type LoginInput =
  | { cpf: string; senha: string }
  | { usuario: string; senha: string };

export interface LoginResponse {
  access_token: string;
  token_type: "Bearer";
  expires_in: number; // segundos (900)
  user: Principal;
}

export interface ChangePasswordInput {
  senha_atual: string;
  nova_senha: string;
}

export interface Page<T> {
  data: T[];
  page: number;
  limit: number;
  total: number;
}

export interface PageParams {
  page?: number; // padrão 1, máx 10000
  limit?: number; // padrão 20, máx 100
}

// ---------- Alunos ----------
export interface Aluno {
  id: string;
  nome: string;
  data_nascimento?: string; // YYYY-MM-DD (professor recebe só id e nome)
}
export interface AlunoCreate {
  nome: string;
  data_nascimento: string;
  cpf: string;
  email: string;
  senha: string;
  endereco_rua?: string;
  endereco_numero?: string;
  endereco_complemento?: string;
  endereco_bairro?: string;
  endereco_cidade?: string;
  endereco_estado?: string;
  endereco_cep?: string;
}
export type AlunoPatch = Partial<AlunoCreate>;

export interface ContatoAluno {
  id: string;
  aluno_id: string;
}
export interface ContatoAlunoInput {
  telefone?: string;
  celular?: string;
  email?: string;
}

// ---------- Professores ----------
export interface Professor {
  id: string;
  nome: string;
  formacao: string | null;
}
export interface ProfessorCreate {
  nome: string;
  cpf: string;
  email: string;
  senha: string;
  formacao?: string;
}
export type ProfessorPatch = Partial<ProfessorCreate>;

export interface ContatoProfessor {
  id: string;
  professor_id: string;
}
export interface ContatoProfessorCreate {
  professor_id: string;
  telefone?: string;
  celular?: string;
  email?: string;
}

export interface Disponibilidade {
  id: string;
  professor_id: string;
  dia_semana: string;
  hora_inicio: string; // HH:mm:ss
  hora_fim: string;
}
export type DisponibilidadeCreate = Omit<Disponibilidade, "id">;

// ---------- Turmas e disciplinas ----------
export interface Turma {
  id: number;
  nome: string;
  ano_letivo: number;
  turno: string;
  capacidade_maxima: number;
}
export type TurmaCreate = Omit<Turma, "id">;

export interface Disciplina {
  id: string;
  nome: string;
  carga_horaria: number;
}
export type DisciplinaCreate = Omit<Disciplina, "id">;

export interface AlocacaoAluno {
  id: string;
  turma_id: number;
  disciplina_id: string;
  aluno_id: string;
}
export type AlocacaoAlunoCreate = Omit<AlocacaoAluno, "id">;

export interface AlocacaoProfessor {
  id: string;
  disciplina_id: string;
  professor_id: string;
}
export type AlocacaoProfessorCreate = Omit<AlocacaoProfessor, "id">;

// ---------- Avaliações e notas ----------
export interface Avaliacao {
  id: string;
  turma_id: number;
  disciplina_id: string;
  professor_id: string;
  titulo: string;
  tipo: string;
  peso: string; // decimal em string, ex. "1.25"
  data_realizacao: string; // YYYY-MM-DD
  data_entrega_final: string; // ISO
  entrega_do_aluno?: string | null; // não vem para ALUNO
}
export interface AvaliacaoCreate {
  turma_id: number;
  disciplina_id: string;
  professor_id?: string; // obrigatório só para SUPER_ADMIN
  titulo: string;
  tipo: string;
  peso: string | number;
  data_realizacao: string;
  data_entrega_final: string;
  entrega_do_aluno?: string;
}
// turma/disciplina/professor são imutáveis após criar (409)
export type AvaliacaoPatch = Partial<
  Omit<AvaliacaoCreate, "turma_id" | "disciplina_id" | "professor_id">
>;

export interface Nota {
  id: string;
  avaliacao_id: string;
  aluno_id: string;
  valor_obtido: string;
  media_calculada: string | null; // somente leitura
}
export interface NotaCreate {
  avaliacao_id: string;
  aluno_id: string;
  valor_obtido: string | number;
}
export interface NotaPatch {
  valor_obtido: string | number;
}

// ---------- Comunicação ----------
export interface Comunicado {
  id: string;
  titulo: string;
  conteudo: string;
  publicado_em: string;
}

export interface TipoMensagem {
  id: string;
  nome: string;
  descricao: string | null;
}
export interface TipoMensagemCreate {
  nome: string;
  descricao?: string;
}
