"use client";

import { useAuth } from "@/components/AuthProvider";
import { CrudPage } from "@/components/CrudPage";
import { CamposMatricula } from "@/components/CamposMatricula";
import { errorMessage } from "@/lib/api";
import { Field, FormPanel, Input, Select } from "@/components/ui";
import { fmtDate, maskCpf, onlyDigits, shortId } from "@/lib/format";
import { alocacoesAlunosService, alunosService, listAll } from "@/lib/services";
import type { Aluno, AlunoCreate } from "@/lib/types";
import { isDate, isEmail, useForm } from "@/lib/useForm";

const UFS = "AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO"
  .split(" ")
  .map((u) => ({ value: u, label: u }));

export default function EstudantesPage() {
  const { user } = useAuth();
  const admin = user!.role === "SUPER_ADMIN";

  return (
    <CrudPage<Aluno>
      addLabel="Adicionar estudante"
      searchPlaceholder="Procure o estudante pelo nome"
      emptyTitle="Sem estudantes por agora"
      emptyText={admin ? "Os estudantes irão aparecer quando você adiciona-los" : "Os estudantes das suas turmas aparecerão aqui"}
      load={() => listAll(alunosService.list)}
      rowKey={(a) => a.id}
      searchText={(a) => `${a.nome} ${a.id}`}
      columns={[
        { header: "Nome", render: (a) => a.nome },
        { header: "ID Estudante", render: (a) => <span title={a.id}>{shortId(a.id)}</span> },
        // Professor recebe só id e nome (regra do backend).
        ...(admin ? [{ header: "Data de nascimento", render: (a: Aluno) => fmtDate(a.data_nascimento) }] : []),
      ]}
      canCreate={admin}
      canEdit={admin ? () => true : undefined}
      canDelete={admin ? () => true : undefined}
      deleteLabel={(a) => `o estudante ${a.nome}`}
      onDelete={(a) => alunosService.remove(a.id)}
      renderForm={(f) => <AlunoForm {...f} />}
    />
  );
}

const today = () => new Date().toISOString().slice(0, 10);

function AlunoForm({ item, done, cancel }: { item: Aluno | null; done: (m: string) => void; cancel: () => void }) {
  const editing = !!item;
  const opt = (cond: boolean) => !editing || cond; // na edição, campo vazio = não alterar
  const form = useForm(
    {
      nome: item?.nome ?? "", data_nascimento: item?.data_nascimento ?? "", cpf: "", email: "", senha: "",
      endereco_cep: "", endereco_estado: "", endereco_cidade: "", endereco_bairro: "",
      endereco_rua: "", endereco_numero: "", endereco_complemento: "",
      turma_id: "", disciplina_id: "",
    },
    (v) => ({
      nome: !v.nome.trim() ? "Informe o nome." : undefined,
      data_nascimento: !isDate(v.data_nascimento) || v.data_nascimento < "1900-01-01" || v.data_nascimento > today() ? "Data inválida." : undefined,
      cpf: opt(!!v.cpf) && onlyDigits(v.cpf).length !== 11 ? "CPF deve ter 11 dígitos." : undefined,
      email: opt(!!v.email) && !isEmail(v.email) ? "E-mail inválido." : undefined,
      senha: opt(!!v.senha) && (v.senha.length < 8 || v.senha.length > 128) ? "A senha deve ter de 8 a 128 caracteres." : undefined,
      endereco_cep: v.endereco_cep && !/^\d{5}-?\d{3}$/.test(v.endereco_cep) ? "CEP inválido." : undefined,
      turma_id: Boolean(v.turma_id) !== Boolean(v.disciplina_id) ? "Selecione a turma e a disciplina para matricular." : undefined,
    }),
  );

  return (
    <FormPanel
      title={editing ? "Editar estudante" : "Adicione estudantes"}
      submitLabel={editing ? "Salvar alterações" : "Adicionar"}
      error={form.errors.turma_id ?? form.error}
      busy={form.busy}
      onCancel={cancel}
      onSubmit={() =>
        form.submit(async ({ turma_id, disciplina_id, ...v }) => {
          // O backend rejeita textos vazios: envia apenas campos preenchidos.
          const body: Partial<AlunoCreate> = {};
          for (const [k, val] of Object.entries(v)) {
            const t = val.trim();
            if (t) (body as Record<string, string>)[k] = k === "senha" ? val : t;
          }
          if (body.cpf) body.cpf = onlyDigits(body.cpf);
          const aluno = item ? await alunosService.update(item.id, body) : await alunosService.create(body as AlunoCreate);
          const mensagem = item ? "Estudante atualizado." : "Estudante cadastrado.";
          if (turma_id && disciplina_id) {
            try {
              await alocacoesAlunosService.create({ aluno_id: aluno.id, turma_id: Number(turma_id), disciplina_id });
            } catch (e) {
              done(`${mensagem} Matrícula não concluída. ${errorMessage(e)} Tente novamente em Editar estudante.`);
              return;
            }
          }
          done(turma_id ? `${mensagem} Matrícula concluída.` : mensagem);
        })
      }
    >
      {editing && <p className="field-hint" style={{ marginTop: -12, marginBottom: 16 }}>Por segurança a API não devolve CPF, e-mail e endereço. Deixe em branco o que não quiser alterar.</p>}
      <div className="form-cols">
        <div className="form-col">
          <Field label="Nome completo" className="w-324" error={form.errors.nome}><Input {...form.bind("nome")} maxLength={150} /></Field>
          <Field label="Data de nascimento" className="w-324" error={form.errors.data_nascimento}><Input type="date" max={today()} {...form.bind("data_nascimento")} /></Field>
          <Field label="CPF" className="w-324" error={form.errors.cpf}>
            <Input value={form.values.cpf} onChange={(e) => form.set("cpf", maskCpf(e.target.value))} inputMode="numeric" aria-invalid={!!form.errors.cpf || undefined} />
          </Field>
          <Field label="Endereço de E-mail" className="w-324" error={form.errors.email}><Input type="email" {...form.bind("email")} maxLength={150} /></Field>
          <Field label="Senha" className="w-324" error={form.errors.senha} hint={editing ? undefined : "Mínimo de 8 caracteres"}>
            <Input type="password" {...form.bind("senha")} autoComplete="new-password" />
          </Field>
        </div>
        <div className="form-col">
          <Field label="CEP" className="w-136" error={form.errors.endereco_cep}><Input {...form.bind("endereco_cep")} maxLength={9} inputMode="numeric" /></Field>
          <Field label="Estado" className="w-225"><Select options={UFS} {...form.bind("endereco_estado")} /></Field>
          <Field label="Cidade" className="w-225"><Input {...form.bind("endereco_cidade")} maxLength={100} /></Field>
          <Field label="Bairro" className="w-225"><Input {...form.bind("endereco_bairro")} maxLength={100} /></Field>
          <div style={{ display: "flex", gap: 24 }}>
            <Field label="Rua" className="w-225"><Input {...form.bind("endereco_rua")} maxLength={150} /></Field>
            <Field label="Número" className="w-77"><Input {...form.bind("endereco_numero")} maxLength={10} /></Field>
          </div>
          <Field label="Complemento" className="w-225"><Input {...form.bind("endereco_complemento")} maxLength={100} /></Field>
          <CamposMatricula cadastro="aluno" turma={form.values.turma_id} contraparte={form.values.disciplina_id}
            onTurma={(id) => form.set("turma_id", id)} onContraparte={(id) => form.set("disciplina_id", id)} />
        </div>
      </div>
    </FormPanel>
  );
}
