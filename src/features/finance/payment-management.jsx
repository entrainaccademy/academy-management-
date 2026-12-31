"use client";
import { CardsSkeleton, TableSkeleton } from "@/components/ui/skeleton";
import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "@/lib/api-client";
import { useAutoRefresh } from "@/lib/use-auto-refresh";
import { formatDate } from "@/utils/format";
import { ACADEMY_NAME } from "@/constants/branding";
import { logoHtml } from "@/utils/logo-html";
import { exportXlsx } from "@/utils/export-xlsx";
import { openReportWindow, renderTableReport } from "@/utils/print-table";
import { ArrowLeft, Plus, Search } from "lucide-react";
import { IconButton } from "@/components/ui/icon-button";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";
import { RowMenu } from "@/components/ui/row-menu";
import { titleCase } from "@/utils/format";
import { Notify } from "@/components/ui/toast";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { FormDialog } from "@/components/ui/form-dialog";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PaginationBar, usePaged } from "@/components/ui/pagination";
import { newUuid } from "@/utils/uuid";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const statusBadge = { unpaid: "danger", partially_paid: "warning", fully_paid: "success", overpaid: "info" };
const statusLabel = { unpaid: "Unpaid", partially_paid: "Partially paid", fully_paid: "Fully paid", overpaid: "Overpaid" };
const money = (value) => `₹${(value / 100).toLocaleString("en-IN", { minimumFractionDigits: 2 })}`;

const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const METHOD_LABELS = { cash: "Cash", upi: "UPI / G Pay", bank_transfer: "Bank transfer", card: "Card", other: "Other" };
const methodLabel = (value) => METHOD_LABELS[value] || value.replaceAll("_", " ").replace(/^./, (char) => char.toUpperCase());

/** The advance payment entries recorded at admission (split across methods counts as more than one), excluding any that were later reversed. */
function advanceEntriesFor(payments) {
  const reversedIds = new Set((payments || []).filter((entry) => entry.correctsPayment).map((entry) => entry.correctsPayment));
  return (payments || []).filter((entry) => entry.type === "payment" && entry.notes === "Advance payment at admission" && !reversedIds.has(entry.id));
}
function advanceSummary(payments) {
  const entries = advanceEntriesFor(payments);
  if (!entries.length) return null;
  return { totalPaise: entries.reduce((sum, entry) => sum + entry.amountPaise, 0), methods: entries.map((entry) => methodLabel(entry.method)), entries };
}

const RECEIPT_RULES = [
  [".sheet", "max-width:800px;min-height:1000px;margin:20px auto;background:#fff;padding:44px 48px;box-shadow:0 8px 32px #29252412;display:flex;flex-direction:column"],
  [".top", "display:flex;align-items:flex-start;justify-content:space-between;gap:30px"],
  [".brand img", "max-width:300px;max-height:90px;object-fit:contain;object-position:left"],
  [".brand p", "max-width:340px;margin:12px 0 0;color:#78716c;line-height:1.5;white-space:pre-line"],
  [".eyebrow", "margin:0;color:#b8860b;font-size:11px;font-weight:700;letter-spacing:.18em;text-transform:uppercase"],
  [".title", "text-align:right"],
  [".title h1", "margin:9px 0 0;font-size:36px;font-weight:600;letter-spacing:.17em;color:#1e3a5f"],
  [".rule", "height:3px;background:linear-gradient(90deg,#1e3a5f,#b8860b);margin:30px 0 24px"],
  [".details", "display:grid;grid-template-columns:1fr 1fr;gap:28px;background:#f6efe0;padding:25px 28px;border-radius:12px"],
  [".details h2", "margin:0 0 10px;color:#1e3a5f;font-size:11px;letter-spacing:.12em;text-transform:uppercase"],
  [".details p", "margin:5px 0;line-height:1.45"],
  [".details .right", "text-align:right"],
  [".details strong", "font-size:17px"],
  [".muted", "color:#78716c"],
  [".meta", "display:flex;justify-content:space-between;gap:20px;padding:22px 0 28px;font-size:13px"],
  [".meta strong", "color:#292524"],
  [".items", "width:100%;border-collapse:collapse"],
  [".items th", "background:#1e3a5f;color:#fff;text-align:left;padding:14px 16px;font-size:11px;letter-spacing:.08em;text-transform:uppercase"],
  [".items th:last-child,.items td:last-child", "text-align:right"],
  [".items td", "padding:20px 16px;border-bottom:1px solid #e7e5e4"],
  [".items td span", "display:block;margin-top:5px;color:#78716c;font-size:12px"],
  [".summary", "width:300px;max-width:100%;margin:24px 0 0 auto"],
  [".summary div", "display:flex;justify-content:space-between;gap:16px;padding:9px 0;border-bottom:1px solid #e7e5e4"],
  [".summary .grand", "margin-top:8px;padding:16px 12px;border:0;border-radius:8px;background:#f6efe0;color:#1e3a5f;font-size:17px;font-weight:700"],
  [".note", "margin-top:35px;color:#78716c;font-size:12px;line-height:1.6"],
  [".footer", "margin-top:auto;padding-top:28px;border-top:1px solid #e4cf9b;color:#78716c;font-size:11px;text-align:center"],
  [".footer span", "color:#b8860b;padding:0 8px"],
];

/** Renders the rule set, optionally scoped under a selector prefix (for offscreen PDF capture). */
function receiptStyleText(scope) {
  const prefix = scope ? `${scope} ` : "";
  const rules = RECEIPT_RULES.map(([selector, decl]) => `${selector.split(",").map((part) => `${prefix}${part.trim()}`).join(",")}{${decl}}`).join("");
  return `${prefix}*{box-sizing:border-box}${rules}`;
}

/** The receipt's markup, identical for the print window and the PDF capture. */
function receiptSheetHtml(item, admission, ledger, profile) {
  const refund = item.type === "refund";
  const student = escapeHtml(admission?.student.fullName || "Student");
  const course = escapeHtml(admission?.course.name || "Course");
  const amount = escapeHtml(money(item.amountPaise));
  const balance = escapeHtml(money(ledger.outstandingPaise));
  const contact = [profile?.phone, profile?.email, "www.entrainacademy.co"].filter(Boolean).map(escapeHtml).join(" <span>•</span> ");
  const advance = !refund ? advanceSummary(ledger.payments) : null;
  const isAdvanceItself = advance && advance.entries.length === 1 && advance.entries[0].id === item.id;
  const advanceMethodsText = advance ? advance.methods.join(" + ") : "";
  const advanceLine = advance && !isAdvanceItself ? `<div><span>Advance paid at admission (${escapeHtml(advanceMethodsText)})</span><strong>${escapeHtml(money(advance.totalPaise))}</strong></div>` : "";
  return `<header class="top"><div class="brand">${logoHtml(76, "/images/entrain-receipt-logo.png", "0")}<p>${escapeHtml(profile?.address || "Manjeri, Kerala, India")}</p></div><div class="title"><p class="eyebrow">${refund ? "Refund confirmation" : "Payment confirmation"}</p><h1>RECEIPT</h1></div></header><div class="rule"></div>
    <section class="details"><div><h2>Issued to</h2><p><strong>${student}</strong></p><p>${escapeHtml(admission?.student.primaryPhone || "")}</p><p class="muted">${course}</p></div><div class="right"><h2>Receipt details</h2><p><strong>${escapeHtml(item.paymentId)}</strong></p><p>Date: ${escapeHtml(formatDate(item.paymentDate))}</p><p>Admission: ${escapeHtml(ledger.enrollmentId)}</p></div></section>
    <div class="meta"><div><span class="muted">Payment method</span><br><strong>${escapeHtml(methodLabel(item.method))}${isAdvanceItself && advance.entries.length > 1 ? ` (split: ${escapeHtml(advanceMethodsText)})` : ""}</strong></div>${item.referenceNumber ? `<div><span class="muted">Reference</span><br><strong>${escapeHtml(item.referenceNumber)}</strong></div>` : ""}</div>
    <table class="items"><thead><tr><th>Description</th><th>Amount</th></tr></thead><tbody><tr><td>${refund ? "Refund for" : "Payment for"} ${course}<span>${escapeHtml(ledger.enrollmentId)}</span></td><td>${amount}</td></tr></tbody></table>
    <div class="summary">${advanceLine}<div><span>Final course fee</span><strong>${escapeHtml(money(ledger.finalFeePaise))}</strong></div><div><span>Net paid to date</span><strong>${escapeHtml(money(ledger.netPaidPaise))}</strong></div><div><span>Current balance</span><strong>${balance}</strong></div><div class="grand"><span>${refund ? "Refunded" : "Received"}</span><strong>${amount}</strong></div></div>
    ${item.notes ? `<p class="note">Note: ${escapeHtml(item.notes)}</p>` : ""}<p class="note">${escapeHtml(profile?.receiptFooter || "Thank you for choosing Entrain Academy.")}</p>
    <footer class="footer">${contact}</footer>`;
}

function writeReceiptDocument(win, item, admission, ledger, profile) {
  const academy = escapeHtml(profile?.academyName || ACADEMY_NAME);
  win.document.open();
  win.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(item.paymentId)} · ${academy}</title><style>
    @page{size:A4;margin:14mm}*{box-sizing:border-box}body{margin:0;background:#f8f7f5;color:#292524;font:14px Arial,Helvetica,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
    ${receiptStyleText("")}
    @media print{body{background:#fff}.sheet{min-height:265mm;max-width:none;margin:0;padding:0;box-shadow:none}}
  </style></head><body><div class="sheet">
    ${receiptSheetHtml(item, admission, ledger, profile)}
  </div><script>window.onload=function(){window.print()}</script></body></html>`);
  win.document.close();
}

function printReceipt(item, admission, ledger, profile) {
  const win = window.open("", "_blank", "width=840,height=1100");
  if (!win) return false;
  writeReceiptDocument(win, item, admission, ledger, profile);
  return true;
}

/** Opens a print window immediately (so popup blockers allow it), then fills it in once the admission's ledger loads. Prints the most recent payment/refund. */
function printLatestReceipt(admission, profile) {
  const win = window.open("", "_blank", "width=840,height=1100");
  if (!win) return { ok: false };
  win.document.write(`<p style="font:14px Arial,Helvetica,sans-serif;padding:40px;color:#78716c">Loading receipt…</p>`);
  const promise = apiRequest(`/v1/payments/ledger/${admission.id}`).then((ledger) => {
    const latest = ledger.payments.find((entry) => entry.type !== "correction");
    if (!latest) { win.close(); throw new Error("No payments recorded yet for this admission."); }
    writeReceiptDocument(win, latest, admission, ledger, profile);
  }).catch((failure) => { win.close(); throw failure; });
  return { ok: true, promise };
}

export function PaymentManagement({ title = "Payments", canManage, canRefund }) {
  const [profile, setProfile] = useState(null);
  const [admissions, setAdmissions] = useState([]);
  const [batches, setBatches] = useState([]);
  const [batchQuery, setBatchQuery] = useState("");
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [appliedSearch, setAppliedSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [selected, setSelected] = useState("");
  const [ledger, setLedger] = useState(null);
  const [recordOpen, setRecordOpen] = useState(false);
  const [recordFor, setRecordFor] = useState("");
  const [type, setType] = useState("payment");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [key, setKey] = useState(() => newUuid());
  const [reversing, setReversing] = useState(null);
  const [reason, setReason] = useState("");
  const [reverseKey, setReverseKey] = useState(() => newUuid());
  const [editing, setEditing] = useState(null);
  const [editReason, setEditReason] = useState("");
  const [editKey, setEditKey] = useState(() => newUuid());
  const [splitPayment, setSplitPayment] = useState(false);
  const [paymentSplits, setPaymentSplits] = useState([{ method: "cash", amount: "" }, { method: "upi", amount: "" }]);
  const [recordAmount, setRecordAmount] = useState("");
  const [dailyOpen, setDailyOpen] = useState(false);
  const [dailyDate, setDailyDate] = useState("");
  const [dailyLoading, setDailyLoading] = useState(false);
  const [dailyData, setDailyData] = useState(null);
  const [fullyPaidOnly, setFullyPaidOnly] = useState(false);

  const listUrl = useCallback(() => {
    const params = new URLSearchParams({ batchId: selectedBatch.id, page: String(page), active: "true" });
    if (appliedSearch) params.set("q", appliedSearch);
    if (statusFilter) params.set("paymentStatus", statusFilter);
    return `/v1/admissions?${params}`;
  }, [selectedBatch, page, appliedSearch, statusFilter]);
  const reload = async () => {
    if (!selectedBatch) return;
    const [admissionData, batchData] = await Promise.all([apiRequest(listUrl()), apiRequest("/v1/admissions/payment-batches")]);
    setAdmissions(admissionData.items); setTotal(admissionData.total); setBatches(batchData.items);
  };
  useAutoRefresh(reload);
  useEffect(() => { apiRequest("/v1/settings/academy").then((data) => setProfile(data.profile)).catch(() => {}); }, []);
  useEffect(() => {
    let active = true;
    apiRequest("/v1/admissions/payment-batches").then((data) => { if (active) setBatches(data.items); }).catch((failure) => { if (active) setError(failure.message); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (!selectedBatch) return;
    let active = true;
    apiRequest(listUrl()).then((data) => { if (active) { setAdmissions(data.items); setTotal(data.total); } }).catch((failure) => { if (active) setError(failure.message); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [selectedBatch, listUrl]);
  useEffect(() => {
    if (!selected) return undefined;
    let active = true;
    apiRequest(`/v1/payments/ledger/${selected}`).then((data) => { if (active) setLedger(data); }).catch((failure) => { if (active) setError(failure.message); });
    return () => { active = false; };
  }, [selected]);

  const live = admissions.filter((item) => item.status !== "cancelled");
  const visibleBatches = batches.filter((batch) => `${batch.name} ${batch.courseName}`.toLowerCase().includes(batchQuery.trim().toLowerCase()));
  const { rows: batchRows, controls: batchControls } = usePaged(visibleBatches, 12, batchQuery);
  const historyPaged = usePaged(ledger?.payments || [], 10, selected);
  const totals = live.reduce((sum, item) => ({ fee: sum.fee + item.finalFeePaise, paid: sum.paid + item.paidPaise, due: sum.due + item.balancePaise }), { fee: 0, paid: 0, due: 0 });
  const selectBatch = (batch) => { setLoading(true); setSelectedBatch(batch); setAdmissions([]); setTotal(0); setPage(1); setSearch(""); setAppliedSearch(""); setStatusFilter(""); };

  const current = admissions.find((item) => item.id === selected);
  const target = admissions.find((item) => item.id === recordFor);
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const pageReportColumns = [["Admission ID", (r) => r.enrollmentId], ["Student", (r) => r.student.fullName], ["Phone", (r) => r.student.primaryPhone], ["Course", (r) => titleCase(r.course.name)], ["Fee (INR)", (r) => Number((r.finalFeePaise / 100).toFixed(2))], ["Paid (INR)", (r) => Number((r.paidPaise / 100).toFixed(2))], ["Balance (INR)", (r) => Number((r.balancePaise / 100).toFixed(2))], ["Payment method", (r) => (r.paymentMethods || []).map(methodLabel).join(" + ") || "—"], ["Payment status", (r) => statusLabel[r.paymentStatus]]];
  const pageReportTotals = [null, null, null, null, "sum", "sum", "sum", null, null];
  const reportRows = fullyPaidOnly ? live.filter((item) => item.paymentStatus === "fully_paid") : live;
  const printPageReport = () => {
    const win = openReportWindow();
    if (!win) { setError("Allow pop-ups for this site to print reports."); return; }
    renderTableReport(win, { title: "Payments report", subtitle: selectedBatch ? `${selectedBatch.name} · ${titleCase(selectedBatch.courseName)}${fullyPaidOnly ? " · Fully paid only" : ""}` : "", academyName: profile?.academyName || ACADEMY_NAME, columns: pageReportColumns, rows: reportRows, totals: pageReportTotals });
  };
  const corrected = new Set(ledger?.payments.filter((item) => item.correctsPayment).map((item) => item.correctsPayment));
  const canReverse = (item) => canManage && item.type !== "correction" && !corrected.has(item.id) && (item.type !== "payment" || canRefund);
  const canEditPayment = (item) => canManage && item.type !== "correction" && !corrected.has(item.id) && (item.type !== "refund" || canRefund);
  const openRecord = (id = "", nextType = "payment") => { setRecordFor(id); setType(nextType); setKey(newUuid()); setError(""); setRecordOpen(true); setSplitPayment(false); setPaymentSplits([{ method: "cash", amount: "" }, { method: "upi", amount: "" }]); const match = admissions.find((item) => item.id === id); setRecordAmount(match && nextType === "payment" && match.balancePaise > 0 ? (match.balancePaise / 100).toFixed(2) : ""); };
  const addPaymentSplitRow = () => setPaymentSplits((current) => (current.length >= 4 ? current : [...current, { method: "other", amount: "" }]));
  const removePaymentSplitRow = (index) => setPaymentSplits((current) => current.filter((_, i) => i !== index));
  const updatePaymentSplitRow = (index, changes) => setPaymentSplits((current) => current.map((row, i) => (i === index ? { ...row, ...changes } : row)));
  const paymentSplitTotalPaise = paymentSplits.reduce((sum, row) => sum + Math.round(Number(row.amount || 0) * 100), 0);
  const dailyColumns = [
    ["Payment ID", (r) => r.paymentId],
    ["Time", (r) => new Date(r.paymentDate).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" })],
    ["Student", (r) => r.student?.fullName || ""],
    ["Admission ID", (r) => r.enrollment?.enrollmentId || ""],
    ["Course", (r) => titleCase(r.enrollment?.courseName || "")],
    ["Type", (r) => (r.type === "refund" ? "Refund" : "Payment")],
    ["Amount (INR)", (r) => Number((r.amountPaise / 100).toFixed(2)) * (r.type === "refund" ? -1 : 1)],
    ["Method", (r) => methodLabel(r.method)],
    ["Reference", (r) => r.referenceNumber || ""],
  ];
  const dailyTotals = [null, null, null, null, null, null, "sum", null, null];
  async function loadDaily(date) {
    setDailyLoading(true); setError("");
    try { setDailyData(await apiRequest(`/v1/payments/daily?date=${date}`)); } catch (failure) { setError(failure.message); } finally { setDailyLoading(false); }
  }
  const openDaily = () => { setDailyOpen(true); setDailyData(null); setDailyDate(today); loadDaily(today); };
  const dailySummary = () => {
    if (!dailyData) return [];
    const methods = Object.entries(dailyData.totalsByMethod).map(([method, paise]) => [methodLabel(method), money(paise)]);
    return [...methods, ["Net total", money(dailyData.netTotalPaise)]];
  };
  function exportDailyExcel() { exportXlsx(`payments-daily-${dailyData.date}`, dailyColumns, dailyData.items, { totals: dailyTotals, summary: dailySummary() }); }
  function printDailyReport() {
    const win = openReportWindow();
    if (!win) { setError("Allow pop-ups for this site to print reports."); return; }
    renderTableReport(win, { title: "Daily payments report", subtitle: formatDate(dailyData.date), academyName: profile?.academyName || ACADEMY_NAME, columns: dailyColumns, rows: dailyData.items, totals: dailyTotals, summary: dailySummary() });
  }
  const open = (id) => { setLedger(null); setSelected(id); setNotice(""); };
  const back = () => { setSelected(""); setLedger(null); setNotice(""); };
  const openEditPayment = (item) => { setEditing(item); setEditReason(""); setEditKey(newUuid()); setError(""); setNotice(""); };
  function describeChange(change) {
    const label = { amountPaise: "Amount", method: "Method", paymentDate: "Date", referenceNumber: "Reference", notes: "Notes" }[change.field] || change.field;
    const fmt = (value) => (change.field === "amountPaise" ? money(value) : change.field === "paymentDate" ? formatDate(value) : change.field === "method" ? methodLabel(value) : value || "—");
    return `${label}: ${fmt(change.from)} → ${fmt(change.to)}`;
  }
  function editTooltip(item) {
    return (item.editHistory || []).map((entry) => `${formatDate(entry.at)}${entry.byName ? ` by ${entry.byName}` : ""} — ${entry.reason}\n${entry.changes.map(describeChange).join("; ")}`).join("\n\n");
  }
  function quickReceipt(item) {
    setError(""); setNotice("");
    const result = printLatestReceipt(item, profile);
    if (!result.ok) { setError("Allow pop-ups for this site to print receipts."); return; }
    result.promise.catch((failure) => setError(failure.message));
  }

  async function submit(event) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    const values = new FormData(event.currentTarget); const raw = String(values.get("amount"));
    try {
      if (!recordFor) throw new Error("Choose the admission this payment is for.");
      if (!/^\d+(?:\.\d{1,2})?$/.test(raw) || Number(raw) <= 0) throw new Error("Enter a positive amount with at most two decimal places.");
      const totalPaise = Math.round(Number(raw) * 100);
      const filledSplits = paymentSplits.filter((row) => Number(row.amount) > 0).map((row) => ({ amountPaise: Math.round(Number(row.amount) * 100), method: row.method }));
      const useSplits = splitPayment && filledSplits.length >= 2;
      if (useSplits && paymentSplitTotalPaise !== totalPaise) throw new Error("The split amounts must add up to the total amount.");
      const base = { enrollmentId: recordFor, type: values.get("type"), paymentDate: new Date(`${values.get("paymentDate")}T12:00:00+05:30`).toISOString(), referenceNumber: values.get("referenceNumber"), notes: values.get("notes") };
      const entries = useSplits ? filledSplits : [{ amountPaise: totalPaise, method: values.get("method") }];
      let repeatedAny = false; let lastResult;
      for (const [index, entry] of entries.entries()) {
        const result = await apiRequest("/v1/payments", { method: "POST", body: JSON.stringify({ ...base, ...entry, idempotencyKey: entries.length > 1 ? `${key}:${index}` : key }) });
        if (result.repeated) repeatedAny = true;
        lastResult = result;
      }
      await reload(); setRecordOpen(false); setKey(newUuid());
      setSelected(recordFor); setLedger(await apiRequest(`/v1/payments/ledger/${recordFor}`));
      setNotice(repeatedAny ? "This entry was already saved." : entries.length > 1 ? `${entries.length} ${base.type === "refund" ? "refund" : "payment"} entries recorded. You can print the receipts below.` : `${base.type === "refund" ? "Refund" : "Payment"} ${lastResult.payment.paymentId} recorded. You can print the receipt below.`);
    } catch (failure) { setError(failure.message); } finally { setBusy(false); }
  }
  async function reverse(event) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      const result = await apiRequest(`/v1/payments/${reversing.id}/correct`, { method: "POST", body: JSON.stringify({ notes: reason, idempotencyKey: reverseKey }) });
      setLedger(await apiRequest(`/v1/payments/ledger/${selected}`)); await reload();
      setNotice(result.repeated ? "This reversal was already saved." : `${reversing.paymentId} reversed by ${result.payment.paymentId}.`);
      setReversing(null); setReason(""); setReverseKey(newUuid());
    } catch (failure) { setError(failure.message); } finally { setBusy(false); }
  }
  async function saveEditPayment(event) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    const values = new FormData(event.currentTarget); const raw = String(values.get("amount"));
    try {
      if (!/^\d+(?:\.\d{1,2})?$/.test(raw) || Number(raw) <= 0) throw new Error("Enter a positive amount with at most two decimal places.");
      const payload = { amountPaise: Math.round(Number(raw) * 100), method: values.get("method"), paymentDate: new Date(`${values.get("paymentDate")}T12:00:00+05:30`).toISOString(), referenceNumber: values.get("referenceNumber") || "", notes: values.get("notes") || "", reason: editReason };
      const result = await apiRequest(`/v1/payments/${editing.id}`, { method: "PATCH", body: JSON.stringify(payload) });
      setLedger(await apiRequest(`/v1/payments/ledger/${selected}`)); await reload();
      setNotice(`${result.payment.paymentId} updated.`);
      setEditing(null); setEditReason("");
    } catch (failure) { setError(failure.message); } finally { setBusy(false); }
  }
  function whatsappReceipt(item) {
    const digits = String(current?.student.primaryPhone || "").replace(/\D/g, "");
    const phone = digits.length === 10 ? `91${digits}` : digits;
    const advance = item.type !== "refund" ? advanceSummary(ledger.payments) : null;
    const isAdvanceItself = advance && advance.entries.length === 1 && advance.entries[0].id === item.id;
    const advanceMethodsText = advance ? advance.methods.join(" + ") : "";
    const lines = [
      `${profile?.academyName || ACADEMY_NAME} · ${item.type === "refund" ? "Refund" : "Payment"} receipt`,
      `Receipt: ${item.paymentId}`,
      `Student: ${current?.student.fullName || ""}`,
      `Admission: ${ledger.enrollmentId}`,
      `Course: ${current?.course.name || ""}`,
      `Date: ${formatDate(item.paymentDate)}`,
      `${item.type === "refund" ? "Refunded" : "Received"}: ${money(item.amountPaise)}`,
      `Method: ${methodLabel(item.method)}${isAdvanceItself && advance.entries.length > 1 ? ` (split: ${advanceMethodsText})` : ""}`,
      ...(item.referenceNumber ? [`Reference: ${item.referenceNumber}`] : []),
      ...(advance && !isAdvanceItself ? [`Advance paid at admission: ${money(advance.totalPaise)} (${advanceMethodsText})`] : []),
      `Current outstanding balance: ${money(ledger.outstandingPaise)}`,
    ];
    return `https://wa.me/${phone}?text=${encodeURIComponent(lines.join("\n"))}`;
  }
  function receipt(item) { if (!printReceipt(item, current, ledger, profile)) setError("Allow pop-ups for this site to print receipts."); }

  return (
    <div>
      <Notify error={error} /><Notify notice={notice} />

      {!selectedBatch ? (
        <>
          <PageHeader title={title}><Button type="button" variant="outline" onClick={openDaily}>Daily payments report</Button></PageHeader>
          <section className="flex h-[calc(100dvh-12rem)] min-h-96 flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-orange-200 bg-orange-50 px-5 py-4"><div><h2 className="text-lg font-bold text-orange-950">Batches</h2><p className="text-xs text-orange-900/70">Choose a batch to view its payments and balances.</p></div><Input value={batchQuery} onChange={(event) => setBatchQuery(event.target.value)} placeholder="Search batch or course" aria-label="Search batches" className="h-10 w-full max-w-xs bg-white" /></div>
            {loading ? <TableSkeleton columns={5} /> : batchRows.length ? <Table showScrollbar className="min-w-[700px]"><TableHeader className="[&_th]:!border-orange-200 [&_th]:!bg-orange-50 [&_th]:!font-bold [&_th]:!text-orange-950"><TableRow className="hover:bg-orange-50"><TableHead className="pl-5">Batch</TableHead><TableHead>Course</TableHead><TableHead>Start date</TableHead><TableHead>Students</TableHead><TableHead className="pr-5 text-right">Action</TableHead></TableRow></TableHeader><TableBody>{batchRows.map((batch) => <TableRow key={batch.id} role="button" tabIndex={0} aria-label={`View payments in ${batch.name}`} onClick={() => selectBatch(batch)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); selectBatch(batch); } }} className="cursor-pointer border-b-2 !border-stone-200 even:bg-stone-50/60 hover:!bg-orange-50 focus-visible:bg-orange-50 focus-visible:outline-2 focus-visible:outline-primary"><TableCell className="pl-5 font-semibold text-stone-900">{batch.name}</TableCell><TableCell>{titleCase(batch.courseName)}</TableCell><TableCell>{formatDate(batch.startDate)}</TableCell><TableCell>{batch.total}</TableCell><TableCell className="pr-5 text-right font-semibold text-primary">View students →</TableCell></TableRow>)}</TableBody></Table> : <p className="px-5 py-12 text-center text-sm text-stone-500">{batchQuery ? "No batches match your search." : "No admitted batches yet."}</p>}
            {batchControls}
          </section>
        </>
      ) : !selected ? (
        <>
          <PageHeader title={title} />
          <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {[["Fees on this page", totals.fee, "bg-[#fff1e7] border-[#fed7aa]"], ["Collected on this page", totals.paid, "bg-[#eef3e6] border-[#d6e2c3]"], ["Balance on this page", totals.due, "bg-[#fde9e3] border-[#f8cfc4]"]].map(([label, value, tone]) => <div key={label} className={`rounded-2xl border p-4 shadow-sm ${tone}`}><p className="text-sm font-medium text-stone-700">{label}</p><p className="mt-1 font-sans text-2xl font-semibold text-stone-900">{money(value)}</p></div>)}
          </div>
          <section className="flex h-[calc(100dvh-21rem)] min-h-96 flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center gap-3 border-b border-orange-200 bg-orange-50 p-4">
              <Button type="button" variant="outline" onClick={() => setSelectedBatch(null)}>← Batches</Button>
              <div className="mr-auto border-l-4 border-primary pl-3"><h2 className="text-lg font-bold text-orange-950">{selectedBatch.name}</h2><p className="text-sm font-medium text-orange-900/75">{titleCase(selectedBatch.courseName)} · {selectedBatch.total} students</p></div>
              <form onSubmit={(event) => { event.preventDefault(); if (search.trim() !== appliedSearch || page !== 1) { setLoading(true); setPage(1); setAppliedSearch(search.trim()); } }} className="flex gap-2"><Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search student or ID" aria-label="Search students in batch" className="h-10 w-48 bg-white" /><Button type="submit" variant="outline">Search</Button></form>
              <Select value={statusFilter} onChange={(event) => { setLoading(true); setPage(1); setStatusFilter(event.target.value); }} aria-label="Filter by payment status" className="h-10 w-48 bg-white"><option value="">All payment statuses</option>{Object.entries(statusLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select>
              {canManage && <Button type="button" onClick={() => openRecord()} disabled={!live.length}>Record payment</Button>}
              <label className="flex items-center gap-1.5 text-sm text-stone-700"><input type="checkbox" checked={fullyPaidOnly} onChange={(event) => setFullyPaidOnly(event.target.checked)} className="accent-primary" />Fully paid only</label>
              <Button type="button" variant="outline" disabled={!reportRows.length} onClick={() => exportXlsx("payments-page", pageReportColumns, reportRows, { totals: pageReportTotals })}>Export Excel</Button>
              <Button type="button" variant="outline" disabled={!reportRows.length} onClick={() => printPageReport()}>Export PDF</Button>
            </div>
            {loading ? <TableSkeleton columns={7} /> : live.length ? (
              <Table showScrollbar className="min-w-[900px]">
                <TableHeader className="[&_th]:!border-orange-200 [&_th]:!bg-orange-50 [&_th]:!font-bold [&_th]:!text-orange-950"><TableRow className="hover:bg-orange-50"><TableHead className="pl-5">Student</TableHead><TableHead>Course</TableHead><TableHead>Fee</TableHead><TableHead>Paid</TableHead><TableHead>Balance</TableHead><TableHead>Payment status</TableHead><TableHead className="pr-5 text-right">Actions</TableHead></TableRow></TableHeader>
                <TableBody>
                  {live.map((item) => (
                    <TableRow key={item.id} onClick={() => open(item.id)} className="cursor-pointer hover:bg-orange-50">
                      <TableCell className="pl-5"><p className="font-semibold text-stone-900">{item.student.fullName}</p><p className="text-xs text-stone-500">{item.enrollmentId}</p></TableCell>
                      <TableCell>{titleCase(item.course.name)}</TableCell>
                      <TableCell>{money(item.finalFeePaise)}</TableCell>
                      <TableCell>{money(item.paidPaise)}</TableCell>
                      <TableCell className={item.balancePaise > 0 ? "font-semibold text-red-700" : ""}>{money(item.balancePaise)}</TableCell>
                      <TableCell><Badge variant={statusBadge[item.paymentStatus]}>{statusLabel[item.paymentStatus]}</Badge></TableCell>
                      <TableCell className="pr-5"><div className="flex justify-end gap-2" onClick={(event) => event.stopPropagation()}>
                        {canManage && item.balancePaise > 0 && <Button type="button" variant="outline" onClick={() => openRecord(item.id)}>Add payment</Button>}
                        {item.paidPaise > 0 && <Button type="button" variant="outline" onClick={() => quickReceipt(item)}>Receipt</Button>}
                        <IconButton kind="view" label="View history" onClick={() => open(item.id)} />
                        <RowMenu items={[
                          { label: "Record payment", onClick: () => openRecord(item.id), hidden: !canManage },
                          { label: "Record refund", onClick: () => openRecord(item.id, "refund"), hidden: !canManage || !canRefund || item.paidPaise <= 0 },
                        ]} />
                      </div></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : <p className="px-6 py-14 text-center text-sm text-stone-500">{total ? "No payments match your filters." : "No students match your search or status."}</p>}
            <PaginationBar from={total ? (page - 1) * 15 + 1 : 0} to={Math.min(total, page * 15)} total={total} page={page} pages={Math.max(1, Math.ceil(total / 15))} onPage={(next) => { setLoading(true); setPage(next); }} />
          </section>
        </>
      ) : (
        <>
          <PageHeader title={current ? current.student.fullName : title}>{canManage && ledger && <Button type="button" onClick={() => openRecord(selected)} className="h-11 gap-2 px-5"><Plus size={16} aria-hidden="true" />Record transaction</Button>}</PageHeader>
          <button type="button" onClick={back} className="-mt-3 mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#c2410c] hover:underline"><ArrowLeft size={15} aria-hidden="true" />Back to batch{current ? <span className="font-normal text-stone-500"> · {current.enrollmentId} · {titleCase(current.course.name)}</span> : null}</button>
          {!ledger ? <CardsSkeleton count={4} /> : (
            <div className="space-y-6">
              <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[["Final fee", ledger.finalFeePaise], ["Net paid", ledger.netPaidPaise], ["Outstanding", ledger.outstandingPaise]].map(([label, value]) => <div key={label} className="rounded-2xl border border-stone-200 bg-white p-5"><p className="text-xs text-stone-500">{label}</p><p className="mt-2 text-2xl font-semibold text-primary">{money(value)}</p></div>)}
                <div className="rounded-2xl border border-stone-200 bg-primary-soft p-5"><p className="text-xs text-stone-500">Payment status</p><p className="mt-3 text-lg font-semibold capitalize text-primary">{ledger.status.replaceAll("_", " ")}</p></div>
              </section>
              <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
                <h2 className="border-b border-stone-100 px-5 py-4 text-base font-semibold text-stone-900">Transaction history</h2>
                {historyPaged.rows.length ? (
                  <Table className="min-w-[640px]">
                    <TableHeader><TableRow className="hover:bg-stone-100">{["ID", "Date", "Type", "Amount", "Method", "Reference"].map((label, index) => <TableHead key={label} className={index === 0 ? "pl-5" : ""}>{label}</TableHead>)}<TableHead className="pr-5 text-right">Actions</TableHead></TableRow></TableHeader>
                    <TableBody>
                      {historyPaged.rows.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell className="pl-5 font-medium">{item.paymentId}</TableCell>
                          <TableCell>{formatDate(item.paymentDate)}</TableCell>
                          <TableCell><span className="capitalize">{item.type}</span>{corrected.has(item.id) && <Badge variant="warning" className="ml-2">Reversed</Badge>}{item.edited && <Badge variant="info" className="ml-2" title={editTooltip(item)}>Edited</Badge>}</TableCell>
                          <TableCell className="font-semibold">{(item.type === "refund" || (item.type === "correction" && ledger.payments.find((entry) => entry.id === item.correctsPayment)?.type === "payment")) ? "−" : "+"}{money(item.amountPaise)}</TableCell>
                          <TableCell className="capitalize">{item.method.replaceAll("_", " ")}</TableCell>
                          <TableCell>{item.referenceNumber || "—"}</TableCell>
                          <TableCell className="pr-5"><div className="flex justify-end gap-2">{item.type !== "correction" && <Button type="button" variant="outline" onClick={() => receipt(item)}>Receipt</Button>}{canManage && item.type !== "correction" && <Button asChild variant="outline"><a href={whatsappReceipt(item)} target="_blank" rel="noreferrer" aria-label={`Send receipt ${item.paymentId} on WhatsApp`}><WhatsAppIcon size={16} /> WhatsApp</a></Button>}{canEditPayment(item) && <Button type="button" variant="outline" onClick={() => openEditPayment(item)}>Edit</Button>}{canReverse(item) && <Button type="button" variant="outline" className="text-red-700" onClick={() => { setReversing(item); setError(""); setNotice(""); }}>Reverse</Button>}</div></TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : <p className="px-6 py-12 text-center text-sm text-stone-500">No transactions recorded for this admission.</p>}
                {historyPaged.controls}
              </section>
            </div>
          )}
        </>
      )}

      <FormDialog open={recordOpen && canManage} onOpenChange={setRecordOpen} title={type === "refund" ? "Record a refund" : "Record a payment"} description="Records only. This does not charge a card or transfer funds." onSubmit={submit} busy={busy} submitLabel={type === "refund" ? "Record refund" : "Record payment"} formKey={`${key}-${recordFor}`}>
        <Field label="Admission" className="sm:col-span-2"><Select value={recordFor} onChange={(event) => { setRecordFor(event.target.value); setKey(newUuid()); const match = live.find((item) => item.id === event.target.value); setRecordAmount(match && type === "payment" && match.balancePaise > 0 ? (match.balancePaise / 100).toFixed(2) : ""); }} required><option value="">Choose an admission</option>{live.map((item) => <option key={item.id} value={item.id}>{item.enrollmentId} · {item.student.fullName} · {titleCase(item.course.name)}{item.balancePaise > 0 ? ` · due ${money(item.balancePaise)}` : ""}</option>)}</Select></Field>
        {target && <p className="rounded-lg bg-stone-50 px-3 py-2 text-sm text-stone-700 sm:col-span-2">Fee {money(target.finalFeePaise)} · Paid {money(target.paidPaise)} · <strong className={target.balancePaise > 0 ? "text-red-700" : "text-emerald-700"}>Balance {money(target.balancePaise)}</strong></p>}
        <Field label="Type"><Select name="type" value={type} onChange={(event) => setType(event.target.value)}><option value="payment">Payment received</option>{canRefund && <option value="refund">Refund issued</option>}</Select></Field>
        <Field label="Amount (₹)"><Input name="amount" type="number" min="0.01" step="0.01" required value={recordAmount} onChange={(event) => setRecordAmount(event.target.value)} /></Field>
        {!splitPayment && <Field label="Method"><Select name="method">{[["cash", "Cash"], ["upi", "UPI"], ["bank_transfer", "Bank transfer"], ["card", "Card"], ["other", "Other"]].map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select></Field>}
        <Field label="Date"><Input name="paymentDate" type="date" required defaultValue={today} /></Field>
        <Field label="Reference"><Input name="referenceNumber" placeholder="UPI / cheque / transaction no." /></Field>
        <div className="sm:col-span-2">
          <label className="flex items-center gap-2 text-sm text-stone-700"><input type="checkbox" checked={splitPayment} onChange={(event) => setSplitPayment(event.target.checked)} className="accent-primary" />Paid using more than one method (e.g. part cash, part UPI)</label>
          {splitPayment && (
            <div className="mt-3 space-y-2">
              {paymentSplits.map((row, index) => (
                <div key={index} className="flex gap-2">
                  <Select className="w-40" value={row.method} onChange={(event) => updatePaymentSplitRow(index, { method: event.target.value })}><option value="cash">Cash</option><option value="upi">UPI</option><option value="bank_transfer">Bank transfer</option><option value="card">Card</option><option value="other">Other</option></Select>
                  <Input type="number" min="0" step="0.01" placeholder="Amount (₹)" value={row.amount} onChange={(event) => updatePaymentSplitRow(index, { amount: event.target.value })} />
                  {paymentSplits.length > 2 && <Button type="button" variant="outline" className="h-11 shrink-0 px-3" onClick={() => removePaymentSplitRow(index)}>Remove</Button>}
                </div>
              ))}
              {paymentSplits.length < 4 && <Button type="button" variant="outline" className="h-10 px-4" onClick={addPaymentSplitRow}>+ Add method</Button>}
              <p className={`text-xs ${paymentSplitTotalPaise === Math.round(Number(recordAmount || 0) * 100) ? "text-stone-500" : "text-red-600"}`}>Split total: {money(paymentSplitTotalPaise)} of {money(Math.round(Number(recordAmount || 0) * 100))}</p>
            </div>
          )}
        </div>
        <Field label="Add note" className="sm:col-span-2"><Textarea name="notes" rows={2} /></Field>
      </FormDialog>

      <FormDialog open={!!reversing} onOpenChange={(open) => { if (!open) setReversing(null); }} title={reversing ? `Reverse ${reversing.paymentId}` : "Reverse"} description={reversing ? `The original stays in the history. A linked reversal of ${money(reversing.amountPaise)} is added. This cannot be undone.` : ""} onSubmit={reverse} busy={busy} submitLabel="Confirm reversal" busyLabel="Reversing…" formKey={reverseKey} bodyClassName="sm:grid-cols-1">
        <Field label="Reason (at least 5 characters)"><Textarea rows={3} minLength={5} maxLength={2000} required value={reason} onChange={(event) => setReason(event.target.value)} /></Field>
      </FormDialog>

      <FormDialog open={!!editing} onOpenChange={(open) => { if (!open) setEditing(null); }} title={editing ? `Edit ${editing.paymentId}` : "Edit payment"} description="Changes the entry in place and is logged on its history as an edit. Use Reverse instead if the entry should never have existed." onSubmit={saveEditPayment} busy={busy} submitLabel="Save changes" busyLabel="Saving…" formKey={editKey}>
        <Field label="Amount (₹)"><Input name="amount" type="number" min="0.01" step="0.01" required defaultValue={editing ? (editing.amountPaise / 100).toFixed(2) : ""} /></Field>
        <Field label="Method"><Select name="method" defaultValue={editing?.method}>{[["cash", "Cash"], ["upi", "UPI"], ["bank_transfer", "Bank transfer"], ["card", "Card"], ["other", "Other"]].map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select></Field>
        <Field label="Date"><Input name="paymentDate" type="date" required defaultValue={editing ? new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(editing.paymentDate)) : ""} /></Field>
        <Field label="Reference"><Input name="referenceNumber" placeholder="UPI / cheque / transaction no." defaultValue={editing?.referenceNumber || ""} /></Field>
        <Field label="Add note" className="sm:col-span-2"><Textarea name="notes" rows={2} defaultValue={editing?.notes || ""} /></Field>
        <Field label="Reason for this edit (at least 5 characters)" className="sm:col-span-2"><Textarea rows={2} minLength={5} maxLength={2000} required value={editReason} onChange={(event) => setEditReason(event.target.value)} /></Field>
      </FormDialog>

      <Dialog open={dailyOpen} onOpenChange={setDailyOpen}>
        <DialogContent className="max-w-4xl">
          <DialogHeader><DialogTitle>Daily payments report</DialogTitle><DialogDescription>Only payments and refunds recorded on the chosen day, across every batch.</DialogDescription></DialogHeader>
          <DialogBody className="flex min-h-0 flex-1 flex-col gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <Field label="Date" className="w-48"><Input type="date" value={dailyDate} onChange={(event) => { setDailyDate(event.target.value); loadDaily(event.target.value); }} /></Field>
              <div className="ml-auto flex gap-2 pt-6">
                <Button type="button" variant="outline" disabled={!dailyData?.items.length} onClick={exportDailyExcel}>Export Excel</Button>
                <Button type="button" variant="outline" disabled={!dailyData?.items.length} onClick={printDailyReport}>Export PDF</Button>
              </div>
            </div>
            {dailyLoading ? <TableSkeleton columns={9} /> : dailyData?.items.length ? (
              <>
                <div className="flex max-h-[50vh] flex-col overflow-hidden rounded-lg border border-stone-200">
                  <Table showScrollbar className="min-w-[760px]">
                    <TableHeader><TableRow className="hover:bg-stone-50">{dailyColumns.map(([header]) => <TableHead key={header}>{header}</TableHead>)}</TableRow></TableHeader>
                    <TableBody>{dailyData.items.map((item) => <TableRow key={item.id}>{dailyColumns.map(([header, pick]) => <TableCell key={header}>{pick(item)}</TableCell>)}</TableRow>)}</TableBody>
                  </Table>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {dailySummary().map(([label, value]) => <div key={label} className="rounded-lg border border-stone-200 bg-stone-50 p-3"><p className="text-xs text-stone-500">{label}</p><p className="mt-1 font-semibold text-stone-900">{value}</p></div>)}
                </div>
              </>
            ) : <p className="px-6 py-14 text-center text-sm text-stone-500">No payments or refunds recorded on this date.</p>}
          </DialogBody>
          <DialogFooter><Button type="button" className="h-11 px-6" onClick={() => setDailyOpen(false)}>Close</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
