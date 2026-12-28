import { logoHtml } from "@/utils/logo-html.js";

const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);

/** Opens a blank window synchronously (call directly from a click handler to avoid pop-up blockers). */
export function openReportWindow() { return window.open("", "_blank", "width=1000,height=1200"); }

/**
 * Writes a printable report (table + optional totals row) into an already-open window, then
 * triggers the browser's print dialog so the user can save it as a PDF. columns: [[header, (row) => value]].
 * totals: one entry per column ("sum" or null) to add a bold totals row summing the numeric columns.
 */
export function renderTableReport(win, { title, subtitle, academyName, columns, rows, totals, summary }) {
  const dataRows = rows.map((row) => columns.map(([, pick]) => pick(row)));
  const totalsRow = totals ? columns.map((_, index) => (index === 0 ? "TOTAL" : totals[index] !== "sum" ? "" : dataRows.reduce((sum, row) => sum + (Number(row[index]) || 0), 0))) : null;
  win.document.open();
  win.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>
    @page{size:A4 landscape;margin:14mm}
    body{font-family:Arial,Helvetica,sans-serif;color:#292524;margin:0;font-size:12px}
    .head{display:flex;align-items:center;justify-content:space-between;border-bottom:3px solid #c2410c;padding-bottom:10px;margin-bottom:16px}
    .head h1{font-size:18px;margin:0}.head p{margin:2px 0 0;color:#78716c;font-size:12px}
    table{width:100%;border-collapse:collapse}
    th{background:#c2410c;color:#fff;text-align:left;padding:8px 10px;font-size:11px;text-transform:uppercase;letter-spacing:.02em}
    td{padding:7px 10px;border-bottom:1px solid #e7e5e4;font-size:12px}
    tr:nth-child(even) td{background:#fafaf9}
    tfoot td{font-weight:700;background:#fde9e3;border-top:2px solid #c2410c}
    .footer{margin-top:16px;color:#a8a29e;font-size:10px;text-align:right}
    .summary{margin-top:22px;width:320px;border-collapse:collapse}
    .summary th{background:#a9d18e;color:#1c1917}
    .summary td{padding:7px 10px}
    .summary td:first-child{font-weight:600}
    .summary td:last-child{text-align:right;font-weight:700;background:#fff2cc}
  </style></head><body>
  <div class="head">${logoHtml(50)}<div><h1>${escapeHtml(title)}</h1>${subtitle ? `<p>${escapeHtml(subtitle)}</p>` : ""}</div><div style="text-align:right"><p>${escapeHtml(academyName || "")}</p><p>Generated ${escapeHtml(new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }))}</p></div></div>
  <table><thead><tr>${columns.map(([header]) => `<th>${escapeHtml(header)}</th>`).join("")}</tr></thead>
  <tbody>${dataRows.map((row) => `<tr>${row.map((value) => `<td>${escapeHtml(value)}</td>`).join("")}</tr>`).join("")}</tbody>
  ${totalsRow ? `<tfoot><tr>${totalsRow.map((value) => `<td>${escapeHtml(value)}</td>`).join("")}</tr></tfoot>` : ""}
  </table>
  <p class="footer">${rows.length} record${rows.length === 1 ? "" : "s"}</p>
  ${summary?.length ? `<table class="summary"><thead><tr><th colspan="2">Summary</th></tr></thead><tbody>${summary.map(([label, value]) => `<tr><td>${escapeHtml(label)}</td><td>${escapeHtml(value)}</td></tr>`).join("")}</tbody></table>` : ""}
  <script>window.onload=function(){window.focus();window.print();}<\/script></body></html>`);
  win.document.close();
}
