"use client";

import { useAuth } from "@/components/AuthProvider";
import { useState } from "react";
import { Alert, Field, FormPanel, Input } from "@/components/ui";
import { comunicadosService } from "@/lib/services";
import { fmtDateTime } from "@/lib/format";
import { useAsync } from "@/lib/useAsync";
import { useForm } from "@/lib/useForm";

export default function ComunicacaoPage() {
  const { user } = useAuth();
  const admin = user?.role === "SUPER_ADMIN";
  const [publicando, setPublicando] = useState(false);
  const mural = useAsync(comunicadosService.list);
  return (
    <div>
      <div className="content">
        {admin && <div className="list-actions" style={{ justifyContent: "flex-end" }}>
          <button className="btn btn-primary" onClick={() => setPublicando(true)}>Adicionar mensagem</button>
        </div>}
        {admin && publicando && <ComunicadoForm cancel={() => setPublicando(false)} done={() => {
          setPublicando(false);
          void mural.reload();
        }} />}
        <div className="mural" aria-label="Mural de comunicados" aria-busy={mural.loading}>
          {mural.error && <div><Alert>{mural.error}</Alert><button className="btn-link" onClick={() => void mural.reload()}>Tentar novamente</button></div>}
          {mural.loading && <p>Carregando comunicados...</p>}
          {mural.data?.length === 0 && !mural.loading && !mural.error && <p>Nenhum comunicado publicado.</p>}
          {mural.data?.map((item) => (
            <article className="mural-note comunicado" key={item.id}>
              <h2>{item.titulo}</h2>
              <p>{item.conteudo}</p>
              <time dateTime={item.publicado_em}>{fmtDateTime(item.publicado_em)}</time>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}

function ComunicadoForm({ done, cancel }: { done: () => void; cancel: () => void }) {
  const form = useForm({ titulo: "", conteudo: "" }, (v) => ({
    titulo: !v.titulo.trim() ? "Informe o título." : undefined,
    conteudo: !v.conteudo.trim() ? "Escreva o comunicado." : undefined,
  }));
  return (
    <FormPanel title="Publicar comunicado" submitLabel="Publicar" busy={form.busy} error={form.error}
      onCancel={cancel} onSubmit={() => form.submit(async (v) => {
        await comunicadosService.publish({ titulo: v.titulo.trim(), conteudo: v.conteudo.trim() });
        done();
      })}>
      <Field label="Título" error={form.errors.titulo}><Input aria-label="Título" maxLength={120} {...form.bind("titulo")} /></Field>
      <Field label="Comunicado" hint="Visível para alunos e professores." error={form.errors.conteudo}>
        <textarea className="input" aria-label="Comunicado" rows={4} maxLength={2000} {...form.bind("conteudo")} />
      </Field>
    </FormPanel>
  );
}

