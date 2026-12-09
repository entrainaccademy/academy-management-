"use client";
import { CardsSkeleton, TableSkeleton } from "@/components/ui/skeleton";
import { useEffect, useMemo, useState } from "react";
import { apiRequest } from "@/lib/api-client";
import { formatDate } from "@/utils/format";
import { ACADEMY_NAME } from "@/constants/branding";
import { logoHtml } from "@/utils/logo-html";
import { ArrowLeft, Plus, Search } from "lucide-react";
import { ExportButton, FilterFields, courseOptions, passesFilters, useListFilters } from "@/components/ui/list-filters";
import { IconButton } from "@/components/ui/icon-button";
import { RowMenu } from "@/components/ui/row-menu";
import { titleCase } from "@/utils/format";
import { Notify } from "@/components/ui/toast";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { FormDialog } from "@/components/ui/form-dialog";
import { usePaged } from "@/components/ui/pagination";
import { newUuid } from "@/utils/uuid";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const statusBadge = { unpaid: "danger", partially_paid: "warning", fully_paid: "success", overpaid: "info" };
const statusLabel = { unpaid: "Unpaid", partially_paid: "Partially paid", fully_paid: "Fully paid", overpaid: "Overpaid" };
const money = (value) => `₹${(value / 100).toLocaleString("en-IN", { minimumFractionDigits: 2 })}`;

const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const methodLabel = (value) => value.replaceAll("_", " ").replace(/^./, (char) => char.toUpperCase());

function printReceipt(item, admission, ledger, profile) {
  const win = window.open("", "_blank", "width=720,height=900");
  if (!win) return false;
  const refund = item.type === "refund";
  const rows = [["Receipt no.", item.paymentId], ["Date", formatDate(item.paymentDate)], ["Student", admission?.student.fullName], ["Admission", ledger.enrollmentId], ["Course", admission?.course.name], ["Method", methodLabel(item.method)], ["Reference", item.referenceNumber || "—"], ["Notes", item.notes || "—"]];
  win.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(item.paymentId)}</title><style>body{font-family:Georgia,serif;color:#292524;margin:48px}h1{margin:0;font-size:22px}p.sub{margin:4px 0 28px;color:#78716c;font-size:13px;letter-spacing:.1em;text-transform:uppercase}table{width:100%;border-collapse:collapse;font-size:14px}td{padding:9px 0;border-bottom:1px solid #e7e5e4}td:first-child{color:#667;width:35%}.total{margin-top:28px;font-size:24px}.note{margin-top:40px;font-size:11px;color:#778}</style></head><body>${logoHtml(64)}${profile?.address || profile?.phone || profile?.email ? `<p class="sub">${escapeHtml([profile.address, profile.phone, profile.email].filter(Boolean).join(" · "))}</p>` : ""}<p class="sub">${refund ? "Refund receipt" : "Payment receipt"}</p><table>${rows.map(([label, value]) => `<tr><td>${escapeHtml(label)}</td><td>${escapeHtml(value)}</td></tr>`).join("")}</table><p class="total">${refund ? "Refunded" : "Received"}: <strong>${escapeHtml(money(item.amountPaise))}</strong></p><p class="note">Balance after all recorded transactions: ${escapeHtml(money(ledger.outstandingPaise))} outstanding. ${escapeHtml(profile?.receiptFooter || "This is a record of a manually entered transaction.")}</p><script>window.onload=function(){window.print()}</script></body></html>`);
  win.document.close();
  return true;
}

export function PaymentManagement({ title = "Payments", canManage, canRefund }) {
  const [profile, setProfile] = useState(null);
  const [admissions, setAdmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const filters = useListFilters();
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

  const reload = async () => { const data = await apiRequest("/v1/admissions"); setAdmissions(data.items); };
  useEffect(() => { apiRequest("/v1/settings/academy").then((data) => setProfile(data.profile)).catch(() => {}); }, []);
  useEffect(() => {
    let active = true;
    apiRequest("/v1/admissions").then((data) => { if (active) setAdmissions(data.items); }).catch((failure) => { if (active) setError(failure.message); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (!selected) return undefined;
    let active = true;
    apiRequest(`/v1/payments/ledger/${selected}`).then((data) => { if (active) setLedger(data); }).catch((failure) => { if (active) setError(failure.message); });
    return () => { active = false; };
  }, [selected]);

  const live = admissions.filter((item) => item.status !== "cancelled");
  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return live.filter((item) => passesFilters(filters, { courseIds: item.course.id, date: item.admissionDate }) && (!statusFilter || item.paymentStatus === statusFilter) && (!needle || [item.student.fullName, item.student.studentId, item.student.primaryPhone, item.enrollmentId, item.course.name].some((value) => String(value || "").toLowerCase().includes(needle))));
  }, [live, search, statusFilter, filters]);
  const listPaged = usePaged(filtered, 15, `${search}|${statusFilter}|${filters.key}`);
  const historyPaged = usePaged(ledger?.payments || [], 10, selected);
  const totals = filtered.reduce((sum, item) => ({ fee: sum.fee + item.finalFeePaise, paid: sum.paid + item.paidPaise, due: sum.due + item.balancePaise }), { fee: 0, paid: 0, due: 0 });

  const current = admissions.find((item) => item.id === selected);
  const target = admissions.find((item) => item.id === recordFor);
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const corrected = new Set(ledger?.payments.filter((item) => item.correctsPayment).map((item) => item.correctsPayment));
  const canReverse = (item) => canManage && item.type !== "correction" && !corrected.has(item.id) && (item.type !== "payment" || canRefund);
  const openRecord = (id = "", nextType = "payment") => { setRecordFor(id); setType(nextType); setKey(newUuid()); setError(""); setRecordOpen(true); };
  const open = (id) => { setLedger(null); setSelected(id); setNotice(""); };
  const back = () => { setSelected(""); setLedger(null); setNotice(""); };

  async function submit(event) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    const values = new FormData(event.currentTarget); const raw = String(values.get("amount"));
    try {
      if (!recordFor) throw new Error("Choose the admission this payment is for.");
      if (!/^\d+(?:\.\d{1,2})?$/.test(raw) || Number(raw) <= 0) throw new Error("Enter a positive amount with at most two decimal places.");
      const payload = { enrollmentId: recordFor, amountPaise: Math.round(Number(raw) * 100), type: values.get("type"), method: values.get("method"), paymentDate: new Date(`${values.get("paymentDate")}T12:00:00+05:30`).toISOString(), referenceNumber: values.get("referenceNumber"), notes: values.get("notes"), idempotencyKey: key };
      const result = await apiRequest("/v1/payments", { method: "POST", body: JSON.stringify(payload) });
      await reload(); setRecordOpen(false); setKey(newUuid());
      setSelected(recordFor); setLedger(await apiRequest(`/v1/payments/ledger/${recordFor}`));
      setNotice(result.repeated ? "This entry was already saved." : `${payload.type === "refund" ? "Refund" : "Payment"} ${result.payment.paymentId} recorded. You can print the receipt below.`);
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
  async function resendReceipt(item) {
    setBusy(true); setError(""); setNotice("");
    try { const data = await apiRequest(`/v1/payments/${item.id}/resend-receipt`, { method: "POST" }); setNotice(`Receipt ${item.paymentId} emailed to ${data.sentTo}.`); } catch (failure) { setError(failure.message); } finally { setBusy(false); }
  }
  function receipt(item) { if (!printReceipt(item, current, ledger, profile)) setError("Allow pop-ups for this site to print receipts."); }

  return (
    <div>
      <Notify error={error} /><Notify notice={notice} />

      {!selected ? (
        <>
          <PageHeader title={title}>{canManage && <Button type="button" onClick={() => openRecord()} className="h-11 gap-2 px-5"><Plus size={16} aria-hidden="true" />Record payment</Button>}</PageHeader>
          <div className="mb-4 grid gap-4 sm:grid-cols-3">
            {[["Total fees", totals.fee, "bg-[#fff1e7] border-[#fed7aa]"], ["Collected", totals.paid, "bg-[#eef3e6] border-[#d6e2c3]"], ["Balance to collect", totals.due, "bg-[#fde9e3] border-[#f8cfc4]"]].map(([label, value, tone]) => <div key={label} className={`rounded-2xl border p-4 shadow-sm ${tone}`}><p className="text-sm font-medium text-stone-700">{label}</p><p className="mt-1 font-sans text-2xl font-semibold text-stone-900">{money(value)}</p></div>)}
          </div>
          <section className="flex h-[calc(100dvh-21rem)] min-h-96 flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center gap-3 border-b border-stone-100 p-4">
              <div className="relative w-full max-w-xs"><Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" /><Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, phone, ID or course…" aria-label="Search payments" className="h-10 pl-9" /></div>
              <Select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter by payment status" className="h-10 w-48"><option value="">All payment statuses</option>{Object.entries(statusLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select>
              <FilterFields filters={filters} courses={courseOptions(live, (item) => item.course)} label="Admitted" onClear={() => { setSearch(""); setStatusFilter(""); }} />
              <ExportButton filename="payments" rows={filtered} columns={[["Admission ID", (r) => r.enrollmentId], ["Student", (r) => r.student.fullName], ["Phone", (r) => r.student.primaryPhone], ["Course", (r) => r.course.name], ["Fee (INR)", (r) => (r.finalFeePaise / 100).toFixed(2)], ["Paid (INR)", (r) => (r.paidPaise / 100).toFixed(2)], ["Balance (INR)", (r) => (r.balancePaise / 100).toFixed(2)], ["Payment status", (r) => statusLabel[r.paymentStatus]]]} />
            </div>
            {loading ? <TableSkeleton columns={7} /> : listPaged.rows.length ? (
              <Table className="min-w-[900px]">
                <TableHeader><TableRow className="hover:bg-stone-100"><TableHead className="pl-5">Student</TableHead><TableHead>Course</TableHead><TableHead>Fee</TableHead><TableHead>Paid</TableHead><TableHead>Balance</TableHead><TableHead>Payment status</TableHead><TableHead className="pr-5 text-right">Actions</TableHead></TableRow></TableHeader>
                <TableBody>
                  {listPaged.rows.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="pl-5"><p className="font-semibold text-stone-900">{item.student.fullName}</p><p className="text-xs text-stone-500">{item.enrollmentId}</p></TableCell>
                      <TableCell>{titleCase(item.course.name)}</TableCell>
                      <TableCell>{money(item.finalFeePaise)}</TableCell>
                      <TableCell>{money(item.paidPaise)}</TableCell>
                      <TableCell className={item.balancePaise > 0 ? "font-semibold text-red-700" : ""}>{money(item.balancePaise)}</TableCell>
                      <TableCell><Badge variant={statusBadge[item.paymentStatus]}>{statusLabel[item.paymentStatus]}</Badge></TableCell>
                      <TableCell className="pr-5"><div className="flex justify-end gap-2">
                        {canManage && item.balancePaise > 0 && <Button type="button" variant="outline" onClick={() => openRecord(item.id)}>Add payment</Button>}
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
            ) : <p className="px-6 py-14 text-center text-sm text-stone-500">{live.length ? "No admissions match your filters." : "No admissions yet. Payments appear here once a student is admitted."}</p>}
            {listPaged.controls}
          </section>
        </>
      ) : (
        <>
          <PageHeader title={current ? current.student.fullName : title}>{canManage && ledger && <Button type="button" onClick={() => openRecord(selected)} className="h-11 gap-2 px-5"><Plus size={16} aria-hidden="true" />Record transaction</Button>}</PageHeader>
          <button type="button" onClick={back} className="-mt-3 mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#c2410c] hover:underline"><ArrowLeft size={15} aria-hidden="true" />All payments{current ? <span className="font-normal text-stone-500"> · {current.enrollmentId} · {titleCase(current.course.name)}</span> : null}</button>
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
                          <TableCell><span className="capitalize">{item.type}</span>{corrected.has(item.id) && <Badge variant="warning" className="ml-2">Reversed</Badge>}</TableCell>
                          <TableCell className="font-semibold">{(item.type === "refund" || (item.type === "correction" && ledger.payments.find((entry) => entry.id === item.correctsPayment)?.type === "payment")) ? "−" : "+"}{money(item.amountPaise)}</TableCell>
                          <TableCell className="capitalize">{item.method.replaceAll("_", " ")}</TableCell>
                          <TableCell>{item.referenceNumber || "—"}</TableCell>
                          <TableCell className="pr-5"><div className="flex justify-end gap-2">{item.type !== "correction" && <Button type="button" variant="outline" onClick={() => receipt(item)}>Receipt</Button>}{canManage && item.type === "payment" && <Button type="button" variant="outline" disabled={busy} onClick={() => resendReceipt(item)}>Email receipt</Button>}{canReverse(item) && <Button type="button" variant="outline" className="text-red-700" onClick={() => { setReversing(item); setError(""); setNotice(""); }}>Reverse</Button>}</div></TableCell>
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
        <Field label="Admission" className="sm:col-span-2"><Select value={recordFor} onChange={(event) => { setRecordFor(event.target.value); setKey(newUuid()); }} required><option value="">Choose an admission</option>{live.map((item) => <option key={item.id} value={item.id}>{item.enrollmentId} · {item.student.fullName} · {titleCase(item.course.name)}{item.balancePaise > 0 ? ` · due ${money(item.balancePaise)}` : ""}</option>)}</Select></Field>
        {target && <p className="rounded-lg bg-stone-50 px-3 py-2 text-sm text-stone-700 sm:col-span-2">Fee {money(target.finalFeePaise)} · Paid {money(target.paidPaise)} · <strong className={target.balancePaise > 0 ? "text-red-700" : "text-emerald-700"}>Balance {money(target.balancePaise)}</strong></p>}
        <Field label="Type"><Select name="type" value={type} onChange={(event) => setType(event.target.value)}><option value="payment">Payment received</option>{canRefund && <option value="refund">Refund issued</option>}</Select></Field>
        <Field label="Amount (₹)"><Input name="amount" type="number" min="0.01" step="0.01" required defaultValue={target && type === "payment" && target.balancePaise > 0 ? (target.balancePaise / 100).toFixed(2) : ""} /></Field>
        <Field label="Method"><Select name="method">{[["cash", "Cash"], ["upi", "UPI"], ["bank_transfer", "Bank transfer"], ["card", "Card"], ["other", "Other"]].map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select></Field>
        <Field label="Date"><Input name="paymentDate" type="date" required defaultValue={today} /></Field>
        <Field label="Reference"><Input name="referenceNumber" placeholder="UPI / cheque / transaction no." /></Field>
        <Field label="Add note" className="sm:col-span-2"><Textarea name="notes" rows={2} /></Field>
      </FormDialog>

      <FormDialog open={!!reversing} onOpenChange={(open) => { if (!open) setReversing(null); }} title={reversing ? `Reverse ${reversing.paymentId}` : "Reverse"} description={reversing ? `The original stays in the history. A linked reversal of ${money(reversing.amountPaise)} is added. This cannot be undone.` : ""} onSubmit={reverse} busy={busy} submitLabel="Confirm reversal" busyLabel="Reversing…" formKey={reverseKey} bodyClassName="sm:grid-cols-1">
        <Field label="Reason (at least 5 characters)"><Textarea rows={3} minLength={5} maxLength={2000} required value={reason} onChange={(event) => setReason(event.target.value)} /></Field>
      </FormDialog>
    </div>
  );
}
