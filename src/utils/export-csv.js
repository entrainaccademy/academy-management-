/** Downloads rows as a CSV file (opens cleanly in Excel). columns: [[header, (row) => value]]. */
export function exportCsv(filename, columns, rows) {
  const cell = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;
  const lines = [columns.map(([header]) => cell(header)).join(","), ...rows.map((row) => columns.map(([, pick]) => cell(pick(row))).join(","))];
  const blob = new Blob([`﻿${lines.join("\r\n")}`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url; link.download = `${filename}-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
