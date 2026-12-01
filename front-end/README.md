# Gestão Escolar — Frontend (Next.js)

Frontend do sistema de gestão escolar do Senac RJ, feito a partir do Figma
"Projeto Gestão Escolar" e integrado ao backend NestJS
([iandemedeiros/Gestao-Escolar](https://github.com/iandemedeiros/Gestao-Escolar)).

## Ver o front sem o backend (modo demonstração)

```bash
npm install
npm run demo
```

Abra **http://localhost:4000**. Esse comando sobe uma API falsa, com dados de exemplo em memória,
que imita o contrato do Gateway. Serve só para navegar pelas telas: os dados somem ao parar o
comando, e ela não aplica todas as regras do backend real.

| Perfil | Login | Senha |
|---|---|---|
| Admin | "Entrar como admin" → `admin` | `12345678` |
| Professor | CPF `222.222.222-22` | `12345678` |
| Aluno | CPF `111.111.111-11` | `12345678` |

## Como rodar com o backend real

1. **Suba o backend** (na pasta do back), como descrito em `docs/FRONTEND_INTEGRATION.md`:
   o Gateway na porta **3000** e os 5 serviços (3001–3005).
2. **No frontend:**

```bash
npm install
cp .env.example .env.local   # só precisa mudar se o Gateway não estiver em localhost:3000
npm run dev
```

3. Abra **http://localhost:4000**.

> O front roda na porta **4000** porque a 3000 é do Gateway.
> Todas as chamadas vão para `/api/...` no próprio front, e o Next repassa para o Gateway
> (configurado em `next.config.ts`). Por isso **não é preciso configurar CORS**
> (`FRONTEND_ORIGINS`) no backend.

Para produção: `npm run build` e depois `npm start`. A variável `API_URL` é lida no build.

## Login

| Perfil | Como entra |
|---|---|
| Aluno / Professor | CPF + senha (o backend descobre o perfil sozinho) |
| Administrador | clique em **"Entrar como admin"** → usuário (`SUPER_ADMIN_USERNAME`) + senha |

O token dura 15 minutos e o back não tem refresh token. Quando ele expira, o front volta
para o login com o aviso "Sua sessão expirou".

## O que cada perfil vê

| Tela | Admin | Professor | Aluno |
|---|---|---|---|
| Painel principal | ✅ | ✅ | ✅ |
| Professores | CRUD | — | — |
| Turmas (com disciplinas e matrículas) | CRUD + matricula/aloca | leitura + "Criar avaliação" | leitura |
| Disciplinas | CRUD | leitura | leitura |
| Estudantes | CRUD | leitura (id e nome) | — |
| Avaliações | CRUD | cria/edita as próprias | leitura |
| Notas | CRUD | lança/edita | só as próprias |
| Comunicação | publica e lê comunicados, gerencia tipos de mensagem | lê comunicados | lê comunicados |
| Minha conta (trocar senha) | — | ✅ | ✅ |

O menu esconde o que o perfil não pode usar, mas quem garante as permissões é sempre o backend.

## Estrutura

```
src/
  app/
    login/                 tela de login (Figma)
    (app)/layout.tsx       sidebar + topo; protege as rotas por perfil
    (app)/painel, professores, turmas, estudantes, disciplinas,
          avaliacoes, notas, comunicacao, conta
    (app)/turmas/TurmaDetalhe.tsx   disciplinas, professor e matrículas de cada turma
  components/
    AuthProvider.tsx       sessão, login/logout, expiração do token
    CrudPage.tsx           padrão do Figma: botão "Adicione…", busca, tabela, estado vazio
    Sidebar.tsx, ui.tsx, icons.tsx
  lib/
    api.ts                 fetch com Bearer + tratamento de erros (400/401/403/404/409/429/503)
    services.ts            um serviço para cada recurso da API
    types.ts               tipos iguais aos schemas do openapi.json
```

## Imagens

- `public/logo-senac.png`: logo da sidebar.
- `public/empty-state.png`: ilustração do koala nas listas vazias.

## Diferenças em relação ao Figma (por causa do backend)

- **Login por CPF**, não por e-mail: é o que a API aceita. O link "Cadastre-se" e as telas de
  "Inscrição" ficaram de fora porque o backend não tem autocadastro (a conta admin é
  configurada por variável de ambiente).
- **Professores:** a API devolve só `nome` e `formacao`, então a tabela não mostra e-mail,
  contato nem "Admin". O campo "Admin?" do formulário foi removido porque a API rejeita esse campo.
  O CPF foi adicionado ao formulário porque é obrigatório. O "Número de contato" é salvo em
  `/contatos-professores`.
- **Estudantes:** a API não devolve e-mail, CPF nem turma, então a tabela mostra Nome, ID e
  Data de nascimento.
- **Detalhe da turma (botão "Disciplinas e matrículas" em Turmas):** essa tela não existe no
  Figma. Nela o admin matricula estudantes (turma + disciplina, vários de uma vez) e aloca o
  professor de cada disciplina. Sem esses vínculos o backend não libera avaliações e notas.
  Cada disciplina tem o botão **"Criar avaliação"**, que abre o formulário de avaliação com
  turma, disciplina e professor já preenchidos. A alocação de professor vale para a disciplina
  em todas as turmas, porque é assim que o backend guarda essa informação.
- **Comunicação:** o mural carrega os comunicados publicados pelo administrador. Todos os perfis
  autenticados podem ler o mural. A publicação e a gestão dos tipos de mensagem são administrativas.
- **Busca:** a API não tem filtros, então a busca é feita no navegador sobre a lista carregada.
