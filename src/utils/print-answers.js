import { logoHtml } from "@/utils/logo-html.js";
import { LOGO_PATH } from "@/constants/branding";
const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);

export function formatAnswer(value) {
  if (Array.isArray(value)) return value.length ? value.join(", ") : "—";
  if (value === true) return "Yes";
  if (value === false) return "No";
  if (value === undefined || value === null || value === "") return "—";
  return String(value);
}

/** Opens a blank window synchronously (call straight from a click so pop-up blockers allow it). */
export function openPrintWindow() { return window.open("", "_blank", "width=860,height=1000"); }

/** Prints a clean copy of a form response: header, then every question with its answer. */
export function renderAnswersPrint(win, { academyName, heading, subtitle, fields, answers }) {
  const rows = [...fields].sort((a, b) => a.order - b.order).filter((field) => field.active !== false).map((field) => (
    field.type === "section"
      ? `<tr class="section"><td colspan="2">${escapeHtml(field.label)}</td></tr>`
      : `<tr><td class="q">${escapeHtml(field.label)}</td><td class="a">${escapeHtml(formatAnswer(answers[field.fieldId]))}</td></tr>`
  )).join("");
  win.document.open();
  win.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(heading)} — ${escapeHtml(subtitle)}</title><style>
    body{font-family:Arial,Helvetica,sans-serif;color:#292524;margin:40px 56px;font-size:13px;line-height:1.5}
    h1{font-size:20px;margin:0}.org{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#78716c;margin:0 0 4px}
    .sub{margin:4px 0 22px;color:#57534e}
    table{width:100%;border-collapse:collapse}td{padding:8px 6px;border-bottom:1px solid #e7e5e4;vertical-align:top}
    td.q{width:48%;color:#57534e}td.a{font-weight:600;white-space:pre-wrap}
    tr.section td{padding-top:20px;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;border-bottom:2px solid #292524}
    @media print{body{margin:16mm}tr{break-inside:avoid}}
  </style></head><body>
  ${logoHtml(56)}
  <p class="org">${escapeHtml(academyName)}</p><h1>${escapeHtml(heading)}</h1><p class="sub">${escapeHtml(subtitle)}</p>
  <table>${rows}</table>
  <script>window.onload=function(){window.focus();window.print();}<\/script></body></html>`);
  win.document.close();
}
