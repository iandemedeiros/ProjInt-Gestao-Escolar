"use client";

import { useState } from "react";
import { errorMessage } from "./api";

type Errors<T> = Partial<Record<keyof T, string>>;

/** Estado simples de formulário + validação no front (o backend só responde "Entrada invalida."). */
export function useForm<T extends Record<string, string>>(initial: T, validate: (v: T) => Errors<T>) {
  const [values, setValues] = useState<T>(initial);
  const [errors, setErrors] = useState<Errors<T>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const bind = (k: keyof T) => ({
    value: values[k],
    "aria-invalid": errors[k] ? true : undefined,
    onChange: (e: { target: { value: string } }) => setValues((v) => ({ ...v, [k]: e.target.value })),
  });

  const set = (k: keyof T, value: string) => setValues((v) => ({ ...v, [k]: value }));

  async function submit(action: (v: T) => Promise<void>) {
    const errs = validate(values);
    setErrors(errs);
    if (Object.values(errs).some(Boolean)) {
      setError("Corrija os campos destacados.");
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await action(values);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return { values, errors, bind, set, submit, busy, error, setError };
}

export const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
export const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(new Date(s).getTime());
export const isDecimal = (s: string) => /^\d{1,3}([.,]\d{1,2})?$/.test(s.trim());
