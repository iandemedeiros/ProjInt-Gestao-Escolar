"use client";

import { useState, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from "react";
import { SearchIcon } from "./icons";

export function Field({
  label, hint, error, className = "", children,
}: { label: string; hint?: string; error?: string | null; className?: string; children: ReactNode }) {
  return (
    <div className={`field ${className}`}>
      <label>{label}</label>
      {children}
      {error ? <span className="field-error">{error}</span> : hint ? <span className="field-hint">{hint}</span> : null}
    </div>
  );
}

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`input ${props.className ?? ""}`} />;
}

export function Select({
  options, placeholder = "Selecione...", ...props
}: SelectHTMLAttributes<HTMLSelectElement> & {
  options: { value: string | number; label: string }[];
  placeholder?: string;
}) {
  return (
    <select {...props} className={`select ${props.className ?? ""}`}>
      <option value="">{placeholder}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  );
}

export function SearchBar({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div className="search">
      <SearchIcon />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
    </div>
  );
}

export function Alert({ kind = "error", children }: { kind?: "error" | "success" | "info"; children: ReactNode }) {
  if (!children) return null;
  return <div className={`alert alert-${kind}`} role={kind === "error" ? "alert" : "status"}>{children}</div>;
}

export function EmptyState({ title, text }: { title: string; text: string }) {
  const [imgOk, setImgOk] = useState(true);
  return (
    <div className="empty">
      {/* Ilustração do Figma: exporte o koala como public/empty-state.png */}
      {imgOk && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src="/empty-state.png" alt="" onError={() => setImgOk(false)} />
      )}
      <h2>{title}</h2>
      <p>{text}</p>
    </div>
  );
}

export function ConfirmDialog({
  title, text, confirmLabel = "Excluir", busy, onConfirm, onCancel,
}: { title: string; text: string; confirmLabel?: string; busy?: boolean; onConfirm: () => void; onCancel: () => void }) {
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={onCancel}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>{title}</h3>
        <p>{text}</p>
        <div className="modal-actions">
          <button className="btn btn-ghost" onClick={onCancel} disabled={busy}>Cancelar</button>
          <button className="btn btn-danger" onClick={onConfirm} disabled={busy}>{busy ? "Excluindo..." : confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}

export function FormPanel({
  title, error, busy, submitLabel = "Adicionar", onSubmit, onCancel, children,
}: {
  title: string; error?: string | null; busy?: boolean; submitLabel?: string;
  onSubmit: () => void; onCancel?: () => void; children: ReactNode;
}) {
  return (
    <form className="form-panel" noValidate onSubmit={(e) => { e.preventDefault(); onSubmit(); }}>
      <h1 className="form-title">{title}</h1>
      <Alert>{error}</Alert>
      {children}
      <div className="form-footer">
        <button type="submit" className="btn btn-secondary" disabled={busy}>{busy ? "Salvando..." : submitLabel}</button>
        {onCancel && <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={busy}>Cancelar</button>}
      </div>
    </form>
  );
}
