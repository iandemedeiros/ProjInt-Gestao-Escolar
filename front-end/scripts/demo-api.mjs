// API DE DEMONSTRAÇÃO — só para ver o front sem o backend.
// Imita o contrato do API Gateway (docs/openapi.json) com dados em memória.
// Tudo some ao parar o comando. NÃO é o backend real e não aplica todas as regras dele.
import http from "node:http";
import { randomUUID } from "node:crypto";

const id = () => randomUUID();
const PROF_ID = id(), PROF2_ID = id(), ALUNO_ID = id(), DISC_ID = id(), DISC2_ID = id();
const alunos = [
  { id: ALUNO_ID, nome: "Ana Souza", data_nascimento: "2004-05-10" },
  ...["Bruno Lima", "Carlos Pereira", "Daniela Rocha", "Eduardo Martins", "Fernanda Alves", "Gabriel Costa"]
    .map((nome, i) => ({ id: id(), nome, data_nascimento: `200${i % 6}-0${(i % 9) + 1}-1${i}` })),
];
const db = {
  alunos,
  professores: [
    { id: PROF_ID, nome: "Carla Mendes", formacao: "Mestrado" },
    { id: PROF2_ID, nome: "Ricardo Nunes", formacao: "Doutorado" },
  ],
  "contatos-professores": [], "disponibilidades-professores": [],
  turmas: [
    { id: 1, nome: "2026.1N", ano_letivo: 2026, turno: "Noite", capacidade_maxima: 30 },
    { id: 2, nome: "2026.1M", ano_letivo: 2026, turno: "Manhã", capacidade_maxima: 20 },
  ],
  disciplinas: [
    { id: DISC_ID, nome: "Programação Web", carga_horaria: 80 },
    { id: DISC2_ID, nome: "Banco de Dados", carga_horaria: 60 },
  ],
  "alocacoes-alunos": alunos.slice(0, 5).map((a) => ({ id: id(), turma_id: 1, disciplina_id: DISC_ID, aluno_id: a.id })),
  "alocacoes-professores": [
    { id: id(), disciplina_id: DISC_ID, professor_id: PROF_ID },
    { id: id(), disciplina_id: DISC2_ID, professor_id: PROF2_ID },
  ],
  avaliacoes: [], notas: [], "tipos-mensagem": [{ id: id(), nome: "Aviso", descricao: "Comunicados gerais" }],
};
const AV_ID = id();
db.avaliacoes.push({ id: AV_ID, turma_id: 1, disciplina_id: DISC_ID, professor_id: PROF_ID, titulo: "Prova 1", tipo: "Prova", peso: "1.00", data_realizacao: "2026-11-20", data_entrega_final: "2026-11-20T22:00:00.000Z", entrega_do_aluno: null });
db.notas.push({ id: id(), avaliacao_id: AV_ID, aluno_id: ALUNO_ID, valor_obtido: "8.50", media_calculada: null });
const SENHA = "12345678";
let turmaSeq = 2;
const send = (res, code, body) => { res.writeHead(code, { "Content-Type": "application/json" }); res.end(body === undefined ? "" : JSON.stringify(body)); };
const who = (req) => { const t = (req.headers.authorization || "").replace("Bearer ", ""); const [role, sub] = t.split("|"); return role ? { role, sub } : null; };

// Filtros por perfil, imitando as regras do backend (professor: disciplinas alocadas; aluno: matrículas).
function scope(resName, list, u) {
  const mats = db["alocacoes-alunos"];
  const profDiscs = db["alocacoes-professores"].filter((a) => a.professor_id === u.sub).map((a) => a.disciplina_id);
  const myMats = u.role === "ALUNO" ? mats.filter((m) => m.aluno_id === u.sub) : mats.filter((m) => profDiscs.includes(m.disciplina_id));
  const ctx = (t, d) => myMats.some((m) => m.turma_id === t && m.disciplina_id === d);
  switch (resName) {
    case "turmas": return list.filter((t) => myMats.some((m) => m.turma_id === t.id));
    case "disciplinas": return list.filter((d) => myMats.some((m) => m.disciplina_id === d.id) || profDiscs.includes(d.id));
    case "alocacoes-alunos": return myMats;
    case "alocacoes-professores": return u.role === "ALUNO" ? null : list.filter((a) => a.professor_id === u.sub);
    case "avaliacoes": return list.filter((a) => ctx(a.turma_id, a.disciplina_id) && (u.role === "ALUNO" || a.professor_id === u.sub));
    case "notas": return list.filter((n) => {
      const a = db.avaliacoes.find((x) => x.id === n.avaliacao_id);
      return a && (u.role === "ALUNO" ? n.aluno_id === u.sub : a.professor_id === u.sub);
    });
    case "alunos": return list.filter((a) => myMats.some((m) => m.aluno_id === a.id));
    case "tipos-mensagem": return null;
    default: return list;
  }
}

const comunicados = [];

http.createServer(async (req, res) => {
  let raw = ""; for await (const c of req) raw += c;
  const body = raw ? JSON.parse(raw) : undefined;
  const url = new URL(req.url, "http://x");
  const parts = url.pathname.split("/").filter(Boolean);
  if (url.pathname === "/health") return send(res, 200, { service: "api-gateway", status: "ok" });
  if (url.pathname === "/auth/login") {
    if (body.usuario === "admin" && body.senha === SENHA) return send(res, 200, { access_token: "SUPER_ADMIN|super-admin", token_type: "Bearer", expires_in: 900, user: { sub: "super-admin", role: "SUPER_ADMIN" } });
    if (body.cpf === "22222222222" && body.senha === SENHA) return send(res, 200, { access_token: `PROFESSOR|${PROF_ID}`, token_type: "Bearer", expires_in: 900, user: { sub: PROF_ID, role: "PROFESSOR" } });
    if (body.cpf === "11111111111" && body.senha === SENHA) return send(res, 200, { access_token: `ALUNO|${ALUNO_ID}`, token_type: "Bearer", expires_in: 900, user: { sub: ALUNO_ID, role: "ALUNO" } });
    return send(res, 401, { statusCode: 401, message: "Credenciais invalidas." });
  }
  const u = who(req);
  if (!u) return send(res, 401, { statusCode: 401, message: "Nao autenticado." });
  if (url.pathname === "/auth/me") return send(res, 200, u);
  if (url.pathname === "/comunicados") {
    if (req.method === "GET") return send(res, 200, comunicados);
    if (req.method !== "POST") return send(res, 405, { statusCode: 405 });
    if (u.role !== "SUPER_ADMIN") return send(res, 403, { statusCode: 403 });
    const titulo = typeof body?.titulo === "string" ? body.titulo.trim() : "";
    const conteudo = typeof body?.conteudo === "string" ? body.conteudo.trim() : "";
    if (!titulo || titulo.length > 120 || !conteudo || conteudo.length > 2000) return send(res, 400, { statusCode: 400 });
    const item = { id: randomUUID(), titulo, conteudo, publicado_em: new Date().toISOString() };
    comunicados.unshift(item);
    return send(res, 201, item);
  }
  if (url.pathname === "/auth/change-password") return body.senha_atual === SENHA ? send(res, 200, { message: "Senha atualizada." }) : send(res, 401, { statusCode: 401, message: "Credenciais invalidas." });
  const [resName, id] = parts;
  if (resName === "mensagens") return send(res, 403, { statusCode: 403, message: "Forbidden resource" });
  const list = db[resName];
  if (!list) return send(res, 404, { statusCode: 404, message: "Not found" });
  const admin = u.role === "SUPER_ADMIN";
  if (req.method !== "GET" && !admin && !(u.role === "PROFESSOR" && ["avaliacoes", "notas"].includes(resName) && req.method !== "DELETE")) return send(res, 403, { statusCode: 403, message: "Forbidden resource" });
  if (req.method === "GET" && !id) {
    if (u.role === "ALUNO" && ["alunos", "professores"].includes(resName)) return send(res, 403, { statusCode: 403, message: "Forbidden resource" });
    if (u.role === "PROFESSOR" && resName === "professores") return send(res, 403, { statusCode: 403, message: "Forbidden resource" });
    let data = list;
    if (u.role !== "SUPER_ADMIN") data = scope(resName, list, u);
    if (data === null) return send(res, 403, { statusCode: 403, message: "Forbidden resource" });
    if (u.role === "PROFESSOR" && resName === "alunos") data = data.map(({ id, nome }) => ({ id, nome }));
    const page = Number(url.searchParams.get("page") || 1), limit = Number(url.searchParams.get("limit") || 20);
    return send(res, 200, { data: data.slice((page - 1) * limit, page * limit), page, limit, total: data.length });
  }
  const idx = list.findIndex((x) => String(x.id) === id);
  if (req.method === "GET") return idx < 0 ? send(res, 404, { statusCode: 404, message: "Nao encontrado." }) : send(res, 200, list[idx]);
  if (req.method === "POST") {
    if (resName === "alunos") { const { nome, data_nascimento } = body; const a = { id: randomUUID(), nome, data_nascimento }; list.push(a); return send(res, 201, a); }
    if (resName === "professores") { const p = { id: randomUUID(), nome: body.nome, formacao: body.formacao ?? null }; list.push(p); return send(res, 201, p); }
    const item = { ...body, id: resName === "turmas" ? turmaSeq++ : randomUUID() };
    if (resName === "avaliacoes") { item.professor_id ??= u.sub; item.peso = Number(item.peso).toFixed(2); item.entrega_do_aluno ??= null; }
    if (resName === "notas") { item.valor_obtido = Number(item.valor_obtido).toFixed(2); item.media_calculada = null; }
    if (resName === "tipos-mensagem") item.descricao ??= null;
    list.push(item); return send(res, 201, item);
  }
  if (idx < 0) return send(res, 404, { statusCode: 404, message: "Nao encontrado." });
  if (req.method === "PATCH") { Object.assign(list[idx], body); if (body.valor_obtido) list[idx].valor_obtido = Number(body.valor_obtido).toFixed(2); return send(res, 200, list[idx]); }
  if (req.method === "DELETE") { list.splice(idx, 1); return send(res, 204); }
}).listen(Number(process.env.DEMO_API_PORT ?? 3100));
