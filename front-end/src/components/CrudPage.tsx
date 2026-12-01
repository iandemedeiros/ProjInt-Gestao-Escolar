"use client";

import { useMemo, useState, type ReactNode } from "react";
import { errorMessage } from "@/lib/api";
import { normalize } from "@/lib/format";
import { useAsync } from "@/lib/useAsync";
import { Alert, ConfirmDialog, EmptyState, SearchBar } from "./ui";

export interface Column<T> {
  header: string;
  render: (item: T) => ReactNode;
}

interface Props<T> {
  addLabel: string;
  searchPlaceholder: string;
  emptyTitle: string;
  emptyText: string;
  load: () => Promise<T[]>;
  columns: Column<T>[];
  rowKey: (item: T) => string | number;
  searchText: (item: T) => string;
  canCreate?: boolean;
  canEdit?: (item: T) => boolean;
  canDelete?: (item: T) => boolean;
  onDelete?: (item: T) => Promise<void>;
  deleteLabel?: (item: T) => string;
  /** Formulário de criação/edição (tela "Adicione ..." do Figma). */
  renderForm?: (props: { item: T | null; done: (msg: string) => void; cancel: () => void }) => ReactNode;
  /** Conteúdo extra acima da busca (ex.: avisos). */
  header?: ReactNode;
  /** Botões extras em cada linha (ex.: "Abrir"). */
  rowActions?: (item: T) => ReactNode;
  /** Abre direto o formulário de criação (ex.: vindo do atalho "Criar avaliação"). */
  startWithForm?: boolean;
  deps?: unknown[];
}

const PAGE_SIZE = 20;

/**
 * Tela de listagem padrão do Figma: botão "Adicione ...", busca, tabela listrada
 * e estado vazio. Alterna para o formulário ao criar/editar.
 */
export function CrudPage<T>(p: Props<T>) {
  const { data, error, loading, reload } = useAsync(p.load, p.deps ?? []);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [mode, setMode] = useState<{ kind: "list" } | { kind: "form"; item: T | null }>(
    p.startWithForm && p.canCreate ? { kind: "form", item: null } : { kind: "list" },
  );
  const [toDelete, setToDelete] = useState<T | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [msg, setMsg] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  const filtered = useMemo(() => {
    const term = normalize(q.trim());
    const list = data ?? [];
    return term ? list.filter((i) => normalize(p.searchText(i)).includes(term)) : list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, q]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const hasActions = !!p.canEdit || !!p.canDelete || !!p.rowActions;

  if (mode.kind === "form" && p.renderForm) {
    return (
      <>
        {p.renderForm({
          item: mode.item,
          cancel: () => setMode({ kind: "list" }),
          done: (text) => {
            setMode({ kind: "list" });
            setMsg({ kind: "success", text });
            void reload();
          },
        })}
      </>
    );
  }

  async function confirmDelete() {
    if (!toDelete || !p.onDelete) return;
    setDeleting(true);
    try {
      await p.onDelete(toDelete);
      setMsg({ kind: "success", text: "Registro excluído." });
      setToDelete(null);
      void reload();
    } catch (e) {
      setMsg({ kind: "error", text: errorMessage(e) });
      setToDelete(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="content">
      <div className="list-actions">
        {p.canCreate && p.renderForm ? (
          <button className="btn btn-primary" onClick={() => { setMsg(null); setMode({ kind: "form", item: null }); }}>
            {p.addLabel}
          </button>
        ) : <span />}
      </div>

      {p.header}
      {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}

      <SearchBar value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder={p.searchPlaceholder} />

      {loading ? (
        <div className="loading">Carregando...</div>
      ) : error ? (
        <Alert>{error} <button className="btn-link" onClick={() => void reload()}>Tentar novamente</button></Alert>
      ) : filtered.length === 0 ? (
        q ? <Alert kind="info">Nenhum resultado para “{q}”.</Alert> : <EmptyState title={p.emptyTitle} text={p.emptyText} />
      ) : (
        <>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  {p.columns.map((c) => <th key={c.header}>{c.header}</th>)}
                  {hasActions && <th aria-label="Ações" />}
                </tr>
              </thead>
              <tbody>
                {current.map((item) => (
                  <tr key={p.rowKey(item)}>
                    {p.columns.map((c) => <td key={c.header}>{c.render(item)}</td>)}
                    {hasActions && (
                      <td className="actions">
                        {p.rowActions?.(item)}
                        {p.canEdit?.(item) && p.renderForm && (
                          <button className="btn-link" onClick={() => { setMsg(null); setMode({ kind: "form", item }); }}>Editar</button>
                        )}
                        {p.canDelete?.(item) && p.onDelete && (
                          <button className="btn-link danger" onClick={() => setToDelete(item)}>Excluir</button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {pages > 1 && (
            <div className="pager">
              <button className="btn-link" disabled={page <= 1} onClick={() => setPage(page - 1)}>‹ Anterior</button>
              <span>Página {page} de {pages} · {filtered.length} registros</span>
              <button className="btn-link" disabled={page >= pages} onClick={() => setPage(page + 1)}>Próxima ›</button>
            </div>
          )}
        </>
      )}

      {toDelete && (
        <ConfirmDialog
          title="Excluir registro?"
          text={`Tem certeza que deseja excluir ${p.deleteLabel?.(toDelete) ?? "este registro"}? Essa ação não pode ser desfeita.`}
          busy={deleting}
          onConfirm={() => void confirmDelete()}
          onCancel={() => setToDelete(null)}
        />
      )}
    </div>
  );
}
