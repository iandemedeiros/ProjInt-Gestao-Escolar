"use client";

import { CrudPage } from "@/components/CrudPage";
import { Field, FormPanel, Input, Select } from "@/components/ui";
import { errorMessage } from "@/lib/api";
import { maskCpf, onlyDigits } from "@/lib/format";
import { alocacoesProfessoresService, contatosProfessoresService, disciplinasService, listAll, professoresService } from "@/lib/services";
import { useAsync } from "@/lib/useAsync";
import type { Professor, ProfessorPatch } from "@/lib/types";
import { isEmail, useForm } from "@/lib/useForm";

// Somente SUPER_ADMIN (o menu já esconde para os demais perfis).
export default function ProfessoresPage() {
  return (
    <CrudPage<Professor>
      addLabel="Adicione professores"
      searchPlaceholder="Pesquise pelo professor através do nome ou formação"
      emptyTitle="Sem professores por agora"
      emptyText="Os professores irão aparecer quando você adiciona-los"
      load={() => listAll(professoresService.list)}
      rowKey={(p) => p.id}
      searchText={(p) => `${p.nome} ${p.formacao ?? ""}`}
      columns={[
        { header: "Nome", render: (p) => p.nome },
        { header: "Formação", render: (p) => p.formacao || <span className="muted">—</span> },
      ]}
      canCreate
      canEdit={() => true}
      canDelete={() => true}
      deleteLabel={(p) => `o professor ${p.nome}`}
      onDelete={(p) => professoresService.remove(p.id)}
      renderForm={(f) => <ProfessorForm {...f} />}
    />
  );
}

function ProfessorForm({ item, done, cancel }: { item: Professor | null; done: (m: string) => void; cancel: () => void }) {
  const editing = !!item;
  const disciplinas = useAsync(() => listAll(disciplinasService.list));
  const form = useForm(
    { nome: item?.nome ?? "", cpf: "", email: "", senha: "", contato: "", formacao: item?.formacao ?? "", disciplina_id: "" },
    (v) => ({
      nome: !v.nome.trim() ? "Informe o nome." : undefined,
      cpf: (!editing || v.cpf) && onlyDigits(v.cpf).length !== 11 ? "CPF deve ter 11 dígitos." : undefined,
      email: (!editing || v.email) && !isEmail(v.email) ? "E-mail inválido." : undefined,
      senha: (!editing || v.senha) && (v.senha.length < 8 || v.senha.length > 128) ? "A senha deve ter de 8 a 128 caracteres." : undefined,
      contato: v.contato && onlyDigits(v.contato).length < 8 ? "Número inválido." : undefined,
    }),
  );

  return (
    <FormPanel
      title={editing ? "Editar professor" : "Adicione professor"}
      submitLabel={editing ? "Salvar alterações" : "Adiciona professor"}
      error={form.error ?? disciplinas.error}
      busy={form.busy}
      onCancel={cancel}
      onSubmit={() =>
        form.submit(async (v) => {
          let prof: Professor;
          if (editing) {
            // PATCH envia só o que foi preenchido (CPF/e-mail/senha não são devolvidos pela API).
            const body: ProfessorPatch = { nome: v.nome.trim(), formacao: v.formacao.trim() || undefined };
            if (v.cpf) body.cpf = onlyDigits(v.cpf);
            if (v.email) body.email = v.email.trim();
            if (v.senha) body.senha = v.senha;
            prof = await professoresService.update(item.id, body);
          } else {
            prof = await professoresService.create({
              nome: v.nome.trim(),
              cpf: onlyDigits(v.cpf),
              email: v.email.trim(),
              senha: v.senha,
              formacao: v.formacao.trim() || undefined,
            });
          }
          const mensagens = [editing ? "Professor atualizado." : "Professor cadastrado."];
          if (v.disciplina_id) {
            try {
              await alocacoesProfessoresService.create({ professor_id: prof.id, disciplina_id: v.disciplina_id });
              mensagens.push("Disciplina vinculada.");
            } catch (e) {
              mensagens.push(`Disciplina não vinculada. ${errorMessage(e)} Tente novamente em Editar professor.`);
            }
          }
          if (!editing && v.contato) {
            try {
              await contatosProfessoresService.create({ professor_id: prof.id, celular: onlyDigits(v.contato) });
            } catch {
              mensagens.push("Não foi possível salvar o número de contato.");
            }
          }
          done(mensagens.join(" "));
        })
      }
    >
      <div className="form-col">
        <Field label="Nome completo" className="wide" error={form.errors.nome}><Input {...form.bind("nome")} maxLength={255} /></Field>
        <Field label="CPF" className="w-324" error={form.errors.cpf} hint={editing ? "Deixe em branco para não alterar" : undefined}>
          <Input value={form.values.cpf} onChange={(e) => form.set("cpf", maskCpf(e.target.value))} inputMode="numeric" aria-invalid={!!form.errors.cpf || undefined} />
        </Field>
        <Field label="Endereço de Email" className="w-324" error={form.errors.email} hint={editing ? "Deixe em branco para não alterar" : undefined}>
          <Input type="email" {...form.bind("email")} maxLength={255} />
        </Field>
        <Field label="Senha" className="w-324" error={form.errors.senha} hint={editing ? "Deixe em branco para não alterar" : "Mínimo de 8 caracteres"}>
          <Input type="password" {...form.bind("senha")} autoComplete="new-password" />
        </Field>
        {!editing && (
          <Field label="Número de contato" className="w-324" error={form.errors.contato}>
            <Input type="tel" {...form.bind("contato")} maxLength={20} />
          </Field>
        )}
        <Field label="Formação" className="w-324"><Input {...form.bind("formacao")} maxLength={255} /></Field>
        <Field label={editing ? "Vincular outra disciplina" : "Disciplina que leciona"} className="w-324" hint="Opcional. A alocação vale para a disciplina em todas as turmas.">
          <Select aria-label="Disciplina que leciona" placeholder={disciplinas.loading ? "Carregando disciplinas..." : "Selecione a disciplina"}
            options={(disciplinas.data ?? []).map((d) => ({ value: d.id, label: d.nome }))} {...form.bind("disciplina_id")} />
        </Field>
      </div>
    </FormPanel>
  );
}
