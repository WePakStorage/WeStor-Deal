import type { Snapshot } from "./types";

function download(name: string, body: string, type: string) {
  const blob = new Blob([body], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Every record Dreamr holds for the user, as JSON. */
export function exportJson(snap: Snapshot, today: string) {
  download(`dreamr-export-${today}.json`, JSON.stringify({ exported_at: new Date().toISOString(), format: "dreamr-export-v1", ...snap }, null, 2), "application/json");
}

const esc = (v: unknown) => {
  const s = v === null || v === undefined ? "" : typeof v === "object" ? JSON.stringify(v) : String(v);
  // Neutralise spreadsheet formulas.
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

export function toCsv(rows: Record<string, unknown>[]): string {
  if (!rows.length) return "";
  const cols = Object.keys(rows[0]!);
  return [cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c])).join(","))].join("\n");
}

export function exportCsv(name: string, rows: Record<string, unknown>[]) {
  download(name, toCsv(rows), "text/csv");
}
