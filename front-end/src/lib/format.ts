// Datas YYYY-MM-DD -> DD/MM/AAAA (sem fuso, para não "voltar um dia").
export function fmtDate(value?: string | null) {
  if (!value) return "—";
  const [y, m, d] = value.slice(0, 10).split("-");
  return d && m && y ? `${d}/${m}/${y}` : value;
}

export function fmtDateTime(value?: string | null) {
  if (!value) return "—";
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return value;
  return dt.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

export function fmtDecimal(value?: string | null) {
  if (value === null || value === undefined || value === "") return "—";
  return value.replace(".", ",");
}

/** "8,5" -> "8.50" (formato aceito pelo backend: até 2 casas, máx 999.99) */
export function toDecimal(value: string) {
  const n = Number(value.replace(",", "."));
  if (!Number.isFinite(n)) return null;
  return n.toFixed(2);
}

/** Converte datetime-local para ISO UTC com precisão de segundos, exigida pela API. */
export function localToIso(value: string) {
  return value ? new Date(value).toISOString().replace(/\.\d{3}Z$/, "Z") : "";
}

/** ISO -> valor para <input type="datetime-local"> */
export function isoToLocal(value?: string | null) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function onlyDigits(v: string) {
  return v.replace(/\D/g, "");
}

export function maskCpf(v: string) {
  const d = onlyDigits(v).slice(0, 11);
  return d
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
}

export function shortId(id: string) {
  return id.slice(0, 8);
}

export function normalize(s: string) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

// Feriados nacionais fixos (cabeçalho do painel, como no Figma).
const FERIADOS: [number, number, string][] = [
  [1, 1, "Confraternização Universal"],
  [4, 21, "Tiradentes"],
  [5, 1, "Dia do Trabalhador"],
  [9, 7, "Independência do Brasil"],
  [10, 12, "Nossa Senhora Aparecida"],
  [11, 2, "Finados"],
  [11, 15, "Proclamação da República"],
  [11, 20, "Dia da Consciência Negra"],
  [12, 25, "Natal"],
];
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

export function feriadosDoMes(date = new Date()) {
  const m = date.getMonth() + 1;
  return {
    mes: MESES[m - 1],
    lista: FERIADOS.filter(([mm]) => mm === m).map(
      ([mm, dd, nome]) => `${String(dd).padStart(2, "0")}/${String(mm).padStart(2, "0")} - ${nome}`,
    ),
  };
}
