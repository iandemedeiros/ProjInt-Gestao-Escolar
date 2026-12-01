"use client";

import { useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Alert, Field, FormPanel, Input } from "@/components/ui";
import { ApiError } from "@/lib/api";
import { ROLE_LABEL } from "@/lib/nav";
import { fmtDate } from "@/lib/format";
import { alunosService, authService, professoresService } from "@/lib/services";
import { useAsync } from "@/lib/useAsync";
import { useForm } from "@/lib/useForm";

/** Minha conta (aluno/professor): dados do cadastro + troca de senha (POST /auth/change-password). */
export default function ContaPage() {
  const { user } = useAuth();
  const [ok, setOk] = useState<string | null>(null);

  const { data: perfil, error } = useAsync(async () => {
    if (user!.role === "ALUNO") {
      const a = await alunosService.get(user!.sub);
      return [["Nome", a.nome], ["Data de nascimento", fmtDate(a.data_nascimento)]];
    }
    const p = await professoresService.get(user!.sub);
    return [["Nome", p.nome], ["Formação", p.formacao ?? "—"]];
  }, [user?.sub]);

  const form = useForm({ senha_atual: "", nova_senha: "", confirmar: "" }, (v) => ({
    senha_atual: !v.senha_atual ? "Informe a senha atual." : undefined,
    nova_senha: v.nova_senha.length < 8 || v.nova_senha.length > 128 ? "A nova senha deve ter de 8 a 128 caracteres." : undefined,
    confirmar: v.confirmar !== v.nova_senha ? "As senhas não conferem." : undefined,
  }));

  return (
    <div>
      <div className="content">
        <h1 className="form-title" style={{ marginLeft: 56 }}>Minha conta</h1>
        <div style={{ marginLeft: 56 }}>
          <Alert>{error}</Alert>
          <table className="table" style={{ maxWidth: 520 }}>
            <tbody>
              <tr><td><strong>Perfil</strong></td><td>{ROLE_LABEL[user!.role]}</td></tr>
              {perfil?.map(([k, v]) => <tr key={k}><td><strong>{k}</strong></td><td>{v}</td></tr>)}
            </tbody>
          </table>
        </div>
      </div>
      <FormPanel
        title="Alterar senha"
        submitLabel="Salvar nova senha"
        error={form.error}
        busy={form.busy}
        onSubmit={() =>
          form.submit(async (v) => {
            setOk(null);
            try {
              const r = await authService.changePassword({ senha_atual: v.senha_atual, nova_senha: v.nova_senha });
              setOk(r.message);
              (["senha_atual", "nova_senha", "confirmar"] as const).forEach((k) => form.set(k, ""));
            } catch (e) {
              // 401 aqui significa senha atual incorreta — não deve deslogar o usuário.
              if (e instanceof ApiError && e.status === 401) throw new ApiError(401, "Senha atual incorreta.");
              throw e;
            }
          })
        }
      >
        <Alert kind="success">{ok}</Alert>
        <div className="form-col">
          <Field label="Senha atual" className="w-324" error={form.errors.senha_atual}><Input type="password" autoComplete="current-password" {...form.bind("senha_atual")} /></Field>
          <Field label="Nova senha" className="w-324" error={form.errors.nova_senha} hint="Mínimo de 8 caracteres"><Input type="password" autoComplete="new-password" {...form.bind("nova_senha")} /></Field>
          <Field label="Confirmar nova senha" className="w-324" error={form.errors.confirmar}><Input type="password" autoComplete="new-password" {...form.bind("confirmar")} /></Field>
        </div>
      </FormPanel>
    </div>
  );
}
